import { parse, tokenizer } from 'acorn';
import type { AnyNode, Identifier, Pattern } from 'acorn';

function primaryDeclaration(source: string): Identifier {
    const { body } = parse(source, { ecmaVersion: 'latest' });
    const statements = body.filter(statement => statement.type !== 'EmptyStatement');
    const [statement] = statements;
    if (statements.length === 1) {
        if (statement.type === 'FunctionDeclaration' && statement.id) return statement.id;
        if (statement.type === 'VariableDeclaration' && statement.declarations.length === 1) {
            const [declaration] = statement.declarations;
            if (declaration.id.type === 'Identifier' && declaration.init) return declaration.id;
        }
    }
    throw new Error('Declare one named function using const or function.');
}

export function functionDeclaration(source: string) {
    return primaryDeclaration(source).name;
}

export function functionName(source: string): string | undefined {
    try { return functionDeclaration(source); }
    catch { return undefined; }
}

type Scope = { parent?: Scope; bindings: Set<string>; functionScope?: boolean };
type Reference = { node: Identifier; scope: Scope; shorthand: boolean };
type CodeKind = 'part' | 'function';

function bindings(pattern: Pattern | null | undefined, names: Set<string>) {
    if (!pattern) return;
    if (pattern.type === 'Identifier') names.add(pattern.name);
    else if (pattern.type === 'RestElement') bindings(pattern.argument, names);
    else if (pattern.type === 'AssignmentPattern') bindings(pattern.left, names);
    else if (pattern.type === 'ArrayPattern') pattern.elements.forEach(element => bindings(element, names));
    else if (pattern.type === 'ObjectPattern') {
        pattern.properties.forEach(property => bindings(property.type === 'RestElement' ? property.argument : property.value, names));
    }
}

function bindingScope(scope: Scope | undefined, name: string): Scope | undefined {
    for (; scope; scope = scope.parent) if (scope.bindings.has(name)) return scope;
}

function codeReferences(source: string, kind: CodeKind) {
    const wrapped = kind === 'part' ? `(${source}\n)` : source;
    const tree = parse(wrapped, { ecmaVersion: 'latest', allowAwaitOutsideFunction: true });
    const references: Reference[] = [];

    function visit(node: AnyNode, scope: Scope, parent?: AnyNode, key?: string, binding = false) {
        if (node.type === 'Identifier') {
            if (binding || key === 'label' ||
                parent?.type === 'MemberExpression' && key === 'property' && !parent.computed ||
                parent?.type === 'Property' && key === 'key' && !parent.computed ||
                (parent?.type === 'MethodDefinition' || parent?.type === 'PropertyDefinition') && key === 'key' && !parent.computed) return;
            references.push({ node, scope, shorthand: parent?.type === 'Property' && parent.shorthand && key === 'value' });
            return;
        }

        if (node.type === 'FunctionDeclaration' || node.type === 'ClassDeclaration') {
            if (node.id) scope.bindings.add(node.id.name);
        }
        if (node.type === 'VariableDeclaration') {
            let target = scope;
            if (node.kind === 'var') while (!target.functionScope && target.parent) target = target.parent;
            node.declarations.forEach(declaration => bindings(declaration.id, target.bindings));
        }

        if (node.type === 'ArrowFunctionExpression' || node.type === 'FunctionExpression' || node.type === 'FunctionDeclaration') {
            scope = { parent: scope, bindings: new Set(), functionScope: true };
            node.params.forEach(param => bindings(param, scope.bindings));
            if (node.type === 'FunctionExpression' && node.id) scope.bindings.add(node.id.name);
        } else if (node.type === 'BlockStatement' || node.type === 'CatchClause' || node.type === 'SwitchStatement' ||
            node.type === 'ForStatement' || node.type === 'ForInStatement' || node.type === 'ForOfStatement' ||
            node.type === 'ClassExpression') {
            scope = { parent: scope, bindings: new Set() };
            if (node.type === 'CatchClause') bindings(node.param, scope.bindings);
            if (node.type === 'ClassExpression' && node.id) scope.bindings.add(node.id.name);
        }

        for (const [childKey, value] of Object.entries(node)) {
            if (childKey === 'id') continue;
            const declaresBinding = childKey === 'params' || node.type === 'CatchClause' && childKey === 'param'
                || binding && !(node.type === 'AssignmentPattern' && childKey === 'right')
                    && !(node.type === 'Property' && childKey === 'key' && node.computed);
            for (const child of Array.isArray(value) ? value : [value]) {
                if (child && typeof child === 'object' && typeof child.type === 'string') {
                    visit(child, scope, node, childKey, declaresBinding);
                }
            }
        }
        // Binding patterns are visited separately so computed keys and defaults can refer to helpers.
        if (node.type === 'VariableDeclarator') visit(node.id, scope, node, 'id', true);
    }

    visit(tree, { bindings: new Set(), functionScope: true });
    return references;
}

