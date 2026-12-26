import type { VisualObjectData, VisualLinkData, VisualSource } from './visual-model.js';
import { arrangementRoots, sequenceProblem } from './arrangement.js';
import type { SequenceEdge } from './arrangement.js';
import { NodeMedia, mediaUrl } from './media.js';
import { hasSoloParts, partIsAudible } from './part-mix.js';
export { NodeMedia } from './media.js';
import * as THREE from 'three';
import * as C from './constants.js';
import * as utils from './utils.js';
import * as T from './types.js';
import type { WorkPlane } from './uxlib.js';
import { Edge } from './graphlib.js';
import { Container } from './container.js';
export { Container } from './container.js';
import { parseGraphJson, type GraphJson } from './graph-json.js';
import { palette, partTint } from './themes.js';


const MIN_DISTANCE = 0.1;

// ------------------------------------------------------------
// ------------------------------------------------------------


function defaultNodeMesh(): THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial> {
    const nodeGeometry = new THREE.SphereGeometry(...C.DEFAULT_NODE_SIZE);
    const nodeMaterial = new THREE.MeshBasicMaterial({
        color: C.DEFAULT_NODE_COLOR, transparent: true,
    });
    return new THREE.Mesh(nodeGeometry, nodeMaterial);
}

// ------------------------------------------------------------
// NODE FACES

class NodeNote {
    public title: string = '';
    public content: string = '';
    public location: number[];
    public index: number;
    public readonly body = defaultNodeMesh();
    private nameSprite: THREE.Sprite | null = null;
    private visualSprite?: THREE.Sprite;
    private state: T.GraphElementState = 'base';
    private scrollOffset = 0;
    private maxScroll = 0;
    private rows: string[];
    private readonly borderRadius: number;
    public get sprite(): THREE.Sprite | null { return this.visualSprite ?? this.nameSprite; }
    public get isScrollable(): boolean { return !this.visualSprite && this.maxScroll > 0; }


    constructor(location: number[], index: number,
                content: string, title: string, rows: string[] = [],
                borderRadius = C.NOTE_BORDER_RADIUS) {
        this.rows = rows;
        this.borderRadius = borderRadius;
        this.index = index;
        this.location = [...location];
        if (this.location.length < 3) {
            throw new Error("location array is too short");
        }
        this.body.position.x = this.location[0];
        this.body.position.y = this.location[1];
        this.body.position.z = this.location[2];
        this.title = title;
        this.content = content;
        this.body.name = title || content;
        this.body.material.visible = false;
        this.nameSprite = this.createNameSprite();
        this.body.add(this.nameSprite);
    }

    /** Redraw the same card body, retaining references and releasing the old texture. */
    public updateContent(content: string, title = this.title, rows = this.rows) {
        this.content = content;
        this.title = title;
        this.rows = [...rows];
        this.scrollOffset = 0;
        this.body.name = title || content;
        this.disposeNameSprite();
        this.nameSprite = this.createNameSprite();
        this.body.add(this.nameSprite);
        this.nameSprite.visible = !this.visualSprite;
    }

    private wrapText(context: CanvasRenderingContext2D, text: string, width: number,
                     startswith: string=''): string[] {
        const continuation = ' '.repeat(startswith.length);
        const availableWidth = width - Math.max(context.measureText(startswith).width,
            context.measureText(continuation).width);
        return text.split(/\r\n?|\n/).flatMap(paragraph => {
            if (!paragraph.trim()) return [''];
            const lines: string[] = [];
            let line = '';
            for (const word of paragraph.trim().split(/\s+/)) {
                const candidate = line ? `${line} ${word}` : word;
                if (context.measureText(candidate).width <= availableWidth) {
                    line = candidate;
                    continue;
                }
                if (line) { lines.push(line); line = ''; }
                // Break long URLs/words that cannot fit even on an empty line.
                for (const character of word) {
                    if (line && context.measureText(line + character).width > availableWidth) {
                        lines.push(line);
                        line = '';
                    }
                    line += character;
                }
            }
            if (line) lines.push(line);
            return lines.map((line, index) => (index === 0 ? startswith : continuation) + line);
        });
    }

    public scrollBy(delta: number) {
        if (!Number.isFinite(delta) || !this.nameSprite?.material.map) return;
        const next = THREE.MathUtils.clamp(this.scrollOffset + delta, 0, this.maxScroll);
        if (next === this.scrollOffset) return;
        this.scrollOffset = next;
        const texture = this.nameSprite.material.map;
        this.drawNoteCanvas(texture.image as HTMLCanvasElement);
        texture.needsUpdate = true;
    }

    private drawNoteCanvas(canvas: HTMLCanvasElement) {
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Cannot create node note canvas');
        const borderWidth = C.NOTE_BORDER_WIDTH;
        const radius = this.borderRadius;
        if (![borderWidth, radius, C.NOTE_PADDING].every(value => Number.isFinite(value) && value >= 0)) {
            throw new Error('Note border width, radius, and padding must be nonnegative finite numbers');
        }
        const padding = borderWidth + C.NOTE_PADDING;
        const maxWidth = Math.floor(C.NOTE_MAX_WIDTH);
        const maxHeight = Math.floor(C.NOTE_MAX_HEIGHT);
        if (!Number.isFinite(maxWidth) || !Number.isFinite(maxHeight) ||
            maxWidth <= padding * 2 + 48 || maxHeight < padding * 2 + 64) {
            throw new Error('Note dimensions must fit padding and at least one text line');
        }
        const font = `${C.NOTE_FONT_SIZE}px system-ui, sans-serif`;
        context.font = font;
        // const text = this.title ? `${this.title}\n${this.content}` : this.content;
        const text = this.title && !this.rows.length ? `${this.title}\n${this.content}` : this.content;
        const lines = this.wrapText(context, text, maxWidth - padding * 2);
        const dividers: number[] = [];
        for (const row of this.rows) {
            dividers.push(lines.length);
            lines.push(...this.wrapText(context, row, maxWidth - padding * 2,
                                        C.CIRC_LITERAL + ' '));
            // lines.push(' ');
        }
        canvas.width = Math.min(maxWidth, Math.max(1, Math.ceil(
            Math.max(...lines.map(line => context.measureText(line).width)) + padding * 2)));
        canvas.height = Math.min(maxHeight, Math.ceil(lines.length * 64 + padding * 2));
        const visibleHeight = canvas.height - padding * 2;
        this.maxScroll = Math.max(0, lines.length * 64 - visibleHeight);
        this.scrollOffset = THREE.MathUtils.clamp(this.scrollOffset, 0, this.maxScroll);
        // Draw actual text colors onto the texture so the border is not tinted.
        context.font = font;
        context.fillStyle = palette.paper;
        context.beginPath();
        context.roundRect(0, 0, canvas.width, canvas.height, radius);
        context.fill();
        context.fillStyle = palette.ink;
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.save();
        context.beginPath();
        context.rect(padding, padding, canvas.width - padding * 2, visibleHeight);
        context.clip();
        lines.forEach((line, index) => {
            const y = padding + index * 64 + 32 - this.scrollOffset;
            if (y + 32 >= padding && y - 32 <= padding + visibleHeight) {
                const attribute = dividers.length > 0 && index >= dividers[0];
                context.textAlign = attribute ? 'left' : 'center';
                context.font = index === 0 && this.title && !this.rows.length ? `600 ${font}` : font;
                context.fillText(line, attribute ? padding : canvas.width / 2, y);
            }
        });
        context.strokeStyle = this.body.material.color.getStyle();
        context.lineWidth = Math.max(1, borderWidth);
        for (const line of dividers) {
            const y = padding + line * 64 - this.scrollOffset;
            context.beginPath();
            context.moveTo(padding, y);
            context.lineTo(canvas.width - padding, y);
            context.stroke();
        }
        context.restore();
        if (borderWidth > 0) {
            // Interaction state determines thickness; color is only presentation.
            const isHovered = this.state === 'hovered';
            const lineWidth = Math.min(borderWidth * (isHovered ? 2 : 1), canvas.width, canvas.height);
            context.strokeStyle = this.body.material.color.getStyle();
            context.lineWidth = lineWidth;
            const inset = lineWidth / 2;
            const width = canvas.width - lineWidth;
            const height = canvas.height - lineWidth;
            context.beginPath();
            context.roundRect(
                inset, inset, width, height,
                Math.min(radius, width / 2, height / 2),
            );
            context.stroke();
        }
    }

