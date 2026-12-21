import { parse } from 'acorn';
import type { CallExpression, Node } from 'acorn';

export const visualModes = ['punchcard', 'pianoroll', 'waveform', 'spectrum'] as const;
export type VisualMode = typeof visualModes[number];
export const visualNames: Record<VisualMode, string> = { punchcard: 'Punchcard', pianoroll: 'Piano roll', waveform: 'Waveform', spectrum: 'Spectrum' };

export function visualDirectives(source: string) {
    const global = new Set<VisualMode>();
    const calls: { start: number; end: number; mode: VisualMode; inline: boolean }[] = [];
    if (!/\b_?(punchcard|pianoroll|waveform|spectrum)\b/.test(source)) return { source, global, inline: undefined };
    function visit(node: Node) {
        if (node.type === 'CallExpression') {
            const call = node as CallExpression;
            const { callee } = call;
            if (callee.type === 'MemberExpression' && !callee.computed && !call.optional && !callee.optional && callee.property.type === 'Identifier') {
                const name = callee.property.name;
                const mode = visualModes.find(mode => name === mode || name === `_${mode}`);
                if (mode) calls.push({ start: callee.object.end - 1, end: call.end - 1, mode, inline: name.startsWith('_') });
            }
        }
        for (const value of Object.values(node)) {
            for (const child of Array.isArray(value) ? value : [value]) {
                if (child && typeof child === 'object' && typeof child.type === 'string') visit(child);
            }
        }
    }
    try { visit(parse(`(${source}\n)`, { ecmaVersion: 2022, allowAwaitOutsideFunction: true, preserveParens: true })); }
    catch { return { source, global, inline: undefined }; } // Let Strudel report syntax errors in unfinished edits.
    let inline: VisualMode | undefined;
    let stripped = source;
    for (const call of calls.sort((a, b) => a.start - b.start)) {
        if (call.inline) inline = call.mode;
        else global.add(call.mode);
        // Keep UTF-16 offsets and line breaks intact for Strudel's source highlights.
        stripped = stripped.slice(0, call.start) + stripped.slice(call.start, call.end).replace(/[^\r\n\u2028\u2029]/g, ' ') + stripped.slice(call.end);
    }
    return { source: stripped, global, inline };
}
