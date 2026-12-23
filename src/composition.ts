import { functionName } from './function-nodes.js';
import { arrangementRoots, arrangementSequences, stackMembership } from './arrangement.js';
import { parseGraphJson } from './graph-json.js';
import { hasSoloParts, partIsAudible } from './part-mix.js';
import type { GraphJson } from './graph-json.js';
import type { Environment } from './lib.js';

export type Project = { graph: GraphJson; bpm: number; setup: string; camera: Environment['cameraState'] };
const header = '// Superstrudel v1 ';
const partHead = (i: number) => `const __ss_part_${i} = () => (\n`;
const partEnd = '\n);\n';
export const minimumBpm = 30;
export const maximumBpm = 300;

export function buildComposition(project: Pick<Project, 'graph' | 'bpm' | 'setup'>, withEvents = false, legacyFlat = false) {
    const nodes = project.graph.nodes.filter(node => node.kind !== 'function' && node.notes.length);
    const membership = stackMembership(project.graph);
    const mutedStacks = new Set(project.graph.containers?.filter(container => container.muted).map(container => container.id));
    const stackIsAudible = (id: string) => legacyFlat || !mutedStacks.has(membership.get(id) ?? '');
    const hasSolo = hasSoloParts(nodes.filter(node => stackIsAudible(node.id)));
    const prelude = `setcps(${project.bpm} / 240);\n`;
    const setupRange = { start: prelude.length, end: prelude.length + project.setup.length };
    let source = `${prelude}${project.setup}\n`;
    const ranges: { start: number; end: number; title: string; id: string }[] = [];
    const functionRanges: typeof ranges = [];
    for (const node of project.graph.nodes) {
        if (node.kind !== 'function') continue;
        const code = node.notes[0]?.content ?? '';
        const name = withEvents ? functionName(code) : undefined;
        if (name) source += `const ${name} = __ss_function(${functionRanges.length}, () => {\n`;
        functionRanges.push({ start: source.length, end: source.length + code.length, title: node.name, id: node.id });
        source += code + '\n';
        if (name) source += `return ${name};\n});\n`;
    }
    const expressions = new Map<string, string>();
    nodes.forEach((node, i) => {
        const expression = node.notes[0].content;
        // Disabled drafts are preserved in project metadata. They need no parsing during playback.
        if (!stackIsAudible(node.id) || !partIsAudible(node, hasSolo)) return;
        const name = `__ss_part_${i}`;
        source += partHead(i);
        ranges.push({ start: source.length, end: source.length + expression.length, title: node.name, id: node.id });
        source += (expression.trim() ? expression : 'silence') + partEnd;
        expressions.set(node.id, withEvents ? `__ss_tag(${name}, ${ranges.length - 1})` : `${name}()`);
    });
    const parts = legacyFlat ? [...expressions.values()] : [];
    if (!legacyFlat) {
        for (const container of project.graph.containers ?? []) {
            const members = container.nodes.flatMap(id => {
                const expression = expressions.get(id);
                return membership.get(id) === container.id && expression ? [expression] : [];
            });
            if (members.length) expressions.set(container.id, `stack(${members.join(', ')})`);
        }
        const roots = arrangementRoots(project.graph);
        const chains = arrangementSequences(project.graph);
        const chained = new Set(chains.flatMap(chain => chain.map(step => step.id)));
        const start = new Map(chains.map(chain => [chain[0].id, chain]));
        for (const root of roots) {
            const chain = start.get(root.id);
            if (chain) {
                const steps = chain.map(({ id, cycles }) => ({ cycles, expression: expressions.get(id) ?? 'silence' }));
                parts.push(steps.every(step => step.cycles === 1)
                    ? `cat(${steps.map(step => step.expression).join(', ')})`
                    : `arrange(${steps.map(step => `[${step.cycles}, ${step.expression}]`).join(', ')})`);
            } else if (!chained.has(root.id)) {
                const expression = expressions.get(root.id);
                if (expression) parts.push(expression);
            }
        }
    }
    source += parts.length ? `stack(\n  ${parts.join(',\n  ')}\n)\n` : 'silence\n';
    return { source, ranges, functionRanges, setupRange };
}

// A single plain text source file doubles as the project. Its comment stores exact
// offsets so source can contain any text, including incomplete JavaScript drafts.
export function serialize(project: Project) {
    const { source, ranges, functionRanges, setupRange } = buildComposition(project);
    const graph = structuredClone(project.graph);
    graph.selected = [];
    const offsets = [...functionRanges, ...ranges].filter(range => graph.nodes.find(node => node.id === range.id)?.notes[0].content.trim());
    for (const { id } of offsets) graph.nodes.find(node => node.id === id)!.notes[0].content = '';
    const setupStart = setupRange.start;
    const envelope = { graph, bpm: project.bpm, camera: project.camera, setupStart, setupLength: project.setup.length, offsets };
    return header + JSON.stringify(envelope).replace(/[\u2028\u2029]/g, c => c === '\u2028' ? '\\u2028' : '\\u2029') + '\n' + source;
}

function verifyProjectSettings(bpm: number, camera: Project['camera']) {
    const finite = (n: unknown) => typeof n === 'number' && Number.isFinite(n);
    const vector = (v: unknown) => Array.isArray(v) && v.length === 3 && v.every(finite);
    const pose = (v: typeof camera.flat) => v && vector(v.position) && vector(v.target) && finite(v.zoom) && v.zoom > 0;
    if (!finite(bpm) || bpm < minimumBpm || bpm > maximumBpm || !camera || !['2d', '3d'].includes(camera.view) ||
        !['xy', 'xz', 'yz'].includes(camera.plane) || !finite(camera.offset) || !pose(camera.flat) || !pose(camera.spatial)) {
        throw new Error('The saved project metadata is invalid.');
    }
}

export function parseProjectJson(file: string): Project {
    const { graph, bpm, camera, setup } = JSON.parse(file);
    verifyProjectSettings(bpm, camera);
    if (typeof setup !== 'string') throw new Error('The saved setup is invalid.');
    return { graph: parseGraphJson(graph), bpm, camera, setup };
}

export function parseProject(file: string): Project {
    if (!file.startsWith(header)) throw new Error('Choose a Superstrudel composition file.');
    const newline = file.indexOf('\n');
    const { graph: data, bpm, camera, setupStart, setupLength, offsets } = JSON.parse(file.slice(header.length, newline));
    const source = file.slice(newline + 1);
    const graph = parseGraphJson(data);
    verifyProjectSettings(bpm, camera);
    const bounded = (start: number, end: number) => Number.isInteger(start) && Number.isInteger(end) && start >= 0 && end >= start && end <= source.length;
    if (!bounded(setupStart, setupStart + setupLength) || !Array.isArray(offsets)) {
        throw new Error('The saved project metadata is invalid.');
    }
    for (const { id, start, end } of offsets) {
        const node = graph.nodes.find(candidate => candidate.id === id);
        if (!node?.notes[0] || node.notes[0].content || !bounded(start, end)) throw new Error('The saved part ranges are invalid.');
        node.notes[0].content = source.slice(start, end);
    }
    const project = { graph, bpm, camera, setup: source.slice(setupStart, setupStart + setupLength) };
    const legacy = graph.sequenceEdges === undefined
        && graph.nodes.every(node => node.cycles === undefined)
        && (graph.containers ?? []).every(container => container.cycles === undefined && container.muted === undefined);
    if (buildComposition(project).source !== source && (!legacy || buildComposition(project, false, true).source !== source)) {
        throw new Error('This file was edited outside Superstrudel and its source ranges no longer match.');
    }
    return project;
}
