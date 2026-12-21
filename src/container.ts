import { palette } from './themes.js';
import * as THREE from 'three';
import * as C from './constants.js';
import type { GraphElement, SelectableElement, LookableElement, GraphElementState, GraphElementLook, ContainerStateQueue } from './types.js';
import type { WorkPlane } from './uxlib.js';

/** Axis-aligned bounds around member displays, padded in world units. */
export class Container implements SelectableElement, LookableElement {
    public id = THREE.MathUtils.generateUUID();
    public readonly body = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshBasicMaterial({ visible: false }));
    public location: number[] = [0, 0, 0];
    public index: number;
    public cycles = 1;
    public muted = false;
    public name: string;
    public nodeIndices: number[];
    public tightness: number;
    public readonly bounds = new THREE.Box3();
    private outline = new THREE.LineSegments(new THREE.BufferGeometry(),
        new THREE.LineBasicMaterial({ color: palette.muted }));
    private shape = '';
    private enabled = true;

    public toggle(visible = !this.enabled) {
        this.enabled = visible;
        this.body.visible = visible && !this.bounds.isEmpty();
    }
    public look: GraphElementLook = 'base';
    public stateQueue: ContainerStateQueue = { look: 'base', index: 0, defaults: [1, 0] };
    private elementState: GraphElementState = 'base';
    public get state(): GraphElementState { return this.elementState; }
    private label: THREE.Sprite | undefined;
    private renderedName = '';
    private labelWidth = 1;

    public pushState(state: GraphElementState): void {
        this.elementState = state;
        const color = state === 'grabbed' ? palette.danger : state === 'selected' ? palette.accent
            : state === 'hovered' ? palette.keyword : palette.muted;
        this.outline.material.color.set(color);
        this.label?.material.color.set(color);
    }

    public setLook(look: GraphElementLook): [THREE.Mesh, THREE.Mesh] {
        const index = look === 'name' ? 1 : this.stateQueue.defaults[0];
        this.ensureLabel();
        this.look = this.stateQueue.look = index === 1 ? 'name' : 'base';
        this.stateQueue.index = index;
        this.stateQueue.defaults = index === 1 ? [0, 1] : [1, 0];
        this.outline.visible = index === 0;
        if (this.label) this.label.visible = true;
        this.sizeLabel();
        return [this.body, this.body];
    }

    private ensureLabel() {
        if (this.label && this.renderedName === this.name) return;
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Cannot create container label');
        context.font = '48px system-ui, sans-serif';
        canvas.width = Math.ceil(context.measureText(this.name).width) + 24;
        canvas.height = 80;
        context.font = '48px system-ui, sans-serif';
        context.fillStyle = '#ffffff';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(this.name, canvas.width / 2, canvas.height / 2);
        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        this.disposeLabel();
        this.label = new THREE.Sprite(new THREE.SpriteMaterial({
            map: texture, depthWrite: false, color: this.outline.material.color,
        }));
        this.labelWidth = C.NODE_NAME_FONT_SIZE * canvas.width / canvas.height;
        this.renderedName = this.name;
        this.body.add(this.label);
    }

    private sizeLabel() {
        // Cancel the bounds mesh scale so text has a stable world-space size.
        this.label?.scale.set(this.labelWidth / this.body.scale.x,
            C.NODE_NAME_FONT_SIZE / this.body.scale.y, 1);
    }

    private disposeLabel() {
        if (!this.label) return;
        this.label.removeFromParent();
        this.label.material.map?.dispose();
        this.label.material.dispose();
        this.label = undefined;
    }

    constructor(index: number, nodeIndices: number[], name = 'Container',
                tightness = C.CONTAINER_TIGHTNESS) {
        if (!Number.isInteger(index) || index < 0) throw new Error('Invalid container index');
        this.index = index;
        this.name = name;
        this.nodeIndices = [...new Set(nodeIndices)];
        this.tightness = tightness;
        this.body.name = name;
        this.body.add(this.outline);
        this.body.visible = false;
    }

    /** Fit current member representations, including camera-facing labels/cards. */
    public update(nodes: readonly GraphElement[], view: '2d' | '3d' = '3d', plane: WorkPlane = 'xz', camera?: THREE.Camera) {
        if (!Number.isFinite(this.tightness) || this.tightness < 0) {
            throw new Error('Container tightness must be finite and nonnegative');
        }
        const bounds = new THREE.Box3();
        const memberBounds = new THREE.Box3();
        for (const index of this.nodeIndices) {
            if (!Number.isInteger(index) || index < 0 || !nodes[index]) {
                throw new Error('Container members must reference existing nodes');
            }
            const position = nodes[index].body.position;
            if (!position.toArray().every(Number.isFinite)) throw new Error('Invalid member position');
            const node = nodes[index];
            if (node.getBounds) bounds.union(node.getBounds(memberBounds, camera));
            else bounds.union(memberBounds.setFromObject(node.body));
        }
        this.bounds.copy(bounds);
        this.body.visible = this.enabled && !bounds.isEmpty();
        if (bounds.isEmpty()) return;
        this.bounds.expandByScalar(this.tightness);
        this.bounds.getCenter(this.body.position);
        this.location = this.body.position.toArray();
        const size = this.bounds.getSize(new THREE.Vector3());
        const shape = view === '3d' ? '3d' : plane;
        if (shape !== this.shape) {
            const geometry = view === '3d' ? new THREE.BoxGeometry(1, 1, 1) : new THREE.PlaneGeometry(1, 1);
            if (view === '2d' && plane === 'xz') geometry.rotateX(Math.PI / 2);
            if (view === '2d' && plane === 'yz') geometry.rotateY(Math.PI / 2);
            this.outline.geometry.dispose();
            this.outline.geometry = new THREE.EdgesGeometry(geometry);
            geometry.dispose();
            this.shape = shape;
        }
        // A zero extent must not collapse text or cause division by zero.
        this.body.scale.set(Math.max(size.x, 1e-6), Math.max(size.y, 1e-6), Math.max(size.z, 1e-6));
        this.ensureLabel();
        this.sizeLabel();
        const opacity = this.muted ? .42 : 1;
        this.outline.material.transparent = this.muted;
        this.outline.material.opacity = this.label!.material.opacity = opacity;
        // Place the title beyond the box's highest extent in camera-up direction.
        const up = camera ? new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1).normalize()
            : plane === 'xz' && view === '2d' ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, 0);
        const top = (Math.abs(up.x) * size.x + Math.abs(up.y) * size.y + Math.abs(up.z) * size.z) / 2;
        this.label!.position.copy(up).multiplyScalar(top + C.NODE_NAME_FONT_SIZE)
            .divide(this.body.scale);
        this.body.name = this.name;
    }

    public dispose() {
        this.disposeLabel();
        this.body.removeFromParent();
        this.body.geometry.dispose();
        this.body.material.dispose();
        this.outline.geometry.dispose();
        this.outline.material.dispose();
    }
}
