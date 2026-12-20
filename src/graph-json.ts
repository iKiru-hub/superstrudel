import { isPngFilename } from './media.js';
import { partDisplays } from './types.js';
import type { DefaultLookOrder, PartDisplay } from './types.js';

/** Versioned, renderer-independent graph file format. */
export type GraphJson = {
    format: 'threets';
    version: 1;
    nodes: {
        id: string;
        name: string;
        muted?: boolean;
        solo?: boolean;
        partDisplay?: PartDisplay;
        position: [number, number, number];
        notes: { title: string; content: string }[];
        faces: { head: string; content?: string; attributes: string[]; methods?: string[] }[];
        media: { filename?: string; head: string; attributes: string[]; methods: string[] }[];
        display: { look: 'base' | 'name' | 'note' | 'face' | 'media'; showName: boolean; activeNote: number;
                   activeMedia?: number; mediaOrder?: number[]; edgeOrder?: string[]; activeFace?: number; faceOrder?: number[]; noteOrder: number[]; defaultOrder?: DefaultLookOrder; color: string; visible: boolean };
    }[];
    edges: {
        id: string;
        head: { node: string; arrow: 'none' | 'arrow' };
        tail: { node: string; arrow: 'none' | 'arrow' };
        visible: boolean;
        color: string;
    }[];
    containers?: { id: string; name: string; nodes: string[]; tightness: number;
        display?: { look: 'base' | 'name'; defaultOrder: DefaultLookOrder } }[];
    selected: string[];
};