    private createNameSprite(): THREE.Sprite {
        const canvas = document.createElement('canvas');
        this.drawNoteCanvas(canvas);

        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
            map: texture, transparent: true, depthWrite: false,
            opacity: this.body.material.opacity,
            color: 0xffffff,
        }));
        sprite.center.set(0.5, 0.5);
        const height = C.NODE_NAME_FONT_SIZE * canvas.height / 80;
        sprite.scale.set(height * canvas.width / canvas.height, height, 1);
        sprite.renderOrder = 1;
        return sprite; // Sprites automatically face the active camera.
    }

    public drawVisual(draw: (context: CanvasRenderingContext2D) => void) {
        if (!this.visualSprite) {
            const canvas = document.createElement('canvas');
            canvas.width = 480;
            canvas.height = 228;
            const map = new THREE.CanvasTexture(canvas);
            map.colorSpace = THREE.SRGBColorSpace;
            this.visualSprite = new THREE.Sprite(new THREE.SpriteMaterial({
                map, transparent: true, depthWrite: false, opacity: this.body.material.opacity,
            }));
            this.visualSprite.scale.set(33, 15.675, 1);
            this.visualSprite.renderOrder = 1;
            this.body.add(this.visualSprite);
            if (this.nameSprite) this.nameSprite.visible = false;
        }
        const map = this.visualSprite.material.map!;
        draw((map.image as HTMLCanvasElement).getContext('2d')!);
        map.needsUpdate = true;
    }

    public clearVisual() {
        if (!this.visualSprite) return;
        this.visualSprite.removeFromParent();
        this.visualSprite.material.map?.dispose();
        this.visualSprite.material.dispose();
        this.visualSprite = undefined;
        if (this.nameSprite) this.nameSprite.visible = true;
    }

    public setOpacity(opacity: number) {
        this.body.material.opacity = opacity;
        if (this.nameSprite) this.nameSprite.material.opacity = opacity;
        if (this.visualSprite) this.visualSprite.material.opacity = opacity;
    }

    public changeColor(color: THREE.ColorRepresentation = C.BLACK, state = this.state) {
        this.state = state;
        this.body.material.color.set(color);
        const texture = this.nameSprite?.material.map;
        if (texture) {
            this.drawNoteCanvas(texture.image as HTMLCanvasElement);
            texture.needsUpdate = true;
        }
    }

    public makeVisible(scene: THREE.Scene) {
        scene.add(this.body);
    }
    public makeInvisible(scene: THREE.Scene) {
        scene.remove(this.body);
    }

    private disposeNameSprite() {
        if (!this.nameSprite) return;
        this.nameSprite.removeFromParent();
        this.nameSprite.material.map?.dispose();
        this.nameSprite.material.dispose();
        this.nameSprite = null;
    }

    public dispose() {
        this.clearVisual();
        this.disposeNameSprite();
        this.body.removeFromParent();
        this.body.geometry.dispose();
        this.body.material.dispose();
    }
}

// it has displayed as a header with a text box with
// the content, and then rows (class-like) with
// an attribute in each.
// AddFaceWidget get the user input to create it.
export class NodeFace extends NodeNote {
    public get head(): string { return this.title; }
    public attributes: string[];
    // Retain old file data even though methods have no editor yet.
    public methods: string[] = [];

    public updateFace(content: string, attributes: string[]) {
        this.attributes = [...attributes];
        this.updateContent(content, this.head, attributes);
    }

    constructor(location: number[], index: number, content: string,
                head: string, attributes: string[]) {
        super(location, index, content, head, [...attributes]);
        this.attributes = [...attributes];
    }
}

// ------------------------------------------------------------
// ------------------------------------------------------------



export class Node implements T.SelectableElement, T.LookableElement<T.NodeLook> {
    public id = THREE.MathUtils.generateUUID();

    public readonly body = defaultNodeMesh();
    private nameSprite: THREE.Sprite | null = null;
    private renderedName = '';
    public get isNameVisible(): boolean { return this.nameSprite?.visible ?? false; }
    public location: number[];
    public index: number;
    public name: string;
    public edgerefs: number[] = [];

    public notes: NodeNote[] = [];
    public muted = false;
    public cycles = 1;
    public solo = false;
    public kind?: 'function';
    public partDisplay: T.PartDisplay = 'code';
    public faces: NodeFace[] = [];
    public media: NodeMedia[] = [];

    public stateQueue: T.NodeStateQueue = {look: 'base', index: 0,
                                           defaults: [1, 0], faces: [],
                                           notes: [], media: [], edges: []};

    public look: T.NodeLook = 'base';
    private nodeState: T.GraphElementState = 'base';
    private baseColor = new THREE.Color(C.NOTE_BASE_COLOR);
    public get savedColor(): string { return '#' + this.baseColor.getHexString(); }
    public get state(): T.GraphElementState { return this.nodeState; }
    public get activeNote(): NodeNote | undefined {
        return this.look === 'note' ? this.notes[this.stateQueue.index] : undefined;
    }
    public get activeFace(): NodeFace | undefined {
        return this.look === 'face' ? this.faces[this.stateQueue.index] : undefined;
    }
    public get activeCard(): NodeNote | undefined { return this.activeFace ?? this.activeNote; }
    public get activeMedia(): NodeMedia | undefined {
        return this.look === 'media' ? this.media[this.stateQueue.index] : undefined;
    }
    public get activeBody(): THREE.Mesh {
        return this.activeMedia?.body ?? this.activeCard?.body ?? this.body;
    }

