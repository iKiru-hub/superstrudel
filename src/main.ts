import './style.css';
import { basicSetup, EditorView } from 'codemirror';
import { javascript } from '@codemirror/lang-javascript';
import { syntaxHighlighting } from '@codemirror/language';
import { classHighlighter } from '@lezer/highlight';
import { getCM, vim, Vim } from '@replit/codemirror-vim';
import { Environment } from './lib.js';
import type { Node as Part } from './graphing.js';
import { buildComposition, maximumBpm, minimumBpm, parseProject, serialize } from './composition.js';
import type { Project } from './composition.js';
import { message, Transport } from './audio.js';
import { PartVisuals } from './part-visuals.js';
import { installSoundsBrowser } from './sounds-browser.js';
import { appearance, isTheme, partTint, restoreAppearance, setAppearance } from './themes.js';
import type { ThemeName, ColorMode } from './themes.js';
import { liveHighlights, showLiveRanges } from './live-highlights.js';

const element = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const button = (id: string) => element<HTMLButtonElement>(id);
const input = (id: string) => element<HTMLInputElement>(id);
const dialog = (id: string) => element<HTMLDialogElement>(id);
restoreAppearance();
const environment = new Environment();
environment.applyAppearance();
const scene = environment.renderer.domElement;
scene.classList.add('workspace');
scene.setAttribute('aria-label', 'Spatial workspace. Press question mark for shortcuts.');
environment.ux.setPlane('xy');
environment.setView('2d');
environment.ux.setStyle('points');
environment.ux.grid.toggle2d(true);
environment.ux.grid.toggle3d(true);
const transport = new Transport(error => notify(error, true));
const partVisuals = new PartVisuals();
installSoundsBrowser(transport);
const starter = [
    { name: 'Drums', position: [-47, 21, 0], color: '#283a32', code: 's("sine*4")\n  .freq(52).decay(.14)\n  .sustain(0).gain(.65)' },
    { name: 'Bass', position: [1, 21, 0], color: '#343846', code: 'note("c2 ~ c2 eb2")\n  .s("triangle")\n  .lpf(540).gain(.36)' },
    { name: 'Melody', position: [-23, -22, 0], color: '#463833', code: 'note("g4 ~ eb4 g4 ~ bb4")\n  .s("sine").release(.2)\n  .gain(.24)' },
];
for (const part of starter) {
    environment.addPart(part.position, part.name, part.code)?.changeColor(part.color);
}
environment.replaceGraph(environment.graph.snapshot());
const defaultCamera = environment.cameraState;
let setup = '';
let bpm = 108;
let filename = '';
let revision = '';
let saved = '';
let editor: EditorView | undefined;
let editing: string | 'setup' | undefined;
let draft = '';
let highlightKey = '';
let queued = false;
let transportRequest = 0;
let playingProject: Project | undefined;
let visualEnabled = true;
let zen = false;
let busy = false;
let listFingerprint: string | undefined;
let lastFileCheck = 0;
let noticeTimer = 0;
const recoveryKey = 'superstrudel.recovery.v1';
const partRows = new Map<string, HTMLElement>();

function notify(text: string, error = false) {
    clearTimeout(noticeTimer);
    const notice = element('notice');
    notice.textContent = text;
    notice.hidden = !text;
    notice.classList.toggle('error', error);
    if (!error) noticeTimer = window.setTimeout(() => { notice.hidden = true; }, 3200);
}

function byId(id: string) { return environment.graph.nodes.find(node => node.id === id); }
function selected() { return environment.graph.nodes[environment.graph.state.selected[0]]; }
function cameraSnapshot() {
    const state = environment.cameraState;
    const round = (n: number) => Number(n.toFixed(5));
    for (const pose of [state.flat, state.spatial]) {
        pose.position = pose.position.map(round) as typeof pose.position;
        pose.target = pose.target.map(round) as typeof pose.target;
        pose.zoom = round(pose.zoom);
    }
    return state;
}
function snapshot(): Project {
    const graph = environment.graph.snapshot();
    const node = graph.nodes.find(node => node.id === editing);
    if (node?.notes[0]) {
        node.name = input('part-name').value.trim() || node.name;
        node.notes[0] = { title: node.name, content: draft };
    }
    return { graph, setup: editing === 'setup' ? draft : setup, bpm, camera: cameraSnapshot() };
}
function syncStatus() {
    const current = serialize(snapshot());
    element('filename').textContent = `${filename ? filename.replace(/\.strudel\.js$/, '') : 'Untitled composition'}${current !== saved ? ' •' : ''}`;
    if (transport.running && !queued) {
        button('play').textContent = transport.activeSource === buildComposition(snapshot(), true).source ? '✓ Playing' : '↻ Apply edits';
    }
    return current;
}

