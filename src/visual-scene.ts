import * as THREE from 'three';
import type { Graph } from './graphing.js';
import { palette } from './themes.js';
import { FormHistory, formPointCount, formWindowMs, linkWeight, spectrumHeight, spectrumScale } from './visual-model.js';
import type { VisualObjectData, VisualLinkData, VisualSource } from './visual-model.js';

export type VisualClock = {
    analyserFor: (id: string) => AnalyserNode | undefined;
    cycle: number;
    running: boolean;
};

const samples = 128;
const bands = 42;
const historyInterval = 90;
const trails = Math.ceil(spectrumScale.historyMs / historyInterval) + 1;
const spectrumWidth = .91;
const spectrumFloor = -.42;
const spectrumRange = .83;
const spectrumDepth = .86;

const frequencyX = (hz: number) => spectrumWidth *
    (Math.log(hz / spectrumScale.minHz) / Math.log(spectrumScale.maxHz / spectrumScale.minHz) - .5);
const tau = Math.PI * 2;
type Signal = { wave: Float32Array; spectrum: Float32Array; energy: number };
type Contribution = { link: VisualLinkData; parts: string[] };

const makeSignal = (): Signal => ({
    wave: new Float32Array(samples), spectrum: new Float32Array(bands), energy: 0,
});

function trace(count: number, loop = false) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3)
        .setUsage(THREE.DynamicDrawUsage));
    const material = new THREE.LineBasicMaterial({ transparent: true, depthWrite: false });
    const line = loop ? new THREE.LineLoop(geometry, material) : new THREE.Line(geometry, material);
    line.frustumCulled = false;
    return line;
}

function readAudio(analyser: AnalyserNode, signal: Signal, wave: Float32Array<ArrayBuffer>, fft: Float32Array<ArrayBuffer>) {
    const waveLength = Math.min(wave.length, analyser.fftSize);
    const bins = Math.min(fft.length, analyser.frequencyBinCount);
    analyser.getFloatTimeDomainData(wave);
    analyser.getFloatFrequencyData(fft);
    let sum = 0;
    for (let i = 0; i < waveLength; i++) sum += wave[i] ** 2;
    for (let i = 0; i < samples; i++) signal.wave[i] = wave[Math.floor(i * waveLength / samples)];
    signal.energy = Math.sqrt(sum / waveLength);
    const binWidth = analyser.context.sampleRate / analyser.fftSize;
    for (let i = 0; i < bands; i++) {
        const ratio = spectrumScale.maxHz / spectrumScale.minHz;
        const begin = Math.max(1, Math.floor(spectrumScale.minHz * ratio ** (i / bands) / binWidth));
        const end = Math.min(bins, Math.max(begin + 1, Math.floor(spectrumScale.minHz * ratio ** ((i + 1) / bands) / binWidth)));
        let peak = -Infinity;
        for (let bin = begin; bin < end; bin++) peak = Math.max(peak, fft[bin]);
        signal.spectrum[i] = peak < spectrumScale.minDb ? 0 : 10 ** (peak / 10);
    }
}

const heatStops = ['#162442', '#284c9c', '#1685a5', '#55c2a3', '#f4cd70', '#f4825d', '#fff1be']
    .map(color => new THREE.Color(color));
const heatPalette = Array.from({ length: 256 }, (_, i) => {
    const index = i / 255 * (heatStops.length - 1);
    const start = Math.floor(index);
    return heatStops[start].clone().lerp(heatStops[Math.min(start + 1, heatStops.length - 1)], index - start);
});

