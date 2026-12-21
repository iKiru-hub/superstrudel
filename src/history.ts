import type { Graph } from './graphing.js';
import type { GraphJson } from './graph-json.js';

type Collection = 'nodes' | 'edges' | 'containers' | 'sequenceEdges' | 'visualObjects' | 'visualLinks';
type Element = NonNullable<GraphJson[Collection]>[number];
type Change = { collection: Collection; id: string; before?: Element; after?: Element; beforeIndex: number; afterIndex: number };
const collections: Collection[] = ['nodes', 'edges', 'containers', 'sequenceEdges', 'visualObjects', 'visualLinks'];

// Track document data; selection, looks and cycle queues are navigation state.
function content(element: Element) {
    if (!('display' in element)) return element;
    const { display, ...data } = element;
    return 'position' in element ? { ...data, color: (display as GraphJson['nodes'][number]['display']).color,
        visible: (display as GraphJson['nodes'][number]['display']).visible } : data;
}

/** In-memory reversible entity patches. One record() call commits one user action. */
export class GraphHistory {
    private previous: GraphJson;
    private past: Change[][] = [];
    private future: Change[][] = [];
    private graph: Graph;
    private limit: number;

    constructor(graph: Graph, limit = 50) {
        if (!Number.isInteger(limit) || limit < 1) throw new Error('History limit must be positive');
        this.graph = graph;
        this.limit = limit;
        this.previous = this.snapshot();
    }

    private snapshot(): GraphJson { return JSON.parse(this.graph.toJson()); }
    public get canUndo(): boolean { return this.past.length > 0; }
    public get canRedo(): boolean { return this.future.length > 0; }

    public clear() {
        this.previous = this.snapshot();
        this.past = []; this.future = [];
    }

    public record(): boolean {
        const next = this.snapshot();
        const changes: Change[] = [];
        for (const collection of collections) {
            const before = this.previous[collection] ?? [];
            const after = next[collection] ?? [];
            const old = new Map(before.map((value, index) => [value.id, { value, index }]));
            const fresh = new Map(after.map((value, index) => [value.id, { value, index }]));
            for (const id of new Set([...old.keys(), ...fresh.keys()])) {
                const a = old.get(id), b = fresh.get(id);
                if (JSON.stringify(a && content(a.value)) === JSON.stringify(b && content(b.value))) continue;
                changes.push({ collection, id, before: a?.value, after: b?.value,
                    beforeIndex: a?.index ?? -1, afterIndex: b?.index ?? -1 });
            }
        }
        this.previous = next;
        if (!changes.length) return false;
        this.past.push(changes);
        if (this.past.length > this.limit) this.past.shift();
        this.future = [];
        return true;
    }

    public undo(): boolean { return this.restore(this.past, this.future, 'before'); }
    public redo(): boolean { return this.restore(this.future, this.past, 'after'); }

    private restore(from: Change[][], to: Change[][], direction: 'before' | 'after'): boolean {
        const changes = from.at(-1);
        if (!changes) return false;
        const data = this.snapshot();
        for (const collection of collections) {
            const patches = changes.filter(change => change.collection === collection);
            const existing = new Map((data[collection] ?? []).map(value => [value.id, value]));
            const values: Element[] = (data[collection] ?? []).filter(value => !patches.some(change => change.id === value.id));
            for (const patch of patches.sort((a, b) => a[`${direction}Index`] - b[`${direction}Index`])) {
                const saved = patch[direction];
                if (!saved) continue;
                const value = structuredClone(saved);
                const current = existing.get(value.id);
                // Keep current navigation for surviving elements, but restore document appearance.
                if ('display' in value && current && 'display' in current) {
                    value.display = { ...value.display, ...current.display } as typeof value.display;
                    if ('position' in value && 'display' in saved && saved.display) {
                        const appearance = saved.display as GraphJson['nodes'][number]['display'];
                        value.display.color = appearance.color; value.display.visible = appearance.visible;
                    }
                }
                values.splice(patch[`${direction}Index`], 0, value);
            }
            Object.assign(data, { [collection]: values });
        }
        this.repairNavigation(data);
        this.graph.load(data); // Validates and builds before replacing the scene.
        from.pop(); to.push(changes);
        this.previous = this.snapshot();
        return true;
    }

    private repairNavigation(data: GraphJson) {
        data.selected = data.selected.filter(id => data.nodes.some(node => node.id === id));
        const order = (queue: number[] | undefined, count: number) => {
            const valid = [...new Set((queue ?? []).filter(index => index >= 0 && index < count))];
            return [...valid, ...Array.from({ length: count }, (_, i) => i).filter(i => !valid.includes(i))];
        };
        for (const node of data.nodes) {
            const display = node.display;
            display.noteOrder = order(display.noteOrder, node.notes.length);
            display.mediaOrder = order(display.mediaOrder, node.media.length);
            display.faceOrder = order(display.faceOrder, node.faces.length);
            const adjacent = data.edges.filter(edge => edge.head.node === node.id || edge.tail.node === node.id).map(edge => edge.id);
            display.edgeOrder = [...new Set([...(display.edgeOrder ?? []).filter(id => adjacent.includes(id)), ...adjacent])];
            if ((display.look === 'media' && (display.activeMedia === undefined || display.activeMedia < 0 || display.activeMedia >= node.media.length)) ||
                (display.look === 'note' && (display.activeNote < 0 || display.activeNote >= node.notes.length)) ||
                (display.look === 'face' && (display.activeFace === undefined || display.activeFace < 0 || display.activeFace >= node.faces.length))) {
                display.look = display.showName ? 'name' : 'base';
            }
            if (display.look !== 'media') display.activeMedia = -1;
            if (display.look !== 'note') display.activeNote = -1;
            if (display.look !== 'face') display.activeFace = -1;
        }
    }
}
