import * as THREE from 'three';
import * as C from './constants.js';
import * as utils from './utils.js';
import * as T from './types.js';


// ---------------------------------------------------------------

export type WorkPlane = 'xy' | 'xz' | 'yz';
export type GridStyle = 'lines' | 'points';
export type GridScale = 'fit' | 'large';

const DIRECTIONS: Record<string, [number, number, number]> = {
    left: [-1, 0, 0], right: [1, 0, 0], down: [0, -1, 0], up: [0, 1, 0],
    upleft: [-1, 1, 0], upright: [1, 1, 0],
    downleft: [-1, -1, 0], downright: [1, -1, 0],
    forward: [0, 0, 1], backward: [0, 0, -1]
};

const MOVEKEYS: Record<string, string> = {
    h: 'left', l: 'right', j: 'down', k: 'up',
    u: 'upleft', i: 'upright', n: 'downleft', m: 'downright',
    b: 'backward', o: 'forward'
};

const ROTATEKEYS: Record<string, string> = {
    H: 'xcounter', L: 'xclock', J: 'ycounter', K: 'yclock',
    B: 'zcounter', O: 'zclock'
};

const TOGGLEKEYS: Record<string, string> = {
    tg: 'grid', td: 'dim', ts: 'style',
    tl: 'grid-scale', tn: 'name', tc: 'containers'
};

const UXKEYS: Record<string, string> = {
    aa: 'add', v: 'visual', c: 'container', g: 'grab', x: 'quadrant',
    '-': 'zoomout', '+': 'zoomin', qq: 'mouse',
    // 'Ctrl+s': 'save', 'Ctrl+Shift+s': 'load',
    ':w': 'save', ':l': 'load',
    yy: 'yank-node', pp: 'paste-node',
};

function ctrlCommand(key: string, ctrl: boolean, meta: boolean, alt: boolean,
                     shift: boolean): string | undefined {
    if (!ctrl || meta || alt) return;
    return UXKEYS[`Ctrl+${shift ? 'Shift+' : ''}${key.toLowerCase()}`];
}

function historyCommand(key: string, ctrl: boolean, meta: boolean, alt: boolean,
                        shift: boolean): string | undefined {
    if ((!ctrl && !meta) || (ctrl && meta) || alt) return;
    if (key.toLowerCase() === 'z') return shift ? 'redo' : 'undo';
    if (ctrl && !shift && key.toLowerCase() === 'y') return 'redo';
}

// Reserved for container-mode command handling.
export const CONTAINERKEYS: Record<string, string> = {
    c: 'cycle-base', q: 'quit',
};

const VISUALKEYS: Record<string, string> = {
    af: 'add-face', an: 'add-note', am: 'add-media',
    ac: 'add-container',
    cf: 'cycle-face', cn: 'cycle-note', cm: 'cycle-media',
    cc: 'cycle-base', ce: 'cycle-edge',
    i: 'edit', q: 'quit',
    dd: 'delete-node', dn: 'delete-note', df: 'delete-face',
    dm: 'delete-media', de: 'delete-edge',
    ee: 'add-edge',
};


// ---------------------------------------------------------------

// Only the unconsumed history suffix may form an edge command.
function checkEdge(strokes: Keystroke[], state: T.Uxstate, pairSelected: boolean): Command {
    const prefix = strokes.at(-2);
    const digit = strokes.at(-1);
    if (state === 'graph-visual' && pairSelected && prefix?.key === 'e' &&
        digit && /^[0-3]$/.test(digit.key) &&
        [prefix, digit].every(stroke => !stroke.ctrl && !stroke.alt && !stroke.meta && !stroke.shift && !stroke.repeat)) {
        return { on: true, arg1: 'visual', arg2: 'add-edge', arg3: digit.key };
    }
    return { on: false, arg1: '', arg2: '' };
}

// check if in the last keystrokes there is a movement command
// - simple step hjkluinm
// - number-step NN + hjkluinm
function checkMove(strokes: Keystroke[]): Command {
    const len = strokes.length;
    // move key
    if (MOVEKEYS[strokes[len-1].key]) {
        // first digit
        if (len > 1 && !strokes[len-2].ctrl &&
            !strokes[len-2].alt && !strokes[len-2].meta &&
            !isNaN(Number(strokes[len-2].key)) && Number(strokes[len-2].key) !== 0) {

            // second digit
            if (len > 2 && !strokes[len-3].ctrl &&
            !strokes[len-3].alt && !strokes[len-3].meta &&
            !isNaN(Number(strokes[len-3].key)) && Number(strokes[len-3].key) !== 0) {
                return {on: true, arg1: 'move2d',
                        arg2: MOVEKEYS[strokes[len-1].key],
                        arg3: strokes[len-2].key+strokes[len-3].key};
            } else {
                return {on: true, arg1: 'move2d',
                        arg2: MOVEKEYS[strokes[len-1].key],
                        arg3: strokes[len-2].key};
            }
        } else {
            return {on: true, arg1: 'move2d',
                    arg2: MOVEKEYS[strokes[len-1].key]};
        }
    }
    return {on: false, arg1: '', arg2: ''};
}


// ---------------------------------------------------------------

