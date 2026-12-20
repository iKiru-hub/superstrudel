import * as THREE from 'three';
import * as C from './constants.js';

export function isPngFilename(value: unknown): value is string {
    return typeof value === 'string' && /^[^/\\\x00-\x1f]+\.png$/i.test(value) && value !== '..png';
}

export function mediaUrl(filename: string): string {
    if (!isPngFilename(filename)) throw new Error('Enter a .png filename from store/media');
    return `/__threets/media?filename=${encodeURIComponent(filename)}`;
}

/** A camera-facing PNG card. Only filename/metadata belong in graph JSON. */
export class NodeMedia {
    public head = '';
    public attributes: string[] = [];
    public methods: string[] = [];
    public filename?: string;
    public index: number;
    public location: number[];
    public readonly body = new THREE.Mesh(new THREE.SphereGeometry(...C.DEFAULT_NODE_SIZE),
        new THREE.MeshBasicMaterial({ visible: false, transparent: true }));
    public readonly sprite = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false }));
    private disposed = false;
    public error: string | undefined;

    constructor(location: number[], index: number, filename?: string, texture?: THREE.Texture) {
        this.location = [...location]; this.index = index; this.filename = filename;
        this.body.position.fromArray(location); this.body.name = filename ?? 'Media';
        this.sprite.visible = false; this.body.add(this.sprite);
        if (texture) this.install(texture);
        else if (filename) {
            new THREE.TextureLoader().loadAsync(mediaUrl(filename)).then(image => this.install(image)).catch(error => {
                if (this.disposed) return;
                this.error = `Cannot load ${filename}: ${String(error)}`;
                this.body.material.visible = true;
                console.error(this.error);
            });
        }
    }

    private install(texture: THREE.Texture) {
        if (this.disposed) { texture.dispose(); return; }
        texture.colorSpace = THREE.SRGBColorSpace;
        const image = texture.image as { width: number; height: number };
        const ratio = image.width / image.height;
        const width = Math.min(C.MEDIA_DEFAULT_WIDTH, C.MEDIA_DEFAULT_HEIGHT * ratio);
        this.sprite.scale.set(width, width / ratio, 1);
        this.sprite.material.map = texture;
        this.sprite.material.needsUpdate = true;
        this.sprite.visible = true;
    }

    public setOpacity(opacity: number) { this.body.material.opacity = this.sprite.material.opacity = opacity; }
    public changeColor(color: THREE.ColorRepresentation) { this.body.material.color.set(color); }
    public dispose() {
        this.disposed = true; this.body.removeFromParent();
        this.sprite.material.map?.dispose(); this.sprite.material.dispose();
        this.body.geometry.dispose(); this.body.material.dispose();
    }
}