function waterfallMesh() {
    const surface = new THREE.BufferGeometry();
    const wire = new THREE.BufferGeometry();
    const positions = new THREE.BufferAttribute(new Float32Array(trails * bands * 3), 3)
        .setUsage(THREE.DynamicDrawUsage);
    const colors = new THREE.BufferAttribute(new Float32Array(trails * bands * 3), 3)
        .setUsage(THREE.DynamicDrawUsage);
    const faces: number[] = [];
    const lines: number[] = [];
    for (let row = 1; row < trails; row++) {
        for (let band = 0; band < bands - 1; band++) {
            const front = (row - 1) * bands + band;
            const back = front + bands;
            faces.push(front, front + 1, back, front + 1, back + 1, back);
            lines.push(back, back + 1);
        }
        // Every third band also runs along the time axis to show the surface shape.
        for (let band = 0; band < bands; band++) {
            if (band % 3 === 0 || band === bands - 1) lines.push((row - 1) * bands + band, row * bands + band);
        }
    }
    const wireIndicesPerRow = lines.length / (trails - 1);
    surface.setAttribute('position', positions);
    surface.setAttribute('color', colors);
    surface.setIndex(faces);
    wire.setAttribute('position', positions);
    wire.setIndex(lines);

    const mesh = new THREE.Mesh(surface, new THREE.MeshBasicMaterial({
        side: THREE.DoubleSide, vertexColors: true, transparent: true,
        polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
    }));
    const grid = new THREE.LineSegments(wire, new THREE.LineBasicMaterial({
        color: '#b3c9e8', transparent: true, depthWrite: false,
    }));
    mesh.frustumCulled = grid.frustumCulled = false;
    mesh.renderOrder = 1;
    grid.renderOrder = 2;
    mesh.visible = grid.visible = false;
    return { mesh, grid, positions, colors, wireIndicesPerRow };
}

function orbitRibbon() {
    const geometry = new THREE.BufferGeometry();
    const positions = new THREE.BufferAttribute(new Float32Array(samples * 6), 3).setUsage(THREE.DynamicDrawUsage);
    const indices: number[] = [];
    for (let i = 0; i < samples; i++) {
        const a = i * 2;
        const b = (i + 1) % samples * 2;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
    geometry.setAttribute('position', positions);
    geometry.setIndex(indices);
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
        side: THREE.DoubleSide, transparent: true, depthWrite: false,
    }));
    mesh.frustumCulled = false;
    return mesh;
}

function orbitTicks() {
    const vertices: number[] = [];
    for (let i = 0; i < 48; i++) {
        const angle = tau * i / 48;
        const inner = i % 4 === 0 ? .525 : .536;
        for (const radius of [inner, .55]) vertices.push(radius * Math.cos(angle), radius * Math.sin(angle), 0);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    return new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ transparent: true, depthWrite: false }));
}

const frequencyTicks = [[40, '40 Hz'], [400, '400 Hz'], [4000, '4 kHz'], [16000, '16 kHz']] as const;
const levelTicks = ['−90', '−60', '−30', '0 dB'];
const timeTicks = ['Now', '−1 s', '−2 s'];

function axisGrid() {
    const grid = new THREE.BufferGeometry();
    const positions = new Float32Array(((levelTicks.length + frequencyTicks.length + timeTicks.length) * 2 + 2) * 3);
    grid.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const lines = new THREE.LineSegments(grid, new THREE.LineBasicMaterial({ transparent: true, depthWrite: false, opacity: .48 }));
    lines.frustumCulled = false;
    return lines;
}

function axisText(text: string) {
    const canvas = document.createElement('canvas');
    canvas.width = 192;
    canvas.height = 54;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.font = '500 29px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 96, 27);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, depthWrite: false, transparent: true }));
    sprite.scale.set(.19, .053, 1);
    return sprite;
}

const terrainTilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.29, .22, 0));

class FormPlot {
    readonly body = new THREE.Group();
    private readonly history = new FormHistory();
    private readonly line = trace(formPointCount);
    private readonly grid = new THREE.LineSegments(new THREE.BufferGeometry(),
        new THREE.LineBasicMaterial({ transparent: true, depthWrite: false, opacity: .7 }));
    private readonly labels: THREE.Sprite[] = [];

    constructor() {
        const vertices: number[] = [];
        for (const [i, title] of [`−${formWindowMs / 1000} s`, `−${formWindowMs / 2000} s`, 'Now'].entries()) {
            const x = (i / 2 - .5) * spectrumWidth;
            vertices.push(x, spectrumFloor, 0, x, spectrumFloor + spectrumRange, 0);
            const label = axisText(title);
            label.position.set(x, spectrumFloor - .048, 0);
            this.labels.push(label);
        }
        for (const [i, title] of ['−90', '−45', '0 dBFS'].entries()) {
            const y = spectrumFloor + i / 2 * spectrumRange;
            vertices.push(-spectrumWidth / 2, y, 0, spectrumWidth / 2, y, 0);
            const label = axisText(title);
            label.position.set(-spectrumWidth / 2 - .09, y, 0);
            this.labels.push(label);
        }
        this.grid.geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
        this.line.renderOrder = 3;
        this.body.add(this.grid, this.line, ...this.labels);
    }

