import * as THREE from 'three';
import * as C from './constants.js';
import type { Node } from './graphing.js';
import type { WorkPlane } from './uxlib.js';

type Choice = { position: [number, number, number]; node?: Node };

/** Plane quadrants / space octants. Helpers and navigation are temporary scene state. */
export class QuadrantNavigator {
    public readonly body = new THREE.LineSegments(new THREE.BufferGeometry(),
        new THREE.LineBasicMaterial({ color: 0x8595a5, transparent: true, opacity: 0.7, depthTest: false }));
    private nodes: Node[] = [];
    private origin = new THREE.Vector3();
    private right = new THREE.Vector3(1, 0, 0);
    private up = new THREE.Vector3(0, 1, 0);
    private depth = new THREE.Vector3(0, 0, 1);
    private side: -1 | 1 | undefined;
    private view: '2d' | '3d' = '2d';
    private hints = new Map<string, THREE.Sprite>();

    public get prompt(): string {
        return this.view === '3d' && this.side === undefined ? 'o/b then h/l/j/k; q cancel'
            : 'h/l/j/k; q cancel';
    }

    constructor() { this.body.visible = false; this.body.renderOrder = 2; }

    public start(nodes: Node[], position: number[], view: '2d' | '3d', plane: WorkPlane, camera: THREE.Camera): Choice | undefined {
        this.view = view;
        this.origin.fromArray(position);
        this.side = undefined;
        if (view === '3d') {
            // Screen quadrants must follow the view, not an edge-on working plane.
            camera.updateWorldMatrix(true, false);
            this.right.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
            this.up.setFromMatrixColumn(camera.matrixWorld, 1).normalize();
            this.depth.setFromMatrixColumn(camera.matrixWorld, 2).normalize();
        } else {
            this.right.set(...(plane === 'yz' ? [0, 0, 1] : [1, 0, 0]) as [number, number, number]);
            this.up.set(...(plane === 'xz' ? [0, 0, -1] : [0, 1, 0]) as [number, number, number]);
            this.depth.set(...(plane === 'xy' ? [0, 0, 1] : plane === 'xz' ? [0, 1, 0] : [1, 0, 0]) as [number, number, number]);
        }
        this.nodes = nodes.filter(node => view === '3d' ||
            Math.abs(node.body.position.clone().sub(this.origin).dot(this.depth)) < 0.1);
        this.ensureHints();
        this.body.visible = true;
        this.draw();
        return undefined; // Even one candidate waits for an explicit octant/quadrant choice.
    }

    public choose(key: string): Choice | undefined {
        if (this.view === '3d' && (key === 'o' || key === 'b')) {
            const side = key === 'o' ? -1 : 1;
            if (!this.nodes.some(node => (node.body.position.clone().sub(this.origin).dot(this.depth) >= 0 ? 1 : -1) === side)) return;
            this.side = side;
            this.draw();
            return;
        }
        if (this.view === '3d' && this.side === undefined) return;
        const signs: Record<string, [number, number]> = { h: [-1, 1], l: [1, 1], j: [-1, -1], k: [1, -1] };
        const sign = signs[key];
        if (!sign) return;
        const chosen = this.nodes.filter(node => {
            const relative = node.body.position.clone().sub(this.origin);
            return (this.view === '2d' || (relative.dot(this.depth) >= 0 ? 1 : -1) === this.side) &&
                (relative.dot(this.right) >= 0 ? 1 : -1) === sign[0] &&
                (relative.dot(this.up) >= 0 ? 1 : -1) === sign[1];
        });
        if (!chosen.length) return; // An empty choice does not move or consume the region.
        this.nodes = chosen;
        this.side = undefined;
        if (chosen.length === 1) return this.result(chosen[0]);
        // Midpoints in the split basis guarantee a nondegenerate next division.
        this.origin.set(0, 0, 0);
        for (const axis of [this.right, this.up, this.depth]) {
            const values = chosen.map(node => node.body.position.dot(axis));
            this.origin.addScaledVector(axis, (Math.min(...values) + Math.max(...values)) / 2);
        }
        const spread = (axis: THREE.Vector3) => {
            const values = chosen.map(node => node.body.position.dot(axis));
            return Math.max(...values) - Math.min(...values);
        };
        if (spread(this.right) < 1e-8 && spread(this.up) < 1e-8 &&
            (this.view === '2d' || spread(this.depth) < 1e-8)) return this.result(chosen[0]);
        this.draw();
        return this.result();
    }

