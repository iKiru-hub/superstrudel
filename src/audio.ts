import { functionDeclaration } from './function-nodes.js';
import { analysers, analysersData, getSampleBuffer, getSampleInfo, getSuperdoughAudioController, initAudio, initStrudel, samples, soundMap, superdough, transpiler, webaudioOutput } from '@strudel/web';
import { buildComposition } from './composition.js';
import type { Project } from './composition.js';
import { registerDrumKit } from './drum-kit.js';
import { instrumentFor, registerInstruments } from './instruments.js';
import { tr909Base, tr909Samples } from './roland-tr909.js';
import { visualDirectives } from './visual-directives.js';
import type { TextRange } from './live-highlights.js';

type SourceRange = { start: number; end: number };
export type MusicEvent = {
    id: string; time: number; duration: number; note: unknown; sound: unknown; frequency: unknown;
    color?: string; revision: unknown; locations: SourceRange[];
};

type Pattern = {
    query: (...args: unknown[]) => unknown[];
    withValue: (transform: (value: unknown) => unknown) => Pattern;
};

export class Transport {
    private context = new AudioContext();
    private generation = 0;
    private runtime?: Awaited<ReturnType<typeof initStrudel>>;
    private ready: ReturnType<typeof initStrudel>;
    private initializedAudio?: Promise<void>;
    private previewRequest = 0;
    private previewVoice?: AudioBufferSourceNode;
    public volume = .8;
    public activeSource = '';
    private activeNotation?: { revision: number; ranges: ReturnType<typeof buildComposition>['ranges']; setup: SourceRange };
    public running = false;
    public events: MusicEvent[] = [];
    private audioDisplays = new Set<string>();
    private outputErrors = new Set<string>();
    private analyserKey(id: string) { return `superstrudel:part:${id}`; }

    setAudioDisplays(ids: Set<string>) {
        for (const id of this.audioDisplays) {
            if (!ids.has(id)) {
                delete analysers[this.analyserKey(id)];
                delete analysersData[this.analyserKey(id)];
            }
        }
        this.audioDisplays = ids;
    }

    analyserFor(id: string) { return this.running ? analysers[this.analyserKey(id)] : undefined; }

    constructor(onOutputError: (message: string) => void) {
        this.ready = initStrudel({
            audioContext: this.context,
            prebake: async () => {
                await registerDrumKit(this.context);
                await samples(tr909Samples, tr909Base);
                await registerInstruments();
            },
            onSchedule: async (hap, time, cps) => {
                const id = hap.value?.__superstrudelPart;
                if (typeof id === 'string') {
                    this.events.push({ id, time, duration: hap.duration / cps, note: hap.value.note,
                        sound: hap.value.s, frequency: hap.value.freq,
                        color: typeof hap.value.color === 'string' ? hap.value.color : undefined, revision: hap.value.__superstrudelRevision, locations: hap.context.locations ?? [] });
                    if (this.events.length > 480) this.events.splice(0, this.events.length - 480);
                }
                const key = typeof id === 'string' && this.audioDisplays.has(id) ? this.analyserKey(id) : undefined;
                const routed = key ? hap.withValue(value => ({ ...value, analyze: key, fft: 7 })) : hap;
                try {
                    await webaudioOutput(routed, time, cps);
                } catch (error) {
                    const revision = hap.value?.__superstrudelRevision;
                    if (revision !== this.activeNotation?.revision && revision !== this.generation) return;
                    const detail = message(error);
                    if (this.outputErrors.has(detail) || this.outputErrors.size >= 16) return;
                    this.outputErrors.add(detail);
                    const missingSound = /^sound (.+) not found!/i.exec(detail)?.[1];
                    onOutputError(missingSound ? `Sound “${missingSound}” isn't loaded. Add its sample pack in Setup.` : `Audio output: ${detail}`);
                }
            },
        }).then(runtime => { this.runtime = runtime; return runtime; });
    }

    get time() { return this.context.currentTime; }
    get cycle() { return this.runtime?.scheduler.now() ?? 0; }

    async sounds() {
        await this.ready;
        return Object.entries(soundMap.get()).filter(([, sound]) => sound?.data).map(([name, { data }]) => ({
            name,
            type: data.type ?? (data.samples ? 'sample' : 'other'),
            variants: data.variants ?? (Array.isArray(data.samples) ? data.samples.length : 1),
        })).sort((a, b) => a.name.localeCompare(b.name));
    }