    draw(time: number, power: number, color: THREE.Color) {
        this.history.record(time, power);
        const points = this.line.geometry.getAttribute('position');
        for (let i = 0; i < formPointCount; i++) {
            const x = (i / (formPointCount - 1) - .5) * spectrumWidth;
            points.setXYZ(i, x, spectrumFloor + this.history.levelAt(time, i) * spectrumRange, .01);
        }
        points.needsUpdate = true;
        this.line.material.color.copy(color);
        this.grid.material.color.set(palette.muted);
        for (const label of this.labels) label.material.color.set(palette.muted);
    }

    dispose() {
        for (const item of [this.line, this.grid]) {
            item.geometry.dispose();
            item.material.dispose();
        }
        for (const label of this.labels) {
            label.material.map?.dispose();
            label.material.dispose();
        }
    }
}

/** World-space geometry and audio history for one visual-only object. */
export class VisualObject {
    readonly body = new THREE.Group();
    private readonly shape = new THREE.Group();
    private form?: FormPlot;
    private readonly ribbon = orbitRibbon();
    private readonly ticks = orbitTicks();
    private readonly core = new THREE.Mesh(new THREE.IcosahedronGeometry(.049, 1),
        new THREE.MeshBasicMaterial({ wireframe: true, transparent: true, depthWrite: false }));
    private readonly rings = Array.from({ length: 5 }, () => trace(samples, true));
    private readonly spectrumFront = trace(bands);
    private readonly waterfall = waterfallMesh();
    private readonly history = Array.from({ length: trails }, () => new Float32Array(bands));
    private readonly historyTimes = Array<number>(trails).fill(-Infinity);
    private readonly axis = new THREE.Group();
    private readonly grid = axisGrid();
    private readonly frequencyLabels = frequencyTicks.map(([, title]) => axisText(title));
    private readonly levelLabels = levelTicks.map(axisText);
    private readonly timeLabels = timeTicks.map(axisText);
    private readonly halo = trace(samples, true);
    private readonly bars = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: .8, depthWrite: false }), bands);
    private readonly barTransform = new THREE.Object3D();
    private readonly labelCanvas = document.createElement('canvas');
    private readonly labelTexture = new THREE.CanvasTexture(this.labelCanvas);
    private readonly label = new THREE.Sprite(new THREE.SpriteMaterial({
        map: this.labelTexture, transparent: true, depthWrite: false,
    }));
    private readonly targetRotation = new THREE.Quaternion();
    private readonly color = new THREE.Color();
    private readonly tint = new THREE.Color();
    private readonly base = new THREE.Color();
    private readonly shade = new THREE.Color();
    private readonly mix = makeSignal();
    private readonly smoothWave = new Float32Array(samples);
    private readonly liveSpectrum = new Float32Array(bands);
    private depth = 0;
    private strength = 0;
    private historyTime = -Infinity;
    private lastTitle = '';

    constructor() {
        this.labelCanvas.width = 512;
        this.labelCanvas.height = 72;
        this.labelTexture.colorSpace = THREE.SRGBColorSpace;
        this.shape.add(this.halo, this.ticks, this.core, this.ribbon, ...this.rings, this.spectrumFront, this.waterfall.mesh, this.waterfall.grid, this.bars, this.label);
        this.bars.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        this.bars.frustumCulled = false;
        this.axis.add(this.grid, ...this.frequencyLabels, ...this.levelLabels, ...this.timeLabels);
        this.shape.add(this.axis);
        this.body.add(this.shape);

    }

    private name(title: string, marked: boolean) {
        const fingerprint = `${title}:${palette.ink}:${marked}`;
        if (this.lastTitle === fingerprint) return;
        this.lastTitle = fingerprint;
        const ctx = this.labelCanvas.getContext('2d')!;
        ctx.clearRect(0, 0, 512, 72);
        ctx.fillStyle = marked ? palette.accent : palette.ink;
        ctx.font = '600 39px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(title, 256, 36, 490);
        this.labelTexture.needsUpdate = true;
    }

    draw(data: VisualObjectData, inputs: Contribution[], signals: Map<string, Signal>,
         camera: THREE.Camera, view: '2d' | '3d', time: number, clock: VisualClock, marked: boolean) {
        this.body.position.fromArray(data.position);
        this.body.scale.setScalar(data.size);
        if (view === '2d' || data.shape === 'form') this.targetRotation.copy(camera.quaternion);
        else if (data.shape === 'spectrum') this.targetRotation.copy(terrainTilt);
        else this.targetRotation.identity();
        this.shape.quaternion.slerp(this.targetRotation, .16);
        this.depth += (Number(view === '3d') - this.depth) * .14;
        this.name(data.name, marked);
        this.base.set(data.color);
        this.color.copy(this.base);
        this.tint.setRGB(0, 0, 0);
        const { wave, spectrum } = this.mix;
        wave.fill(0);
        spectrum.fill(0);
        const cycle = Math.max(0, clock.cycle);
        let channels = 0;
        let energy = 0;
        let power = 0;
        for (const { link, parts } of inputs) {
            const gain = linkWeight(link, cycle);
            const linkColor = new THREE.Color(link.color);
            for (const id of parts) {
                const signal = signals.get(id);
                if (!signal || gain <= 0) continue;
                channels++;
                const level = signal.energy * gain;
                energy += level;
                power += level * level;
                this.tint.r += linkColor.r * level;
                this.tint.g += linkColor.g * level;
                this.tint.b += linkColor.b * level;
                for (let i = 0; i < samples; i++) wave[i] += signal.wave[i] * gain;
                for (let i = 0; i < bands; i++) spectrum[i] += signal.spectrum[i] * gain * gain;
            }
        }
        if (energy > .001) this.color.lerp(this.tint.multiplyScalar(1 / energy), .76);
        const scale = data.response / Math.sqrt(Math.max(1, channels));
        const peak = Math.min(1, energy * scale * 2.8);
        this.strength += (peak - this.strength) * (peak > this.strength ? .35 : .13);
        const pulse = clock.running ? 1 + .14 * data.pulse * Math.cos(tau * cycle) : 1;
        const spin = time * .00012;
        this.halo.material.color.set(marked ? palette.highlight : data.color);
        this.halo.material.opacity = marked ? .94 : .31;
        this.halo.visible = data.shape === 'orbit' || marked;
        const halo = this.halo.geometry.getAttribute('position');
        for (let i = 0; i < samples; i++) {
            const angle = tau * i / samples;
            halo.setXYZ(i, .51 * Math.cos(angle), .51 * Math.sin(angle), 0);
        }
        halo.needsUpdate = true;
        this.label.position.set(0, -.63, 0);
        const labelScale = Math.min(1, 53 / data.size);
        this.label.scale.set(.78 * labelScale, .112 * labelScale, 1);
        this.ribbon.visible = this.core.visible = this.ticks.visible = data.shape === 'orbit';
        this.rings.forEach(line => { line.visible = data.shape === 'orbit'; });
        this.spectrumFront.visible = data.shape === 'spectrum';
        this.axis.visible = data.shape === 'spectrum';
        this.bars.visible = data.shape === 'spectrum';
        if (this.form) this.form.body.visible = data.shape === 'form';

        if (data.shape === 'form') {
            this.waterfall.mesh.visible = this.waterfall.grid.visible = false;
            if (!this.form) {
                this.form = new FormPlot();
                this.shape.add(this.form.body);
            }
            this.label.position.y = -.55;
            this.form.draw(time, power * (data.response * pulse) ** 2, this.color);
            return;
        }

        if (data.shape === 'orbit') {
            this.waterfall.mesh.visible = this.waterfall.grid.visible = false;
            this.core.scale.setScalar(.85 + this.strength * 1.65);
            this.core.rotation.set(spin * 2, spin * 1.5, spin);
            this.core.material.color.copy(this.color);
            this.core.material.opacity = .24 + this.strength * .62;
            this.ticks.material.color.copy(this.base);
            this.ticks.material.opacity = .39 + this.strength * .3;
            this.ribbon.material.color.copy(this.color);
            this.ribbon.material.opacity = .48 + this.strength * .43;
            const ribbon = this.ribbon.geometry.getAttribute('position');
            for (let i = 0; i < samples; i++) {
                this.smoothWave[i] += (Math.tanh(wave[i] * scale * 2) - this.smoothWave[i]) * .5;
            }
            this.rings.forEach((line, layer) => {
                const vertices = line.geometry.getAttribute('position');
                line.material.color.copy(this.color).lerp(this.base, layer / 8);
                line.material.opacity = layer === 0 ? .98 : .42 - layer * .068 + this.strength * .16;
                for (let i = 0; i < samples; i++) {
                    const theta = tau * i / samples + spin - layer * .18;
                    const sample = this.smoothWave[(i + 11 * layer) % samples];
                    const taper = Math.sin(Math.PI * i / samples) ** .45;
                    const radius = (.39 - layer * .046 + this.strength * .046 + sample * .15 * taper) * pulse;
                    const x = Math.cos(theta);
                    const y = Math.sin(theta);
                    const z = this.depth * (.11 * layer + sample * .16);
                    vertices.setXYZ(i, radius * x, radius * y, z);
                    if (layer === 0) {
                        const width = .009 + Math.abs(sample) * .018;
                        ribbon.setXYZ(2 * i, (radius - width) * x, (radius - width) * y, z);
                        ribbon.setXYZ(2 * i + 1, (radius + width) * x, (radius + width) * y, z);
                    }
                }
                vertices.needsUpdate = true;
            });
            ribbon.needsUpdate = true;
            return;
        }

        const powerScale = (data.response * pulse) ** 2;
        for (let i = 0; i < bands; i++) {
            const level = spectrumHeight(spectrum[i] * powerScale);
            this.liveSpectrum[i] += (level - this.liveSpectrum[i]) * (level > this.liveSpectrum[i] ? .55 : .26);
        }
        if (time - this.historyTime >= historyInterval) {
            this.historyTime = time;
            const oldest = this.history.pop()!;
            this.historyTimes.pop();
            oldest.set(this.liveSpectrum);
            this.history.unshift(oldest);
            this.historyTimes.unshift(time);
        }
        this.drawAxes();
        this.label.position.y = -.55;
        this.drawWaterfall(time);
        const front = this.spectrumFront.geometry.getAttribute('position');
        this.spectrumFront.material.color.copy(this.color);
        this.spectrumFront.material.opacity = .98;
        this.spectrumFront.renderOrder = 3;
        for (let i = 0; i < bands; i++) {
            front.setXYZ(i, spectrumWidth * (i / (bands - 1) - .5),
                spectrumFloor + this.liveSpectrum[i] * spectrumRange, .009);
        }
        front.needsUpdate = true;
        this.bars.material.opacity = .8 * (1 - this.depth);
        this.bars.visible = this.depth < .98;
        for (let i = 0; i < bands; i++) {
            const height = Math.max(.002, this.liveSpectrum[i] * spectrumRange);
            this.barTransform.position.set(spectrumWidth * (i / (bands - 1) - .5), spectrumFloor + height / 2, .008);
            this.barTransform.scale.set(.014, height, .028);
            this.barTransform.updateMatrix();
            this.bars.setMatrixAt(i, this.barTransform.matrix);
            this.bars.setColorAt(i, this.shade.copy(this.color).lerp(this.base, i / bands * .58));
        }
        this.bars.instanceMatrix.needsUpdate = true;
        if (this.bars.instanceColor) this.bars.instanceColor.needsUpdate = true;
    }

    private drawWaterfall(time: number) {
        const { mesh, grid, positions, colors, wireIndicesPerRow } = this.waterfall;
        mesh.visible = grid.visible = false;
        if (this.depth < .015 || time - this.historyTimes[1] > spectrumScale.historyMs) return;

        let rows = 0;
        for (let row = 0; row < trails; row++) {
            const age = row === 0 ? 0 : (time - this.historyTimes[row]) / spectrumScale.historyMs;
            if (age > 1) break;
            const trace = row === 0 ? this.liveSpectrum : this.history[row];
            for (let band = 0; band < bands; band++) {
                const level = trace[band];
                const index = row * bands + band;
                const heat = heatPalette[Math.round(level * 255)];
                positions.setXYZ(index, spectrumWidth * (band / (bands - 1) - .5),
                    spectrumFloor + level * spectrumRange, -age * spectrumDepth * this.depth);
                colors.setXYZ(index, heat.r, heat.g, heat.b);
            }
            rows++;
        }
        positions.needsUpdate = colors.needsUpdate = true;
        mesh.geometry.setDrawRange(0, (rows - 1) * (bands - 1) * 6);
        grid.geometry.setDrawRange(0, (rows - 1) * wireIndicesPerRow);
        mesh.material.opacity = this.depth * .94;
        grid.material.opacity = this.depth * .38;
        mesh.visible = grid.visible = true;
    }

    private drawAxes() {
        const { grid } = this;
        const vertices = grid.geometry.getAttribute('position');
        const left = -spectrumWidth / 2;
        const right = -left;
        const back = -spectrumDepth * this.depth;
        const top = spectrumFloor + spectrumRange;
        let index = 0;
        levelTicks.forEach((_, i) => {
            const y = spectrumFloor + spectrumRange * i / (levelTicks.length - 1);
            vertices.setXYZ(index++, left, y, 0);
            vertices.setXYZ(index++, right, y, 0);
            const label = this.levelLabels[i];
            label.material.color.set(palette.muted);
            label.position.set(left - .072, y, 0);
        });
        frequencyTicks.forEach(([hz], i) => {
            const x = frequencyX(hz);
            vertices.setXYZ(index++, x, spectrumFloor, 0);
            vertices.setXYZ(index++, x, spectrumFloor, back);
            const label = this.frequencyLabels[i];
            label.material.color.set(palette.muted);
            label.position.set(x, spectrumFloor - .048, 0);
        });
        timeTicks.forEach((_, i) => {
            const z = back * i / (timeTicks.length - 1);
            vertices.setXYZ(index++, left, spectrumFloor, z);
            vertices.setXYZ(index++, right, spectrumFloor, z);
            const label = this.timeLabels[i];
            label.visible = this.depth > .35;
            label.material.color.set(palette.muted);
            label.material.opacity = this.depth;
            label.position.set(right + .075, spectrumFloor - .026, z);
        });
        vertices.setXYZ(index++, left, spectrumFloor, 0);
        vertices.setXYZ(index, left, top, 0);
        vertices.needsUpdate = true;
        grid.material.color.set(palette.line);
    }

    dispose() {
        this.body.removeFromParent();
        this.form?.dispose();
        for (const line of [...this.rings, this.spectrumFront, this.waterfall.mesh, this.waterfall.grid, this.halo, this.bars, this.ribbon, this.ticks, this.core, this.grid]) {
            line.geometry.dispose();
            line.material.dispose();
        }
        this.bars.dispose();
        for (const label of [...this.frequencyLabels, ...this.levelLabels, ...this.timeLabels]) {
            label.material.map?.dispose();
            label.material.dispose();
        }
        this.labelTexture.dispose();
        this.label.material.dispose();
    }
}