// One world coordinate system. The 2D grid is a movable slice of it.
export class GridHelper {
    private gridSpacing: number;
    private readonly size: number;
    public get spacing(): number { return this.gridSpacing; }
    public readonly body = new THREE.Group();
    public readonly grid2d = new THREE.Group();
    public readonly grid3d = new THREE.Group();
    private lines2d: THREE.LineSegments<THREE.BufferGeometry,
    THREE.LineBasicMaterial>;
    private lines3d: THREE.LineSegments<THREE.BufferGeometry, THREE.LineBasicMaterial>;
    private points2d: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
    private points3d: THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial>;
    private fadeWidth = { value: C.GRID_FADE_WIDTH };
    private fadeWidth3d = { value: C.GRID_FADE_WIDTH_3D };
    private fadeCenter = { value: new THREE.Vector3() };
    private fadeMinOpacity = { value: C.GRID_MIN_OPACITY };
    private view: '2d' | '3d' = '2d';
    private enabled2d = false;
    private enabled3d = false;
    private plane: WorkPlane = 'xz';
    private planeOffset = 0;
    public get workplane(): WorkPlane { return this.plane; }
    public get offset(): number { return this.planeOffset; }
    public get style(): string { return this.lines2d.visible? 'lines': 'points'; }

    // size is the maximum full width; spacing is the distance between vertices.
    // Anchor at zero so each coordinate is an integer multiple of spacing.
    constructor(size = C.GRID_SIZE, spacing = C.GRID_SPACING) {
        if (!Number.isFinite(size) || size <= 0 ||
            !Number.isFinite(spacing) || spacing <= 0) {
            throw new Error(
                'Grid size and spacing must be positive finite numbers');
        }
        this.gridSpacing = spacing;
        this.size = size;
        const geometries = this.createGeometries(spacing);

        const lineMaterial = new THREE.LineBasicMaterial({ color: 0x888888 });
        const pointMaterial = new THREE.PointsMaterial({
            color: 0x444444,
            size: C.GRID_POINT_SIZE,
            sizeAttenuation: false,
        });
        // The grids share a center and opacity floor, with independent widths.
        const depthPointMaterial = pointMaterial.clone();
        depthPointMaterial.size = C.GRID_POINT_SIZE_3D;
        depthPointMaterial.transparent = true;
        depthPointMaterial.depthWrite = false;
        this.setGaussianFade(C.GRID_FADE_WIDTH, C.GRID_MIN_OPACITY, C.GRID_FADE_WIDTH_3D);
        depthPointMaterial.onBeforeCompile = (shader) => {
            shader.uniforms.gridFadeWidth = this.fadeWidth3d;
            shader.uniforms.gridFadeCenter = this.fadeCenter;
            shader.uniforms.gridFadeMinOpacity = this.fadeMinOpacity;
            // World-space positions keep the field fixed to the cursor as the
            // camera moves. Interpolate positions so lines fade per fragment.
            shader.vertexShader = `
                varying vec3 vGridPosition;
                uniform float gridFadeWidth;
                uniform vec3 gridFadeCenter;
            ` + shader.vertexShader;
            shader.vertexShader = shader.vertexShader.replace(
                '#include <project_vertex>',
                '#include <project_vertex>\nvGridPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;',
            );
            shader.fragmentShader = `
                varying vec3 vGridPosition;
                uniform float gridFadeWidth;
                uniform vec3 gridFadeCenter;
                uniform float gridFadeMinOpacity;
            ` + shader.fragmentShader;
            shader.fragmentShader = shader.fragmentShader.replace(
                '#include <color_fragment>',
                `#include <color_fragment>
                vec3 scaledDistance = (vGridPosition - gridFadeCenter) / gridFadeWidth;
                float weight = exp(-0.5 * dot(scaledDistance, scaledDistance));
                diffuseColor.a *= mix(gridFadeMinOpacity, 1.0, weight);`,
            );
        };
        depthPointMaterial.customProgramCacheKey = () => 'grid-gaussian-opacity-v1';
        const depthLineMaterial = lineMaterial.clone();
        depthLineMaterial.transparent = true;
        depthLineMaterial.depthWrite = false;
        depthLineMaterial.onBeforeCompile = depthPointMaterial.onBeforeCompile;
        depthLineMaterial.customProgramCacheKey = depthPointMaterial.customProgramCacheKey;
        lineMaterial.transparent = true;
        lineMaterial.depthWrite = false;
        lineMaterial.onBeforeCompile = (shader, renderer) => {
            depthLineMaterial.onBeforeCompile(shader, renderer);
            shader.uniforms.gridFadeWidth = this.fadeWidth;
        };
        lineMaterial.customProgramCacheKey = depthLineMaterial.customProgramCacheKey;

        // Fixed world-space diameters: project like the cursor in either camera.
        const applyDistanceFade = depthPointMaterial.onBeforeCompile;
        const fadeWidth2d = this.fadeWidth;
        depthPointMaterial.onBeforeCompile = function (this: THREE.PointsMaterial, shader, renderer) {
            applyDistanceFade(shader, renderer);
            if (this === pointMaterial) shader.uniforms.gridFadeWidth = fadeWidth2d;
            shader.vertexShader = shader.vertexShader.replace(
                '#include <logdepthbuf_vertex>',
                `// size includes device pixel ratio; scale is half the viewport height.
                gl_PointSize = size * scale * projectionMatrix[1][1];
                if (isPerspectiveMatrix(projectionMatrix)) {
                    gl_PointSize /= max(-mvPosition.z, 0.0001);
                }
                #include <logdepthbuf_vertex>`,
            );
            // Point sprites start as squares. Mask to a circle and soften its
            // edge over a fragment-sized band for clean edges at any pixel ratio.
            shader.fragmentShader = shader.fragmentShader.replace(
                '#include <alphatest_fragment>',
                `float radius = length(gl_PointCoord - vec2(0.5));
                float edgeWidth = max(fwidth(radius), 0.001);
                diffuseColor.a *= 1.0 - smoothstep(0.5 - edgeWidth, 0.5, radius);
                if (radius >= 0.5) discard;
                #include <alphatest_fragment>`,
            );
        };
        depthPointMaterial.customProgramCacheKey = () => 'grid-gaussian-world-size-soft-circles-v3';
        pointMaterial.transparent = true;
        pointMaterial.depthWrite = false;
        pointMaterial.onBeforeCompile = depthPointMaterial.onBeforeCompile;
        pointMaterial.customProgramCacheKey = depthPointMaterial.customProgramCacheKey;
        this.lines2d = new THREE.LineSegments(geometries.lines2d, lineMaterial);
        this.lines3d = new THREE.LineSegments(geometries.lines3d, depthLineMaterial);
        this.points2d = new THREE.Points(geometries.points2d, pointMaterial);
        this.points3d = new THREE.Points(geometries.points3d, depthPointMaterial);
        this.grid2d.add(this.lines2d, this.points2d);
        this.grid3d.add(this.lines3d, this.points3d);
        this.body.add(this.grid2d, this.grid3d);
        this.grid2d.visible = false;
        this.grid3d.visible = false;
        this.setOpacity(C.GRID_OPACITY);
        this.setStyle('lines');
    }