    private async unlockAudio() {
        const resume = this.context.resume();
        this.initializedAudio ??= initAudio().catch(error => { this.initializedAudio = undefined; throw error; });
        const [, runtime] = await Promise.all([resume, this.ready, this.initializedAudio]);
        return runtime;
    }

    async preview(name: string, index: number) {
        this.cancelPreview();
        const request = this.previewRequest;
        await this.unlockAudio();
        const sound = soundMap.get()[name]?.data;
        if (!sound) throw new Error(`Sound “${name}” isn't loaded.`);
        const instrument = instrumentFor(name);
        const note = instrument ? instrument.previewNote : !sound.samples ? 'c4' : undefined;
        const value = { s: name, n: index, gain: .65, clip: 1, release: .035, ...(note ? { note } : {}) };
        const sample = sound.samples ? await getSampleBuffer(value, sound.samples) : undefined;
        if (request !== this.previewRequest) return;
        this.setOutput(this.volume);
        if (!sample) {
            await superdough(value, this.time + .06, .45, .5);
            return;
        }
        // Audition the original recording through the master gain with a short fade.
        const voice = this.context.createBufferSource();
        const gain = this.context.createGain();
        const start = this.time + .02;
        const end = start + Math.min(sample.buffer.duration / sample.playbackRate, 1.4);
        voice.buffer = sample.buffer;
        voice.playbackRate.value = sample.playbackRate;
        voice.connect(gain).connect(getSuperdoughAudioController().output.destinationGain);
        gain.gain.setValueAtTime(.65, start);
        gain.gain.setValueAtTime(.65, Math.max(start, end - .02));
        gain.gain.linearRampToValueAtTime(0, end);
        voice.onended = () => {
            voice.disconnect(); gain.disconnect();
            if (this.previewVoice === voice) this.previewVoice = undefined;
        };
        this.previewVoice = voice;
        voice.start(start);
        voice.stop(end);
    }

    cancelPreview() {
        this.previewRequest++;
        this.previewVoice?.stop();
        this.previewVoice = undefined;
    }

    private async preloadRemoteSamples(events: { value: Record<string, unknown> }[]) {
        const requests = new Map<string, Promise<unknown>>();
        for (const { value } of events) {
            if (typeof value?.s !== 'string') continue;
            const name = (value.bank ? `${value.bank}_${value.s}` : value.s).toLowerCase();
            if (!Object.hasOwn(tr909Samples, name) && !instrumentFor(name)) continue;
            const bank = soundMap.get()[name]?.data.samples;
            if (!bank || requests.size >= 24) continue;
            const event = { ...value, s: name };
            const { url } = getSampleInfo(event, bank);
            if (requests.has(url)) continue;
            requests.set(url, getSampleBuffer(event, bank).catch(() => {
                throw new Error(`Could not load ${instrumentFor(name)?.label ?? 'Roland TR-909'} samples. Check your connection to GitHub.`);
            }));
        }
        await Promise.all(requests.values());
    }