export class VisualScene {
    private readonly objects = new Map<string, VisualObject>();
    private readonly edges = new Map<string, THREE.Line<THREE.BufferGeometry, THREE.LineDashedMaterial>>();
    private readonly signals = new Map<string, Signal>();
    private readonly wave = new Float32Array(4096);
    private readonly fft = new Float32Array(2048);
    private readonly box = new THREE.Box3();
    private readonly origin = new THREE.Vector3();
    private readonly end = new THREE.Vector3();
    private readonly direction = new THREE.Vector3();
    readonly inputs = new Set<string>();

    pickLink(point: { x: number; y: number }, camera: THREE.Camera, width: number, height: number) {
        const start = new THREE.Vector3();
        const end = new THREE.Vector3();
        const segment = new THREE.Vector2();
        const offset = new THREE.Vector2();
        let bestDistance = 8 ** 2;
        let picked: string | undefined;
        for (const [id, edge] of this.edges) {
            if (!edge.visible) continue;
            const positions = edge.geometry.getAttribute('position');
            start.fromBufferAttribute(positions, 0).project(camera);
            end.fromBufferAttribute(positions, 1).project(camera);
            if (start.z < -1 || end.z < -1 || start.z > 1 || end.z > 1) continue;
            segment.set((end.x - start.x) * width / 2, (end.y - start.y) * height / 2);
            offset.set((point.x - start.x) * width / 2, (point.y - start.y) * height / 2);
            const length = segment.lengthSq();
            if (!length) continue;
            const along = THREE.MathUtils.clamp(offset.dot(segment) / length, 0, 1);
            const distance = offset.addScaledVector(segment, -along).lengthSq();
            if (distance < bestDistance) {
                bestDistance = distance;
                picked = id;
            }
        }
        return picked;
    }

