import { parseGraphJson } from './graph-json.js';
import type { GraphJson } from './graph-json.js';
import type { Environment } from './lib.js';

export type Project = { graph: GraphJson; bpm: number; setup: string; camera: Environment['cameraState'] };
const header = '// Superstrudel v1 ';
const partHead = (i: number) => `const __ss_part_${i} = () => (\n`;
const partEnd = '\n);\n';
export const minimumBpm = 30;
export const maximumBpm = 300;

export function buildComposition(project: Pick<Project, 'graph' | 'bpm' | 'setup'>, withEvents = false) {
    const nodes = project.graph.nodes.filter(node => node.notes.length);
    const hasSolo = nodes.some(node => node.solo);
    const prelude = `setcps(${project.bpm} / 240);\n`;
    const setupRange = { start: prelude.length, end: prelude.length + project.setup.length };
    let source = `${prelude}${project.setup}\n`;
    const ranges: { start: number; end: number; title: string; id: string }[] = [];
    const parts: string[] = [];
    nodes.forEach((node, i) => {
        const expression = node.notes[0].content;
        const enabled = !node.muted && (!hasSolo || node.solo);
        // Disabled drafts are preserved in project metadata. They need no parsing during playback.
        if (!enabled) return;
        const name = `__ss_part_${i}`;
        source += partHead(i);
        ranges.push({ start: source.length, end: source.length + expression.length, title: node.name, id: node.id });
        source += (expression.trim() ? expression : 'silence') + partEnd;
        parts.push(withEvents ? `__ss_tag(${name}, ${ranges.length - 1})` : `${name}()`);
    });
    source += parts.length ? `stack(\n  ${parts.join(',\n  ')}\n)\n` : 'silence\n';
    return { source, ranges, setupRange };
}

// A single plain text source file doubles as the project. Its comment stores exact
// offsets so source can contain any text, including incomplete JavaScript drafts.
export function serialize(project: Project) {
    const { source, ranges, setupRange } = buildComposition(project);
    const graph = structuredClone(project.graph);
    graph.selected = [];
    const offsets = ranges.filter(range => graph.nodes.find(node => node.id === range.id)?.notes[0].content.trim());
    for (const { id } of offsets) graph.nodes.find(node => node.id === id)!.notes[0].content = '';
    const setupStart = setupRange.start;
    const envelope = { graph, bpm: project.bpm, camera: project.camera, setupStart, setupLength: project.setup.length, offsets };
    return header + JSON.stringify(envelope).replace(/[\u2028\u2029]/g, c => c === '\u2028' ? '\\u2028' : '\\u2029') + '\n' + source;
}

export function parseProject(file: string): Project {
    if (!file.startsWith(header)) throw new Error('Choose a Superstrudel composition file.');
    const newline = file.indexOf('\n');
    const { graph: data, bpm, camera, setupStart, setupLength, offsets } = JSON.parse(file.slice(header.length, newline));
    const source = file.slice(newline + 1);
    const graph = parseGraphJson(data);
    const finite = (n: unknown) => typeof n === 'number' && Number.isFinite(n);
    const vector = (v: unknown) => Array.isArray(v) && v.length === 3 && v.every(finite);
    const pose = (v: typeof camera.flat) => v && vector(v.position) && vector(v.target) && finite(v.zoom) && v.zoom > 0;
    const bounded = (start: number, end: number) => Number.isInteger(start) && Number.isInteger(end) && start >= 0 && end >= start && end <= source.length;
    if (!finite(bpm) || bpm < minimumBpm || bpm > maximumBpm || !camera || !['2d', '3d'].includes(camera.view) ||
        !['xy', 'xz', 'yz'].includes(camera.plane) || !finite(camera.offset) || !pose(camera.flat) || !pose(camera.spatial) ||
        !bounded(setupStart, setupStart + setupLength) || !Array.isArray(offsets)) {
        throw new Error('The saved project metadata is invalid.');
    }
    for (const { id, start, end } of offsets) {
        const node = graph.nodes.find(candidate => candidate.id === id);
        if (!node?.notes[0] || node.notes[0].content || !bounded(start, end)) throw new Error('The saved part ranges are invalid.');
        node.notes[0].content = source.slice(start, end);
    }
    const project = { graph, bpm, camera, setup: source.slice(setupStart, setupStart + setupLength) };
    const canonical = serialize(project);
    if (canonical.slice(canonical.indexOf('\n') + 1) !== source) {
        throw new Error('This file was edited outside Superstrudel and its source ranges no longer match.');
    }
    return project;
}
