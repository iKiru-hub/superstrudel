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

type Voice = { length: number; sample(t: number, noise: number, bright: number): number };
type Percussion = { label: string; variantNames: readonly string[]; voices: readonly Voice[] };

export const percussionSounds: Record<string, Percussion> = {
    sh: {
        label: 'Shakers and cabasa', variantNames: ['Shaker', 'Cabasa'],
        voices: [
            { length: .16, sample: (t, noise, bright) => (.45 * bright + .13 * noise) * (1 - Math.exp(-t * 180)) * Math.exp(-t * 35) },
            { length: .18, sample: (t, noise, bright) => (.42 * bright + .17 * noise) *
                (.32 + .68 * Math.sin(tau * (94 * t - 120 * t * t)) ** 4) * Math.exp(-t * 25) },
        ],
    },
    cb: {
        label: 'Cowbell', variantNames: ['Cowbell'],
        voices: [{ length: .34, sample: t => {
            const tones = .58 * Math.sin(tau * 562 * t) + .42 * Math.sin(tau * 845 * t);
            return .61 * Math.tanh(2.6 * tones) * (.72 * Math.exp(-t * 16) + .28 * Math.exp(-t * 75));
        } }],
    },
    tb: {
        label: 'Tambourine', variantNames: ['Tambourine'],
        voices: [{ length: .26, sample: (t, noise, bright) => {
            const jingle = Math.sin(tau * 4100 * t) + .55 * Math.sin(tau * 5280 * t);
            const rattle = .38 * bright * Math.exp(-t * 21) * (.7 + .3 * Math.cos(tau * 81 * t));
            return rattle + .15 * jingle * Math.exp(-t * 28) + .28 * noise * Math.exp(-t * 170);
        } }],
    },
    perc: {
        label: 'Woodblock and conga', variantNames: ['Woodblock', 'Conga'],
        voices: [
            { length: .15, sample: (t, noise) => .58 * Math.sin(tau * 960 * t) * Math.exp(-t * 61) +
                .22 * Math.sin(tau * 1607 * t) * Math.exp(-t * 80) + .18 * noise * Math.exp(-t * 340) },
            { length: .29, sample: (t, noise) => .68 * Math.sin(tau * (208 * t + .8 * (1 - Math.exp(-t * 72)))) * Math.exp(-t * 23) +
                .19 * Math.sin(tau * 407 * t) * Math.exp(-t * 37) + .2 * noise * Math.exp(-t * 160) },
        ],
    },
    misc: {
        label: 'Miscellaneous hits', variantNames: ['Metal clank', 'Vinyl click'],
        voices: [
            { length: .43, sample: (t, noise) => .34 * Math.sin(tau * 738 * t) * Math.exp(-t * 13) +
                .25 * Math.sin(tau * 1279 * t) * Math.exp(-t * 24) +
                .19 * Math.sin(tau * 2063 * t) * Math.exp(-t * 33) + .2 * noise * Math.exp(-t * 120) },
            { length: .08, sample: (t, noise) => .43 * noise * Math.exp(-t * 160) +
                .36 * Math.sin(tau * (370 * t + 6 * (1 - Math.exp(-t * 95)))) * Math.exp(-t * 100) },
        ],
    },
    fx: {
        label: 'Sweep effects', variantNames: ['Zap', 'Noise riser'],
        voices: [
            { length: .48, sample: (t, noise) => .58 * Math.sin(tau * (130 * t + 44 * (1 - Math.exp(-t * 28)))) * Math.exp(-t * 12) +
                .24 * noise * Math.exp(-t * 26) },
            { length: .85, sample: (t, noise, bright) => {
                const rise = (t / .85) ** 2;
                return rise * (.36 * noise + .27 * bright + .22 * Math.sin(tau * (55 * t + 310 * t ** 3)));
            } },
        ],
    },
};

function renderWave(voice: Voice) {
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
    const percussion = Object.fromEntries(Object.entries(percussionSounds).map(([name, sound]) =>
        [name, sound.voices.map(voice => URL.createObjectURL(renderWave(voice)))]));
    await samples({ ...kit, ...percussion });
    await Promise.all([
        ...Object.entries(kit).map(([name, url]) => loadBuffer(url, context, name)),
        ...Object.entries(percussion).flatMap(([name, urls]) => urls.map(url => loadBuffer(url, context, name))),
    ]);
}
