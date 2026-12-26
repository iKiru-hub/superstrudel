export const visualShapes = { orbit: 'Orbit waveform', spectrum: 'Spectrum waterfall', form: 'Form' } as const;
export type VisualShape = keyof typeof visualShapes;
export type VisualObjectData = {
    id: string;
    name: string;
    shape: VisualShape;
    position: [number, number, number];
    size: number;
    response: number;
    pulse: number;
    color: string;
};

export type VisualSource = { source: string; kind: 'part' | 'stack' };
export type VisualLinkStyle = { color: string; intensity: number; pulse: number };
export type VisualLinkData = VisualSource & VisualLinkStyle & { id: string; target: string };

export const visualLimits = { size: [10, 168], response: [0, 3], pulse: [0, 1], intensity: [0, 3] } as const;
export const rgbaHex = (value: unknown): value is string => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);
export const inVisualRange = (value: unknown, key: keyof typeof visualLimits): value is number =>
    typeof value === 'number' && value >= visualLimits[key][0] && value <= visualLimits[key][1];
export const validVisualShape = (value: unknown): value is VisualShape =>
    typeof value === 'string' && Object.hasOwn(visualShapes, value);

export function visualLinkStyle(value: unknown): VisualLinkStyle {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Enter a JSON object.');
    const { color, intensity, pulse = 0 } = value as Partial<VisualLinkStyle>;
    if (Object.keys(value).some(key => !['color', 'intensity', 'pulse'].includes(key))) {
        throw new Error('Use color, intensity, and pulse.');
    }
    if (!rgbaHex(color)) throw new Error('Use a hex color such as "#69e7ff".');
    if (!inVisualRange(intensity, 'intensity')) throw new Error('Intensity must be 0–3.');
    if (!inVisualRange(pulse, 'pulse')) throw new Error('Pulse must be 0–1.');
    return { color, intensity, pulse };
}

export function linkWeight(link: VisualLinkStyle, cycle: number) {
    return link.intensity * (1 - link.pulse * (.5 - .5 * Math.cos(2 * Math.PI * cycle)));
}

export const spectrumScale = { minHz: 40, maxHz: 16000, minDb: -90, maxDb: 0, historyMs: 2000 } as const;

export function spectrumHeight(power: number) {
    if (power <= 0) return 0;
    const db = 10 * Math.log10(power);
    return Math.max(0, Math.min(1, (db - spectrumScale.minDb) / (spectrumScale.maxDb - spectrumScale.minDb)));
}

export const formWindowMs = 4000;
const formIntervalMs = 40;
export const formPointCount = formWindowMs / formIntervalMs + 1;

/** Retain the loudest RMS reading in each time slot, including brief transients. */
export class FormHistory {
    private readonly levels = new Float32Array(formPointCount);
    private readonly ticks = new Float64Array(formPointCount).fill(-Infinity);

    record(time: number, power: number) {
        const tick = Math.floor(time / formIntervalMs);
        const index = tick % formPointCount;
        const level = spectrumHeight(power);
        this.levels[index] = this.ticks[index] === tick ? Math.max(this.levels[index], level) : level;
        this.ticks[index] = tick;
    }

    levelAt(time: number, point: number) {
        const tick = Math.floor(time / formIntervalMs) - (formPointCount - 1 - point);
        const index = (tick % formPointCount + formPointCount) % formPointCount;
        return this.ticks[index] === tick ? this.levels[index] : 0;
    }
}