    private createGeometries(spacing: number) {
        const steps = Math.floor((this.size / 2) / spacing);
        const half = steps * spacing;
        const lines2d: number[] = [];
        const lines3d: number[] = [];
        const points2d: number[] = [];
        const points3d: number[] = [];

        for (let i = -steps; i <= steps; i++) {
            const a = i * spacing;
            // Start with a flat XZ grid: every vertex has y = 0.
            lines2d.push(-half, 0, a, half, 0, a);
            lines2d.push(a, 0, -half, a, 0, half);
            for (let j = -steps; j <= steps; j++) {
                const b = j * spacing;
                points2d.push(a, 0, b);
                // Each pair (a, b) locates a line along X, Y, and Z.
                lines3d.push(-half, a, b, half, a, b);
                lines3d.push(a, -half, b, a, half, b);
                lines3d.push(a, b, -half, a, b, half);
                for (let k = -steps; k <= steps; k++) {
                    points3d.push(a, b, k * spacing);
                }
            }
        }

        const geometry = (positions: number[]) => {
            const result = new THREE.BufferGeometry();
            result.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
            return result;
        };
        return {
            lines2d: geometry(lines2d), lines3d: geometry(lines3d),
            points2d: geometry(points2d), points3d: geometry(points3d),
        };
    }

    public setSpacing(spacing: number) {
        if (!Number.isFinite(spacing) || spacing <= 0) {
            throw new Error('Grid spacing must be a positive finite number');
        }
        if (spacing === this.gridSpacing) return;
        const geometries = this.createGeometries(spacing);
        // Replace only geometry: groups, materials, fade uniforms, and plane stay.
        for (const [object, geometry] of [
            [this.lines2d, geometries.lines2d],
            [this.lines3d, geometries.lines3d],
            [this.points2d, geometries.points2d],
            [this.points3d, geometries.points3d],
        ] as const) {
            object.geometry.dispose();
            object.geometry = geometry;
        }
        this.gridSpacing = spacing;
    }

    public change2d(axis: WorkPlane, offset = 0) {
        if (!Number.isFinite(offset)) throw new Error('Plane offset must be finite');
        this.planeOffset = offset;
        // Reset first so changing planes never accumulates rotations.
        this.grid2d.rotation.set(0, 0, 0);
        this.grid2d.position.set(0, 0, 0);
        switch (axis) {
            case 'xz':
                this.grid2d.position.y = offset;
                this.plane = 'xz';
                break;
            case 'xy':
                this.grid2d.rotation.x = Math.PI / 2;
                this.grid2d.position.z = offset;
                this.plane = 'xy';
                break;
            case 'yz':
                this.grid2d.rotation.z = Math.PI / 2;
                this.grid2d.position.x = offset;
                this.plane = 'yz';
                break;
        }
    }

    public toggle2d(visible = !this.enabled2d) {
        this.enabled2d = visible;
        this.updateVisibility();
    }

    public toggle3d(visible = !this.enabled3d) {
        this.enabled3d = visible;
        this.updateVisibility();
    }

    public setView(view: '2d' | '3d') {
        this.view = view;
        this.updateVisibility();
    }

    private updateVisibility() {
        this.grid2d.visible = this.view === '2d' && this.enabled2d;
        this.grid3d.visible = this.view === '3d' && this.enabled3d;
    }

