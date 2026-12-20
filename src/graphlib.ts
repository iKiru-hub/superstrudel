import * as THREE from 'three';
import * as C from './constants.js';
import type { ArrowType, EdgePoint, EdgeState } from './types.js';
import { appearance, palette, partTint } from './themes.js';

// Endpoint data describes the relationship. The body only visualizes it.
export class Edge {
    public id = THREE.MathUtils.generateUUID();
    public get color(): string { return '#' + this.material.color.getHexString(); }
    public get savedColor(): string { return '#' + this.baseColor.getHexString(); }
    private baseColor = new THREE.Color(C.EDGE_COLOR);
    private edgeState: EdgeState = 'base';
    public get state(): EdgeState { return this.edgeState; }
    public index: number;
    public readonly head: EdgePoint;
    public readonly tail: EdgePoint;
    public readonly body = new THREE.Group();

    private visual = new THREE.Group();
    private material = new THREE.MeshBasicMaterial({ color: C.EDGE_COLOR });
    private shaftGeometry = new THREE.CylinderGeometry(1, 1, 1, 8);
    private arrowGeometry = new THREE.ConeGeometry(1, 1, 16);
    private shaft = new THREE.Mesh(this.shaftGeometry, this.material);
    private headArrow = new THREE.Mesh(this.arrowGeometry, this.material);
    private tailArrow = new THREE.Mesh(this.arrowGeometry, this.material);
    private direction = new THREE.Vector3();
    private up = new THREE.Vector3(0, 1, 0);

    constructor(index: number, head: EdgePoint, tail: EdgePoint) {
        if (![index, head.index, tail.index].every(value => Number.isInteger(value) && value >= 0)) {
            throw new Error('Edge and node indices must be nonnegative integers');
        }
        if (head.index === tail.index) throw new Error('Self-edges need loop geometry');
        this.index = index;
        this.head = { ...head };
        this.tail = { ...tail };
        this.body.name = `Edge ${index}: ${tail.index} -> ${head.index}`;
        this.tailArrow.rotation.z = Math.PI;
        this.visual.add(this.shaft, this.headArrow, this.tailArrow);
        this.visual.visible = false; // Wait until endpoint positions are resolved.
        this.body.add(this.visual);
        this.pushState('base');
    }

    public update(tailPosition: THREE.Vector3, headPosition: THREE.Vector3,
                  tailRadius = 0, headRadius = 0) {
        if (![...tailPosition.toArray(), ...headPosition.toArray(), tailRadius, headRadius]
            .every(Number.isFinite) || tailRadius < 0 || headRadius < 0) {
            throw new Error('Edge positions must be finite and radii nonnegative');
        }
        this.direction.subVectors(headPosition, tailPosition);
        const distance = this.direction.length();
        const length = distance - tailRadius - headRadius;
        this.visual.visible = length > 1e-6;
        if (!this.visual.visible) return; // Coincident/overlapping nodes have no shaft.
        this.direction.divideScalar(distance);
        this.body.position.copy(tailPosition).addScaledVector(this.direction, tailRadius);
        this.body.quaternion.setFromUnitVectors(this.up, this.direction);

        this.shaft.position.set(0, length / 2, 0);
        this.shaft.scale.set(C.EDGE_RADIUS, length, C.EDGE_RADIUS);
        // Short edges keep their arrowheads from overlapping.
        const arrowCount = Number(this.head.arrow === 'arrow') + Number(this.tail.arrow === 'arrow');
        const arrowLength = Math.min(C.EDGE_ARROW_LENGTH, length / Math.max(1, arrowCount));
        const arrowRadius = C.EDGE_ARROW_RADIUS * arrowLength / C.EDGE_ARROW_LENGTH;
        this.headArrow.visible = this.head.arrow === 'arrow';
        this.tailArrow.visible = this.tail.arrow === 'arrow';
        this.headArrow.position.set(0, length - arrowLength / 2, 0);
        this.tailArrow.position.set(0, arrowLength / 2, 0);
        this.headArrow.scale.set(arrowRadius, arrowLength, arrowRadius);
        this.tailArrow.scale.copy(this.headArrow.scale);
    }

    public setArrow(endpoint: 'head' | 'tail', arrow: ArrowType) {
        this[endpoint].arrow = arrow;
        if (endpoint === 'head') this.headArrow.visible = arrow === 'arrow';
        else this.tailArrow.visible = arrow === 'arrow';
    }

    public toggle(visible = !this.body.visible) {
        this.body.visible = visible;
    }

    public changeColor(color: THREE.ColorRepresentation) {
        this.baseColor.set(color);
        this.pushState(this.state);
    }

    public pushState(state: EdgeState) {
        this.edgeState = state;
        const selectedColor = appearance.theme === 'studio' && appearance.mode === 'light' ? C.EDGE_SELECT_COLOR : palette.keyword;
        this.material.color.set(state === 'selected' ? selectedColor : partTint(this.savedColor));
    }

    public dispose() {
        this.body.removeFromParent();
        this.shaftGeometry.dispose();
        this.arrowGeometry.dispose(); // Shared by the two arrowheads.
        this.material.dispose();
    }
}