    constructor(location: number[], index: number, name: string="Node") {
        this.location = [...location];
        this.index = index;
        this.name = name;
        this.body.name = name;
        if (this.location.length < 3) {
            throw new Error("location array is too short");
        }
        this.body.position.x = this.location[0];
        this.body.position.y = this.location[1];
        this.body.position.z = this.location[2];
        this.changeColor(C.NOTE_BASE_COLOR);
    }

    /** World bounds of the currently displayed point, name, note or face. */
    public getBounds(target: THREE.Box3, camera?: THREE.Camera): THREE.Box3 {
        const sprite = (this.activeMedia?.sprite.visible ? this.activeMedia.sprite : undefined) ?? this.activeCard?.sprite ?? (this.isNameVisible ? this.nameSprite : null);
        if (sprite) {
            const center = sprite.getWorldPosition(new THREE.Vector3());
            const scale = sprite.getWorldScale(new THREE.Vector3());
            const right = camera ? new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0).normalize()
                : new THREE.Vector3(1, 0, 0);
            const up = camera ? new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1).normalize()
                : new THREE.Vector3(0, 1, 0);
            target.makeEmpty();
            for (const x of [0, 1]) for (const y of [0, 1]) {
                target.expandByPoint(center.clone().addScaledVector(right, (x - sprite.center.x) * scale.x)
                    .addScaledVector(up, (y - sprite.center.y) * scale.y));
            }
            return target;
        }
        this.body.updateWorldMatrix(true, false);
        if (!this.body.geometry.boundingBox) this.body.geometry.computeBoundingBox();
        return target.copy(this.body.geometry.boundingBox!).applyMatrix4(this.body.matrixWorld);
    }

    // Resolve an endpoint from the currently displayed representation.
    public getEdgeAttachment(towards: THREE.Vector3, camera: THREE.Camera | undefined,
                             target: THREE.Vector3): THREE.Vector3 {
        const sprite = (this.activeMedia?.sprite.visible ? this.activeMedia.sprite : undefined) ?? this.activeCard?.sprite ?? (this.isNameVisible ? this.nameSprite : null);
        if (sprite && camera) {
            const center = sprite.getWorldPosition(new THREE.Vector3());
            const scale = sprite.getWorldScale(new THREE.Vector3());
            const projectedCenter = center.clone().project(camera);
            const projectedOther = towards.clone().project(camera);
            // Unproject at the label's depth: the direction lies in its billboard plane.
            projectedOther.z = projectedCenter.z;
            const direction = projectedOther.unproject(camera).sub(center);
            const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0).normalize();
            const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1).normalize();
            let x = direction.dot(right);
            let y = direction.dot(up);
            if (Math.abs(x) + Math.abs(y) < 1e-8) { x = 1; y = 0; }
            const halfWidth = Math.abs(scale.x) / 2 + C.EDGE_TEXT_GAP;
            const halfHeight = Math.abs(scale.y) / 2 + C.EDGE_TEXT_GAP;
            const factor = 1 / Math.max(Math.abs(x) / halfWidth, Math.abs(y) / halfHeight);
            return target.copy(center).addScaledVector(right, x * factor).addScaledVector(up, y * factor);
        }
        const center = this.body.getWorldPosition(target);
        const direction = towards.clone().sub(center);
        const scale = this.body.getWorldScale(new THREE.Vector3());
        const radius = this.body.geometry.parameters.radius * Math.max(
            Math.abs(scale.x), Math.abs(scale.y), Math.abs(scale.z));
        if (direction.lengthSq() > 1e-12) target.addScaledVector(direction.normalize(), radius);
        return target;
    }

    public toggleNodeName(show = !this.isNameVisible) {
        if (show && (!this.nameSprite || this.renderedName !== this.name)) {
            const nextSprite = this.createNameSprite();
            this.disposeNameSprite();
            this.nameSprite = nextSprite;
            this.renderedName = this.name;
            this.body.add(nextSprite);
        }
        // Hide only the sphere material so the child sprite still renders.
        this.body.material.visible = !show;
        this.body.name = this.name;
        if (this.nameSprite) this.nameSprite.visible = show;
        // Keep the next default look opposite to the displayed default.
        this.stateQueue.defaults = show ? [0, 1] : [1, 0];
        if (this.look === 'base' || this.look === 'name') {
            this.look = this.stateQueue.look = show ? 'name' : 'base';
            this.stateQueue.index = show ? 1 : 0;
        }
    }

    public setOpacity(opacity: number) {
        if (!Number.isFinite(opacity) || opacity < 0 || opacity > 1) {
            throw new Error('Node opacity must be between 0 and 1');
        }
        this.body.material.opacity = opacity;
        // Faint foreground nodes must not completely mask deeper nodes.
        this.body.material.depthWrite = opacity === 1;
        if (this.nameSprite) this.nameSprite.material.opacity = opacity;
        this.notes.forEach(note => note.setOpacity(opacity));
        this.faces.forEach(face => face.setOpacity(opacity));
        this.media.forEach(media => media.setOpacity(opacity));
    }

    private createNameSprite(): THREE.Sprite {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Cannot create node name canvas');
        const font = '48px system-ui, sans-serif';
        context.font = font;
        canvas.width = Math.ceil(context.measureText(this.name).width) + 24;
        canvas.height = 80;
        // Resizing a canvas resets its drawing state.
        context.font = font;
        // White glyphs allow the material to tint text without redrawing it.
        context.fillStyle = '#ffffff';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillText(this.name, canvas.width / 2, canvas.height / 2);

        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
            map: texture, transparent: true, depthWrite: false,
            opacity: this.body.material.opacity,
            color: this.body.material.color,
        }));
        sprite.center.set(0.5, 0.5);
        const height = C.NODE_NAME_FONT_SIZE;
        sprite.scale.set(height * canvas.width / canvas.height, height, 1);
        sprite.renderOrder = 1;
        return sprite; // Sprites automatically face the active camera.
    }

    public addNote(content: string, title: string = '') {
        const index = this.notes.length;
        const radius = this.kind === 'function' ? C.FUNCTION_NOTE_BORDER_RADIUS : C.NOTE_BORDER_RADIUS;
        const note = new NodeNote(this.body.position.toArray(), index, content, title, [], radius);
        note.changeColor(this.body.material.color, this.state);
        note.setOpacity(this.body.material.opacity);
        this.notes.push(note);
        this.stateQueue.notes.push(index);
    }

    public addMedia(filename: string, texture?: THREE.Texture) {
        mediaUrl(filename);
        const media = new NodeMedia(this.body.position.toArray(), this.media.length, filename, texture);
        media.head = this.name;
        media.setOpacity(this.body.material.opacity); media.changeColor(this.body.material.color);
        this.media.push(media); this.stateQueue.media.push(media.index);
    }
    public deleteMedia(): THREE.Mesh | undefined { return this.deleteCard('media'); }

    public addFace(content: string, attributes: string[], head = this.name) {
        const face = new NodeFace(this.body.position.toArray(),
                                  this.faces.length, content, head, attributes);
        face.changeColor(this.body.material.color, this.state);
        face.setOpacity(this.body.material.opacity);
        this.faces.push(face);
        this.stateQueue.faces.push(face.index);
    }

    public deleteFace(): THREE.Mesh | undefined { return this.deleteCard('face'); }
    public deleteNote(): THREE.Mesh | undefined { return this.deleteCard('note'); }

    private deleteCard(look: 'note' | 'face' | 'media'): THREE.Mesh | undefined {
        if (this.look !== look) return;
        const cards = look === 'note' ? this.notes : look === 'face' ? this.faces : this.media;
        const queue = look === 'note' ? 'notes' : look === 'face' ? 'faces' : 'media';
        const index = this.stateQueue.index;
        const note = cards[index];
        if (!note) return;
        const parent = note.body.parent;
        const visible = note.body.visible;
        cards.splice(index, 1);
        cards.forEach((remaining, i) => { remaining.index = i; });
        this.stateQueue[queue] = this.stateQueue[queue]
            .filter(i => i !== index).map(i => i > index ? i - 1 : i);
        this.look = this.stateQueue.look = 'base';
        this.toggleNodeName(false);
        if (cards.length > 0) this.setLook(look);
        this.activeBody.visible = visible;
        note.dispose();
        if (parent) parent.add(this.activeBody);
        return note.body;
    }

    public setLook(look: T.NodeLook): [THREE.Mesh | undefined, THREE.Mesh | undefined] {
        const oldbody = this.activeBody; // Capture before changing the queue/state.
        let newbody: THREE.Mesh;
        let index = -1;
        if (look === 'base' || look === 'name') {
            // 'base' cycles the default representations, just as 'note' cycles notes.
            index = look === 'name' ? 1 : this.stateQueue.defaults[0];
            look = index === 0 ? 'base' : 'name';
            this.toggleNodeName(index === 1);
            newbody = this.body;
        } else if (look === 'note' || look === 'face' || look === 'media') {
            const queue = look === 'note' ? this.stateQueue.notes : look === 'face' ? this.stateQueue.faces : this.stateQueue.media;
            const nextIndex = queue[0];
            const note = (look === 'note' ? this.notes : look === 'face' ? this.faces : this.media)[nextIndex];
            if (!note) return [undefined, undefined];
            index = nextIndex;
            note.body.position.copy(this.body.position);
            newbody = note.body;
            // Serve the first entry, then move it to the end for the next call.
            queue.push(queue.shift()!);
        } else {
            // Media has no display implementation yet. Keep current look.
            return [undefined, undefined];
        }
        this.look = this.stateQueue.look = look;
        this.stateQueue.index = index;
        return [newbody, oldbody];
    }

    public pushState(state: T.GraphElementState) {
        if (state === this.nodeState) return;
        this.nodeState = state;
        this.refreshAppearance();
    }

    public changeColor(color: THREE.ColorRepresentation = C.BLACK) {
        this.baseColor.set(color);
        this.refreshAppearance();
    }

    public refreshAppearance() {
        const color = this.state === 'base' ? partTint(this.savedColor)
            : this.state === 'selected' ? palette.accent : this.state === 'grabbed' ? palette.danger : palette.keyword;
        this.body.material.color.set(color);
        this.notes.forEach(note => note.changeColor(color, this.state));
        this.faces.forEach(face => face.changeColor(color, this.state));
        this.media.forEach(media => media.changeColor(color));
        if (this.nameSprite) {
            this.nameSprite.material.color.copy(this.body.material.color);
        }
    }

    private disposeNameSprite() {
        if (!this.nameSprite) return;
        this.nameSprite.removeFromParent();
        this.nameSprite.material.map?.dispose();
        this.nameSprite.material.dispose();
        this.nameSprite = null;
    }

    public dispose() {
        this.notes.forEach(note => note.dispose());
        this.faces.forEach(face => face.dispose());
        this.media.forEach(media => media.dispose());
        this.disposeNameSprite();
        this.body.removeFromParent();
        this.body.geometry.dispose();
        this.body.material.dispose();
    }
}