    public setColor(color: string) {
        for (const layer of [this.lines2d, this.lines3d, this.points2d, this.points3d]) layer.material.color.set(color);
    }

    public setStyle(view: GridStyle) {
        this.lines2d.visible = this.lines3d.visible = view === 'lines';
        this.points2d.visible = this.points3d.visible = view === 'points';
    }

    // Material opacity multiplies the Gaussian fade and the soft point edges.
    public setOpacity(opacity: number) {
        if (!Number.isFinite(opacity) || opacity < 0 || opacity > 1) {
            throw new Error('Grid opacity must be between 0 and 1');
        }
        this.lines2d.material.opacity = opacity;
        this.lines3d.material.opacity = opacity;
        this.points2d.material.opacity = opacity;
        this.points3d.material.opacity = opacity;
    }

    // Width is Gaussian sigma in world units. At 3 * width, weight is ~1%.
    public setGaussianFade(width: number, minOpacity = C.GRID_MIN_OPACITY, width3d = width) {
        if (!Number.isFinite(width) || width <= 0 ||
            !Number.isFinite(width3d) || width3d <= 0 ||
            !Number.isFinite(minOpacity) || minOpacity < 0 || minOpacity > 1) {
            throw new Error('Gaussian width must be positive and opacity between 0 and 1');
        }
        this.fadeWidth.value = width;
        this.fadeWidth3d.value = width3d;
        this.fadeMinOpacity.value = minOpacity;
    }

    public setFadeCenter(position: THREE.Vector3) {
        if (![position.x, position.y, position.z].every(Number.isFinite)) {
            throw new Error('Fade center coordinates must be finite');
        }
        this.fadeCenter.value.copy(position);
    }

    public dispose() {
        this.body.removeFromParent();
        this.lines2d.geometry.dispose();
        this.lines3d.geometry.dispose();
        this.points2d.geometry.dispose();
        this.points3d.geometry.dispose();
        // Each grid representation owns its material.
        this.lines2d.material.dispose();
        this.lines3d.material.dispose();
        this.points2d.material.dispose();
        this.points3d.material.dispose();
    }
}

export class MouseTracker {
    private canvas: HTMLCanvasElement;
    private mouse2D = new THREE.Vector2();
    private clientPosition = new THREE.Vector2();
    private hasPosition = false;
    private pressed = false;
    private activePointer: number | null = null;
    private pendingPress = false;
    private pendingRelease = false;
    private pendingClick = false;
    private framePress = false;
    private frameRelease = false;
    private frameClick = false;

    // Primary (usually left) button. Transition flags last one update frame.
    public get isPressed(): boolean { return this.pressed; }
    public get isReleased(): boolean { return !this.pressed; }
    public get justPressed(): boolean { return this.framePress; }
    public get justReleased(): boolean { return this.frameRelease; }
    public get clicked(): boolean { return this.frameClick; }
    private raycaster = new THREE.Raycaster();

    // A mathematical plane: normal along Y means the XZ plane at y = 0.
    private plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    constructor(canvas: HTMLCanvasElement) {
        this.canvas = canvas;
        canvas.addEventListener('pointermove', this.onPointerMove);
        canvas.addEventListener('pointerdown', this.onPointerDown);
        canvas.addEventListener('click', this.onClick);
        // Window listeners handle releases even after dragging outside the canvas.
        window.addEventListener('pointerup', this.onPointerUp);
        window.addEventListener('pointercancel', this.onPointerCancel);
        canvas.addEventListener('pointerleave', this.onPointerLeave);
        window.addEventListener('blur', this.onBlur);
    }

    private onPointerMove = (event: PointerEvent) => {
        this.clientPosition.set(event.clientX, event.clientY);
        this.hasPosition = true;
    };

    private onPointerLeave = () => {
        this.hasPosition = false;
    };

    private onPointerDown = (event: PointerEvent) => {
        this.onPointerMove(event);
        if (event.button !== 0 || this.activePointer !== null) return;
        this.activePointer = event.pointerId;
        this.pressed = true;
        this.pendingPress = true;
    };

    private release() {
        if (this.pressed) this.pendingRelease = true;
        this.pressed = false;
        this.activePointer = null;
    }

    private onPointerUp = (event: PointerEvent) => {
        if (event.pointerId !== this.activePointer || event.button !== 0) return;
        this.onPointerMove(event);
        this.release();
    };

    private onPointerCancel = (event: PointerEvent) => {
        if (event.pointerId !== this.activePointer) return;
        this.hasPosition = false;
        this.release();
    };

    private onBlur = () => {
        this.hasPosition = false;
        this.release();
    };

    private onClick = (event: MouseEvent) => {
        if (event.button !== 0) return;
        this.clientPosition.set(event.clientX, event.clientY);
        this.hasPosition = true;
        this.pendingClick = true;
    };

    // Call once per frame BEFORE codify(). Pending flags preserve fast clicks
    // where both the press and release happen between two animation frames.
    public update() {
        this.framePress = this.pendingPress;
        this.frameRelease = this.pendingRelease;
        this.frameClick = this.pendingClick;
        this.pendingPress = this.pendingRelease = this.pendingClick = false;
    }