function openEditor(part?: Part) {
    closeEditor();
    if (part && !part.notes[0]) {
        part.addNote('', part.name);
        environment.showPart(part);
        environment.recordEdit();
    }
    if (part) environment.selectPart(part);
    editing = part?.id ?? 'setup';
    draft = part?.notes[0].content ?? setup;
    input('part-name').value = part?.name ?? '';
    element('part-fields').hidden = !part;
    button('remove-part').hidden = !part;
    element('editor-title').textContent = part ? 'Edit part' : 'Shared setup';
    element('editor-hint').textContent = part ? 'Vim · ._spectrum() on card · .spectrum() below' : 'Helpers and sample loading';
    element('editor-panel').hidden = false;
    environment.setEditorOpen(true);
    editor = new EditorView({
        doc: draft,
        parent: element('code-editor'),
        extensions: [vim(), basicSetup, javascript(), syntaxHighlighting(classHighlighter), liveHighlights, EditorView.lineWrapping,
            EditorView.contentAttributes.of({ 'aria-label': part ? `${part.name} Strudel code` : 'Shared Strudel setup' }),
            EditorView.updateListener.of(update => { if (update.docChanged) { draft = update.state.doc.toString(); highlightKey = ''; } }),
        ],
    });
    editor.focus();
}
function closeEditor(focus = false) {
    if (editing === 'setup') setup = draft;
    else if (editing) {
        const part = byId(editing);
        if (part?.notes[0]) {
            const name = input('part-name').value.trim() || part.name;
            if (part.name !== name || part.notes[0].content !== draft) {
                if (part.notes[0].content !== draft) part.partDisplay = 'code';
                part.name = name;
                part.toggleNodeName(part.isNameVisible);
                part.notes[0].updateContent(draft, name);
                environment.graph.updateEdges();
                environment.recordEdit();
            }
        }
        environment.deselect();
    }
    editing = undefined;
    highlightKey = '';
    editor?.destroy();
    editor = undefined;
    element('editor-panel').hidden = true;
    environment.setEditorOpen(false);
    if (focus) scene.focus();
}
function addPart(atCursor = false) {
    closeEditor();
    const camera = environment.cameraState;
    const position = atCursor && environment.ux.mousePosition ? [...environment.ux.mousePosition] : [...camera.flat.target];
    const offsetAxis = camera.plane === 'yz' ? 1 : 0;
    const used = new Set(environment.graph.nodes.map(node => node.name));
    let number = 1;
    while (used.has(`Part ${number}`)) number++;
    let part: Part | undefined;
    for (let attempt = 0; attempt < 30 && !part; attempt++) {
        part = environment.addPart(position, `Part ${number}`, 'note("c4 eb4 g4").s("sine").gain(.25)');
        position[offsetAxis] += 20;
    }
    if (!part) { notify('Move the cursor to a free spot and try again.', true); return; }
    openEditor(part);
    input('part-name').select();
}
function togglePartMix(part: Part, key: 'muted' | 'solo') {
    if (!part.notes.length) return;
    part[key] = !part[key];
    environment.recordEdit();
    renderParts();
    if (!playingProject || !transport.running) return;
    const mix = new Map(environment.graph.nodes.map(node => [node.id, node]));
    const graph = { ...playingProject.graph, nodes: playingProject.graph.nodes.map(node => {
        const current = mix.get(node.id);
        return current ? { ...node, muted: current.muted, solo: current.solo } : node;
    }) };
    // Apply the mixer to the running code, including when a draft is incomplete.
    void play({ ...playingProject, graph });
}