    private ensureHints() {
        if (this.hints.size) return;
        for (const [key, text] of [['h', 'h'], ['l', 'l'], ['j', 'j'], ['k', 'k'], ['o', 'o ⊗ away'], ['b', 'b ⊙ toward']]) {
            const canvas = document.createElement('canvas');
            const context = canvas.getContext('2d');
            if (!context) throw new Error('Cannot create quadrant hint');
            context.font = '24px system-ui, sans-serif';
            canvas.width = Math.ceil(context.measureText(text).width) + 12;
            canvas.height = 40;
            context.font = '24px system-ui, sans-serif';
            context.fillStyle = 'rgba(255,255,255,0.85)';
            context.fillRect(0, 0, canvas.width, canvas.height);
            context.fillStyle = '#3c4b59';
            context.textAlign = 'center'; context.textBaseline = 'middle';
            context.fillText(text, canvas.width / 2, canvas.height / 2);
            const texture = new THREE.CanvasTexture(canvas);
            texture.colorSpace = THREE.SRGBColorSpace;
            const hint = new THREE.Sprite(new THREE.SpriteMaterial({
                map: texture, transparent: true, depthTest: false, depthWrite: false,
            }));
            hint.name = `Quadrant ${key}`; hint.renderOrder = 3;
            this.hints.set(key, hint); this.body.add(hint);
        }
    }

    /** Keep cue spacing/readability stable while the camera follows the cursor. */
    public updateHints(camera: THREE.Camera, viewportHeight: number) {
        if (!this.body.visible) return;
        camera.updateWorldMatrix(true, false);
        let pixel = 1;
        if (camera instanceof THREE.PerspectiveCamera) {
            const distance = -this.origin.clone().applyMatrix4(camera.matrixWorldInverse).z;
            pixel = 2 * Math.max(camera.near, distance) * Math.tan(THREE.MathUtils.degToRad(camera.getEffectiveFOV() / 2)) / Math.max(1, viewportHeight);
        } else if (camera instanceof THREE.OrthographicCamera) {
            pixel = (camera.top - camera.bottom) / camera.zoom / Math.max(1, viewportHeight);
        }
        const offsets: Record<string, [number, number, number]> = {
            h: [-40, 30, 0], l: [40, 30, 0], j: [-40, -30, 0], k: [40, -30, 0],
            o: [0, -64, -12], b: [0, 64, 12],
        };
        for (const [key, hint] of this.hints) {
            const [x, y, z] = offsets[key];
            hint.visible = this.view === '3d' || key !== 'o' && key !== 'b';
            hint.position.copy(this.origin).addScaledVector(this.right, x * pixel)
                .addScaledVector(this.up, y * pixel).addScaledVector(this.depth, z * pixel);
            const canvas = hint.material.map!.image as HTMLCanvasElement;
            hint.scale.set(24 * pixel * canvas.width / canvas.height, 24 * pixel, 1);
            const selected = key === 'b' && this.side === 1 || key === 'o' && this.side === -1;
            hint.material.color.set(selected ? 0x458b78 : 0xffffff);
            hint.material.opacity = this.view === '3d' && this.side === undefined && ['h', 'l', 'j', 'k'].includes(key) ? 0.5 : 1;
        }
    }

    private result(node?: Node): Choice {
        return { position: (node ? node.body.position : this.origin).toArray() as [number, number, number], node };
    }

    private draw() {
        const extent = Math.max(C.GRID_SPACING * 2, ...this.nodes.map(node => {
            const delta = node.body.position.clone().sub(this.origin);
            return Math.max(Math.abs(delta.dot(this.right)), Math.abs(delta.dot(this.up)), this.view === '3d' ? Math.abs(delta.dot(this.depth)) : 0) + C.GRID_SPACING;
        }));
        this.body.material.color.set(this.side === undefined ? 0x8595a5 : this.side === 1 ? 0x458b78 : 0xa47a49);
        const axes = this.view === '3d' ? [this.right, this.up, this.depth] : [this.right, this.up];
        const points = axes.flatMap(axis => [
            this.origin.clone().addScaledVector(axis, -extent), this.origin.clone().addScaledVector(axis, extent),
        ]);
        if (this.body.geometry.getAttribute('position')?.count !== points.length) {
            this.body.geometry.dispose();
            this.body.geometry = new THREE.BufferGeometry();
        }
        this.body.geometry.setFromPoints(points);
        this.body.geometry.computeBoundingSphere();
    }

    public close() { this.nodes = []; this.side = undefined; this.body.visible = false; }
    public dispose() {
        this.close(); this.body.removeFromParent(); this.body.geometry.dispose(); this.body.material.dispose();
        for (const hint of this.hints.values()) { hint.material.map?.dispose(); hint.material.dispose(); hint.removeFromParent(); }
        this.hints.clear();
    }
}
