import { VisualScene } from './visual-scene.js';
import type { VisualClock } from './visual-scene.js';
import type { VisualObjectData, VisualSource } from './visual-model.js';
import { ConnectionOverlay } from './connection-overlay.js';
import { palette } from './themes.js';
import { mediaUrl } from './media.js';
import { QuadrantNavigator } from './quadrant.js';
import { GraphHistory } from './history.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import * as uxlib from './uxlib.js';
import * as utils from './utils.js';
import * as T from './types.js';
import * as C from './constants.js';
import * as G from './graphing.js';
import * as W from './widgets.js';



const rotations: Record<string, [THREE.Vector3, number]> = {
    xcounter: [new THREE.Vector3(1, 0, 0), 1],
    xclock: [new THREE.Vector3(1, 0, 0), -1],
    ycounter: [new THREE.Vector3(0, 1, 0), 1],
    yclock: [new THREE.Vector3(0, 1, 0), -1],
    zcounter: [new THREE.Vector3(0, 0, 1), 1],
    zclock: [new THREE.Vector3(0, 0, 1), -1],
};


class Cursor {
    public body: THREE.Mesh;
    public isVisible: boolean = true;
    public get position() { return [this.body.position.x,
                                    this.body.position.y,
                                    this.body.position.z]; }

    constructor() {
        let g: THREE.SphereGeometry = new THREE.SphereGeometry(
                            C.POINTER_SIZE, 32, 32);
        let m: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial(
                            // Use the transparent render queue, at full opacity,
                            // so renderOrder can place the cursor after the grid.
                            { color: C.RED, transparent: true, opacity: 1 });
        this.body = new THREE.Mesh(g, m);
        // Grid materials do not write depth. Drawing the cursor last covers
        // their pixels while depth testing still respects solid scene objects.
        this.body.renderOrder = 1;
    }
}

function makeCamera2d(): THREE.OrthographicCamera {
    // 1. setup dimensions
    const width = window.innerWidth;
    const height = window.innerHeight;
    const aspect = width / height;

    // 2. create the orthographic camera
    // We define the 'view size'.
    // The larger the numbers, the more 'zoomed out' we are.
    const viewSize = C.CAMERA2D_INIT;

    const camera = new THREE.OrthographicCamera(
     -aspect * viewSize, // left
      aspect * viewSize, // right
      viewSize,          // top
     -viewSize,          // bottom
      C.CAMERA2D_INIT-C.CAMERA2D_THICKNESS/2,  // near
      C.CAMERA2D_INIT+C.CAMERA2D_THICKNESS/2  // far
    );

    camera.updateProjectionMatrix();

    // 3. POSITION THE CAMERA
    // Place the camera high up on the Y axis, looking down at the origin
    camera.lookAt(0, 0, 0);
    return camera;
}


// ---------------------------------------------------------------
// ---------------------------------------------------------------


export class Environment {
    public scene: THREE.Scene;
    public renderer: THREE.WebGLRenderer;
    public camera3d: THREE.PerspectiveCamera;
    private camera2d = makeCamera2d();

    public controls3d: OrbitControls;
    private controls2d: OrbitControls;
    private cameraPlane = '';
    private cameraPlaneOffset = NaN;
    private followDelta = new THREE.Vector3();
    private nodeRaycaster = new THREE.Raycaster();
    private hoverMouse = new THREE.Vector2();
    private labelPosition = new THREE.Vector3();
    private labelUp = new THREE.Vector3();
    private nodeBounds = new THREE.Sphere();
    private nodeLabel = document.createElement('div');
    public cursor: Cursor = new Cursor();

    public texthud: utils.KeystrokeOverlay;
    public loghud: utils.LogOverlay;
    public cmd: string = '';

    // public meshes: THREE.Mesh[] = [];
    public view: '2d' | '3d' = '3d';
    public ux: uxlib.UxController;
    private quadrant = new QuadrantNavigator();
    public graph: G.Graph = new G.Graph();
    private history = new GraphHistory(this.graph);
    private historyDirty = false;
    private sequenceStart?: string;
    public readonly visualScene = new VisualScene();
    public visualFocus?: string;
    private selectedVisual?: string;
    private selectedVisualLink?: string;
    private readonly selectedVisualStacks = new Set<string>();
    private pendingVisualLink?: { input: VisualSource; remove: boolean };
    private grabbedVisual?: { id: string; start: VisualObjectData['position']; offset: THREE.Vector3 };
    public onAddVisual?: () => void;
    public onEditVisual?: (id: string) => void;
    public onEditVisualLink?: (id: string) => void;
    public onSequenceLinkMessage?: (message: string, error?: boolean) => void;
    public onAddPart?: () => void;
    public onAddFunction?: () => void;
    public onEditPart?: (node: G.Node) => void;
    public onTogglePartMix?: (node: G.Node, key: 'muted' | 'solo') => void;
    public onSaveProject?: () => void;
    public onOpenProject?: () => void;
    private editorOpen = false;
    public readonly AddNodeWidget = new W.AddNodeWidget(360, 90);
    public readonly AddNoteWidget = new W.AddNoteWidget(360, 360);
    private readonly connectionOverlay = new ConnectionOverlay();
    private yankFlash?: { id: string; until: number };
    public readonly AddContainerWidget = new W.AddContainerWidget(360, 90);
    public readonly AddFaceWidget = new W.AddFaceWidget(420, 440);
    public readonly AddMediaWidget = new W.AddMediaWidget(360, 90);
    public get isWidgetOpen(): boolean {
        return this.editorOpen || this.AddNodeWidget.isOpen || this.AddNoteWidget.isOpen || this.AddContainerWidget.isOpen || this.AddFaceWidget.isOpen || this.AddMediaWidget.isOpen;
    }

    // public pointgrid: THREE.InstancedMesh;
    // private grid2d: THREE.InstancedMesh;
    // public input: utils.BrowserInput;
    public command: string = "";

    constructor() {
        this.scene = new THREE.Scene();
        this.scene.add(this.quadrant.body);
        this.graph.scene = this.scene;
        this.scene.background = new THREE.Color(palette.canvas);
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        document.body.appendChild(this.renderer.domElement);
        this.ux = new uxlib.UxController(this.scene, this.renderer.domElement);
        this.ux.setView(this.view);

        // CAMERAS
        this.camera3d = new THREE.PerspectiveCamera(
            75,
            window.innerWidth / window.innerHeight,
            0.5, 2000);
        // Convert the desired visible half-height into a perspective distance.
        const halfFov = THREE.MathUtils.degToRad(this.camera3d.getEffectiveFOV() / 2);
        this.camera3d.position.z = C.CAMERA3D_INIT / Math.tan(halfFov);

        // point grid
        // this.pointgrid = utils.makePointGrid(C.GRID_POINT_SPACING,
        //                                      C.GRIDSIZE,
        //                                      this.camera.position.toArray());
        // this.scene.add(this.pointgrid);
        // this.grid2d = utils.makePointGrid(C.GRID_POINT_SPACING,
        //                                   C.GRIDSIZE,
        //                                   [0, 0, 0], true);
        // this.grid2d.visible = false;
        // this.scene.add(this.grid2d);

        // controls
        this.controls3d = new OrbitControls(this.camera3d,
                                          this.renderer.domElement);

        // 2. Optionally adjust how it behaves
        this.controls3d.enableDamping = true; // Smoother movement
        this.controls3d.dampingFactor = 0.05;
        this.controls3d.autoRotate = false; // Disable auto-rotation by default

        this.controls2d = new OrbitControls(this.camera2d,
                                            this.renderer.domElement);
        this.controls2d.enableRotate = false;
        this.controls2d.enabled = false;
        this.controls2d.mouseButtons.LEFT = THREE.MOUSE.PAN;
        // Capture before OrbitControls so scrolling a note does not zoom the view.
        this.renderer.domElement.addEventListener('wheel', this.onNoteWheel, {
            capture: true, passive: false,
        });
        this.resize();

        // lights
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
        this.scene.add(ambientLight);

        const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
        directionalLight.position.set(1, 2, 3);
        this.scene.add(directionalLight);

        this.scene.add(this.cursor.body);
        this.texthud = new utils.KeystrokeOverlay();
        this.loghud = new utils.LogOverlay();
        this.nodeLabel.className = 'node-label';
        this.nodeLabel.hidden = true;
        document.body.append(this.nodeLabel);
    }