// ------------------------------------------------------------




export class Graph {
    public nodes: Node[] = [];
    public edges: Edge[] = [];
    public selectedEdge: Edge | undefined;
    public containers: Container[] = [];
    public sequenceEdges: SequenceEdge[] = [];
    public visualObjects: VisualObjectData[] = [];
    public visualLinks: VisualLinkData[] = [];
    private edgeTail = new THREE.Vector3();
    private edgeHead = new THREE.Vector3();
    private tailAttachment = new THREE.Vector3();
    private headAttachment = new THREE.Vector3();
    private edgeDirection = new THREE.Vector3();
    private attachmentDirection = new THREE.Vector3();
    private fadePosition = new THREE.Vector3();
    public uxstate: T.Uxstate = 'base';
    public state: T.GraphState = { selected: [], };
    private hoveredIndex: number | undefined;
    private clipboard?: {
        nodes: GraphJson['nodes'];
        stack?: NonNullable<GraphJson['containers']>[number];
        origin: readonly number[];
    };
    private grabbed?: {
        offsets: Map<Node, THREE.Vector3>;
        stack?: { container: Container; previousState: T.GraphElementState };
    };
    public get isGrabbed(): boolean { return this.grabbed !== undefined; }
    public get isSelected() { return this.state.selected.length>0; }
    public get isPairSelected() { return this.state.selected.length === 2; }
    public get isMultiSelected() { return this.state.selected.length>1; }

    public scene?: THREE.Scene;

    constructor(scene?: THREE.Scene) { this.scene = scene; }

    public yankNode(location: number[] | null): boolean {
        const result = this.checkPosition(location);
        if (!result) return false;
        return this.yank(result.kind === 'node' ? this.nodes[result.index] : this.containers[result.index]);
    }

    public yank(target: Node | Container): boolean {
        const data = this.snapshot();
        if (target instanceof Container) {
            const stack = data.containers?.[target.index];
            if (!stack?.nodes.length) return false;
            this.clipboard = {
                stack,
                nodes: target.nodeIndices.map(index => data.nodes[index]),
                origin: [...target.location],
            };
        } else {
            const node = data.nodes[target.index];
            this.clipboard = { nodes: [node], origin: node.position };
        }
        return true;
    }

