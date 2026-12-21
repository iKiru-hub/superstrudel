declare module '@strudel/web' {
    type Value = Record<string, unknown>;
    type Hap = {
        value: Value;
        duration: number;
        context: { locations?: { start: number; end: number }[] };
        withValue(transform: (value: Value) => Value): Hap;
    };
    export const analysers: Record<string, AnalyserNode | undefined>;
    export const analysersData: Record<string, Float32Array | undefined>;
    type Runtime = {
        scheduler: { now(): number };
        setCps(cps: number): void;
        setPattern(pattern: unknown, autostart: boolean): Promise<unknown>;
        start(): Promise<void>;
        stop(): void;
    };
    export function initStrudel(options: { audioContext: AudioContext; prebake?: () => Promise<void>; onSchedule(hap: Hap, time: number, cps: number): unknown }): Promise<Runtime>;
    type SampleBank = string[] | Record<string, string[]>;
    type SoundSource = { node: AudioNode; nodes?: Record<string, AudioNode | AudioNode[]>; stop?: (time: number) => void };
    type SoundTrigger = (time: number, value: Value, onEnded: () => void, cps: number) =>
        SoundSource | undefined | Promise<SoundSource | undefined>;
    type SoundData = { type?: string; samples?: SampleBank; variants?: number };
    type Sound = { data: SoundData; onTrigger: SoundTrigger };
    export function registerSound(name: string, trigger: SoundTrigger, data: SoundData): void;
    export function getSound(name: string): Sound | undefined;
    export const soundMap: { get(): Record<string, Sound> };
    export function samples(map: Record<string, string | string[] | Record<string, string | string[]>>, baseUrl?: string): Promise<void>;
    export function getSampleBuffer(value: Value, bank: SampleBank): Promise<{ buffer: AudioBuffer; playbackRate: number }>;
    export function getSampleInfo(value: Value, bank: SampleBank): { url: string };
    export function superdough(value: Value, time: number, duration: number, cps: number): Promise<void>;
    export function loadBuffer(url: string, context: AudioContext, name: string): Promise<AudioBuffer>;
    export function initAudio(): Promise<void>;
    export function getSuperdoughAudioController(): { output: { destinationGain: GainNode } };
    export function transpiler(source: string): { output: string };
    export function webaudioOutput(hap: Hap, time: number, cps: number): unknown;
}