    public applyAppearance() {
        (this.scene.background as THREE.Color).set(palette.canvas);
        (this.cursor.body.material as THREE.MeshStandardMaterial).color.set(palette.danger);
        this.ux.grid.setColor(palette.grid);
        this.graph.nodes.forEach(node => node.refreshAppearance());
        this.graph.edges.forEach(edge => edge.pushState(edge.state));
        this.graph.containers.forEach(container => container.pushState(container.state));
    }

    private onNoteWheel = (event: WheelEvent) => {
        if (this.isWidgetOpen) return;
        const rect = this.renderer.domElement.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const camera = this.view === '3d' ? this.camera3d : this.camera2d;
        this.scene.updateMatrixWorld(true);
        camera.updateWorldMatrix(true, false);
        this.hoverMouse.set(
            (event.clientX - rect.left) / rect.width * 2 - 1,
            1 - (event.clientY - rect.top) / rect.height * 2,
        );
        this.nodeRaycaster.setFromCamera(this.hoverMouse, camera);
        const notes = this.graph.nodes.map(node => node.activeCard)
            .filter(note => note?.body.parent && note.sprite && note.body.material.opacity > 0.01);
        const sprites = notes.map(note => note!.sprite!);
        const hit = this.nodeRaycaster.intersectObjects(sprites, false)[0];
        const note = hit && notes.find(note => note!.sprite === hit.object);
        if (!note?.isScrollable || event.deltaY === 0) return;
        const projected = hit.point.clone().project(camera);
        if (Math.abs(projected.z) > 1) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        const unit = event.deltaMode === 1 ? 64 : event.deltaMode === 2 ? C.NOTE_MAX_HEIGHT : 1;
        note.scrollBy(event.deltaY * unit);
    };

    private updateNodeLabel(camera: THREE.Camera) {
        this.nodeLabel.hidden = true;
        if (this.isWidgetOpen) return;
        const mouse = this.ux.mouse.get2DPosition();
        if (!mouse) return;

        // Following may have moved the camera since this frame's input update.
        this.scene.updateMatrixWorld(true);
        camera.updateWorldMatrix(true, false);
        this.hoverMouse.set(mouse.x, mouse.y);
        this.nodeRaycaster.setFromCamera(this.hoverMouse, camera);
        const meshes = this.graph.nodes.filter(node => node.look === 'base' &&
                                               !node.isNameVisible).map(node => node.body)
            .filter(mesh => mesh.visible && mesh.parent !== null && mesh.material.opacity > 0.01);
        const hit = this.nodeRaycaster.intersectObjects(meshes, false)[0];
        if (!hit) return;

        const mesh = hit.object as THREE.Mesh;
        if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
        if (!mesh.geometry.boundingSphere) return;
        this.nodeBounds.copy(mesh.geometry.boundingSphere).applyMatrix4(mesh.matrixWorld);
        this.labelPosition.copy(this.nodeBounds.center).project(camera);
        if (Math.abs(this.labelPosition.x) > 1 || Math.abs(this.labelPosition.y) > 1 ||
            Math.abs(this.labelPosition.z) > 1) return;

        // Offset in camera-up direction, rather than world Y: "above" stays
        // above the node on screen for every plane and orbit angle.
        this.labelUp.setFromMatrixColumn(camera.matrixWorld, 1).normalize();
        this.labelPosition.copy(this.nodeBounds.center)
            .addScaledVector(this.labelUp, this.nodeBounds.radius).project(camera);
        const rect = this.renderer.domElement.getBoundingClientRect();
        this.nodeLabel.textContent = mesh.name;
        this.nodeLabel.style.opacity = String((mesh.material as THREE.Material).opacity);
        this.nodeLabel.style.left =
            `${rect.left + (this.labelPosition.x + 1) * rect.width / 2}px`;
        this.nodeLabel.style.top =
            `${rect.top + (1 - this.labelPosition.y) * rect.height / 2}px`;
        this.nodeLabel.hidden = false;
    }

    public replaceGraph(data: unknown) {
        this.sequenceStart = undefined;
        this.pendingVisualLink = undefined;
        this.grabbedVisual = undefined;
        this.visualFocus = undefined;
        this.graph.load(data);
        this.deselect();
        this.history.clear();
        this.historyDirty = false;
    }

    public recordEdit() { this.history.record(); }

    public setEditorOpen(open: boolean) {
        if (open) {
            this.sequenceStart = undefined;
            this.pendingVisualLink = undefined;
            if (this.grabbedVisual) {
                this.grabbedVisual = undefined;
                this.recordEdit();
            }
        }
        this.editorOpen = open;
        this.ux.keyboard.clear();
        this.controls2d.enabled = !open && this.view === '2d';
        this.controls3d.enabled = !open && this.view === '3d';
    }

    public selectPart(node: G.Node) {
        this.deselect();
        this.graph.selectNode(node.index);
        this.graph.setUxState('node-visual');
        this.ux.setUxState('node-visual');
    }

    public addPart(position: number[], name: string, source: string, kind?: 'function') {
        if (!this.graph.addNode(position, name)) return;
        const node = this.graph.nodes.at(-1)!;
        node.kind = kind;
        node.addNote(source, kind === 'function' ? `ƒ ${name}` : name);
        this.setLook(node.index, 'note');
        this.recordEdit();
        return node;
    }

    public showPart(node: G.Node) {
        if (!node.notes[0] || node.activeNote === node.notes[0]) return;
        node.stateQueue.notes = [0, ...node.stateQueue.notes.filter(index => index !== 0)];
        this.setLook(node.index, 'note');
    }

    public get cameraState() {
        this.alignCamera2d();
        return {
            view: this.view, plane: this.ux.grid.workplane, offset: this.ux.grid.offset,
            flat: this.cameraStateFor(this.camera2d, this.controls2d),
            spatial: this.cameraStateFor(this.camera3d, this.controls3d),
        };
    }

    private cameraStateFor(camera: THREE.OrthographicCamera | THREE.PerspectiveCamera, controls: OrbitControls) {
        return { position: camera.position.toArray(), target: controls.target.toArray(), zoom: camera.zoom };
    }