    public setPlane(name: WorkPlane, offset = 0) {
        if (!Number.isFinite(offset)) {
            throw new Error('Plane offset must be finite');
        }
        switch (name) {
            case 'xy': this.plane.normal.set(0, 0, 1); break;
            case 'xz': this.plane.normal.set(0, 1, 0); break;
            case 'yz': this.plane.normal.set(1, 0, 0); break;
        }
        this.plane.constant = -offset;
    }

    // Recalculate from the current rectangle, including after a canvas resize.
    public get2DPosition(): { x: number; y: number } | null {
        if (!this.hasPosition) return null;
        const rect = this.canvas.getBoundingClientRect();
        const x = this.clientPosition.x - rect.left;
        const y = this.clientPosition.y - rect.top;
        if (rect.width <= 0 || rect.height <= 0 ||
            x < 0 || x > rect.width || y < 0 || y > rect.height) {
            return null;
        }
        this.mouse2D.set(x / rect.width * 2 - 1, 1 - y / rect.height * 2);
        return { x: this.mouse2D.x, y: this.mouse2D.y };
    }

    public get3DPosition(camera: THREE.Camera): THREE.Vector3 | null {
        if (this.get2DPosition() === null) return null;
        camera.updateWorldMatrix(true, false);
        this.raycaster.setFromCamera(this.mouse2D, camera);
        // An edge-on plane cannot provide a unique position along the ray.
        if (Math.abs(this.raycaster.ray.direction.dot(this.plane.normal)) < 1e-8) {
            return null;
        }
        return this.raycaster.ray.intersectPlane(this.plane, new THREE.Vector3());
    }

    public dispose() {
        this.canvas.removeEventListener('pointermove', this.onPointerMove);
        this.canvas.removeEventListener('pointerdown', this.onPointerDown);
        this.canvas.removeEventListener('click', this.onClick);
        window.removeEventListener('pointerup', this.onPointerUp);
        window.removeEventListener('pointercancel', this.onPointerCancel);
        this.canvas.removeEventListener('pointerleave', this.onPointerLeave);
        window.removeEventListener('blur', this.onBlur);
        this.pressed = false;
        this.activePointer = null;
        this.hasPosition = false;
        this.pendingPress = this.pendingRelease = this.pendingClick = false;
        this.framePress = this.frameRelease = this.frameClick = false;
    }
}


// Keep key meaning (key), physical key (code), and modifiers for future commands.
export interface Keystroke {
    readonly key: string;
    readonly code: string;
    readonly ctrl: boolean;
    readonly alt: boolean;
    readonly shift: boolean;
    readonly meta: boolean;
    readonly repeat: boolean;
    readonly timestamp: number;
}

export class KeyReceiver {
    private canvas: HTMLCanvasElement;
    private previousTabIndex: number;
    private limit: number;
    private history: Keystroke[] = [];
    private pending: Keystroke[] = [];
    // Physical codes identify releases reliably, even if Shift changes the key.
    private heldKeys = new Map<string, string>();

    public isPressed(key?: string): boolean {
        if (key === undefined) return this.heldKeys.size > 0;
        return [...this.heldKeys.values()].includes(key);
    }

    public isCodePressed(code: string): boolean {
        return this.heldKeys.has(code);
    }

    constructor(canvas: HTMLCanvasElement, limit = C.KEYSTROKEHIST) {
        if (!Number.isInteger(limit) || limit < 1) {
            throw new Error('Keystroke history limit must be a positive integer');
        }
        this.canvas = canvas;
        this.limit = limit;
        this.previousTabIndex = canvas.tabIndex;
        if (canvas.tabIndex < 0) canvas.tabIndex = 0;
        canvas.addEventListener('pointerdown', this.onPointerDown);
        canvas.addEventListener('keydown', this.onKeyDown);
        window.addEventListener('keyup', this.onKeyUp);
        canvas.addEventListener('blur', this.releaseKeys);
        window.addEventListener('blur', this.releaseKeys);
    }

    private onPointerDown = () => {
        this.canvas.focus({ preventScroll: true });
    };

    private onKeyDown = (event: KeyboardEvent) => {
        // Composition belongs to text entry, rather than command shortcuts.
        if (event.isComposing) return;
        // Browser shortcuts must be cancelled synchronously, before codify runs.
        if (historyCommand(event.key, event.ctrlKey, event.metaKey, event.altKey, event.shiftKey) ||
            ctrlCommand(event.key, event.ctrlKey, event.metaKey, event.altKey, event.shiftKey)) {
            event.preventDefault();
        }
        this.heldKeys.set(event.code || event.key, event.key);
        const stroke: Keystroke = Object.freeze({
            key: event.key,
            code: event.code,
            ctrl: event.ctrlKey,
            alt: event.altKey,
            shift: event.shiftKey,
            meta: event.metaKey,
            repeat: event.repeat,
            timestamp: event.timeStamp,
        });
        this.history.push(stroke);
        this.pending.push(stroke);
        // Bound both buffers, even when no command consumer is running.
        if (this.history.length > this.limit) this.history.shift();
        if (this.pending.length > this.limit) this.pending.shift();
    };

    private onKeyUp = (event: KeyboardEvent) => {
        this.heldKeys.delete(event.code || event.key);
    };

