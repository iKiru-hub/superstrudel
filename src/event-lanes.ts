import type { MusicEvent } from './audio.js';

type PartLabel = { id: string; name: string };
type Lane = { label: string; part: string; midi?: number };
const noteNames = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const semitones: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
export const eventHistory = 3.2;
export const eventLookahead = .8;

function pitch(event: MusicEvent) {
    if (typeof event.note === 'number' && Number.isFinite(event.note)) return event.note;
    if (typeof event.note === 'string') {
        const note = /^([a-g])([#♯b♭]?)(-?\d+)$/i.exec(event.note);
        if (note) {
            const accidental = note[2] === '#' || note[2] === '♯' ? 1 : note[2] ? -1 : 0;
            return (Number(note[3]) + 1) * 12 + semitones[note[1].toLowerCase()] + accidental;
        }
    }
    const hz = event.frequency;
    if (typeof hz === 'number' && Number.isFinite(hz) && hz > 0) return 69 + 12 * Math.log2(hz / 440);
}

function noteLabel(midi: number) {
    return `${noteNames[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`;
}

export function eventLanes(events: MusicEvent[], parts: PartLabel[], now: number, piano: boolean) {
    const partOrder = new Map(parts.map(({ id }, index) => [id, index]));
    const lanes = new Map<string, Lane>();
    const hits: { event: MusicEvent; midi?: number; lane?: Lane }[] = [];
    let pitched = false;
    for (const event of events) {
        if (!partOrder.has(event.id) || event.time > now + eventLookahead ||
            event.time + event.duration < now - eventHistory) continue;
        const midi = pitch(event);
        if (midi !== undefined) pitched = true;
        if (midi !== undefined && !piano) {
            hits.push({ event, midi });
            continue;
        }
        const rounded = midi === undefined ? undefined : Math.round(midi);
        const sound = typeof event.sound === 'string' && event.sound ? event.sound : 'Hit';
        const label = rounded === undefined ? sound : noteLabel(rounded);
        const key = JSON.stringify([event.id, rounded ?? sound]);
        let lane = lanes.get(key);
        if (!lane) {
            lane = { label, part: event.id, midi: rounded };
            lanes.set(key, lane);
        }
        hits.push({ event, lane });
    }
    const rows = [...lanes.values()].sort((a, b) => partOrder.get(a.part)! - partOrder.get(b.part)! ||
        (b.midi ?? -Infinity) - (a.midi ?? -Infinity) || a.label.localeCompare(b.label));
    return { hits, rows, pitched };
}