    public pasteNode(location: number[] | null): THREE.Mesh | undefined {
        if (!this.clipboard || !location || location.length !== 3 || !location.every(Number.isFinite)) return;
        if (this.checkPosition(location)?.kind === 'node') return;
        const { nodes, stack, origin } = structuredClone(this.clipboard);
        const ids = new Map<string, string>();
        for (const node of nodes) {
            node.position = [
                location[0] + (node.position[0] - origin[0]),
                location[1] + (node.position[1] - origin[1]),
                location[2] + (node.position[2] - origin[2]),
            ];
            if (this.checkPosition(node.position)?.kind === 'node') return;
            const id = THREE.MathUtils.generateUUID();
            ids.set(node.id, id);
            node.id = id;
            node.display.edgeOrder = [];
        }
        if (stack) {
            stack.id = THREE.MathUtils.generateUUID();
            stack.nodes = stack.nodes.map(id => ids.get(id)!);
        }
        const copy = new Graph();
        copy.load({ format: 'threets', version: 1, nodes, edges: [], containers: stack ? [stack] : [], selected: [] });
        const first = this.nodes.length;
        for (const node of copy.nodes) {
            node.index = this.nodes.length;
            this.nodes.push(node);
        }
        const container = copy.containers[0];
        if (!container) return copy.nodes[0].activeBody;
        container.index = this.containers.length;
        container.nodeIndices = container.nodeIndices.map(index => index + first);
        this.containers.push(container);
        for (const node of copy.nodes) this.scene?.add(node.activeBody);
        return container.body;
    }

    /** Return UTF-8-ready JSON text. Cameras/grid belong to Environment. */
    public snapshot(): GraphJson {
        return {
            format: 'threets', version: 1,
            nodes: this.nodes.map(node => ({
                id: node.id, name: node.name,
                ...(node.kind ? { kind: node.kind } : {}),
                ...(node.muted ? { muted: true } : {}),
                ...(node.cycles !== 1 ? { cycles: node.cycles } : {}),
                ...(node.solo ? { solo: true } : {}),
                ...(node.partDisplay === 'code' ? {} : { partDisplay: node.partDisplay }),
                position: node.body.position.toArray() as [number, number, number],
                notes: node.notes.map(({ title, content }) => ({ title, content })),
                faces: node.faces.map(({ head, content, attributes, methods }) => ({ head, content, attributes: [...attributes], methods: [...methods] })), media: node.media.map(({ head, attributes, methods, filename }) => ({ head, attributes: [...attributes], methods: [...methods], filename })),
                display: {
                    look: node.look === 'note' || node.look === 'face' || node.look === 'media' ? node.look : node.isNameVisible ? 'name' : 'base',
                    showName: node.isNameVisible, activeNote: node.look === 'note' ? node.stateQueue.index : -1,
                    activeMedia: node.look === 'media' ? node.stateQueue.index : -1, mediaOrder: [...node.stateQueue.media],
                    activeFace: node.look === 'face' ? node.stateQueue.index : -1,
                    edgeOrder: node.stateQueue.edges.map(index => this.edges[index].id),
                    faceOrder: [...node.stateQueue.faces], noteOrder: [...node.stateQueue.notes], defaultOrder: [...node.stateQueue.defaults],
                    color: node.savedColor,
                    visible: node.activeBody.visible,
                },
            })),
            edges: this.edges.map(edge => ({
                id: edge.id,
                head: { node: this.nodes[edge.head.index].id, arrow: edge.head.arrow },
                tail: { node: this.nodes[edge.tail.index].id, arrow: edge.tail.arrow },
                visible: edge.body.visible, color: edge.savedColor,
            })),
            containers: this.containers.map(container => ({
                id: container.id, name: container.name, tightness: container.tightness,
                ...(container.muted ? { muted: true } : {}),
                ...(container.cycles !== 1 ? { cycles: container.cycles } : {}),
                nodes: container.nodeIndices.map(index => this.nodes[index].id),
                display: { look: container.look, defaultOrder: [...container.stateQueue.defaults] },
            })),
            sequenceEdges: this.sequenceEdges.map(edge => ({ ...edge })),
            ...(this.visualObjects.length ? { visualObjects: structuredClone(this.visualObjects) } : {}),
            ...(this.visualLinks.length ? { visualLinks: structuredClone(this.visualLinks) } : {}),
            selected: this.state.selected.map(index => this.nodes[index].id),
        };
    }

    public toJson(): string {
        const data = this.snapshot();
        parseGraphJson(data);
        return JSON.stringify(data, null, 2);
    }