function renderParts() {
    const nodes = environment.graph.nodes.filter(node => node.notes.length);
    const fingerprint = JSON.stringify(nodes.map(node => [node.id, node.name, node.savedColor]));
    if (fingerprint !== listFingerprint) {
        listFingerprint = fingerprint;
        partRows.clear();
        const list = element('part-list');
        list.replaceChildren();
        for (const node of nodes) {
            const row = document.createElement('div');
            row.className = 'part-row';
            const title = document.createElement('button');
            title.className = 'part-name';
            title.textContent = node.name;
            title.title = `Edit ${node.name}`;
            const dot = document.createElement('span');
            dot.className = 'part-dot';
            dot.style.setProperty('--part-color', partTint(node.savedColor));
            title.prepend(dot);
            title.onclick = () => { const part = byId(node.id); if (part) openEditor(part); };
            row.append(title);
            for (const [key, label] of [['muted', 'Mute'], ['solo', 'Solo']] as const) {
                const toggle = document.createElement('button');
                toggle.className = 'part-toggle';
                toggle.textContent = label[0];
                toggle.title = `${label} ${node.name}`;
                toggle.setAttribute('aria-label', toggle.title);
                toggle.onclick = () => {
                    const part = byId(node.id);
                    if (part) togglePartMix(part, key);
                };
                row.append(toggle);
            }
            list.append(row);
            partRows.set(node.id, row);
        }
        if (!nodes.length) {
            const empty = document.createElement('p');
            empty.className = 'empty';
            empty.textContent = 'Add a part to start composing.';
            list.append(empty);
        }
    }
    const playing = new Set(transport.events.filter(event => event.time <= transport.time && event.time > transport.time - .2).map(event => event.id));
    for (const node of nodes) {
        const row = partRows.get(node.id)!;
        row.classList.toggle('selected', selected()?.id === node.id);
        row.classList.toggle('muted', node.muted);
        row.classList.toggle('sounding', visualEnabled && !node.muted && playing.has(node.id));
        row.children[1].setAttribute('aria-pressed', String(node.muted));
        row.children[2].setAttribute('aria-pressed', String(node.solo));
    }
}
async function play(project = snapshot()) {
    const request = ++transportRequest;
    queued = true;
    button('play').textContent = 'Applying…';
    button('stop').disabled = false;
    notify('');
    try {
        if (await transport.apply(project) && request === transportRequest) playingProject = project;
    } catch (error) {
        if (request === transportRequest) notify(message(error), true);
    } finally {
        if (request === transportRequest) {
            queued = false;
            button('play').textContent = transport.running ? '✓ Playing' : '▶ Play';
            button('stop').disabled = !transport.running;
            syncStatus();
        }
    }
}
function stop() {
    transportRequest++;
    transport.stop();
    playingProject = undefined;
    queued = false;
    button('play').textContent = '▶ Play';
    button('stop').disabled = true;
}

async function api<T>(name = '', options?: RequestInit): Promise<T> {
    const response = await fetch(`/api/compositions${name ? `?name=${encodeURIComponent(name)}` : ''}`, options);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error ?? 'Could not reach the local composition store.');
    return data;
}
function fileName(value: string) {
    const name = value.trim();
    return name.endsWith('.strudel.js') ? name : `${name}.strudel.js`;
}
async function save(name = filename) {
    if (!name) { await filePrompt('save'); return; }
    if (busy) return;
    const source = serialize(snapshot());
    busy = true;
    button('save').disabled = true;
    try {
        const writingCurrent = name === filename && revision;
        const headers = new Headers({ 'Content-Type': 'text/plain' });
        headers.set(writingCurrent ? 'If-Match' : 'If-None-Match', writingCurrent ? revision : '*');
        const result = await api<{ revision: string }>(name, { method: 'PUT', headers, body: source });
        filename = name;
        revision = result.revision;
        saved = source;
        syncStatus();
        notify(`Saved ${name}`);
    } finally {
        busy = false;
        button('save').disabled = false;
    }
}
function loadProject(project: Project, name = '', hash = '', diskSource?: string) {
    closeEditor();
    environment.replaceGraph(project.graph);
    environment.restoreCamera(project.camera);
    stop();
    bpm = project.bpm;
    input('bpm').value = String(bpm);
    setup = project.setup;
    filename = name;
    revision = hash;
    saved = diskSource ?? serialize(snapshot());
    syncStatus();
    scene.focus();
}
function confirmReplace() { return serialize(snapshot()) === saved || confirm('Replace this composition and discard unsaved changes?'); }
async function filePrompt(mode: 'open' | 'save') {
    if (busy || dialog('file-dialog').open) return;
    const modal = dialog('file-dialog');
    const name = input('file-name');
    const error = element('file-error');
    const list = element('file-list');
    error.textContent = '';
    list.replaceChildren();
    element('file-title').textContent = mode === 'open' ? 'Open composition' : 'Save composition as';
    button('file-submit').textContent = mode === 'open' ? 'Open' : 'Save';
    name.value = mode === 'save' ? filename.replace(/\.strudel\.js$/, '') || 'composition' : '';
    name.required = true;
    modal.showModal();
    name.select();
    if (mode === 'open') {
        api<string[]>().then(files => {
            if (!modal.open || button('file-submit').textContent !== 'Open') return;
            if (!files.length) list.textContent = 'No compositions saved yet.';
            for (const file of files) {
                const item = document.createElement('button');
                item.type = 'button'; item.textContent = file.replace(/\.strudel\.js$/, '');
                item.onclick = () => { name.value = file; name.focus(); };
                list.append(item);
            }
        }).catch(reason => { error.textContent = message(reason); });
    }
    button('file-submit').onclick = async event => {
        event.preventDefault();
        if (!name.reportValidity() || busy) return;
        error.textContent = '';
        button('file-submit').disabled = true;
        try {
            const requested = fileName(name.value);
            if (mode === 'save') await save(requested);
            else {
                const file = await api<{ source: string; revision: string }>(requested);
                const project = parseProject(file.source);
                if (!confirmReplace()) return;
                loadProject(project, requested, file.revision, file.source);
                notify(`Opened ${requested}`);
            }
            modal.close();
            if (editor) editor.focus(); else scene.focus();
        } catch (reason) { error.textContent = message(reason); }
        finally { button('file-submit').disabled = false; }
    };
}
function saveAction() { void save().catch(error => notify(message(error), true)); }
function showHelp() { if (!dialog('help-dialog').open) dialog('help-dialog').showModal(); }