    public restoreCamera(state: Environment['cameraState']) {
        this.ux.setPlane(state.plane, state.offset);
        this.cameraPlane = '';
        this.alignCamera2d();
        for (const [camera, controls, saved] of [
            [this.camera2d, this.controls2d, state.flat], [this.camera3d, this.controls3d, state.spatial],
        ] as const) {
            controls.target.fromArray(saved.target);
            camera.position.fromArray(saved.position);
            camera.zoom = saved.zoom;
            camera.updateProjectionMatrix();
            controls.update();
        }
        this.setView(state.view);
    }

    public pickPart(event: MouseEvent) {
        const rect = this.renderer.domElement.getBoundingClientRect();
        const point = new THREE.Vector2((event.clientX - rect.left) / rect.width * 2 - 1,
            1 - (event.clientY - rect.top) / rect.height * 2);
        return this.pickPartAt(point, this.view === '2d' ? this.camera2d : this.camera3d);
    }

    private pickPartAt(point: { x: number; y: number }, camera: THREE.Camera) {
        this.scene.updateMatrixWorld(true);
        this.nodeRaycaster.setFromCamera(this.hoverMouse.set(point.x, point.y), camera);
        const visible = this.graph.nodes.filter(node => node.activeBody.visible && node.body.material.opacity > .01);
        const hit = this.nodeRaycaster.intersectObjects(visible.map(node => node.activeBody), true)
            .find(item => item.object.visible);
        if (!hit) return;
        return visible.find(node => node.activeBody === hit.object || node.activeBody === hit.object.parent);
    }

