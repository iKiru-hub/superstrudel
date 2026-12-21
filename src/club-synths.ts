import { getSound, registerSound } from '@strudel/web';

type ClubSynth = {
    label: string;
    tags: readonly string[];
    previewNote?: string;
    variantNames?: readonly string[];
    defaultNote?: string;
    sources: readonly [string, ...string[]];
    defaults: Record<string, number | string>;
};

export const clubSynths: Record<string, ClubSynth> = {
    tb303: {
        label: '303-style acid bass',
        tags: ['acid', 'techno'],
        previewNote: 'c2',
        sources: ['sawtooth', 'square'],
        variantNames: ['Saw', 'Square'],
        defaults: {
            ftype: 'ladder', cutoff: 360, resonance: .8, drive: .82,
            lpenv: 3.2, lpattack: .002, lpdecay: .16, lpsustain: .05,
            attack: .003, decay: .18, sustain: .42, release: .035,
        },
    },
    rave_hoover: {
        label: 'Rave hoover',
        tags: ['techno', 'hardcore'],
        previewNote: 'f2',
        sources: ['supersaw'],
        defaults: {
            unison: 7, detune: .29, spread: .75,
            penv: 5, pattack: .001, pdecay: .16, psustain: 0,
            vib: 5, vibmod: .3, cutoff: 4300,
            attack: .023, decay: .24, sustain: .64, release: .12,
        },
    },
    rave_stab: {
        label: 'Rave stab',
        tags: ['acid', 'techno', 'hardcore'],
        previewNote: 'c4',
        sources: ['supersaw'],
        defaults: {
            unison: 4, detune: .13, spread: .6,
            cutoff: 1200, resonance: 3, lpenv: 2, lpdecay: .11,
            attack: .002, decay: .17, sustain: .04, release: .07,
        },
    },
    techno_kick: {
        label: 'Techno kick',
        tags: ['acid', 'techno'],
        defaultNote: 'g1',
        sources: ['sbd'],
        defaults: { decay: .24, pdecay: .06, penv: 34, cutoff: 3100 },
    },
    hardcore_kick: {
        label: 'Distorted hardcore kick',
        tags: ['hardcore', 'gabber', 'techno'],
        defaultNote: 'f1',
        sources: ['goabd'],
        defaults: {
            hold: .035, decay: .39, sustain: 0, release: .015, penv: 46, pdecay: .14, pcurve: .72,
            cutoff: 2800, distort: 2.8, distortvol: .45,
        },
    },
    metal_hit: {
        label: 'Industrial metal hit',
        tags: ['techno', 'hardcore', 'industrial'],
        defaultNote: 'c4',
        sources: ['square'],
        defaults: {
            fmi: 2.5, fmh: 2.74, hcutoff: 900, cutoff: 7400,
            attack: .001, decay: .085, sustain: 0, release: .025,
        },
    },
};

export function registerClubSynths() {
    for (const [name, synth] of Object.entries(clubSynths)) {
        registerSound(name, (time, value, onEnded, cps) => {
            const variant = typeof value.n === 'number' && Number.isFinite(value.n) ? Math.trunc(value.n) : 0;
            const sourceIndex = ((variant % synth.sources.length) + synth.sources.length) % synth.sources.length;
            const source = getSound(synth.sources[sourceIndex]);
            if (!source) throw new Error(`Oscillator for ${name} isn't loaded.`);
            // Superdough reads the effects chain after triggering the source. Keep
            // the preset in that chain while letting authored pattern values win.
            for (const [key, setting] of Object.entries(synth.defaults)) value[key] ??= setting;
            value.note ??= synth.defaultNote ?? synth.previewNote;
            // Variant selects the base oscillator. Stock waveforms use n for partials.
            const { n: _variant, ...voice } = value;
            return source.onTrigger(time, voice, onEnded, cps);
        }, { type: 'synth', variants: synth.sources.length });
    }
}
