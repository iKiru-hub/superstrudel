import { samples } from '@strudel/web';
import { clubSynths, registerClubSynths } from './club-synths.js';

type Instrument = { label: string; previewNote?: string; tags?: readonly string[]; variantNames?: readonly string[] };

export const instruments: Record<string, Instrument> = {
    ...clubSynths,
    piano: { label: 'Grand piano', previewNote: 'c4' },
    synth: { label: 'FM synth', previewNote: 'c4' },
    acoustic_guitar: { label: 'Acoustic guitar', previewNote: 'e3' },
    organ: { label: 'Renaissance organ', previewNote: 'c4' },
    bass: { label: 'Electric bass', previewNote: 'e2' },
};

export function instrumentFor(name: string) {
    return Object.hasOwn(instruments, name) ? instruments[name] : undefined;
}

const pianoBase = 'https://raw.githubusercontent.com/felixroos/dough-samples/9eacfc86ec4393e68a463ff52b01c19cfaa77f38/piano/';
const vcslBase = 'https://raw.githubusercontent.com/sgossner/VCSL/c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e/';
const stringsBase = 'https://raw.githubusercontent.com/nbrosowsky/tonejs-instruments/622c2f1c32c8cfce4158ddc3eb26e518ddef37e5/samples/';

function pitches(notes: string, filename: (note: string) => string) {
    return Object.fromEntries(notes.split(' ').map(note => [note.replace('s', '#'), filename(note)]));
}

export async function registerInstruments() {
    registerClubSynths();
    await Promise.all([
        samples({ piano: pitches('A0 C1 Ds1 Fs1 A1 C2 Ds2 Fs2 A2 C3 Ds3 Fs3 A3 C4 Ds4 Fs4 A4 C5 Fs5 A5 C6 Ds6 Fs6 A6 C7 Ds7 Fs7 A7 C8', note => `${note}v8.mp3`) }, pianoBase),
        samples({
            synth: pitches('C0 C1 C2 C3 C4 C5 C6', note => `Electrophones/TX81Z/Clavisynth/Clavisynth_${note}_vl3.wav`),
            organ: pitches('C1 C2 C3 C4 C5', note => `Aerophones/Edge-blown%20Aerophones/Renaissance%20Organ/Full/RenOrgan_Full_Room_${note}_rr1.wav`),
        }, vcslBase),
        samples({
            acoustic_guitar: pitches('E2 G2 A2 C3 E3 G3 A3 C4 E4 G4 A4 C5 D5', note => `guitar-acoustic/${note}.mp3`),
            bass: pitches('Cs1 E1 G1 As1 Cs2 E2 G2 As2 Cs3 E3 G3 As3 Cs4 E4 G4 As4 Cs5', note => `bass-electric/${note}.mp3`),
        }, stringsBase),
    ]);
}
