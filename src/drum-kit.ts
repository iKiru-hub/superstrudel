import { loadBuffer, samples } from '@strudel/web';

// A small original kit so common Strudel drum names work without a network request.
const sampleRate = 24000;
const tau = 2 * Math.PI;
const voices = {
    bd: { length: .32, sample: (t: number, noise: number) => {
        const phase = tau * (48 * t + 3.2 * (1 - Math.exp(-t * 44)));
        return .85 * Math.sin(phase) * Math.exp(-t * 19) + .11 * noise * Math.exp(-t * 210);
    } },
    sd: { length: .23, sample: (t: number, noise: number) =>
        .57 * noise * Math.exp(-t * 24) + .35 * Math.sin(tau * 178 * t) * Math.exp(-t * 58) },
    hh: { length: .1, sample: (t: number, _noise: number, bright: number) => .48 * bright * Math.exp(-t * 58) },
    oh: { length: .36, sample: (t: number, _noise: number, bright: number) => .41 * bright * Math.exp(-t * 16) },
    cp: { length: .22, sample: (t: number, noise: number) => {
        const bursts = [0, .009, .019].reduce((level, onset) => level + (t >= onset ? Math.exp(-(t - onset) * 112) : 0), 0);
        return noise * (.38 * bursts + .21 * Math.exp(-t * 24));
    } },
};

function renderWave(voice: { length: number; sample(t: number, noise: number, bright: number): number }) {
    const frames = Math.round(voice.length * sampleRate);
    const wave = new DataView(new ArrayBuffer(44 + frames * 2));
    for (const [offset, text] of [[0, 'RIFF'], [8, 'WAVEfmt '], [36, 'data']] as const) {
        for (let i = 0; i < text.length; i++) wave.setUint8(offset + i, text.charCodeAt(i));
    }
    wave.setUint32(4, wave.byteLength - 8, true);
    wave.setUint32(16, 16, true);
    wave.setUint16(20, 1, true); // PCM
    wave.setUint16(22, 1, true); // Mono
    wave.setUint32(24, sampleRate, true);
    wave.setUint32(28, sampleRate * 2, true);
    wave.setUint16(32, 2, true);
    wave.setUint16(34, 16, true);
    wave.setUint32(40, frames * 2, true);
    let seed = 113;
    let previous = 0;
    for (let i = 0; i < frames; i++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const noise = seed / 0x80000000 - 1;
        const fade = Math.min(1, i / 12, (frames - 1 - i) / 80);
        const value = voice.sample(i / sampleRate, noise, (noise - previous) / 2) * fade;
        wave.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, value)) * 32767), true);
        previous = noise;
    }
    return new Blob([wave.buffer], { type: 'audio/wav' });
}

export async function registerDrumKit(context: AudioContext) {
    const kit = Object.fromEntries(Object.entries(voices).map(([name, voice]) => [name, URL.createObjectURL(renderWave(voice))]));
    await samples(kit);
    await Promise.all(Object.entries(kit).map(([name, url]) => loadBuffer(url, context, name)));
}