    private releaseKeys = () => {
        this.heldKeys.clear();
    };

    // A display string only. Use structured records to interpret commands.
    public get keystrokes(): string {
        return this.history.map(stroke =>
            stroke.key.length === 1 ? stroke.key : `<${stroke.key}>`,
        ).join('');
    }

    public getHistory(): Keystroke[] {
        return this.history.slice();
    }

    public addMarker(s: string='_') {
        const stroke: Keystroke = Object.freeze({
            key: s,
            code: ' ',
            ctrl: false,
            alt: false,
            shift: false,
            meta: false,
            repeat: false,
            timestamp: 0,
        });
        this.history.push(stroke);
        this.pending.push(stroke);
    }

    // Consume new input once; calling fetch again returns [] until another key.
    public fetch(): Keystroke[] {
        return this.pending.splice(0);
    }

    public clear() {
        this.history.length = 0;
        this.pending.length = 0;
    }

    public dispose() {
        this.canvas.removeEventListener('pointerdown', this.onPointerDown);
        this.canvas.removeEventListener('keydown', this.onKeyDown);
        window.removeEventListener('keyup', this.onKeyUp);
        this.canvas.removeEventListener('blur', this.releaseKeys);
        window.removeEventListener('blur', this.releaseKeys);
        this.releaseKeys();
        this.canvas.tabIndex = this.previousTabIndex;
        this.clear();
    }
}

// ------------------------------------------------------------
// ------------------------------------------------------------


export interface Command {
    on: boolean,
    arg1: string,
    arg2: string,
    arg3?: string,
};



export class UxController {
    public mousePosition: [number, number, number] | null = null;
    public mouse: MouseTracker;
    public readonly keyboard: KeyReceiver;
    public uxstate: T.Uxstate = 'base';

    public get keystrokes(): string { return this.keyboard.keystrokes; }
    public scene: THREE.Scene;
    public view: '2d' | '3d' = '2d';
    public get planeref(): WorkPlane { return this.grid.workplane; }
    public mode: 'keyboard' | 'mouse' = 'mouse';

    public readonly grid = new GridHelper();
    private queuedKeys: Keystroke[] = [];
    private muteKeyConsumed = false;
    public gridscale: GridScale = 'fit';

    constructor(scene: THREE.Scene, canvas: HTMLCanvasElement) {
        this.scene = scene;
        this.mouse = new MouseTracker(canvas);
        this.keyboard = new KeyReceiver(canvas);
        canvas.addEventListener('pointermove', this.onPointerMove);
        this.scene.add(this.grid.body);
    }

    private onPointerMove = (event: PointerEvent) => {
        if (this.uxstate !== 'quadrant' && (event.movementX !== 0 || event.movementY !== 0)) {
            this.mode = 'mouse';
        }
    };

    public setPlane(name: WorkPlane, offset = 0) {
        this.mouse.setPlane(name, offset);
        this.grid.change2d(name, offset);
        if (this.mousePosition) this.constrainPosition();
    }


    public update(camera: THREE.Camera, pairSelected = false): Command {
        this.mouse.update();

        // GridHelper is the reference for both raycasting and keyboard movement.
        this.mouse.setPlane(this.grid.workplane, this.grid.offset);

        if (this.mode === 'mouse' && this.uxstate !== 'quadrant') {
            const hit = this.mouse.get3DPosition(camera);
            this.mousePosition = hit ? [hit.x, hit.y, hit.z] : null;
        }
        return this.codify(pairSelected);
    }

    private constrainPosition() {
        const position = this.mousePosition;
        if (!position) return;
        const normalAxis = { xy: 2, xz: 1, yz: 0 }[this.grid.workplane];
        for (let axis = 0; axis < 3; axis++) {
            position[axis] = this.view === '2d' && axis === normalAxis
                ? this.grid.offset
                : utils.grid_fixture(position[axis], C.GRID_SPACING);
        }
    }

    public move2d(direction: string, scale: number=0) {
        const delta = DIRECTIONS[direction];
        scale = Math.abs(scale) < 2? 1: scale;
        if (!delta || !this.mousePosition) return;
        if (this.view === '2d') this.constrainPosition();
        const [horizontal, vertical, depth] = delta.map(value => value * C.GRID_SPACING*scale);
        const position = this.mousePosition;
        switch (this.grid.workplane) {
            case 'xy': {
                position[0] += horizontal;
                position[1] += vertical;
                position[2] += depth;
                break;
            }
            case 'xz': {
                position[0] += horizontal;
                position[2] -= vertical;
                position[1] += depth;
                break;
            }
            case 'yz': {
                position[2] += horizontal;
                position[1] += vertical;
                position[0] += depth;
                break;
            }
        }
        if (this.view === '2d' && depth !== 0) {
            // o/b scroll the working slice through the third axis, keeping
            // the cursor, visible plane, and mouse intersection at one depth.
            const normalAxis = { xy: 2, xz: 1, yz: 0 }[this.grid.workplane];
            this.setPlane(this.grid.workplane, position[normalAxis]);
        }
    }