    /** Replace this graph atomically; invalid input leaves the current graph intact. */
    public load(json: string | unknown): void {
        const data = parseGraphJson(json);
        const replacement = new Graph();
        try {
            for (const saved of data.nodes) {
                // Restore existing data exactly, including older files with repeated names.
                // Interactive addNode guards must not silently skip saved nodes.
                const node = new Node(saved.position, replacement.nodes.length, saved.name);
                replacement.nodes.push(node);
                node.id = saved.id;
                node.muted = saved.muted ?? false;
                node.cycles = saved.cycles ?? 1;
                node.solo = saved.solo ?? false;
                node.kind = saved.kind;
                node.partDisplay = saved.partDisplay ?? 'code';
                saved.notes.forEach(note => node.addNote(note.content, note.title));
                saved.faces.forEach(face => {
                    node.addFace(face.content ?? '', face.attributes, face.head);
                    node.faces.at(-1)!.methods = face.methods ?? [];
                });
                saved.media.forEach(savedMedia => {
                    const media = new NodeMedia(node.body.position.toArray(), node.media.length, savedMedia.filename);
                    media.head = savedMedia.head; media.attributes = savedMedia.attributes; media.methods = savedMedia.methods;
                    node.media.push(media); node.stateQueue.media.push(media.index);
                });
                node.toggleNodeName(saved.display.showName);
                node.changeColor(saved.display.color);
                // Older files represented name mode as base + showName.
                node.look = node.stateQueue.look = saved.display.look === 'note' || saved.display.look === 'face' || saved.display.look === 'media' ? saved.display.look
                    : saved.display.showName ? 'name' : 'base';
                node.stateQueue.index = node.look === 'media' ? saved.display.activeMedia! : node.look === 'face' ? saved.display.activeFace! : node.look === 'note' ? saved.display.activeNote
                    : node.look === 'name' ? 1 : 0;
                if (saved.display.defaultOrder) node.stateQueue.defaults = saved.display.defaultOrder;
                node.stateQueue.notes = saved.display.noteOrder;
                if (saved.display.mediaOrder) node.stateQueue.media = saved.display.mediaOrder;
                if (saved.display.faceOrder) node.stateQueue.faces = saved.display.faceOrder;
                node.activeBody.visible = saved.display.visible;
            }
            const indices = new Map(replacement.nodes.map(node => [node.id, node.index]));
            for (const saved of data.edges) {
                replacement.addEdge(
                    { index: indices.get(saved.head.node)!, arrow: saved.head.arrow },
                    { index: indices.get(saved.tail.node)!, arrow: saved.tail.arrow },
                );
                const edge = replacement.edges.at(-1)!;
                edge.id = saved.id;
                edge.toggle(saved.visible);
                edge.changeColor(saved.color);
            }
            const edgeIndices = new Map(replacement.edges.map(edge => [edge.id, edge.index]));
            data.nodes.forEach((saved, index) => {
                if (saved.display.edgeOrder) replacement.nodes[index].stateQueue.edges = saved.display.edgeOrder.map(id => edgeIndices.get(id)!);
            });
            for (const saved of data.containers ?? []) {
                replacement.addContainer(saved.nodes.map(id => indices.get(id)!), saved.name, saved.tightness);
                const container = replacement.containers.at(-1)!;
                container.id = saved.id;
                container.cycles = saved.cycles ?? 1;
                container.muted = saved.muted ?? false;
                if (saved.display) {
                    if (saved.display.look === 'name') container.setLook('name');
                    container.stateQueue.defaults = saved.display.defaultOrder;
                }
            }
            data.selected.forEach(id => replacement.selectNode(indices.get(id)));
        } catch (error) {
            replacement.containers.forEach(container => container.dispose());
            replacement.nodes.forEach(node => node.dispose());
            replacement.edges.forEach(edge => edge.dispose());
            throw error;
        }
        const parent = this.scene ?? this.nodes.find(node => node.activeBody.parent)?.activeBody.parent
            ?? this.edges.find(edge => edge.body.parent)?.body.parent;
        this.containers.forEach(container => container.dispose());
        this.nodes.forEach(node => node.dispose());
        this.edges.forEach(edge => edge.dispose());
        this.nodes = replacement.nodes;
        this.edges = replacement.edges;
        this.selectedEdge = undefined;
        this.containers = replacement.containers;
        this.sequenceEdges = data.sequenceEdges ?? [];
        this.visualObjects = data.visualObjects ?? [];
        this.visualLinks = data.visualLinks ?? [];
        this.state = replacement.state;
        this.hoveredIndex = undefined;
        this.grabbed = undefined;
        this.uxstate = 'base';
        if (parent) {
            this.containers.forEach(container => parent.add(container.body));
            this.nodes.forEach(node => parent.add(node.activeBody));
            this.edges.forEach(edge => parent.add(edge.body));
        }
    }

    public addVisual(position: VisualObjectData['position'], color: string): VisualObjectData {
        let number = 1;
        const names = new Set(this.visualObjects.map(visual => visual.name));
        while (names.has(`Visual ${number}`)) number++;
        const visual: VisualObjectData = {
            id: THREE.MathUtils.generateUUID(), name: `Visual ${number}`, shape: 'orbit',
            position: [...position], size: 38, response: 1.4, pulse: .15, color,
        };
        this.visualObjects.push(visual);
        return visual;
    }

    public visualSource({ kind, source }: VisualSource) {
        return kind === 'part' ? this.nodes.find(part => part.id === source && part.kind !== 'function')
            : this.containers.find(stack => stack.id === source);
    }

    public addVisualLink(input: VisualSource, target: string): VisualLinkData | undefined {
        const source = this.visualSource(input);
        const visual = this.visualObjects.find(candidate => candidate.id === target);
        if (!source || !visual || this.visualLinks.some(link =>
            link.kind === input.kind && link.source === input.source && link.target === target)) return;
        const color = this.visualLinks.some(link => link.target === target)
            ? palette.keyword : visual.color;
        const link = { ...input, id: THREE.MathUtils.generateUUID(), target, color, intensity: 1, pulse: 0 };
        this.visualLinks.push(link);
        return link;
    }

    public removeVisualLink(input: VisualSource, target: string): boolean {
        const index = this.visualLinks.findIndex(link =>
            link.kind === input.kind && link.source === input.source && link.target === target);
        if (index === -1) return false;
        this.visualLinks.splice(index, 1);
        return true;
    }

    public deleteVisual(id: string) {
        this.visualObjects = this.visualObjects.filter(visual => visual.id !== id);
        this.visualLinks = this.visualLinks.filter(link => link.target !== id);
    }

    public linkSequence(from: string, to: string): string | undefined {
        const edge = { id: THREE.MathUtils.generateUUID(), from, to };
        const roots = new Set(arrangementRoots(this.snapshot()).map(root => root.id));
        const problem = sequenceProblem([...this.sequenceEdges, edge], roots);
        if (problem) return problem;
        this.sequenceEdges.push(edge);
    }

    public unlinkSequence(from: string): SequenceEdge | undefined {
        const index = this.sequenceEdges.findIndex(edge => edge.from === from);
        if (index >= 0) return this.sequenceEdges.splice(index, 1)[0];
    }

    public stackForPart(index: number) {
        return this.containers.find(container => container.nodeIndices.includes(index));
    }

    public removeStackMember(stackId: string, index: number): boolean {
        const stack = this.containers.find(container => container.id === stackId);
        if (!stack?.nodeIndices.includes(index)) return false;
        if (this.grabbed?.stack?.container === stack) this.grab(null);
        stack.nodeIndices = stack.nodeIndices.filter(member => member !== index);
        if (!stack.nodeIndices.length) this.removeContainer(stackId);
        return true;
    }

    public canStack(index: number) {
        const id = this.nodes[index].id;
        return this.nodes[index].kind !== 'function' && !this.stackForPart(index)
            && !this.sequenceEdges.some(edge => edge.from === id || edge.to === id);
    }

    public removeContainer(id: string) {
        const index = this.containers.findIndex(container => container.id === id);
        if (index < 0) return;
        if (this.grabbed?.stack?.container === this.containers[index]) this.grab(null);
        this.containers.splice(index, 1)[0].dispose();
        this.containers.forEach((container, i) => { container.index = i; });
        this.removeSequenceEndpoints(id);
        this.visualLinks = this.visualLinks.filter(link => link.kind !== 'stack' || link.source !== id);
    }

    private removeSequenceEndpoints(id: string) {
        this.sequenceEdges = this.sequenceEdges.filter(edge => edge.from !== id && edge.to !== id);
    }

