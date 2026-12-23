import { message } from './audio.js';
import { percussionSounds } from './drum-kit.js';
import { instrumentFor } from './instruments.js';
import type { Transport } from './audio.js';

type Sound = Awaited<ReturnType<Transport['sounds']>>[number];

export function installSoundsBrowser(transport: Transport) {
    const dialog = document.querySelector<HTMLDialogElement>('#sounds-dialog')!;
    const search = dialog.querySelector<HTMLInputElement>('#sound-search')!;
    const filter = dialog.querySelector<HTMLSelectElement>('#sound-type')!;
    const rows = dialog.querySelector<HTMLElement>('#sound-list')!;
    const status = dialog.querySelector<HTMLElement>('#sound-status')!;
    let sounds: Sound[] = [];
    let previewRequest = 0;

    function render() {
        const find = search.value.trim().toLowerCase();
        const results = sounds.filter(sound => {
            const tr909 = sound.name.startsWith('rolandtr909_');
            const instrument = instrumentFor(sound.name);
            const percussion = percussionSounds[sound.name];
            const text = [sound.name, instrument?.label, percussion?.label, ...(percussion?.variantNames ?? []), ...(instrument?.tags ?? []), tr909 ? 'Roland TR-909' : '']
                .join(' ').toLowerCase();
            return text.includes(find) &&
                (filter.value === 'all' || filter.value === sound.type || filter.value === 'tr909' && tr909 ||
                    filter.value === 'percussion' && percussion || filter.value === 'instrument' && instrument || filter.value === 'club' && instrument?.tags?.length);

        });
        rows.replaceChildren();
        if (!results.length) rows.textContent = 'No matching sounds.';
        for (const sound of results) {
            const row = document.createElement('li');
            const name = document.createElement('code');
            const detail = document.createElement('small');
            const instrument = instrumentFor(sound.name);
            const percussion = percussionSounds[sound.name];
            detail.textContent = instrument?.label ?? percussion?.label ?? sound.type;
            const play = document.createElement('button');
            play.type = 'button';
            play.textContent = '▶ Preview';
            play.setAttribute('aria-label', `Preview ${sound.name}`);
            const variant = document.createElement('select');
            variant.setAttribute('aria-label', `Variant for ${sound.name}`);
            for (let i = 0; i < sound.variants; i++) {
                variant.add(new Option(instrument?.variantNames?.[i] ?? percussion?.variantNames[i] ?? String(i), String(i)));
            }
            const snippet = () => `${instrument?.previewNote ? `note("${instrument.previewNote}").` : ''}s("${sound.name}${variant.value !== '0' ? `:${variant.value}` : ''}")`;
            const code = document.createElement('div');
            code.className = 'sound-name';
            name.textContent = snippet();
            name.title = snippet();
            variant.onchange = () => { name.textContent = name.title = snippet(); };
            play.onclick = async () => {
                const request = ++previewRequest;
                status.textContent = `Loading ${sound.name}…`;
                try {
                    await transport.preview(sound.name, Number(variant.value));
                    if (request === previewRequest) status.textContent = `Preview ${snippet()}`;
                } catch (error) {
                    if (request === previewRequest) status.textContent = message(error);
                }
            };
            code.append(name, detail);
            row.append(code);
            if (sound.variants > 1) row.append(variant);
            row.append(play);
            rows.append(row);
        }
    }

    search.oninput = filter.onchange = render;
    dialog.onclose = () => { previewRequest++; transport.cancelPreview(); };
    document.querySelector<HTMLButtonElement>('#sounds')!.onclick = async () => {
        dialog.showModal();
        search.focus();
        status.textContent = 'Loading sounds…';
        try {
            sounds = await transport.sounds();
            render();
            status.textContent = 'Synths play locally. Remote samples download on first use.';
        } catch (error) { status.textContent = message(error); }
    };
}
