import type * as THREE from 'three';

export type Uxstate = 'base' | 'node-visual' | 'graph-visual'| 'container' | 'container-visual' | 'quadrant' | 'visual-object';

// --- graph

export type NodeElementType = 'node' | 'container';

export type GraphState = {
    selected: number[],
}

export type GraphElement = {
    id: string,
    readonly body: THREE.Mesh,
    location: number[],
    index: number,
    name: string,
    getBounds?(target: THREE.Box3, camera?: THREE.Camera): THREE.Box3
}

export type GraphElementLook = 'base' | 'name';

export type GraphElementState = 'base' | 'selected' | 'hovered' | 'grabbed';

export type DefaultLookOrder = [0, 1] | [1, 0];

export type GraphElementStateQueue = {
    index: number,
    defaults: DefaultLookOrder,
}

export type GraphQueryRes = {
    kind: NodeElementType,
    index: number
}


// --- container


// --- node

export const partDisplays = ['code', 'punchcard', 'pianoroll', 'waveform', 'spectrum'] as const;
export type PartDisplay = typeof partDisplays[number];

export type NodeLook = GraphElementLook | 'face' | 'note' | 'media';

export type NodeStateQueue = GraphElementStateQueue & {
    look: NodeLook,
    faces: number[],
    notes: number[],
    media: number[],
    edges: number[],
}


// --- edges

export type EdgeState = 'base' | 'selected';

export type ArrowType = 'none' | 'arrow';

// index identifies a graph node; arrow controls the marker at this endpoint.
export type EdgePoint = { index: number; arrow: ArrowType };

// Capabilities are opt-in; a basic GraphElement need not be interactive.
export type SelectableElement = GraphElement & {
    readonly state: GraphElementState;
    pushState(state: GraphElementState): void;
};

export type LookableElement<L extends string = GraphElementLook> = GraphElement & {
    look: L;
    stateQueue: GraphElementStateQueue & { look: L };
    setLook(look: L): [THREE.Mesh | undefined, THREE.Mesh | undefined];
};

export type ContainerStateQueue = GraphElementStateQueue & {
    look: GraphElementLook;
};