    public addContainer(nodeIndices: number[], name = 'Container',
                        tightness = C.CONTAINER_TIGHTNESS): THREE.Mesh {
        const container = new Container(this.containers.length, nodeIndices, name, tightness);
        try { container.update(this.nodes); }
        catch (error) { container.dispose(); throw error; }
        this.containers.push(container);
        this.scene?.add(container.body);
        return container.body;
    }

    public updateContainers(view: '2d' | '3d' = '3d', plane: WorkPlane = 'xz', camera?: THREE.Camera) {
        camera?.updateWorldMatrix(true, false);
        this.containers.forEach(container => container.update(this.nodes, view, plane, camera));
    }

    public addEdge(head: T.EdgePoint, tail: T.EdgePoint): THREE.Group {
        const headNode = this.nodes[head.index];
        const tailNode = this.nodes[tail.index];
        if (!headNode || !tailNode) {
            throw new Error('Both edge endpoints must reference existing nodes');
        }
        const edge = new Edge(this.edges.length, head, tail);
        this.edges.push(edge);
        headNode.edgerefs.push(edge.index);
        tailNode.edgerefs.push(edge.index);
        headNode.stateQueue.edges.push(edge.index);
        tailNode.stateQueue.edges.push(edge.index);
        this.updateEdges();
        return edge.body;
    }

    public cycleEdge(location: number[] | null): Edge | undefined {
        const result = this.checkPosition(location);
        if (result?.kind !== 'node') return;
        const queue = this.nodes[result.index].stateQueue.edges;
        if (queue.length === 0) { this.clearEdgeSelection(); return; }
        this.clearEdgeSelection();
        const index = queue.shift()!;
        queue.push(index);
        this.selectedEdge = this.edges[index];
        this.selectedEdge.pushState('selected');
        return this.selectedEdge;
    }

    public clearEdgeSelection() {
        this.selectedEdge?.pushState('base');
        this.selectedEdge = undefined;
    }

    public deleteSelectedEdge(): boolean {
        const edge = this.selectedEdge;
        if (!edge || edge.state !== 'selected' || !this.edges.includes(edge)) return false;
        this.clearEdgeSelection();
        this.edges.splice(edge.index, 1);
        edge.dispose();
        this.refreshEdgeReferences();
        return true;
    }

    private refreshEdgeReferences() {
        const indices = new Map(this.edges.map((edge, index) => [edge.index, index]));
        for (const node of this.nodes) {
            node.edgerefs = [];
            node.stateQueue.edges = node.stateQueue.edges.filter(index => indices.has(index))
                .map(index => indices.get(index)!);
        }
        this.edges.forEach((edge, index) => {
            edge.index = index;
            edge.body.name = `Edge ${index}: ${edge.tail.index} -> ${edge.head.index}`;
            this.nodes[edge.head.index].edgerefs.push(index);
            this.nodes[edge.tail.index].edgerefs.push(index);
        });
        if (this.selectedEdge && !this.edges.includes(this.selectedEdge)) this.clearEdgeSelection();
    }

    public updateEdges(camera?: THREE.Camera) {
        camera?.updateWorldMatrix(true, false);
        for (const edge of this.edges) {
            const head = this.nodes[edge.head.index];
            const tail = this.nodes[edge.tail.index];
            if (!head || !tail) continue;
            tail.activeBody.getWorldPosition(this.edgeTail);
            head.activeBody.getWorldPosition(this.edgeHead);
            tail.getEdgeAttachment(this.edgeHead, camera, this.tailAttachment);
            head.getEdgeAttachment(this.edgeTail, camera, this.headAttachment);
            this.edgeDirection.subVectors(this.edgeHead, this.edgeTail);
            this.attachmentDirection.subVectors(this.headAttachment, this.tailAttachment);
            // Overlapping labels must not produce a reversed edge through the text.
            if (this.attachmentDirection.dot(this.edgeDirection) <= 1e-8) {
                edge.update(this.edgeTail, this.edgeTail);
            } else {
                edge.update(this.tailAttachment, this.headAttachment);
            }
        }
    }

    public mutedStackMembers(): Set<number> {
        const stacked = new Map<number, boolean>();
        for (const container of this.containers) {
            for (const index of container.nodeIndices) {
                if (!stacked.has(index)) stacked.set(index, container.muted);
            }
        }
        return new Set([...stacked].filter(([, muted]) => muted).map(([index]) => index));
    }

    public updateDepthFade(plane: WorkPlane, offset: number, enabled: boolean,
                           sigma = C.NODE_2D_FADE_SIGMA) {
        if (!Number.isFinite(sigma) || sigma <= 0 || !Number.isFinite(offset)) {
            throw new Error('Depth fade requires positive finite sigma and finite offset');
        }
        const axis = { xy: 'z', xz: 'y', yz: 'x' }[plane] as 'x' | 'y' | 'z';
        const mutedMembers = this.mutedStackMembers();
        const soloActive = hasSoloParts(this.nodes.filter(node => !mutedMembers.has(node.index)));
        for (const node of this.nodes) {
            const mixOpacity = node.notes.length && (mutedMembers.has(node.index) || !partIsAudible(node, soloActive)) ? .42 : 1;
            if (!enabled) {
                node.setOpacity(mixOpacity);
                continue;
            }
            node.body.getWorldPosition(this.fadePosition);
            const distance = (this.fadePosition[axis] - offset) / sigma;
            node.setOpacity(mixOpacity * Math.exp(-0.5 * distance * distance));
        }
    }

    addNode(location: number[], name = "Node"): THREE.Mesh | undefined {
        // Reject a node hit, while leaving future container hits independent.
        if (this.checkPosition(location)?.kind === 'node') return;

        const n: Node = new Node(location, this.nodes.length, name);
        this.nodes.push(n);
        n.toggleNodeName(true);
        return n.body;
    }

    deleteNode(location: number[]|null): THREE.Mesh | undefined {
        const result = this.checkPosition(location);
        if (result?.kind !== 'node' || !this.state.selected.includes(result.index)) return;
        const index = result.index;
        const node = this.nodes[index];
        const body = node.activeBody;
        if (this.grabbed?.offsets.has(node)) this.grab(null);
        this.edges = this.edges.filter(edge => {
            if (edge.head.index === index || edge.tail.index === index) {
                edge.dispose();
                return false;
            }
            if (edge.head.index > index) edge.head.index--;
            if (edge.tail.index > index) edge.tail.index--;
            return true;
        });
        this.containers.forEach(container => {
            container.nodeIndices = container.nodeIndices.filter(i => i !== index)
                .map(i => i > index ? i - 1 : i);
        });
        this.removeSequenceEndpoints(node.id);
        this.visualLinks = this.visualLinks.filter(link => link.kind !== 'part' || link.source !== node.id);
        this.nodes.splice(index, 1);
        node.dispose();
        this.nodes.forEach((remaining, i) => {
            remaining.index = i;
            remaining.edgerefs = [];
        });
        this.refreshEdgeReferences();
        this.state.selected = this.state.selected.filter(i => i !== index)
            .map(i => i > index ? i - 1 : i);
        if (this.hoveredIndex === index) this.hoveredIndex = undefined;
        else if (this.hoveredIndex !== undefined && this.hoveredIndex > index) this.hoveredIndex--;
        this.refreshNodeStates();
        this.updateContainers();
        this.updateEdges();
        return body;
    }

