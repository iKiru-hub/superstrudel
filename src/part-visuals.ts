import { appearance, palette, partTint } from './themes.js';
import type { Transport, MusicEvent } from './audio.js';
import type { Node as Part } from './graphing.js';
import { visualDirectives, visualModes, visualNames } from './visual-directives.js';
import type { VisualMode } from './visual-directives.js';

type Rect = { x: number; y: number; width: number; height: number };
type Series = { id: string; color: string; traceColor?: string };
const wave = new Float32Array(4096);
const fft = new Float32Array(2048);
const lowHz = 30;
const highHz = 12000;
const minDb = -90;
const maxDb = 0;
const frequencyPosition = (hz: number) => Math.log(hz / lowHz) / Math.log(highHz / lowHz);
const usesAudio = (mode?: VisualMode) => mode === 'waveform' || mode === 'spectrum';

function pitch(event: MusicEvent) {
    if (typeof event.note === 'number' && Number.isFinite(event.note)) return event.note;
    if (typeof event.note === 'string') {
        const note = /^([a-g])([#b]?)(-?\d+)$/i.exec(event.note);
        if (note) {
            const semitones = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
            const key = note[1].toLowerCase() as keyof typeof semitones;
            return (Number(note[3]) + 1) * 12 + semitones[key] + (note[2] === '#' ? 1 : note[2] === 'b' ? -1 : 0);
        }
    }
    if (typeof event.frequency === 'number' && event.frequency > 0) return 69 + 12 * Math.log2(event.frequency / 440);
}

function punchcard(ctx: CanvasRenderingContext2D, plot: Rect, events: MusicEvent[], colors: Map<string, string>, now: number) {
    const left = now - 3.2;
    for (const event of events) {
        const fallback = colors.get(event.id);
        if (!fallback || event.time > now + .8 || event.time + event.duration < left) continue;
        const midi = pitch(event);
        // Unpitched sounds have their own row. Pitched sounds share the same C2–C6 scale.
        const lane = midi === undefined ? .96 : .9 * (1 - Math.max(0, Math.min(1, (midi - 36) / 48)));
        const height = 5;
        const x = plot.x + (event.time - left) * plot.width / 4;
        const y = plot.y + lane * (plot.height - height);
        const width = Math.max(2, event.duration * plot.width / 4 - .75);
        const future = event.time > now;
        ctx.fillStyle = ctx.strokeStyle = fallback;
        if (event.color) ctx.fillStyle = ctx.strokeStyle = event.color;
        ctx.globalAlpha = future ? .13 : .25;
        ctx.fillRect(x, y, width, height);
        ctx.globalAlpha = future ? .55 : 1;
        ctx.lineWidth = 1;
        ctx.strokeRect(x + .5, y + .5, width - 1, height - 1);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = palette.accent;
    ctx.fillRect(plot.x + .8 * plot.width, plot.y, 1, plot.height);
}

function waveform(ctx: CanvasRenderingContext2D, plot: Rect, analyser: AnalyserNode | undefined) {
    if (analyser) analyser.getFloatTimeDomainData(wave);
    const middle = plot.y + plot.height / 2;
    ctx.beginPath();
    for (let x = 0; x <= plot.width; x++) {
        const value = analyser ? wave[Math.floor(x * (wave.length - 1) / plot.width)] : 0;
        const y = middle - Math.max(-1, Math.min(1, value)) * (plot.height / 2 - 2);
        if (x === 0) ctx.moveTo(plot.x, y); else ctx.lineTo(plot.x + x, y);
    }
    ctx.lineWidth = 1.4;
    ctx.stroke();
}

function spectrum(ctx: CanvasRenderingContext2D, plot: Rect, analyser: AnalyserNode) {
    analyser.getFloatFrequencyData(fft);
    const binWidth = analyser.context.sampleRate / analyser.fftSize;
    const bars = 48;
    const ratio = highHz / lowHz;
    for (let i = 0; i < bars; i++) {
        const first = Math.max(1, Math.floor(lowHz * ratio ** (i / bars) / binWidth));
        const end = Math.max(first + 1, Math.floor(lowHz * ratio ** ((i + 1) / bars) / binWidth));
        let db = minDb;
        for (let bin = first; bin < Math.min(end, fft.length); bin++) db = Math.max(db, fft[bin]);
        const height = Math.min(1, (db - minDb) / (maxDb - minDb)) * plot.height;
        if (height > 0) ctx.fillRect(plot.x + i * plot.width / bars, plot.y + plot.height - height, plot.width / bars * .78, height);
    }
}

function drawPlot(ctx: CanvasRenderingContext2D, area: Rect, mode: VisualMode, series: Series[], transport: Transport) {
    const plot = { x: area.x + (mode === 'spectrum' ? 28 : mode === 'punchcard' ? 25 : 0), y: area.y + 5,
        width: area.width - (mode === 'spectrum' ? 36 : mode === 'punchcard' ? 29 : 2), height: area.height - (mode === 'spectrum' ? 20 : 8) };
    if (plot.width < 5 || plot.height < 6) return;
    ctx.font = '9px system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = palette.editor;
    ctx.fillRect(plot.x, plot.y, plot.width, plot.height);
    for (const [label, fraction] of mode === 'spectrum' ? [['0', 0], ['−45', .5], ['−90', 1]] as const
        : mode === 'punchcard' ? [['C6', 0], ['C4', .45], ['C2', .9]] as const : [['', .5]] as const) {
        const y = plot.y + fraction * plot.height;
        ctx.fillStyle = palette.line;
        ctx.fillRect(plot.x, y, plot.width, 1);
        ctx.fillStyle = palette.muted;
        ctx.textAlign = 'right';
        ctx.fillText(label, plot.x - 4, y);
    }
    if (mode === 'spectrum') {
        ctx.textAlign = 'left';
        ctx.fillText('dB', area.x, area.y + area.height - 4);
        ctx.textAlign = 'center';
        for (const hz of [100, 1000, 10000]) {
            const x = plot.x + frequencyPosition(hz) * plot.width;
            ctx.fillStyle = palette.line;
            ctx.fillRect(x, plot.y, 1, plot.height);
            ctx.fillStyle = palette.muted;
            ctx.fillText(hz === 100 ? '100 Hz' : `${hz / 1000}k`, x, plot.y + plot.height + 9);
        }
    }
    ctx.save();
    ctx.beginPath(); ctx.rect(plot.x, plot.y, plot.width, plot.height); ctx.clip();
    if (mode === 'punchcard') {
        punchcard(ctx, plot, transport.events, new Map(series.map(part => [part.id, part.color])), transport.time);
    } else {
        for (const part of series) {
            const analyser = transport.analyserFor(part.id);
            ctx.fillStyle = ctx.strokeStyle = part.color;
            if (part.traceColor) ctx.fillStyle = ctx.strokeStyle = part.traceColor;
            ctx.globalAlpha = series.length > 1 ? .65 : 1;
            if (mode === 'waveform') waveform(ctx, plot, analyser);
            else if (analyser) spectrum(ctx, plot, analyser);
        }
    }
    ctx.restore();
}

export class PartVisuals {
    private stoppedFrames = new WeakMap<object, string>();
    private directives = new WeakMap<Part, { text: string; result: ReturnType<typeof visualDirectives> }>();
    private lastFrame = 0;

    update(parts: Part[], transport: Transport, timestamp: number, draft?: { id: string; text: string }, dock?: HTMLCanvasElement, visualInputs?: ReadonlySet<string>) {
        if (timestamp - this.lastFrame < 1000 / 24) return;
        this.lastFrame = timestamp;
        const groups = new Map(visualModes.map(mode => [mode, [] as Series[]]));
        const all: Series[] = [];
        const analyse = new Set(visualInputs);
        const latestEvents = new Map<string, MusicEvent>();
        const now = transport.time;
        for (const event of transport.events) {
            if (event.time > now || event.time < (latestEvents.get(event.id)?.time ?? -Infinity)) continue;
            latestEvents.set(event.id, event);
        }
        for (const part of parts) {
            const text = part.id === draft?.id ? draft.text : part.notes[0]?.content;
            if (text === undefined) continue;
            let cached = this.directives.get(part);
            if (!cached || cached.text !== text) {
                cached = { text, result: visualDirectives(text) };
                this.directives.set(part, cached);
            }
            const { global } = cached.result;
            const legacy = text === part.notes[0]?.content && !global.size && part.partDisplay !== 'code' ? part.partDisplay : undefined;
            const inline = cached.result.inline ?? legacy;
            const series = { id: part.id, color: partTint(part.savedColor), traceColor: latestEvents.get(part.id)?.color };
            all.push(series);
            for (const mode of global) groups.get(mode)!.push(series);
            if (dock && [...global].some(usesAudio)) analyse.add(part.id);
            const note = part.activeNote;
            if (!note || !part.activeBody.visible || note.body.material.opacity <= .01) continue;
            if (!inline) {
                note.clearVisual();
                this.stoppedFrames.delete(note);
                continue;
            }
            if (usesAudio(inline)) analyse.add(part.id);
            const state = `${appearance.theme}:${appearance.mode}:${inline}:${part.name}:${part.state}:${part.savedColor}`;
            if (!transport.running && this.stoppedFrames.get(note) === state) continue;
            if (transport.running) this.stoppedFrames.delete(note);
            else this.stoppedFrames.set(note, state);
            note.drawVisual(ctx => {
                ctx.setTransform(2, 0, 0, 2, 0, 0);
                ctx.clearRect(0, 0, 240, 114);
                ctx.beginPath(); ctx.roundRect(1, 1, 238, 112, 6);
                ctx.fillStyle = palette.paper;
                ctx.fill();
                ctx.strokeStyle = part.state === 'selected' ? palette.accent : series.color;
                ctx.lineWidth = part.state === 'hovered' || part.state === 'selected' ? 2 : 1;
                ctx.stroke();
                ctx.fillStyle = palette.ink;
                ctx.textAlign = 'left';
                ctx.textBaseline = 'alphabetic';
                ctx.font = '600 15px system-ui, sans-serif';
                ctx.fillText(part.name, 10, 19, 220);
                drawPlot(ctx, { x: 10, y: 25, width: 220, height: 83 }, inline, [series], transport);
            });
        }
        transport.setAudioDisplays(analyse);
        if (dock) {
            const modes = visualModes.filter(mode => mode === 'punchcard' || groups.get(mode)!.length > 0);
            const width = dock.clientWidth;
            const columns = width >= 480 ? modes.length : 1;
            const height = Math.ceil(modes.length / columns) * 94;
            dock.style.height = `${height}px`;
            const scale = Math.min(2, devicePixelRatio);
            const pixelWidth = Math.round(width * scale);
            const pixelHeight = Math.round(height * scale);
            if (dock.width !== pixelWidth) dock.width = pixelWidth;
            if (dock.height !== pixelHeight) dock.height = pixelHeight;
            const ctx = dock.getContext('2d')!;
            ctx.setTransform(scale, 0, 0, scale, 0, 0);
            ctx.clearRect(0, 0, width, height);
            const cell = width / columns;
            modes.forEach((mode, index) => {
                const x = cell * (index % columns) + 10;
                const y = Math.floor(index / columns) * 94;
                ctx.fillStyle = palette.muted;
                ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
                ctx.font = '11px system-ui, sans-serif';
                ctx.fillText(visualNames[mode], x, y + 15);
                const series = groups.get(mode)!;
                drawPlot(ctx, { x, y: y + 18, width: cell - 20, height: 72 }, mode, series.length ? series : all, transport);
            });
            dock.setAttribute('aria-label', modes.map(mode => visualNames[mode]).join(', '));
        }
    }
}