export function referencesFunction(source: string, name: string, declaration = false): boolean {
    try {
        return codeReferences(source, declaration ? 'function' : 'part')
            .some(reference => reference.node.name === name && !bindingScope(reference.scope, name));
    } catch { return false; }
}

type SourceNote = { content: string };
type DependencyNode = { id: string; kind?: 'function'; notes: readonly SourceNote[] };
type FunctionDependency = { from: string; to: string };
const dependencyCache = new WeakMap<SourceNote, { source: string; kind: CodeKind; name?: string; references: string[] }>();

function dependencyInfo(note: SourceNote, kind: CodeKind) {
    const source = note.content;
    const cached = dependencyCache.get(note);
    if (cached?.source === source && cached.kind === kind) return cached;
    const name = kind === 'function' ? functionName(source) : undefined;
    let references: string[] = [];
    try {
        references = [...new Set(codeReferences(source, kind)
            .filter(({ node, scope }) => !bindingScope(scope, node.name))
            .map(({ node }) => node.name))];
    } catch { /* An incomplete expression has no confirmed references. */ }
    const result = { source, kind, name, references };
    dependencyCache.set(note, result);
    return result;
}

export function functionDependencies(nodes: readonly DependencyNode[]): FunctionDependency[] {
    const definitions = new Map<string, string | undefined>();
    for (const { id, kind, notes: [note] } of nodes) {
        if (kind !== 'function' || !note) continue;
        const { name } = dependencyInfo(note, 'function');
        if (name) definitions.set(name, definitions.has(name) ? undefined : id);
    }
    const edges: FunctionDependency[] = [];
    if (!definitions.size) return edges;
    for (const { id, kind, notes: [note] } of nodes) {
        if (!note) continue;
        const { references } = dependencyInfo(note, kind === 'function' ? 'function' : 'part');
        for (const name of references) {
            const from = definitions.get(name);
            if (from !== undefined && from !== id) edges.push({ from, to: id });
        }
    }
    return edges;
}

export function renameFunctionReferences(source: string, oldName: string, newName: string, kind: CodeKind, ownDeclaration = false) {
    let references: Reference[];
    try { references = codeReferences(source, kind); }
    catch {
        // Preserve invalid drafts. A draft mentioning the old name needs repair before any rename.
        try {
            for (const token of tokenizer(source, { ecmaVersion: 'latest' })) {
                if (token.type.label === 'name' && (token as typeof token & { value?: string }).value === oldName) throw new Error('reference');
            }
        } catch {
            throw new Error(`Fix this code before renaming ${oldName}.`);
        }
        return source;
    }
    const offset = kind === 'part' ? 1 : 0;
    for (const reference of references.sort((a, b) => b.node.start - a.node.start)) {
        if (reference.node.name !== oldName || bindingScope(reference.scope, oldName)) continue;
        const conflict = bindingScope(reference.scope, newName);
        if (conflict && (!ownDeclaration || conflict.parent)) {
            throw new Error(`The name ${newName} is already in use in this scope.`);
        }
        const { start, end } = reference.node;
        const text = reference.shorthand ? `${source.slice(start - offset, end - offset)}: ${newName}` : newName;
        source = source.slice(0, start - offset) + text + source.slice(end - offset);
    }
    return source;
}