    public spawnVisual(atCursor = false) {
        const camera = this.view === '2d' ? this.camera2d : this.camera3d;
        const controls = this.view === '2d' ? this.controls2d : this.controls3d;
        const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0).normalize();
        const position = controls.target.clone();
        if (atCursor && this.ux.mousePosition) position.fromArray(this.ux.mousePosition);
        else position.addScaledVector(right, Math.min(42, this.camera2d.right / this.camera2d.zoom * .52));
        while (this.graph.visualObjects.some(visual => this.labelPosition.fromArray(visual.position).distanceTo(position) < 10)
            || this.graph.nodes.some(node => node.body.position.distanceTo(position) < 10)) {
            position.addScaledVector(right, 23);
        }
        return this.graph.addVisual(position.toArray(), palette.accent);
    }

    private visualAt(camera: THREE.Camera, pointer: { x: number; y: number } | null) {
        const point = pointer ? new THREE.Vector2(pointer.x, pointer.y) : this.ux.mousePosition
            ? new THREE.Vector3(...this.ux.mousePosition).project(camera) : undefined;
        if (!point) return;
        this.nodeRaycaster.setFromCamera(new THREE.Vector2(point.x, point.y), camera);
        const ray = this.nodeRaycaster.ray;
        let closest: VisualObjectData | undefined;
        let distance = Infinity;
        for (const visual of this.graph.visualObjects) {
            const center = new THREE.Vector3(...visual.position);
            if (Math.abs(center.clone().project(camera).z) > 1) continue;
            const score = ray.distanceSqToPoint(center) / (visual.size * .53) ** 2;
            if (score < 1 && score < distance) {
                distance = score;
                closest = visual;
            }
        }
        return closest;
    }

    public pickVisual(event: MouseEvent) {
        const rect = this.renderer.domElement.getBoundingClientRect();
        const pointer = { x: (event.clientX - rect.left) / rect.width * 2 - 1,
            y: 1 - (event.clientY - rect.top) / rect.height * 2 };
        return this.visualAt(this.view === '2d' ? this.camera2d : this.camera3d, pointer);
    }

    public cancelVisualAction(): boolean {
        if (this.grabbedVisual) {
            const visual = this.graph.visualObjects.find(item => item.id === this.grabbedVisual?.id);
            if (visual) visual.position = this.grabbedVisual.start;
            this.grabbedVisual = undefined;
            return true;
        }
        if (!this.pendingVisualLink) return false;
        this.pendingVisualLink = undefined;
        this.onSequenceLinkMessage?.('Visual link cancelled.');
        return true;
    }

    private changeVisualLinkAtCursor(camera: THREE.Camera, mouseMode: boolean, remove: boolean) {
        const pointer = mouseMode ? this.ux.mouse.get2DPosition() : null;
        const key = remove ? '[' : ']';
        const pending = this.pendingVisualLink;
        if (pending?.remove === remove && this.graph.visualSource(pending.input)) {
            const target = this.visualAt(camera, pointer);
            if (!target) {
                this.onSequenceLinkMessage?.(`Point at a visual and press ${key}.`, true);
                return;
            }
            this.pendingVisualLink = undefined;
            if (remove) {
                const removed = this.graph.removeVisualLink(pending.input, target.id);
                this.onSequenceLinkMessage?.(removed ? `Removed the link to ${target.name}.` : `No link to ${target.name}.`, !removed);
            } else {
                const link = this.graph.addVisualLink(pending.input, target.id);
                this.onSequenceLinkMessage?.(link ? `Linked to ${target.name}.` : 'That input is already linked.');
            }
            return;
        }
        this.pendingVisualLink = undefined;
        const part = this.partAtArrangementCursor(camera, pointer);
        const stack = part ? undefined : this.sequenceTarget(camera, mouseMode);
        if (part?.kind !== 'function' && part?.notes.length) this.pendingVisualLink = { input: { source: part.id, kind: 'part' }, remove };
        else if (stack && 'nodeIndices' in stack) this.pendingVisualLink = { input: { source: stack.id, kind: 'stack' }, remove };
        if (this.pendingVisualLink) {
            const source = this.graph.visualSource(this.pendingVisualLink.input);
            const action = remove ? 'to remove the link' : 'to link it';
            this.onSequenceLinkMessage?.(`From ${source?.name}. Press ${key} over the visual ${action}. Esc cancels.`);
        } else this.onSequenceLinkMessage?.(`Point at a part or an open area inside a stack and press ${key}.`, true);
    }

    private grabVisual(camera: THREE.Camera, mouseMode: boolean): boolean {
        if (this.grabbedVisual) {
            this.grabbedVisual = undefined;
            return true;
        }
        const pointer = mouseMode ? this.ux.mouse.get2DPosition() : null;
        if (!this.ux.mousePosition || this.partAtArrangementCursor(camera, pointer)) return false;
        const visual = this.visualAt(camera, pointer);
        if (!visual) return false;
        const start = [...visual.position] as VisualObjectData['position'];
        const offset = new THREE.Vector3(...start).sub(new THREE.Vector3(...this.ux.mousePosition));
        this.grabbedVisual = { id: visual.id, start, offset };
        return true;
    }

    public cancelSequenceLink(): boolean {
        if (!this.sequenceStart) return false;
        this.sequenceStart = undefined;
        this.onSequenceLinkMessage?.('Sequence link cancelled.');
        return true;
    }

    private partAtArrangementCursor(camera: THREE.Camera, pointer: { x: number; y: number } | null) {
        if (pointer) return this.pickPartAt(pointer, camera);
        if (!this.ux.mousePosition) return;
        const point = new THREE.Vector3(...this.ux.mousePosition);
        const box = new THREE.Box3();
        return this.graph.nodes.find(candidate => candidate.activeBody.visible &&
            candidate.getBounds(box, camera).expandByScalar(1).containsPoint(point));
    }

    private sequenceTarget(camera: THREE.Camera, mouseMode: boolean) {
        const pointer = mouseMode ? this.ux.mouse.get2DPosition() : null;
        const node = this.partAtArrangementCursor(camera, pointer);
        if (node) {
            const stack = this.graph.stackForPart(node.index);
            if (stack) return stack;
            if (node.kind !== 'function' && node.notes.length) return node;
        }
        return this.stackAtCursor(camera, pointer);
    }

    private stackAtCursor(camera: THREE.Camera, pointer: { x: number; y: number } | null) {
        const stacks = this.graph.containers.filter(container => container.body.visible);
        if (!pointer) {
            if (!this.ux.mousePosition) return;
            const point = new THREE.Vector3(...this.ux.mousePosition);
            return stacks.find(container => container.bounds.containsPoint(point));
        }
        this.nodeRaycaster.setFromCamera(this.hoverMouse.set(pointer.x, pointer.y), camera);
        const ray = this.nodeRaycaster.ray;
        const intersection = new THREE.Vector3();
        let best: G.Container | undefined;
        let distance = Infinity;
        for (const stack of stacks) {
            if (!ray.intersectBox(stack.bounds, intersection)) continue;
            const candidateDistance = intersection.distanceToSquared(ray.origin);
            if (candidateDistance < distance) {
                best = stack;
                distance = candidateDistance;
            }
        }
        return best;
    }

    private linkSequenceAtCursor(camera: THREE.Camera, mouseMode: boolean) {
        const target = this.sequenceTarget(camera, mouseMode);
        if (!target) {
            this.onSequenceLinkMessage?.('Move the cursor over a part or stack and press >.', true);
            return;
        }
        if (!this.sequenceStart) {
            if (this.graph.sequenceEdges.some(edge => edge.from === target.id)) {
                this.onSequenceLinkMessage?.('This step already has an outgoing arrow. Start from the end of the sequence.', true);
                return;
            }
            this.sequenceStart = target.id;
            this.onSequenceLinkMessage?.(`From ${target.name}. Move to the next step and press > · Esc cancels.`);
            return;
        }
        const problem = this.graph.linkSequence(this.sequenceStart, target.id);
        if (problem) {
            this.onSequenceLinkMessage?.(problem, true);
            return;
        }
        this.sequenceStart = undefined;
        this.onSequenceLinkMessage?.(`Linked to ${target.name}.`);
    }

    private unlinkSequenceAtCursor(camera: THREE.Camera, mouseMode: boolean) {
        const source = this.sequenceTarget(camera, mouseMode);
        if (!source || !this.graph.unlinkSequence(source.id)) {
            this.onSequenceLinkMessage?.('Point at the start of a sequence arrow and press <.', true);
            return;
        }
        this.sequenceStart = undefined;
        this.onSequenceLinkMessage?.(`Removed the outgoing arrow from ${source.name}.`);
    }

    private detachStackMemberAtCursor(camera: THREE.Camera, mouseMode: boolean) {
        const node = this.partAtArrangementCursor(camera, mouseMode ? this.ux.mouse.get2DPosition() : null);
        const stack = node && this.graph.stackForPart(node.index);
        if (!node || !stack) {
            this.onSequenceLinkMessage?.('Point at a card inside a stack and press d c.', true);
            return;
        }
        this.graph.removeStackMember(stack.id, node.index);
        this.sequenceStart = undefined;
        this.onSequenceLinkMessage?.(`Removed ${node.name} from ${stack.name}.`);
    }

    public undo(): boolean {
        if (this.isWidgetOpen) return false;
        if (this.graph.isGrabbed) this.graph.grab(null);
        this.grabbedVisual = undefined;
        this.history.record();
        const changed = this.history.undo();
        if (changed) {
            this.sequenceStart = undefined;
            if (this.selectedVisual || this.selectedVisualLink || this.selectedVisualStacks?.size) this.deselect();
            else this.ux.setUxState('base');
        }
        return changed;
    }

    public redo(): boolean {
        if (this.isWidgetOpen || this.graph.isGrabbed || this.grabbedVisual) return false;
        this.history.record();
        const changed = this.history.redo();
        if (changed) {
            this.sequenceStart = undefined;
            if (this.selectedVisual || this.selectedVisualLink || this.selectedVisualStacks?.size) this.deselect();
            else this.ux.setUxState('base');
        }
        return changed;
    }

    public addSelectedEdge(features: 0 | 1 | 2 | 3 = 0): boolean {
        if (this.graph.uxstate !== 'graph-visual' || !this.graph.isPairSelected) return false;
        if (![0, 1, 2, 3].includes(features)) return false;
        // Selection order defines the direction: first is tail, second is head.
        const [tailIndex, headIndex] = this.graph.state.selected;
        if ([tailIndex, headIndex].some(index => this.graph.nodes[index].kind === 'function')) return false;
        const body = this.graph.addEdge(
            { index: headIndex, arrow: features === 1 || features === 3 ? 'arrow' : 'none'  },
            { index: tailIndex, arrow: features === 2 || features === 3 ? 'arrow' : 'none' },
        );
        this.scene.add(body);
        // Complete the interaction only after the edge exists in the scene.
        this.graph.deselectAll();
        this.graph.setUxState('base');
        this.ux.setUxState('base');
        return true;
    }

    public addSimpleNode() {
        if (!this.ux.mousePosition || this.isWidgetOpen) return;
        // Capture the creation position before the form takes focus.
        const position = [...this.ux.mousePosition];
        this.controls2d.enabled = this.controls3d.enabled = false;
        this.ux.keyboard.fetch();
        this.AddNodeWidget.open('', (name) => {
            const body = this.graph.addNode(position, name);
            if (body) this.scene.add(body);
        }, () => {
            this.historyDirty = true;
            this.controls2d.enabled = this.view === '2d';
            this.controls3d.enabled = this.view === '3d';
            this.renderer.domElement.focus({ preventScroll: true });
        });
    }

    public addContainer() {
        if (this.isWidgetOpen || !this.graph.isMultiSelected) return;
        // The dialog submits later: preserve the members independently of selection.
        const members = [...this.graph.state.selected];
        if (!members.every(index => this.graph.canStack(index))) return;
        this.controls2d.enabled = this.controls3d.enabled = false;
        this.ux.keyboard.fetch();
        this.AddContainerWidget.open('', (name) => {
            this.scene.add(this.graph.addContainer(members, name));
            this.deselect();
        }, () => {
            this.historyDirty = true;
            this.controls2d.enabled = this.view === '2d';
            this.controls3d.enabled = this.view === '3d';
            this.renderer.domElement.focus({ preventScroll: true });
        });
    }

    public addNote() {
        if (this.isWidgetOpen) return;
        const result = this.graph.checkPosition(this.ux.mousePosition);
        const index = this.graph.state.selected[0] ?? (result?.kind === 'node' ? result.index : undefined);
        const node = index === undefined ? undefined : this.graph.nodes[index];
        if (!node) return;
        const position = [...node.location];
        this.controls2d.enabled = this.controls3d.enabled = false;
        this.ux.keyboard.fetch();
        this.AddNoteWidget.open('', (content) => {
            this.graph.addNote(position, content);
        }, () => {
            this.historyDirty = true;
            this.controls2d.enabled = this.view === '2d';
            this.controls3d.enabled = this.view === '3d';
            this.renderer.domElement.focus({ preventScroll: true });
        });
    }

    public addMedia() {
        if (this.isWidgetOpen) return;
        const index = this.graph.state.selected[0];
        const node = index === undefined ? undefined : this.graph.nodes[index];
        if (!node) return;
        this.controls2d.enabled = this.controls3d.enabled = false;
        this.ux.keyboard.fetch();
        this.AddMediaWidget.open('', filename => {
            void new THREE.TextureLoader().loadAsync(mediaUrl(filename)).then(texture => {
                if (!this.graph.nodes.includes(node)) { texture.dispose(); return; }
                node.addMedia(filename, texture);
                node.stateQueue.media.unshift(node.stateQueue.media.pop()!);
                this.setLook(node.index, 'media');
                this.historyDirty = true;
                this.deselect();
            }).catch(error => {
                console.error('Cannot add PNG:', error);
                this.cmd = `:image failed: ${filename}`;
            });
        }, () => {
            this.historyDirty = true;
            this.controls2d.enabled = this.view === '2d';
            this.controls3d.enabled = this.view === '3d';
            this.renderer.domElement.focus({ preventScroll: true });
        });
    }

    public addFace() {
        if (this.isWidgetOpen) return;
        const index = this.graph.state.selected[0];
        const node = index === undefined ? undefined : this.graph.nodes[index];
        if (!node) return;
        this.controls2d.enabled = this.controls3d.enabled = false;
        this.ux.keyboard.fetch();
        this.AddFaceWidget.open('', ({ content, attributes }) => {
            // Capture the node before opening the asynchronous form.
            if (!this.graph.nodes.includes(node)) return;
            node.addFace(content, attributes);
            // Show the new face now, then resume the existing cycle order.
            node.stateQueue.faces.unshift(node.stateQueue.faces.pop()!);
            this.setLook(node.index, 'face');
            this.graph.updateEdges();
            this.deselect();
        }, () => {
            this.historyDirty = true;
            this.controls2d.enabled = this.view === '2d';
            this.controls3d.enabled = this.view === '3d';
            this.renderer.domElement.focus({ preventScroll: true });
        });
    }

    private setLook(index: number, look: T.NodeLook) {
        const [newbody, oldbody] = this.graph.setNodeLook(index, look);
        // Remove first, and never remove a mesh we are keeping (one-note cycles).
        if (oldbody && oldbody !== newbody) this.scene.remove(oldbody);
        if (newbody) this.scene.add(newbody);
    }

    addMesh(m: THREE.Mesh) { this.scene.add(m); }

    setView(view: '2d' | '3d') {
        this.view = view;
        this.ux.setView(view);
        this.controls3d.enabled = !this.editorOpen && view === '3d';
        this.controls2d.enabled = !this.editorOpen && view === '2d';
        // this.pointgrid.visible = view === '3d';
        // this.grid2d.visible = view === '2d';
    }

    toggle2dgrid() {
        if (this.view == '2d') {
            // this.grid2d.visible = this.grid2d.visible? false: true;
        }
    }
    resize() {
        const width = window.innerWidth;
        const height = window.innerHeight;
        this.camera3d.aspect = width / height;
        this.camera3d.updateProjectionMatrix();
        this.camera2d.left = -C.CAMERA2D_INIT * width / height;
        this.camera2d.right = C.CAMERA2D_INIT * width / height;
        this.camera2d.top = C.CAMERA2D_INIT;
        this.camera2d.bottom = -C.CAMERA2D_INIT;
        this.camera2d.updateProjectionMatrix();
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.setSize(width, height);
    }

    private alignCamera2d() {
        const { workplane, offset } = this.ux.grid;
        if (this.cameraPlane === workplane && this.cameraPlaneOffset === offset) return;
        if (this.cameraPlane === workplane) {
            // Scrolling slices translates the view without resetting pan or zoom.
            const shift = new THREE.Vector3();
            const distance = offset - this.cameraPlaneOffset;
            switch (workplane) {
                case 'xy': shift.z = distance; break;
                case 'xz': shift.y = distance; break;
                case 'yz': shift.x = distance; break;
            }
            this.camera2d.position.add(shift);
            this.controls2d.target.add(shift);
            this.cameraPlaneOffset = offset;
            this.camera2d.updateMatrixWorld();
            return;
        }
        const target = new THREE.Vector3();
        switch (workplane) {
            case 'xy':
                target.z = offset;
                this.camera2d.up.set(0, 1, 0);
                this.camera2d.position.set(0, 0, offset + C.CAMERA2D_INIT);
                break;
            case 'xz':
                target.y = offset;
                this.camera2d.up.set(0, 0, -1);
                this.camera2d.position.set(0, offset + C.CAMERA2D_INIT, 0);
                break;
            case 'yz':
                target.x = offset;
                this.camera2d.up.set(0, 1, 0);
                this.camera2d.position.set(offset - C.CAMERA2D_INIT, 0, 0);
                break;
        }
        this.controls2d.target.copy(target);
        this.camera2d.lookAt(target);
        this.cameraPlane = workplane;
        this.cameraPlaneOffset = offset;
    }

    private followCursor() {
        if (this.ux.mode !== 'keyboard' || !this.ux.mousePosition) return;
        const camera = this.view === '3d' ? this.camera3d : this.camera2d;
        const controls = this.view === '3d' ? this.controls3d : this.controls2d;

        // Translate camera and orbit center together: preserve the viewing
        // direction, distance, and zoom while centering the cursor.
        this.followDelta.subVectors(this.cursor.body.position, controls.target);
        camera.position.add(this.followDelta);
        controls.target.copy(this.cursor.body.position);
        camera.updateMatrixWorld();
    }

    private rotateCamera3d(direction: string) {
        if (this.view !== '3d') return;
        const rotation = rotations[direction];
        if (!rotation) return;
        const [axis, sign] = rotation;
        const target = this.ux.mousePosition
            ? new THREE.Vector3(...this.ux.mousePosition)
            : this.controls3d.target.clone();
        // Orbit around the cursor, preserving distance and zoom. Positive
        // angles are counter-clockwise looking from the positive world axis
        // toward the pivot (the right-hand rule).
        const offset = this.camera3d.position.clone().sub(this.controls3d.target);
        offset.applyAxisAngle(axis, sign * C.CAMERA_ROTATION_STEP);
        this.controls3d.target.copy(target);
        this.camera3d.position.copy(target).add(offset);
        this.camera3d.lookAt(target);
        this.camera3d.updateMatrixWorld();
    }

    private edit() {
        if (this.isWidgetOpen) return;
        const result = this.graph.checkPosition(this.ux.mousePosition);
        const index = this.graph.state.selected[0] ?? (result?.kind === 'node' ? result.index : undefined);
        const node = index === undefined ? undefined : this.graph.nodes[index];
        if (!node || node.look === 'media') return;
        const note = node.activeNote;
        const face = node.activeFace;
        if ((node.look === 'note' && !note) || (node.look === 'face' && !face)) return;
        this.controls2d.enabled = this.controls3d.enabled = false;
        this.ux.keyboard.fetch();
        const onClose = () => {
            this.historyDirty = true;
            this.controls2d.enabled = this.view === '2d';
            this.controls3d.enabled = this.view === '3d';
            this.renderer.domElement.focus({ preventScroll: true });
        };
        const exists = () => this.graph.nodes.includes(node);
        switch (node.look) {
            case 'base':
            case 'name':
                this.AddNodeWidget.open(node.name, name => {
                    if (!exists()) return;
                    node.name = name;
                    node.toggleNodeName(node.isNameVisible);
                    this.graph.updateEdges();
                }, onClose);
                break;
            case 'note': {
                const hasTitle = !!note!.title;
                const text = hasTitle ? `${note!.title}\n${note!.content}` : note!.content;
                this.AddNoteWidget.open(text, value => {
                    if (!exists() || !node.notes.includes(note!)) return;
                    const lines = value.split('\n');
                    note!.updateContent(hasTitle ? lines.slice(1).join('\n') : value,
                        hasTitle ? lines[0] : '');
                    this.graph.updateEdges();
                }, onClose);
                break;
            }
            case 'face':
                this.AddFaceWidget.open({ content: face!.content, attributes: [...face!.attributes] }, value => {
                    if (!exists() || !node.faces.includes(face!)) return;
                    face!.updateFace(value.content, value.attributes);
                    this.graph.updateEdges();
                }, onClose);
                break;
        }
    }

    private navigateQuadrant(key: string, camera: THREE.Camera) {
        if (key === 'q') {
            this.quadrant.close();
            this.graph.setUxState('base'); this.ux.setUxState('base');
        } else {
            const starting = key === 'x';
            if (starting && (this.graph.uxstate !== 'base' || this.graph.isGrabbed)) {
                this.cmd = ':quadrant unavailable: return to base and release grab';
                return;
            }
            this.ux.mode = 'keyboard';
            this.ux.mousePosition ??= [0, 0, 0];
            const result = starting
                ? this.quadrant.start(this.graph.nodes, this.ux.mousePosition, this.view, this.ux.planeref, camera)
                : this.quadrant.choose(key);
            this.graph.setUxState('quadrant'); this.ux.setUxState('quadrant');
            if (result) this.ux.mousePosition = result.position;
            if (result?.node) {
                if (this.view === '2d') {
                    const axis = { xy: 2, xz: 1, yz: 0 }[this.ux.planeref];
                    this.ux.setPlane(this.ux.planeref, result.position[axis]);
                }
                this.graph.deselectAll(); this.graph.selectNode(result.node.index);
                this.graph.setUxState('node-visual'); this.ux.setUxState('node-visual');
                this.quadrant.close();
            }
        }
        const active = this.graph.uxstate === 'quadrant';
        if (active) this.cmd = ':quadrant ' + this.quadrant.prompt;
        this.controls2d.enabled = !active && this.view === '2d';
        this.controls3d.enabled = !active && this.view === '3d';
    }

    public deleteVisual(id: string) {
        if (this.grabbedVisual?.id === id) this.grabbedVisual = undefined;
        this.graph.deleteVisual(id);
        if (this.selectedVisual === id) this.deselect();
    }

    private refreshCanvasSelection() {
        const count = this.graph.state.selected.length + this.selectedVisualStacks.size;
        const state = count > 1 || this.selectedVisualStacks.size ? 'graph-visual' : count ? 'node-visual' : 'base';
        this.graph.setUxState(state);
        this.ux.setUxState(this.selectedVisual || this.selectedVisualLink ? 'visual-object' : state);
    }

    private selectAtCursor(camera: THREE.Camera, mouseMode: boolean) {
        const pointer = mouseMode ? this.ux.mouse.get2DPosition() : null;
        const part = this.partAtArrangementCursor(camera, pointer);
        const previousLink = this.selectedVisualLink;
        this.selectedVisualLink = undefined;
        if (part) {
            if (this.graph.state.selected.includes(part.index)) this.graph.deselectNode(part.index);
            else this.graph.selectNode(part.index);
        } else {
            const visual = this.visualAt(camera, pointer);
            if (visual) this.selectedVisual = this.selectedVisual === visual.id ? undefined : visual.id;
            else {
                const cursor = pointer ?? (this.ux.mousePosition
                    ? new THREE.Vector3(...this.ux.mousePosition).project(camera) : undefined);
                const canvas = this.renderer.domElement;
                const link = cursor && this.visualScene.pickLink(cursor, camera, canvas.clientWidth, canvas.clientHeight);
                if (link) {
                    this.deselect();
                    if (link !== previousLink) this.selectedVisualLink = link;
                } else {
                    const stack = this.sequenceTarget(camera, mouseMode);
                    if (stack && 'nodeIndices' in stack) {
                        if (this.selectedVisualStacks.delete(stack.id)) stack.pushState('base');
                        else {
                            this.selectedVisualStacks.add(stack.id);
                            stack.pushState('selected');
                        }
                    }
                }
            }
        }
        this.refreshCanvasSelection();
    }

    private changeSelectedVisualLinks(remove: boolean) {
        const target = this.selectedVisual;
        if (!target) return;
        const inputs: VisualSource[] = [];
        for (const index of this.graph.state.selected) {
            const node = this.graph.nodes[index];
            if (node?.kind !== 'function' && node?.notes.length) inputs.push({ kind: 'part', source: node.id });
        }
        for (const id of this.selectedVisualStacks) {
            if (this.graph.visualSource({ kind: 'stack', source: id })) inputs.push({ kind: 'stack', source: id });
        }
        if (!inputs.length) {
            this.onSequenceLinkMessage?.('Use v to select the parts or stacks you want to connect.', true);
            return;
        }
        let changed = 0;
        for (const input of inputs) {
            if (remove ? this.graph.removeVisualLink(input, target) : this.graph.addVisualLink(input, target)) changed++;
        }
        if (changed) {
            const name = this.graph.visualObjects.find(visual => visual.id === target)?.name;
            this.deselect();
            this.onSequenceLinkMessage?.(`${remove ? 'Removed' : 'Added'} ${changed} input ${changed === 1 ? 'link' : 'links'} ${remove ? 'from' : 'to'} ${name}.`);
        } else this.onSequenceLinkMessage?.(remove ? 'The selected sources have no links to this visual.' : 'The selected sources are already linked.');
    }

    private toggleCanvasMix(node: G.Node | undefined, key: 'muted' | 'solo') {
        if (!node?.notes.length || node.kind === 'function' || !this.onTogglePartMix) return;
        this.deselect();
        this.onTogglePartMix(node, key);
    }

    public deselect() {
        this.selectedVisual = undefined;
        this.selectedVisualLink = undefined;
        for (const stack of this.graph.containers) {
            if (this.selectedVisualStacks?.has(stack.id)) stack.pushState('base');
        }
        this.selectedVisualStacks?.clear();
        this.graph.setUxState('base');
        this.ux.setUxState('base');
        this.graph.deselectAll();
    }

    call(activeSequenceSteps?: ReadonlySet<string>, visualClock?: VisualClock, time = 0) {
        // this.command = this.ux.track(this.input);
        if (this.command === "toggle-view") {
            this.setView(this.view === '3d' ? '2d' : '3d');
        }


        if (this.view === '2d') this.alignCamera2d();
        const controls = this.view === '3d' ? this.controls3d : this.controls2d;
        const camera = this.view === '3d' ? this.camera3d : this.camera2d;
        controls.update();
        camera.updateMatrixWorld();

        // Capture mouse mode before key decoding switches to keyboard mode.
        const mouseMode = this.ux.mode === 'mouse';
        // ux code
        const code: uxlib.Command = this.isWidgetOpen
            ? { on: false, arg1: '', arg2: '' }
            : this.ux.update(camera, this.graph.isPairSelected);


        if (code.on) {
            this.historyDirty = true;
            this.cmd = `:${code.arg1}.${code.arg2}`;
            if (code.arg3) this.cmd += ` x${code.arg3}`;

            if (code.arg1 === 'quadrant') {
                this.navigateQuadrant(code.arg2, camera);
            } else if (code.arg1 === 'move2d') {
                // Keyboard input works even before
                // the mouse has entered the canvas.
                this.ux.mousePosition ??= [0, 0, 0];
                this.ux.move2d(code.arg2, code.arg3?Number(code.arg3):0);
            } else if (code.arg1 === 'rotate') {
                this.rotateCamera3d(code.arg2);
            } else if (code.arg1 === 'toggle') {

                if (code.arg2 === 'grid') {
                    if (this.view == '2d') this.toggleHelper2d();
                    else this.toggleHelper3d();
                    console.log("toggling");
                } else if (code.arg2 === 'containers') {
                    this.graph.containers.forEach(container => container.toggle());
                } else if (code.arg2 === 'dim') {
                    this.setView(this.view === '2d'?'3d':'2d');
                } else if (code.arg2 === 'style') {
                    this.ux.grid.setStyle(this.ux.grid.style === 'lines'?'points':'lines')
                } else if (code.arg2 === 'grid-scale') {
                    this.ux.toggleGridScale();
                } else if (code.arg2 === 'name') {
                    if (this.graph.nodes.length === 0) return;
                    let f = this.graph.nodes[0].isNameVisible;
                    this.graph.nodes.forEach(x=>x.toggleNodeName(!f));
                }
            } else if (code.arg1 === 'ux') {

                if (code.arg2 === 'add-visual') {
                    this.onAddVisual?.();
                } else if (code.arg2 === 'edit-visual') {
                    const visual = this.visualAt(camera, mouseMode ? this.ux.mouse.get2DPosition() : null);
                    if (visual) this.onEditVisual?.(visual.id);
                } else if (code.arg2 === 'link-visual' || code.arg2 === 'unlink-visual') {
                    this.changeVisualLinkAtCursor(camera, mouseMode, code.arg2 === 'unlink-visual');
                } else if (code.arg2 === 'link-sequence') {
                    if (!this.graph.isGrabbed) this.linkSequenceAtCursor(camera, mouseMode);
                } else if (code.arg2 === 'unlink-sequence') {
                    if (!this.graph.isGrabbed) this.unlinkSequenceAtCursor(camera, mouseMode);
                } else if (code.arg2 === 'detach-stack-member') {
                    if (!this.graph.isGrabbed) this.detachStackMemberAtCursor(camera, mouseMode);
                } else if (code.arg2 === 'yank-node') {
                    const pointer = mouseMode ? this.ux.mouse.get2DPosition() : null;
                    const target = this.partAtArrangementCursor(camera, pointer) ?? this.stackAtCursor(camera, pointer);
                    if (target && this.graph.yank(target)) this.yankFlash = { id: target.id, until: time + 650 };
                } else if (code.arg2 === 'paste-node') {
                    const body = this.graph.pasteNode(this.ux.mousePosition);
                    if (body) { this.scene.add(body); this.deselect(); }
                } else if (code.arg2 === 'quadrant') {
                    this.navigateQuadrant('x', camera);
                } else if (code.arg2 === 'undo') {
                    this.undo();
                } else if (code.arg2 === 'redo') {
                    this.redo();
                } else if (code.arg2 === 'grab') {
                    if (this.graph.isGrabbed) {
                        const stack = this.graph.dropGrab(this.ux.mousePosition, this.view, this.ux.grid.workplane);
                        if (stack) this.onSequenceLinkMessage?.(`Added part to ${stack.name}.`);
                    }
                    else if (!this.grabVisual(camera, mouseMode)) {
                        const pointer = mouseMode ? this.ux.mouse.get2DPosition() : null;
                        const card = this.partAtArrangementCursor(camera, pointer);
                        const stack = card ? undefined : this.stackAtCursor(camera, pointer);
                        this.graph.grab(this.ux.mousePosition, stack);
                        if (stack && this.graph.isGrabbed && mouseMode) this.ux.setMouse();
                    }
                } else if (code.arg2 === 'save') {
                    this.onSaveProject?.();
                } else if (code.arg2 === 'load') {
                    this.onOpenProject?.();
                } else if (code.arg2 === 'add-function') {
                    this.onAddFunction?.();
                } else if (code.arg2 === 'add') {
                    this.onAddPart?.();
                } else if (code.arg2 === 'zoomin' || code.arg2 === 'zoomout') {
                    // Larger zoom shows a smaller area; division reverses the step.
                    const factor = code.arg2 === 'zoomin' ? 1.1 : 1 / 1.1;
                    camera.zoom = THREE.MathUtils.clamp(camera.zoom * factor, 0.1, 20);
                    camera.updateProjectionMatrix();
                } else if (code.arg2 === 'mouse') { this.ux.setMouse();
                } else if (code.arg2 === 'container') {
                    this.ux.setMouse();

                } else if (code.arg2 === 'visual') {
                    this.selectAtCursor(camera, mouseMode);
                } else if (code.arg2 === 'visual-mute' || code.arg2 === 'visual-solo') {
                    const node = this.partAtArrangementCursor(camera, mouseMode ? this.ux.mouse.get2DPosition() : null);
                    this.toggleCanvasMix(node, code.arg2 === 'visual-mute' ? 'muted' : 'solo');
                }

            } else if (code.arg1 === 'visual-object' && this.selectedVisualLink) {
                if (code.arg2 === 'delete') {
                    const link = this.graph.visualLinks.find(candidate => candidate.id === this.selectedVisualLink);
                    if (link) this.graph.removeVisualLink(link, link.target);
                    this.deselect();
                } else if (code.arg2 === 'edit') {
                    this.onEditVisualLink?.(this.selectedVisualLink);
                } else if (code.arg2 === 'quit') {
                    this.deselect();
                }
            } else if (code.arg1 === 'visual-object' && this.selectedVisual) {
                if (code.arg2 === 'link' || code.arg2 === 'unlink') {
                    this.changeSelectedVisualLinks(code.arg2 === 'unlink');
                } else if (code.arg2 === 'delete') {
                    this.deleteVisual(this.selectedVisual);
                } else if (code.arg2 === 'edit') {
                    this.onEditVisual?.(this.selectedVisual);
                } else if (code.arg2 === 'quit') {
                    this.deselect();
                }
            } else if (code.arg1 === 'visual') {

                if (code.arg2 === 'quit' && (this.graph.uxstate === 'node-visual' ||
                    this.graph.uxstate === 'graph-visual')) { this.deselect(); }
                else if (code.arg2 === 'mute' || code.arg2 === 'solo') {
                    const node = this.graph.nodes[this.graph.state.selected[0]];
                    this.toggleCanvasMix(node, code.arg2 === 'mute' ? 'muted' : 'solo');
                } else if (code.arg2 === 'cycle-edge' && this.graph.uxstate === 'node-visual') {
                    this.graph.cycleEdge(this.ux.mousePosition);
                } else if (code.arg2 === 'delete-edge' && this.graph.uxstate === 'node-visual') {
                    this.graph.deleteSelectedEdge();
                } else if (code.arg2 === 'add-media' && this.graph.uxstate === 'node-visual') {
                    this.addMedia();
                } else if (code.arg2 === 'cycle-media' && this.graph.uxstate === 'node-visual') {
                    const index = this.graph.state.selected[0];
                    if (index !== undefined) this.setLook(index, 'media');
                } else if (code.arg2 === 'delete-media') {
                    const index = this.graph.state.selected[0];
                    if (index !== undefined) { this.graph.nodes[index]?.deleteMedia(); this.graph.updateEdges(); }
                } else if (code.arg2 === 'add-face' && this.graph.uxstate === 'node-visual') {
                    this.addFace();
                } else if (code.arg2 === 'cycle-face' && this.graph.uxstate === 'node-visual') {
                    const index = this.graph.state.selected[0];
                    if (index !== undefined) this.setLook(index, 'face');
                } else if (code.arg2 === 'delete-face') {
                    const index = this.graph.state.selected[0];
                    const node = index === undefined ? undefined : this.graph.nodes[index];
                    if (node) { node.deleteFace(); this.graph.updateEdges(); }
                } else if (code.arg2 === 'cycle-note' && this.graph.uxstate === 'node-visual') {
                    const result = this.graph.checkPosition(this.ux.mousePosition);
                    const index = this.graph.state.selected[0] ??
                        (result?.kind === 'node' ? result.index : undefined);
                    if (index !== undefined) { this.setLook(index, 'note'); }
                    this.graph.deselectAll();
                } else if (code.arg2 === 'cycle-base' && this.graph.uxstate === 'node-visual') {
                    const result = this.graph.checkPosition(this.ux.mousePosition);
                    const index = this.graph.state.selected[0] ??
                        (result?.kind === 'node' ? result.index : undefined);
                    if (index !== undefined) {
                        this.setLook(index, 'base');
                    }
                    this.graph.deselectAll();
                } else if (code.arg2 === 'add-note' && this.graph.uxstate === 'node-visual') {
                    this.addNote();
                    this.deselect();
                } else if (code.arg2 === 'add-edge') {
                    const features = code.arg3 === undefined ? 0 : Number(code.arg3);
                    if (this.selectedVisualStacks.size) {
                        this.onSequenceLinkMessage?.('Select a visual object with v to connect stacks.', true);
                    } else if (features === 0 || features === 1 || features === 2 || features === 3) {
                        this.addSelectedEdge(features);
                    }
                } else if (code.arg2 === 'edit') {
                    const result = this.graph.checkPosition(this.ux.mousePosition);
                    const node = this.graph.nodes[this.graph.state.selected[0] ?? result?.index];
                    if (node?.notes[0] && this.onEditPart) this.onEditPart(node);
                    else if (node) this.edit();
                } else if (code.arg2 === 'delete-node') {
                    const body = this.graph.deleteNode(this.ux.mousePosition);
                    if (body) {
                        this.scene.remove(body);
                        this.deselect();
                    }
                } else if (code.arg2 === 'delete-note') {
                    const body = this.graph.deleteNote(this.ux.mousePosition);
                    if (body) this.scene.remove(body);
                } else if (code.arg2 === 'add-container' && this.graph.isMultiSelected) {
                    this.addContainer();
                }

            }
        }

        if (!this.isWidgetOpen) {
            this.graph.updateGrab(this.ux.mousePosition);
            if (this.grabbedVisual && this.ux.mousePosition) {
                const visual = this.graph.visualObjects.find(item => item.id === this.grabbedVisual?.id);
                if (visual) visual.position = this.labelPosition.fromArray(this.ux.mousePosition).add(this.grabbedVisual.offset).toArray();
            }
        }
        this.cursor.body.visible = this.ux.mousePosition !== null;
        // Keep the cursor proportional to the active grid, including scale toggles.
        // const cursorRadius = C.GRID_SPACING * C.CURSOR_GRID_DIAMETER_RATIO / 2;
        // this.cursor.body.scale.setScalar(cursorRadius / C.POINTER_SIZE);
        this.cursor.body.scale.setScalar(C.POINTER_SIZE);
        // Refresh hover once, including when the cursor leaves the canvas.
        const index = this.graph.hover(
            this.isWidgetOpen ? null : this.ux.mousePosition,
        );
        if (this.ux.mousePosition) {
            if (index !== undefined) {
                this.cursor.body.visible = false;
            }

            this.cursor.body.position.set(...this.ux.mousePosition);
            this.ux.grid.setFadeCenter(this.cursor.body.position);
        }
        // A command can change views this frame; align and follow the new view.
        if (this.view === '2d') this.alignCamera2d();
        this.followCursor();
        this.texthud.update(this.ux.keyboard.getHistory());
        this.loghud.update(`${this.ux.uxstate} ${this.cmd}`);

        const renderCamera = this.view === '3d' ? this.camera3d : this.camera2d;
        this.quadrant.updateHints(renderCamera, this.renderer.domElement.clientHeight);
        this.graph.updateContainers(this.view, this.ux.grid.workplane, renderCamera);
        this.graph.updateEdges(renderCamera);
        this.graph.updateDepthFade(this.ux.grid.workplane, this.ux.grid.offset, this.view === '2d');
        this.updateNodeLabel(renderCamera);
        if (this.historyDirty && !this.isWidgetOpen && !this.graph.isGrabbed && !this.grabbedVisual) {
            this.history.record();
            this.historyDirty = false;
        }
        if (visualClock) this.visualScene.update(this.scene, this.graph, renderCamera, this.view, time, visualClock,
            this.grabbedVisual?.id ?? this.visualFocus ?? this.selectedVisual, this.pendingVisualLink?.input, this.selectedVisualLink);
        this.renderer.render(this.scene, renderCamera);
        if (this.yankFlash && time >= this.yankFlash.until) this.yankFlash = undefined;
        const yank = this.yankFlash && { id: this.yankFlash.id, opacity: Math.min(1, (this.yankFlash.until - time) / 300) };
        this.connectionOverlay.draw(this.graph, renderCamera, activeSequenceSteps, this.sequenceStart, yank);
    }

    public toggleHelper2d() { this.ux.toggleHelper2d(); }
    public toggleHelper3d() { this.ux.toggleHelper3d(); }
}