    private codifyCtrl(stroke: Keystroke|undefined): Command {
        const command = stroke && historyCommand(stroke.key, stroke.ctrl, stroke.meta, stroke.alt, stroke.shift);
        if (command) {
            this.keyboard.addMarker();
            return { on: !stroke!.repeat, arg1: 'ux', arg2: command };
        }
        if (stroke) {
            const command = ctrlCommand(stroke.key, stroke.ctrl, stroke.meta, stroke.alt, stroke.shift);

            if (command) {
                this.keyboard.addMarker();
                if (!stroke.repeat) {
                    return { on: true, arg1: 'ux', arg2: command };
                }
            }
        }
        return { on: false, arg1: '', arg2: '' };
    }

    public codify(pairSelected = false): Command {

        if (this.mousePosition && this.uxstate !== 'quadrant') this.constrainPosition();

        // mouse mode
        if (this.mouse.isPressed && this.uxstate !== 'quadrant') {
            if (this.mouse.justPressed) { this.mode = 'mouse'; }
            return { on: false, arg1: '', arg2: '' };
        }

        // keyboard commands
        // Consume keydown events once, including the browser's held-key repeats.
        // History stays intact for the overlay and later sequence parsing.
        const strokes = [...(this.queuedKeys ?? []), ...this.keyboard.fetch()];
        this.queuedKeys = [];
        const hist = this.keyboard.getHistory();
        const stroke = strokes.at(-1);
        // A held mute key must not turn into diagonal movement on returning to Normal mode.
        if (stroke?.key === 'm') {
            if (stroke.repeat && this.muteKeyConsumed) return { on: false, arg1: '', arg2: '' };
            if (!stroke.repeat) this.muteKeyConsumed = false;
        }
        // if (hist.length > 2) {
        //     console.log('last two: ' + hist[hist.length-2].key +
        //                 hist[hist.length-1].key);
        // }

        if (this.uxstate === 'quadrant') {
            const index = strokes.findIndex(key => !key.ctrl && !key.meta && !key.alt && !key.repeat &&
                ['h', 'l', 'j', 'k', 'o', 'b', 'q'].includes(key.key));
            if (index >= 0) {
                this.queuedKeys = strokes.slice(index + 1);
                this.keyboard.addMarker();
                return { on: true, arg1: 'quadrant', arg2: strokes[index].key };
            }
            return { on: false, arg1: '', arg2: '' };
        }

        // ctrl commands
        for (const pendingStroke of strokes) {
            const res = this.codifyCtrl(pendingStroke);
            if (res.on) { return res; }
        }

        // Arrangement commands read whichever cursor was already in use.
        const prefix = hist.at(-2);
        if (stroke && !stroke.ctrl && !stroke.alt && !stroke.meta) {
            if (stroke.key === ']' || stroke.key === '[') {
                this.keyboard.addMarker();
                return { on: !stroke.repeat, arg1: 'ux', arg2: stroke.key === ']' ? 'link-visual' : 'unlink-visual' };
            }
            if (this.uxstate === 'base' && stroke.key === 'f' && prefix?.key === 'a' && !prefix.ctrl && !prefix.meta && !prefix.alt) {
                this.keyboard.addMarker();
                return { on: !stroke.repeat, arg1: 'ux', arg2: 'add-function' };
            }
            const visualAction = stroke.key === 'v' && prefix?.key === 'a' ? 'add-visual'
                : stroke.key === 'v' && prefix?.key === 'e' ? 'edit-visual' : undefined;
            if (visualAction && !prefix?.ctrl && !prefix?.meta && !prefix?.alt) {
                this.keyboard.addMarker();
                return { on: !stroke.repeat, arg1: 'ux', arg2: visualAction };
            }
            if (stroke.key === '>' || stroke.key === '<') {
                this.keyboard.addMarker();
                return { on: !stroke.repeat, arg1: 'ux', arg2: stroke.key === '>' ? 'link-sequence' : 'unlink-sequence' };
            }
            if (stroke.key === 'c' && prefix?.key === 'd' && !prefix.ctrl && !prefix.alt && !prefix.meta) {
                this.keyboard.addMarker();
                return { on: !stroke.repeat, arg1: 'ux', arg2: 'detach-stack-member' };
            }
            // Keep the delete prefix in mouse mode until the command is known.
            if (stroke.key === 'd' && prefix?.key !== 'd' && prefix?.key !== 't') return { on: false, arg1: '', arg2: '' };
        }

        // Keep v and its delete keys in order if they reach the same frame.
        const plain = (key?: Keystroke) => key && !key.ctrl && !key.meta && !key.alt && !key.repeat;
        const typed = strokes.filter(key => key.key !== '_');
        if (this.uxstate === 'base' && typed.length > 1 && typed[0].key === 'v' &&
            typed.slice(1).every(key => key.key === 'd') && typed.every(plain)) {
            this.queuedKeys = typed.slice(1);
            return { on: true, arg1: 'ux', arg2: 'visual' };
        }
        if (this.uxstate === 'visual-object' && plain(stroke)) {
            const command = stroke?.key === 'q' ? 'quit' : stroke?.key === 'i' ? 'edit'
                : plain(prefix) && prefix?.key === 'e' && stroke?.key === 'e' ? 'link'
                : plain(prefix) && prefix?.key === 'd' && stroke?.key === 'e' ? 'unlink'
                : plain(prefix) && prefix?.key === 'd' && stroke?.key === 'd' ? 'delete' : undefined;
            if (command) {
                this.keyboard.addMarker();
                return { on: true, arg1: 'visual-object', arg2: command };
            }
        }

        // Preserve x + following keys when several keydowns arrive in one frame.
        if (this.uxstate === 'base') {
            const index = strokes.findIndex(key => key.key === 'x' && !key.ctrl && !key.meta && !key.alt && !key.repeat);
            if (index >= 0) {
                this.queuedKeys = strokes.slice(index + 1);
                this.keyboard.addMarker();
                return { on: true, arg1: 'ux', arg2: 'quadrant' };
            }
        }

        // A fast visual mixer shortcut can arrive between frames. Select and toggle in one command.
        const previous = strokes.at(-2);
        if (this.uxstate === 'base' && previous?.key === 'v' && (stroke?.key === 'm' || stroke?.key === 's') &&
            plain(previous) && plain(stroke)) {
            this.keyboard.addMarker();
            this.muteKeyConsumed = stroke.key === 'm';
            return { on: true, arg1: 'ux', arg2: stroke.key === 'm' ? 'visual-mute' : 'visual-solo' };
        }

        // other commands
        if (stroke && !stroke.ctrl && !stroke.alt && !stroke.meta &&
           hist.length > 0) {
            const lastkey = hist[hist.length-1].key;
            const last2keys = (hist.at(-2)?.key ?? '')+lastkey;
            if (!['v', 'y', 'p'].includes(lastkey) &&
                ((lastkey !== 'a' && lastkey !== 'e') || UXKEYS[last2keys] || VISUALKEYS[last2keys])) {
                this.mode = 'keyboard';
            }

            if (TOGGLEKEYS[last2keys]) {  // composite toggle tommand
                this.keyboard.addMarker();
                return { on: true, arg1: 'toggle',
                        arg2: TOGGLEKEYS[last2keys] };
            } else if (last2keys.length === 2 && UXKEYS[last2keys]) {  // composite ux command
                this.keyboard.addMarker();
                if ((last2keys === 'yy' || last2keys === 'pp') && (stroke.repeat || prefix?.repeat)) {
                    return { on: false, arg1: '', arg2: '' };
                }
                return { on: true, arg1: 'ux', arg2: UXKEYS[last2keys] };
            } else if (UXKEYS[lastkey] && !(lastkey === 'c' &&
                (this.uxstate === 'node-visual' || this.uxstate === 'graph-visual'))) {
                // single ux command
                this.keyboard.addMarker();
                if ((lastkey === 'g' || lastkey === 'v') && stroke.repeat) return { on: false, arg1: '', arg2: '' };
                return { on: true, arg1: 'ux', arg2: UXKEYS[lastkey] };
            } else if (ROTATEKEYS[lastkey] && this.view === '3d') {
                this.keyboard.addMarker();
                return { on: true, arg1: 'rotate', arg2: ROTATEKEYS[lastkey] };
            } else if ((this.uxstate === 'node-visual' || this.uxstate === 'graph-visual')) {

                if (VISUALKEYS[last2keys]) {
                    this.keyboard.addMarker();
                    return { on: true, arg1: 'visual', arg2: VISUALKEYS[last2keys] };
                } else if ((lastkey === 'm' || lastkey === 's') && this.uxstate === 'node-visual') {
                    this.keyboard.addMarker();
                    if (!stroke.repeat) this.muteKeyConsumed = lastkey === 'm';
                    return { on: !stroke.repeat, arg1: 'visual', arg2: lastkey === 'm' ? 'mute' : 'solo' };
                } else if (VISUALKEYS[lastkey]) {
                    this.keyboard.addMarker();
                    return { on: true, arg1: 'visual', arg2: VISUALKEYS[lastkey] };
                }

            }
            // composite move command
            let _move_command = checkMove(hist);
            if (_move_command.on) {
                this.keyboard.addMarker();
                return _move_command;
            }

            let _edge_command = checkEdge(hist, this.uxstate, pairSelected);
            if (_edge_command.on) {
                this.keyboard.addMarker();
                return _edge_command;
            }

        }

        // default
        return { on: false, arg1: '', arg2: '' };
    }

    public dispose() {
        this.mouse.dispose();
        this.keyboard.dispose();
        this.grid.dispose();
    }

    public toggleHelper2d() { this.grid.toggle2d(); }
    public toggleHelper3d() { this.grid.toggle3d(); }
    public toggleGridScale() {
        const nextScale = this.gridscale === 'fit' ? 'large' : 'fit';
        this.grid.setSpacing(nextScale === 'fit' ? C.GRID_SPACING : C.GRID_SPACING_LARGE);
        this.gridscale = nextScale;
        if (this.mousePosition) this.constrainPosition();
    }

    public setStyle(view: GridStyle) { this.grid.setStyle(view); }
    public setView(view: '2d'|'3d') {
        this.view = view;
        this.grid.setView(view);
    }
    public setMouse() { this.mode = 'mouse'; }
    public setUxState(state: T.Uxstate) {
        if (this.uxstate === 'quadrant' && state !== 'quadrant') this.queuedKeys = [];
        this.uxstate = state;
    }
}