    deleteNote(location: number[]|null): THREE.Mesh | undefined {
        const result = this.checkPosition(location);
        if (result?.kind !== 'node') return;
        const index = result.index;
        const node = this.nodes[index];
        if (!(node.look === 'note')) return;
        const body = node.deleteNote();
        this.updateEdges();
        return body;
    }

    addNote(location: number[], content: string) {
        const result = this.checkPosition(location);
        if (result?.kind !== 'node') return;
        const index = result.index;
        let title = '';
        if (content.split('\n').length > 1) {
            title = content.split('\n')[0];
            content = content.split('\n').slice(1).join('\n');
        }
        this.nodes[index].addNote(content, title);
    }

    addFace(location: number[] | null, content: string, attributes: string[] = [], head?: string) {
        const result = this.checkPosition(location);
        if (result?.kind !== 'node') return;
        this.nodes[result.index].addFace(content, attributes, head);
    }

    deleteFace(location: number[] | null): THREE.Mesh | undefined {
        const result = this.checkPosition(location);
        if (result?.kind !== 'node') return;
        const body = this.nodes[result.index].deleteFace();
        this.updateEdges();
        return body;
    }

    checkPosition(location: number[]|null): T.GraphQueryRes | undefined {
        if (!location) return; 
        const node = this.nodes.find(n =>
            utils.euclideanDistance(location, n.location) < MIN_DISTANCE,
        );
        if (node) return { kind: 'node', index: node.index };
        const container = this.containers.find(container => container.nodeIndices.length > 0 &&
            utils.euclideanDistance(location, container.location) < MIN_DISTANCE);
        return container ? { kind: 'container', index: container.index } : undefined;
    }

    /** Toggle a grab. A stack moves as a group, relative to the point where it was grabbed. */
    public grab(location: number[] | null, stack?: Container): void {
        if (this.grabbed) {
            this.updateGrab(location);
            const activeStack = this.grabbed.stack;
            if (activeStack?.container.state === 'grabbed') activeStack.container.pushState(activeStack.previousState);
            this.grabbed = undefined;
            this.refreshNodeStates();
            return;
        }
        if (stack) {
            if (!location || !this.containers.includes(stack) || !stack.nodeIndices.length) return;
            const cursor = new THREE.Vector3(...location);
            const offsets = new Map(stack.nodeIndices.map(index => {
                const node = this.nodes[index];
                return [node, node.body.position.clone().sub(cursor)] as const;
            }));
            this.grabbed = { offsets, stack: { container: stack, previousState: stack.state } };
            stack.pushState('grabbed');
            this.refreshNodeStates();
            return;
        }
        const result = this.checkPosition(location);
        if (result?.kind !== 'node') return;
        const node = this.nodes[result.index];
        this.grabbed = { offsets: new Map([[node, new THREE.Vector3()]]) };
        node.pushState('grabbed');
    }

    /** Place the grab and attach an eligible part whose center lands inside a stack. */
    public dropGrab(location: number[] | null, view: '2d' | '3d', plane: WorkPlane): Container | undefined {
        if (!this.grabbed) return;
        const node = this.grabbed && !this.grabbed.stack ? this.grabbed.offsets.keys().next().value : undefined;
        this.grab(location);
        if (!node || !node.notes.length || !location || !this.canStack(node.index) ||
            !node.location.every((value, axis) => value === location[axis])) return;
        const normal = view === '3d' ? -1 : { xy: 2, xz: 1, yz: 0 }[plane];
        const stack = this.containers.find(({ body, bounds }) => body.visible && !bounds.isEmpty() &&
            location.every((value, axis) => axis === normal ||
                (value >= bounds.min.getComponent(axis) && value <= bounds.max.getComponent(axis))));
        if (!stack) return;
        stack.nodeIndices.push(node.index);
        return stack;
    }

    /** Keep data positions and every representation in sync with the cursor. */
    public updateGrab(location: number[] | null): void {
        const offsets = this.grabbed?.offsets;
        if (!offsets || !location || location.length !== 3 || !location.every(Number.isFinite)) return;
        const cursor = new THREE.Vector3(...location);
        const destinations = Array.from(offsets, ([node, offset]) => ({ node, position: cursor.clone().add(offset) }));
        const obstacles = this.nodes.filter(node => !offsets.has(node));
        if (destinations.some(({ position }) => obstacles.some(other =>
            other.body.position.distanceTo(position) < MIN_DISTANCE))) return;
        for (const { node, position } of destinations) {
            node.body.position.copy(position);
            node.location = position.toArray();
            for (const card of [...node.notes, ...node.faces, ...node.media]) {
                card.body.position.copy(position);
                card.location = position.toArray();
            }
        }
        // Edges and member-derived container bounds update in the render loop.
    }

    private refreshNodeStates() {
        const selected = new Set(this.state.selected);
        for (const node of this.nodes) {
            node.pushState(this.grabbed?.offsets.has(node) ? 'grabbed' : selected.has(node.index) ? 'selected'
                : node.index === this.hoveredIndex ? 'hovered' : 'base');
        }
    }

    selectNode(index: number | undefined) {
        if (index === undefined || !this.nodes[index]) return;
        if (!this.state.selected.includes(index)) this.state.selected.push(index);
        this.refreshNodeStates();
    }

    deselectNode(index: number) {
        this.state.selected = this.state.selected.filter(selected => selected !== index);
        this.refreshNodeStates();
    }

    deselectAll() {
        this.clearEdgeSelection();
        this.state.selected = [];
        this.refreshNodeStates();
    }

    unhover() {
        this.hoveredIndex = undefined;
        this.refreshNodeStates();
    }

    hover(location: number[] | null, selection = false): number | undefined {
        const result = this.checkPosition(location);
        this.hoveredIndex = result?.kind === 'node' ? result.index : undefined;
        if (selection && this.hoveredIndex !== undefined) {
            this.selectNode(this.hoveredIndex);
        } else {
            this.refreshNodeStates();
        }
        return this.hoveredIndex;
    }

    setUxState(state: T.Uxstate) { this.uxstate = state; }

    public setNodeLook(index: number, look: T.NodeLook):
                    [THREE.Mesh|undefined, THREE.Mesh|undefined] {
        return this.nodes[index]?.setLook(look) ?? [undefined, undefined];
    }



}




