import { appearance, palette, partTint } from './themes.js';
import type { Transport, MusicEvent } from './audio.js';
import { eventHistory, eventLookahead, eventLanes } from './event-lanes.js';
import type { Node as Part } from './graphing.js';
import { visualDirectives, visualModes, visualNames } from './visual-directives.js';
import type { VisualMode } from './visual-directives.js';

type Rect = { x: number; y: number; width: number; height: number };
type Series = { id: string; name: string; color: string; traceColor?: string };
const wave = new Float32Array(4096);
const fft = new Float32Array(2048);
const lowHz = 30;
const highHz = 12000;
const minDb = -90;
const maxDb = 0;
const frequencyPosition = (hz: number) => Math.log(hz / lowHz) / Math.log(highHz / lowHz);
const usesAudio = (mode?: VisualMode) => mode === 'waveform' || mode === 'spectrum';

type EventLanes = ReturnType<typeof eventLanes>;

function eventPlot(ctx: CanvasRenderingContext2D, area: Rect, series: Series[], now: number, piano: boolean, lanes: EventLanes) {
    const { rows, hits, pitched } = lanes;
    const gutter = rows.length ? Math.min(series.length > 1 ? 108 : 47, area.width * .42) : 25;
    const plot = { x: area.x + gutter, y: area.y + 5, width: area.width - gutter - 4, height: area.height - 8 };
    if (plot.width < 5 || plot.height < 6) return;
    const timeline = eventHistory + eventLookahead;
    const pitchHeight = piano ? 0 : rows.length && !pitched ? 0
        : rows.length ? plot.height - Math.min(plot.height * .57, rows.length * 13) : plot.height;
    const rowHeight = (plot.height - pitchHeight) / Math.max(1, rows.length);
    const indices = new Map(rows.map((row, i) => [row, i]));
    const parts = new Map(series.map(part => [part.id, part]));

    ctx.fillStyle = palette.editor;
    ctx.fillRect(plot.x, plot.y, plot.width, plot.height);
    ctx.font = '9px system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    ctx.lineWidth = 1;

    const guide = (label: string, y: number) => {
        ctx.fillStyle = palette.line;
        ctx.fillRect(plot.x, y, plot.width, .7);
        ctx.fillStyle = palette.muted;
        ctx.fillText(label, plot.x - 4, y, gutter - 6);
    };
    if (pitchHeight) {
        const top = plot.y + 2.5;
        const range = pitchHeight - 5;
        for (const [label, fraction] of [['C6', 0], ['C4', .5], ['C2', 1]] as const) {
            guide(label, top + fraction * range);
        }
    }
    const labelStep = Math.max(1, Math.ceil(10 / rowHeight));
    rows.forEach((row, i) => {
        const y = plot.y + pitchHeight + i * rowHeight;
        if (i % 2 === 0) {
            ctx.fillStyle = palette.line;
            ctx.globalAlpha = .25;
            ctx.fillRect(plot.x, y, plot.width, rowHeight);
            ctx.globalAlpha = 1;
        }
        if (i % labelStep !== 0) return;
        const part = parts.get(row.part)!;
        ctx.fillStyle = palette.muted;
        const label = series.length > 1 ? `${part.name} · ${row.label}` : row.label;
        ctx.fillText(label, plot.x - 4, y + rowHeight / 2, gutter - 6);
    });

    ctx.save();
    ctx.beginPath();
    ctx.rect(plot.x, plot.y, plot.width, plot.height);
    ctx.clip();
    for (const { event, midi, lane } of hits) {
        const x = plot.x + (event.time - now + eventHistory) * plot.width / timeline;
        const width = Math.max(2, event.duration * plot.width / timeline - .75);
        const height = lane ? Math.max(1, Math.min(rowHeight * .74, 10)) : 5;
        const fraction = 1 - Math.max(0, Math.min(1, ((midi ?? 36) - 36) / 48));
        const y = lane ? plot.y + pitchHeight + indices.get(lane)! * rowHeight + (rowHeight - height) / 2
            : plot.y + fraction * (pitchHeight - height);
        const future = event.time > now;
        ctx.fillStyle = ctx.strokeStyle = event.color ?? parts.get(event.id)!.color;
        ctx.globalAlpha = future ? .13 : .25;
        ctx.fillRect(x, y, width, height);
        if (height > 1) {
            ctx.globalAlpha = future ? .55 : 1;
            ctx.strokeRect(x + .5, y + .5, width - 1, height - 1);
        }
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = palette.accent;
    ctx.fillRect(plot.x + eventHistory * plot.width / timeline, plot.y, 1, plot.height);
    ctx.restore();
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

function drawPlot(ctx: CanvasRenderingContext2D, area: Rect, mode: VisualMode, series: Series[], transport: Transport, lanes?: EventLanes) {
    if (mode === 'punchcard' || mode === 'pianoroll') {
        const now = transport.time;
        const piano = mode === 'pianoroll';
        eventPlot(ctx, area, series, now, piano, lanes ?? eventLanes(transport.events, series, now, piano));
        return;
    }
    const plot = { x: area.x + (mode === 'spectrum' ? 28 : 0), y: area.y + 5,
        width: area.width - (mode === 'spectrum' ? 36 : 2), height: area.height - (mode === 'spectrum' ? 20 : 8) };
    if (plot.width < 5 || plot.height < 6) return;
    ctx.font = '9px system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = palette.editor;
    ctx.fillRect(plot.x, plot.y, plot.width, plot.height);
    for (const [label, fraction] of mode === 'spectrum' ? [['0', 0], ['−45', .5], ['−90', 1]] as const
        : [['', .5]] as const) {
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
    for (const part of series) {
        const analyser = transport.analyserFor(part.id);
        ctx.fillStyle = ctx.strokeStyle = part.traceColor ?? part.color;
        ctx.globalAlpha = series.length > 1 ? .65 : 1;
        if (mode === 'waveform') waveform(ctx, plot, analyser);
        else if (analyser) spectrum(ctx, plot, analyser);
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
            if (part.kind === 'function') continue;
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
            const series = { id: part.id, name: part.name, color: partTint(part.savedColor), traceColor: latestEvents.get(part.id)?.color };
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
            const plots = visualModes.flatMap(mode => {
                const marked = groups.get(mode)!;
                if (mode !== 'punchcard' && !marked.length) return [];
                const series = marked.length ? marked : all;
                const lanes = mode === 'punchcard' || mode === 'pianoroll'
                    ? eventLanes(transport.events, series, now, mode === 'pianoroll') : undefined;
                const rows = lanes?.rows.length ?? 0;
                const pitchRoom = mode === 'punchcard' && lanes?.pitched ? 42 : 0;
                return [{ mode, series, lanes, height: Math.max(94, Math.min(174, 28 + rows * 12 + pitchRoom)) }];
            });
            const width = dock.clientWidth;
            const columns = Math.max(1, Math.min(plots.length, Math.floor(width / 230)));
            const heights: number[] = [];
            for (let i = 0; i < plots.length; i += columns) {
                heights.push(Math.max(...plots.slice(i, i + columns).map(plot => plot.height)));
            }
            const height = heights.reduce((sum, row) => sum + row, 0);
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
            plots.forEach(({ mode, series, lanes }, index) => {
                const row = Math.floor(index / columns);
                const x = cell * (index % columns) + 10;
                const y = heights.slice(0, row).reduce((sum, height) => sum + height, 0);
                ctx.fillStyle = palette.muted;
                ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
                ctx.font = '11px system-ui, sans-serif';
                ctx.fillText(visualNames[mode], x, y + 15);
                drawPlot(ctx, { x, y: y + 18, width: cell - 20, height: heights[row] - 22 }, mode, series, transport, lanes);
            });
            dock.setAttribute('aria-label', plots.map(({ mode }) => visualNames[mode]).join(', '));
        }
    }
}