/** Validate the entire document before allocating rendering resources. */
export function parseGraphJson(json: string | unknown): GraphJson {
    const data = typeof json === 'string' ? JSON.parse(json) : json;
    function check(condition: unknown, path: string): asserts condition {
        if (!condition) throw new Error(`Invalid graph JSON: ${path}`);
    }
    const object = (v: any) => v !== null && typeof v === 'object' && !Array.isArray(v);
    const strings = (v: any) => Array.isArray(v) && v.every(x => typeof x === 'string');
    const color = (v: any) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
    check(object(data), 'expected an object');
    const d = data as any;
    check(d.format === 'threets' && d.version === 1, 'unsupported format or version');
    check(Array.isArray(d.nodes) && Array.isArray(d.edges), 'nodes and edges must be arrays');
    const nodeIds = new Set<string>();
    for (const n of d.nodes) {
        check(object(n) && typeof n.id === 'string' && n.id.length > 0 && !nodeIds.has(n.id), 'unique node id required');
        nodeIds.add(n.id);
        check(typeof n.name === 'string', `${n.id}.name`);
        check(Array.isArray(n.position) && n.position.length === 3 && n.position.every(Number.isFinite), `${n.id}.position`);
        check(Array.isArray(n.notes) && n.notes.every((v: any) => object(v) && typeof v.title === 'string' && typeof v.content === 'string'), `${n.id}.notes`);
        for (const key of ['media']) {
            check(Array.isArray(n[key]) && n[key].every((v: any) => object(v) && typeof v.head === 'string' && strings(v.attributes) && strings(v.methods)), `${n.id}.${key}`);
        }
        check(Array.isArray(n.faces) && n.faces.every((f: any) => object(f) && typeof f.head === 'string'
            && (f.content === undefined || typeof f.content === 'string') && strings(f.attributes)
            && (f.methods === undefined || strings(f.methods))), `${n.id}.faces`);
        check(n.media.every((m: any) => m.filename === undefined || isPngFilename(m.filename)), `${n.id}.media.filename`);
        const v = n.display;
        check(v.mediaOrder === undefined || (Array.isArray(v.mediaOrder) && v.mediaOrder.length === n.media.length
            && new Set(v.mediaOrder).size === n.media.length && v.mediaOrder.every((i: any) => Number.isInteger(i) && i >= 0 && i < n.media.length)), `${n.id}.mediaOrder`);
        check(v.look === 'media' ? Number.isInteger(v.activeMedia) && v.activeMedia >= 0 && v.activeMedia < n.media.length
            : v.activeMedia === undefined || v.activeMedia === -1, `${n.id}.activeMedia`);
        check(object(v) && ['base', 'name', 'note', 'face', 'media'].includes(v.look) && typeof v.showName === 'boolean' && typeof v.visible === 'boolean' && color(v.color), `${n.id}.display`);
        check(Array.isArray(v.noteOrder) && v.noteOrder.length === n.notes.length && new Set(v.noteOrder).size === n.notes.length && v.noteOrder.every((i: any) => Number.isInteger(i) && i >= 0 && i < n.notes.length), `${n.id}.noteOrder`);
        check(v.faceOrder === undefined || (Array.isArray(v.faceOrder) && v.faceOrder.length === n.faces.length
            && new Set(v.faceOrder).size === n.faces.length && v.faceOrder.every((i: any) => Number.isInteger(i) && i >= 0 && i < n.faces.length)), `${n.id}.faceOrder`);
        check(v.look === 'face' ? Number.isInteger(v.activeFace) && v.activeFace >= 0 && v.activeFace < n.faces.length
            : v.activeFace === undefined || v.activeFace === -1, `${n.id}.activeFace`);
        check(v.defaultOrder === undefined || (Array.isArray(v.defaultOrder) && v.defaultOrder.length === 2 && v.defaultOrder.includes(0) && v.defaultOrder.includes(1)), `${n.id}.defaultOrder`);
        check(v.look !== 'name' || v.showName === true, `${n.id}.showName`);
        check(Number.isInteger(v.activeNote) && (v.look !== 'note' ? v.activeNote === -1 : v.activeNote >= 0 && v.activeNote < n.notes.length), `${n.id}.activeNote`);
    }
    check(d.containers === undefined || Array.isArray(d.containers), 'containers must be an array');
    const containerIds = new Set<string>();
    for (const c of d.containers ?? []) {
        check(object(c) && typeof c.id === 'string' && c.id.length > 0 && !containerIds.has(c.id), 'unique container id required');
        containerIds.add(c.id);
        if (c.display !== undefined) {
            const v = c.display;
            check(object(v) && ['base', 'name'].includes(v.look) && Array.isArray(v.defaultOrder)
                && v.defaultOrder.length === 2 && v.defaultOrder.includes(0) && v.defaultOrder.includes(1), `${c.id}.display`);
        }
        check(typeof c.name === 'string' && Number.isFinite(c.tightness) && c.tightness >= 0, `${c.id}.properties`);
        check(strings(c.nodes) && new Set(c.nodes).size === c.nodes.length && c.nodes.every((id: string) => nodeIds.has(id)), `${c.id}.nodes`);
    }
    for (const node of d.nodes) {
        check(node.muted === undefined || typeof node.muted === 'boolean', `${node.id}.muted`);
        check(node.solo === undefined || typeof node.solo === 'boolean', `${node.id}.solo`);
        check(node.partDisplay === undefined || partDisplays.includes(node.partDisplay), `${node.id}.partDisplay`);
    }
    const edgeIds = new Set<string>();
    for (const e of d.edges) {
        check(object(e) && typeof e.id === 'string' && e.id.length > 0 && !edgeIds.has(e.id), 'unique edge id required');
        edgeIds.add(e.id);
        for (const key of ['head', 'tail']) {
            check(object(e[key]) && nodeIds.has(e[key].node) && ['none', 'arrow'].includes(e[key].arrow), `${e.id}.${key}`);
        }
        check(e.head.node !== e.tail.node, `${e.id}: self-edges are unsupported`);
        check(typeof e.visible === 'boolean' && color(e.color), `${e.id}.appearance`);
    }
    for (const n of d.nodes) {
        const order = n.display.edgeOrder;
        const adjacent = d.edges.filter((e: any) => e.head.node === n.id || e.tail.node === n.id);
        check(order === undefined || (strings(order) && order.length === adjacent.length && new Set(order).size === order.length
            && order.every((id: string) => adjacent.some((edge: any) => edge.id === id))), `${n.id}.edgeOrder`);
    }
    check(strings(d.selected) && new Set(d.selected).size === d.selected.length && d.selected.every((id: string) => nodeIds.has(id)), 'selected node ids');
    return structuredClone(d) as GraphJson;
}
