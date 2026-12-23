import type { GraphJson } from './graph-json.js';

export type SequenceEdge = { id: string; from: string; to: string };
export const maximumCycles = 256;

export function validCycles(cycles: unknown): cycles is number {
    return typeof cycles === 'number' && Number.isInteger(cycles) && cycles >= 1 && cycles <= maximumCycles;
}

/** Older graphs can have overlapping containers. Use the first membership in file order. */
export function stackMembership(graph: Pick<GraphJson, 'containers'>) {
    const membership = new Map<string, string>();
    for (const container of graph.containers ?? []) {
        for (const id of container.nodes) {
            if (!membership.has(id)) membership.set(id, container.id);
        }
    }
    return membership;
}

export function arrangementRoots(graph: GraphJson) {
    const membership = stackMembership(graph);
    return [...graph.nodes.filter(node => node.kind !== 'function' && !membership.has(node.id)), ...(graph.containers ?? [])];
}

export function sequenceProblem(edges: readonly SequenceEdge[], rootIds: ReadonlySet<string>) {
    const incoming = new Set<string>();
    const outgoing = new Map<string, string>();
    for (const { from, to } of edges) {
        if (!rootIds.has(from) || !rootIds.has(to)) return 'Connect loose parts or entire stacks.';
        if (from === to) return 'Choose two different steps.';
        if (outgoing.has(from) || incoming.has(to)) return 'Each step can have one incoming and one outgoing arrow.';
        outgoing.set(from, to);
        incoming.add(to);
    }
    const visited = new Set<string>();
    for (const start of outgoing.keys()) {
        if (incoming.has(start)) continue;
        for (let id: string | undefined = start; id && outgoing.has(id); id = outgoing.get(id)) visited.add(id);
    }
    if (visited.size !== outgoing.size) return 'Sequence arrows must form a chain without a loop.';
}

export function sequenceChains(edges: readonly SequenceEdge[]) {
    const outgoing = new Map(edges.map(edge => [edge.from, edge.to]));
    const incoming = new Set(outgoing.values());
    return [...outgoing.keys()].filter(id => !incoming.has(id)).map(start => {
        const chain = [start];
        while (outgoing.has(chain.at(-1)!)) chain.push(outgoing.get(chain.at(-1)!)!);
        return chain;
    });
}

export type SequenceStep = { id: string; cycles: number };

export function arrangementSequences(graph: GraphJson): SequenceStep[][] {
    const roots = new Map(arrangementRoots(graph).map(step => [step.id, step]));
    return sequenceChains(graph.sequenceEdges ?? []).map(chain =>
        chain.map(id => ({ id, cycles: roots.get(id)?.cycles ?? 1 })));
}

export function activeSequenceSteps(sequences: readonly SequenceStep[][], cycle: number): Set<string> {
    const active = new Set<string>();
    if (!Number.isFinite(cycle) || cycle < 0) return active;
    const completed = Math.floor(cycle);
    for (const sequence of sequences) {
        const length = sequence.reduce((sum, step) => sum + step.cycles, 0);
        let offset = completed % length;
        for (const step of sequence) {
            if (offset < step.cycles) {
                active.add(step.id);
                break;
            }
            offset -= step.cycles;
        }
    }
    return active;
}