    update(scene: THREE.Scene, graph: Graph, camera: THREE.Camera, view: '2d' | '3d',
           time: number, clock: VisualClock, focused?: string, pending?: VisualSource, selectedLink?: string) {
        const objects = new Map(graph.visualObjects.map(object => [object.id, object]));
        for (const [id, visual] of this.objects) {
            if (!objects.has(id)) { visual.dispose(); this.objects.delete(id); }
        }
        const contributions = new Map<string, Contribution[]>();
        const edgeIds = new Set(graph.visualLinks.map(link => link.id));
        this.inputs.clear();
        for (const link of graph.visualLinks) {
            const source = graph.visualSource(link);
            const visual = objects.get(link.target);
            if (!source || !visual) continue;
            const parts = 'nodeIndices' in source ? source.nodeIndices.map(index => graph.nodes[index]) : [source];
            const ids = parts.filter(part => part.notes.length).map(part => part.id);
            if (link.intensity > 0) ids.forEach(id => this.inputs.add(id));
            if (!contributions.has(link.target)) contributions.set(link.target, []);
            contributions.get(link.target)!.push({ link, parts: ids });
            const box = 'nodeIndices' in source ? source.bounds : source.getBounds(this.box, camera);
            let edge = this.edges.get(link.id);
            if (!edge) {
                const geometry = new THREE.BufferGeometry();
                geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
                geometry.setAttribute('lineDistance', new THREE.BufferAttribute(new Float32Array(2), 1));
                edge = new THREE.Line(geometry, new THREE.LineDashedMaterial({
                    dashSize: .55, gapSize: 1.5, transparent: true, depthWrite: false,
                }));
                edge.frustumCulled = false;
                this.edges.set(link.id, edge);
                scene.add(edge);
            }
            edge.visible = !box.isEmpty();
            if (!edge.visible) continue;
            box.getCenter(this.origin);
            this.end.fromArray(visual.position);
            this.direction.subVectors(this.end, this.origin);
            const length = this.direction.length();
            this.direction.normalize();
            const half = box.getSize(this.direction.clone()).multiplyScalar(.5);
            const boundary = Math.min(...['x', 'y', 'z'].map(axis => {
                const key = axis as 'x' | 'y' | 'z';
                return Math.abs(this.direction[key]) > 1e-5 ? half[key] / Math.abs(this.direction[key]) : Infinity;
            }));
            edge.visible = length > boundary + 1;
            if (!edge.visible) continue;
            this.origin.addScaledVector(this.direction, boundary);
            this.end.addScaledVector(this.direction, -Math.min(visual.size * .4, (length - boundary) * .75));
            const positions = edge.geometry.getAttribute('position');
            positions.setXYZ(0, this.origin.x, this.origin.y, this.origin.z);
            positions.setXYZ(1, this.end.x, this.end.y, this.end.z);
            positions.needsUpdate = true;
            const distances = edge.geometry.getAttribute('lineDistance');
            distances.setX(1, this.origin.distanceTo(this.end));
            distances.needsUpdate = true;
            edge.material.color.set(link.color);
            const marked = focused === link.target || (pending?.source === link.source && pending.kind === link.kind);
            const selected = link.id === selectedLink;
            edge.material.dashSize = selected ? 1.45 : .55;
            edge.material.gapSize = selected ? .8 : 1.5;
            edge.material.opacity = selected ? 1 : marked ? .9 : .2 + .28 * Math.min(1, link.intensity);
        }
        for (const [id, edge] of this.edges) {
            if (!edgeIds.has(id)) {
                edge.removeFromParent();
                edge.geometry.dispose();
                edge.material.dispose();
                this.edges.delete(id);
            }
        }
        for (const id of this.signals.keys()) {
            if (!clock.running || !this.inputs.has(id)) this.signals.delete(id);
        }
        if (clock.running) {
            for (const id of this.inputs) {
                const analyser = clock.analyserFor(id);
                if (!analyser) {
                    this.signals.delete(id);
                    continue;
                }
                const signal = this.signals.get(id) ?? makeSignal();
                readAudio(analyser, signal, this.wave, this.fft);
                this.signals.set(id, signal);
            }
        }
        for (const data of objects.values()) {
            let visual = this.objects.get(data.id);
            if (!visual) {
                visual = new VisualObject();
                this.objects.set(data.id, visual);
                scene.add(visual.body);
            }
            visual.draw(data, contributions.get(data.id) ?? [], this.signals, camera, view, time, clock, data.id === focused);
        }
    }
}