function toggleZen() {
    zen = !zen;
    if (zen) closeEditor();
    document.body.classList.toggle('zen', zen);
    button('zen').setAttribute('aria-pressed', String(zen));
    button('zen').textContent = zen ? 'Exit Zen' : 'Zen';
    scene.focus({ preventScroll: true });
}

const themePicker = element<HTMLSelectElement>('theme');
function updateThemeControls() {
    themePicker.value = appearance.theme;
    button('dark-mode').setAttribute('aria-pressed', String(appearance.mode === 'dark'));
}
function changeAppearance(theme: ThemeName, mode: ColorMode) {
    setAppearance(theme, mode);
    updateThemeControls();
    environment.applyAppearance();
    for (const node of environment.graph.nodes) {
        partRows.get(node.id)?.querySelector<HTMLElement>('.part-dot')?.style.setProperty('--part-color', partTint(node.savedColor));
    }
}
updateThemeControls();
themePicker.onchange = () => {
    if (isTheme(themePicker.value)) changeAppearance(themePicker.value, appearance.mode);
};
button('dark-mode').onclick = () => changeAppearance(appearance.theme, appearance.mode === 'dark' ? 'light' : 'dark');
const topbar = document.querySelector<HTMLElement>('.topbar')!;
new ResizeObserver(() => {
    if (!zen) document.documentElement.style.setProperty('--topbar-height', `${topbar.offsetHeight}px`);
}).observe(topbar);