    async apply(project: Project) {
        const generation = ++this.generation;
        const runtime = await this.unlockAudio();
        if (generation !== this.generation) return false;
        const { source, ranges, functionRanges, setupRange } = buildComposition(project, true);
        const names = new Set<string>();
        for (const range of functionRanges) {
            try {
                const name = functionDeclaration(source.slice(range.start, range.end));
                if (names.has(name)) throw new Error(`${name} is already defined by another function node.`);
                if (name !== range.title) throw new Error(`The rename to ${name} is incomplete. Reopen this function to check its callers.`);
                names.add(name);
            } catch (error) {
                throw new Error(`ƒ ${range.title} · ${message(error)}`);
            }
        }
        let cps = project.bpm / 240;
        const setTempo = (value: number) => {
            if (!Number.isFinite(value) || value <= 0) throw new Error('Tempo must be a positive number.');
            cps = value;
        };
        let compiled: string;
        let playbackSource = source;
        for (const range of [...ranges].reverse()) {
            const expression = source.slice(range.start, range.end);
            if (!expression.trim()) continue;
            const { source: audio } = visualDirectives(expression);
            playbackSource = playbackSource.slice(0, range.start) + audio + playbackSource.slice(range.end);
        }
        try { compiled = transpiler(playbackSource).output; }
        catch (error) {
            const position = (error as { pos?: number }).pos;
            const range = [...functionRanges, ...ranges].find(r => position !== undefined && position >= r.start && position <= r.end + 4);
            if (range) {
                const line = source.slice(range.start, Math.min(position!, range.end)).split('\n').length;
                throw new Error(`${range.title}, line ${line} · ${message(error).replace(/ \(\d+:\d+\)$/, '')}`);
            }
            throw error;
        }
        // Strudel programs are JavaScript. Evaluation starts only from the user's transport action.
        const run = Function('setcps', 'setcpm', '__ss_tag', '__ss_function', `"use strict"; return (async () => {\n${compiled}\n})();`);
        const tag = (createPattern: () => Pattern, index: number) => {
            const range = ranges[index];
            let pattern: Pattern;
            try { pattern = createPattern(); }
            catch (error) { throw new Error(`${range.title} · ${message(error)}`); }
            if (typeof pattern?.query !== 'function') throw new Error(`${range.title} must return a Strudel pattern.`);
            return pattern.withValue(value => {
                if (value && typeof value === 'object') return { ...value, __superstrudelPart: range.id, __superstrudelRevision: generation };
                return value;
            });
        };
        const namedFunction = (index: number, create: () => unknown) => {
            const fail = (error: unknown) => new Error(`ƒ ${functionRanges[index].title} · ${message(error)}`);
            let fn: unknown;
            try { fn = create(); }
            catch (error) { throw fail(error); }
            if (typeof fn !== 'function') throw fail('The declaration must define a function.');
            const call = fn;
            return function (this: unknown, ...args: unknown[]) {
                try { return Reflect.apply(call, this, args); }
                catch (error) { throw fail(error); }
            };
        };
        const pattern = await run(setTempo, (cpm: number) => setTempo(cpm / 60), tag, namedFunction);
        if (generation !== this.generation) return false;
        if (typeof pattern?.query !== 'function') throw new Error('The composition must return a Strudel pattern.');
        // Query a short span before swapping to catch lazy mini-notation errors.
        await this.preloadRemoteSamples(pattern.queryArc(0, 1));
        if (generation !== this.generation) return false;
        this.outputErrors.clear();
        runtime.setCps(cps);
        await runtime.setPattern(pattern, false);
        if (generation !== this.generation) return false;
        if (!this.running) {
            this.setOutput(this.volume);
            await runtime.start();
        }
        if (generation !== this.generation) { runtime.stop(); return false; }
        this.activeSource = source;
        this.activeNotation = { revision: generation, ranges, setup: setupRange };
        this.running = true;
        return true;
    }

    highlightRanges(id: string, draft: string): TextRange[] {
        const active = this.activeNotation;
        if (!this.running || !active) return [];
        const range = id === 'setup' ? active.setup : active.ranges.find(part => part.id === id);
        if (!range || this.activeSource.slice(range.start, range.end) !== draft) return [];
        const result = new Map<string, TextRange>();
        const now = this.time;
        for (const event of this.events) {
            if (event.revision !== active.revision || event.time > now || event.time + event.duration <= now ||
                (id !== 'setup' && event.id !== id)) continue;
            for (const { start, end } of event.locations) {
                if (!Number.isInteger(start) || !Number.isInteger(end) || start < range.start || end > range.end || start >= end) continue;
                const from = start - range.start;
                const to = end - range.start;
                result.set(`${from}:${to}`, { from, to });
            }
        }
        return [...result.values()].sort((a, b) => a.from - b.from || a.to - b.to);
    }

    setVolume(volume: number) {
        this.volume = volume;
        if (this.running) this.setOutput(volume);
    }

    private setOutput(level: number) {
        getSuperdoughAudioController().output.destinationGain.gain.setTargetAtTime(level, this.time, .008);
    }

    stop() {
        this.generation++;
        this.runtime?.stop();
        if (this.running) this.setOutput(0);
        this.running = false;
        this.events = [];
        this.activeSource = '';
        this.activeNotation = undefined;
    }
}

export function message(error: unknown) { return error instanceof Error ? error.message : String(error); }