button('play').onclick = () => void play();
button('stop').onclick = stop;
button('save').onclick = event => { if (event.shiftKey) void filePrompt('save'); else saveAction(); };
button('save-as').onclick = () => void filePrompt('save');
input('volume').oninput = () => transport.setVolume(input('volume').valueAsNumber / 100);
button('open').onclick = () => void filePrompt('open');
button('new').onclick = () => {
    if (busy || !confirmReplace()) return;
    loadProject({ graph: { format: 'threets', version: 1, nodes: [], edges: [], containers: [], selected: [] }, bpm: 108, setup: '', camera: defaultCamera });
    notify('New composition');
};
button('add').onclick = () => addPart();
button('setup').onclick = () => openEditor();
button('remove-part').onclick = () => {
    const part = editing && byId(editing);
    if (!part) return;
    closeEditor(true);
    environment.graph.selectNode(part.index);
    const body = environment.graph.deleteNode(part.body.position.toArray());
    environment.deselect();
    if (body) { environment.scene.remove(body); environment.recordEdit(); }
};
button('done').onclick = button('close-editor').onclick = () => closeEditor(true);
button('help').onclick = showHelp;
button('zen').onclick = toggleZen;
button('view').onclick = () => { environment.setView(environment.view === '2d' ? '3d' : '2d'); scene.focus(); };
button('preview').onclick = () => {
    element('source-code').textContent = buildComposition(snapshot()).source;
    dialog('source-dialog').showModal();
};
button('download').onclick = () => {
    const url = URL.createObjectURL(new Blob([serialize(snapshot())], { type: 'text/javascript' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename || 'composition.strudel.js';
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
};
button('visuals').onclick = () => {
    visualEnabled = !visualEnabled;
    button('visuals').setAttribute('aria-pressed', String(visualEnabled));
    element('events').hidden = !visualEnabled;
};
input('bpm').onchange = () => {
    const value = input('bpm').valueAsNumber;
    if (Number.isFinite(value)) bpm = Math.min(maximumBpm, Math.max(minimumBpm, value));
    input('bpm').value = String(bpm);
};
environment.onAddPart = () => addPart(true);
environment.onEditPart = openEditor;
environment.onMutePart = part => togglePartMix(part, 'muted');
environment.onSaveProject = saveAction;
environment.onOpenProject = () => void filePrompt('open');
scene.addEventListener('dblclick', event => { const part = environment.pickPart(event); if (part) openEditor(part); });
window.addEventListener('resize', () => environment.resize());
Vim.defineEx('write', 'w', () => saveAction());
Vim.defineEx('edit', 'e', () => void filePrompt('open'));
window.addEventListener('keydown', event => {
    if (event.isComposing || document.querySelector('dialog[open]')) return;
    if ((event.ctrlKey || event.metaKey) && !event.altKey) {
        const action = event.key === 'Enter' ? () => void play() : event.key === '.' ? stop :
            event.key.toLowerCase() === 's' ? event.shiftKey ? () => void filePrompt('save') : saveAction : undefined;
        if (action) { event.preventDefault(); event.stopPropagation(); if (!event.repeat) action(); }
    } else if (event.key === 'Escape' && editor && !event.repeat) {
        const vimState = getCM(editor)?.state.vim;
        if (editor.hasFocus && (vimState?.insertMode || vimState?.visualMode || editor.dom.querySelector('.cm-vim-panel'))) return;
        closeEditor(true);
        event.preventDefault(); event.stopPropagation();
    } else if (!event.repeat && (event.key === 'Escape' && zen || event.key === 'z' && event.target === scene)) {
        event.preventDefault(); event.stopPropagation(); toggleZen();
    } else if (event.key === '?' && !event.repeat && event.target === scene) {
        event.preventDefault(); showHelp();
    }
}, { capture: true });

const eventCanvas = element<HTMLCanvasElement>('events');
const dock = document.querySelector<HTMLElement>('.dock')!;
new ResizeObserver(() => {
    if (!zen) document.documentElement.style.setProperty('--dock-height', `${dock.offsetHeight}px`);
}).observe(dock);

saved = serialize(snapshot());
try {
    const recovered = localStorage.getItem(recoveryKey);
    if (recovered && confirm('Restore the last unsaved Superstrudel session?')) {
        const recovery = JSON.parse(recovered);
        loadProject(parseProject(recovery.source), recovery.filename, recovery.revision, recovery.saved);
    } else if (recovered) localStorage.removeItem(recoveryKey);
} catch { notify('The saved browser recovery could not be opened.', true); }
window.addEventListener('beforeunload', event => {
    if (serialize(snapshot()) !== saved) { event.preventDefault(); event.returnValue = ''; }
});
function frame(timestamp: number) {
    requestAnimationFrame(frame);
    partVisuals.update(environment.graph.nodes, transport, timestamp,
        editor && editing ? { id: editing, text: draft } : undefined,
        visualEnabled && !zen ? eventCanvas : undefined);
    environment.call();
    if (editor && editing) {
        const ranges = transport.highlightRanges(editing, draft);
        const key = ranges.map(({ from, to }) => `${from}:${to}`).join(',');
        if (key !== highlightKey) {
            highlightKey = key;
            editor.dispatch({ effects: showLiveRanges.of(ranges) });
        }
    }
    if (timestamp - lastFileCheck >= 250) {
        renderParts();
        const source = syncStatus();
        button('view').textContent = environment.view.toUpperCase();
        try {
            if (source !== saved) {
                const recovery = JSON.stringify({ source, filename, revision, saved });
                if (localStorage.getItem(recoveryKey) !== recovery) localStorage.setItem(recoveryKey, recovery);
            } else if (localStorage.getItem(recoveryKey)) localStorage.removeItem(recoveryKey);
        } catch { /* Disk saving remains available if browser storage is full. */ }
        lastFileCheck = timestamp;
    }
    element('cycle').textContent = transport.running ? `Cycle ${Math.floor(Math.max(0, transport.cycle)) + 1}` : 'Stopped';
}
renderParts();
scene.focus({ preventScroll: true });
requestAnimationFrame(frame);
