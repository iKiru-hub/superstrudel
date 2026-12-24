import { installVisualEditor } from './visual-editor.js';
import { activeSequenceSteps, arrangementSequences } from './arrangement.js';
import { installArrangementEditor } from './arrangement-editor.js';
import './style.css';
import { hasSoloParts, partIsAudible } from './part-mix.js';
import { basicSetup, EditorView } from 'codemirror';
import { acceptCompletion, closeCompletion, completionStatus, moveCompletionSelection } from '@codemirror/autocomplete';
import type { CompletionContext } from '@codemirror/autocomplete';
import { functionDeclaration, functionName, referencesFunction, renameFunctionReferences } from './function-nodes.js';
import { javascript, javascriptLanguage } from '@codemirror/lang-javascript';
import { syntaxHighlighting, syntaxTree } from '@codemirror/language';
import { classHighlighter } from '@lezer/highlight';
import { getCM, vim, Vim } from '@replit/codemirror-vim';
import { Environment } from './lib.js';
import type { Node as Part } from './graphing.js';
import { buildComposition, maximumBpm, minimumBpm, parseProject, parseProjectJson, serialize } from './composition.js';
import type { Project } from './composition.js';
import { message, Transport } from './audio.js';
import { PartVisuals } from './part-visuals.js';
import { installSoundsBrowser } from './sounds-browser.js';
import { instruments } from './instruments.js';
import { percussionSounds } from './drum-kit.js';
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
let editorHintBeforeEscape: string | undefined;
let draft = '';
let highlightKey = '';
let queued = false;
let transportRequest = 0;
let playingProject: Project | undefined;
let playingSequences: ReturnType<typeof arrangementSequences> = [];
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
function applyFunctionDraft(graph: Project['graph'], node: Project['graph']['nodes'][number], code: string) {
    const name = functionName(code);
    const previous = node.name;
    node.notes[0] = { title: `ƒ ${previous}`, content: code };
    if (!name || name === previous) return '';
    if (graph.nodes.some(other => other !== node && other.kind === 'function' &&
        functionName(other.notes[0]?.content ?? '') === name)) {
        return `${name} is already defined by another function node.`;
    }

    const edits: { note: { content: string }; content: string }[] = [];
    for (const target of graph.nodes) {
        const note = target.notes[0];
        if (!note) continue;
        try {
            const updated = renameFunctionReferences(note.content, previous, name,
                target.kind === 'function' ? 'function' : 'part', target === node);
            if (updated !== note.content) edits.push({ note, content: updated });
        } catch (error) {
            return `${target.name} · ${message(error)}`;
        }
    }
    for (const { note, content } of edits) note.content = content;
    node.name = name;
    node.notes[0].title = `ƒ ${name}`;
    return '';
}

function snapshot(): Project {
    const graph = environment.graph.snapshot();
    const node = graph.nodes.find(node => node.id === editing);
    if (node?.notes[0]) {
        if (node.kind === 'function') applyFunctionDraft(graph, node, draft);
        else {
            node.name = input('part-name').value.trim() || node.name;
            node.notes[0] = { title: node.name, content: draft };
        }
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

const functionCompletions = javascriptLanguage.data.of({
    autocomplete(context: CompletionContext) {
        let node = syntaxTree(context.state).resolveInner(context.pos, -1);
        for (;;) {
            if (['LineComment', 'BlockComment', 'String', 'TemplateString', 'PropertyName'].includes(node.name)) return null;
            if (!node.parent) break;
            node = node.parent;
        }
        const word = context.matchBefore(/[\w$]*/);
        if (!word || word.from === word.to && !context.explicit) return null;
        const names = new Set(environment.graph.nodes.filter(part => part.kind === 'function')
            .flatMap(part => functionName(part.notes[0]?.content ?? '') ?? []));
        return names.size ? { from: word.from, options: [...names].map(label => ({ label, type: 'function', detail: 'Function node' })) } : null;
    },
});

function updateFunctionEditor(part: Part) {
    const status = element('function-status');
    let name = part.name;
    status.textContent = '';
    try {
        name = functionDeclaration(draft);
        if (name !== part.name) {
            const graph = environment.graph.snapshot();
            const node = graph.nodes.find(candidate => candidate.id === part.id)!;
            status.textContent = applyFunctionDraft(graph, node, draft);
        }
    } catch (error) {
        status.textContent = message(error);
    }
    element('editor-title').textContent = `ƒ ${name}`;
    const list = element('function-callers');
    list.replaceChildren();
    for (const caller of environment.graph.nodes) {
        if (caller === part || !caller.notes[0] ||
            !referencesFunction(caller.notes[0].content, part.name, caller.kind === 'function')) continue;
        const item = document.createElement('button');
        item.type = 'button';
        item.textContent = caller.kind === 'function' ? `ƒ ${caller.name}` : caller.name;
        item.onclick = () => openEditor(caller);
        list.append(item);
    }
    if (!list.childElementCount) list.textContent = 'No callers yet.';
}

function openEditor(part?: Part) {
    closeEditor();
    if (part && !part.notes[0]) {
        part.addNote('', part.kind === 'function' ? `ƒ ${part.name}` : part.name);
        environment.showPart(part);
        environment.recordEdit();
    }
    if (part) environment.selectPart(part);
    editing = part?.id ?? 'setup';
    draft = part?.notes[0].content ?? setup;
    input('part-name').value = part?.name ?? '';
    input('part-name').readOnly = true;
    editorJumpPending = false;
    const helper = part?.kind === 'function';
    element('part-fields').hidden = !part || helper;
    element('function-fields').hidden = !helper;
    button('remove-part').hidden = !part;
    button('remove-part').textContent = helper ? 'Delete function' : 'Delete part';
    element('editor-title').textContent = part ? 'Edit part' : 'Shared setup';
    element('editor-hint').textContent = part ? 'Vim · ._spectrum() on card · .spectrum() below' : 'Helpers and sample loading';
    if (helper) {
        element('editor-hint').textContent = 'Call this function by name from any part.';
        updateFunctionEditor(part);
    }
    element('editor-panel').hidden = false;
    environment.setEditorOpen(true);
    editor = new EditorView({
        doc: draft,
        parent: element('code-editor'),
        extensions: [vim(), basicSetup, javascript(), syntaxHighlighting(classHighlighter), liveHighlights, EditorView.lineWrapping,
            ...(part && !helper ? [functionCompletions] : []),
            EditorView.contentAttributes.of({ 'aria-label': part ? `${part.name} Strudel code` : 'Shared Strudel setup' }),
            EditorView.updateListener.of(update => { if (update.docChanged) {
                draft = update.state.doc.toString();
                highlightKey = '';
                if (helper) updateFunctionEditor(part);
            } }),
        ],
    });
    editor.focus();
}
function resetEditorEscape() {
    if (editorHintBeforeEscape === undefined) return;
    element('editor-hint').textContent = editorHintBeforeEscape;
    editorHintBeforeEscape = undefined;
}

function closeEditor(focus = false) {
    resetEditorEscape();
    if (editing === 'setup') setup = draft;
    else if (editing) {
        const part = byId(editing);
        if (part?.notes[0] && part.kind === 'function') {
            if (part.notes[0].content !== draft || functionName(draft) !== part.name) {
                const graph = environment.graph.snapshot();
                const node = graph.nodes.find(candidate => candidate.id === part.id)!;
                const error = applyFunctionDraft(graph, node, draft);
                for (const next of graph.nodes) {
                    const target = byId(next.id);
                    const note = next.notes[0];
                    if (!target?.notes[0] || !note) continue;
                    if (target.name !== next.name) {
                        target.name = next.name;
                        target.toggleNodeName(target.isNameVisible);
                    }
                    if (target.notes[0].content !== note.content || target.notes[0].title !== note.title) {
                        target.notes[0].updateContent(note.content, note.title);
                    }
                }
                environment.graph.updateEdges();
                environment.recordEdit();
                if (error) notify(error, true);
            }
        } else if (part?.notes[0]) {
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
function addPart(atCursor = false, kind?: 'function') {
    closeEditor();
    const camera = environment.cameraState;
    const position = atCursor && environment.ux.mousePosition ? [...environment.ux.mousePosition] : [...camera.flat.target];
    const offsetAxis = camera.plane === 'yz' ? 1 : 0;
    const used = new Set(environment.graph.nodes.map(node => node.name));
    let number = 1;
    const label = kind ? 'effect' : 'Part ';
    while (used.has(`${label}${number}`)) number++;
    const name = `${label}${number}`;
    const code = kind ? `const ${name} = x => x.room(0.5)` : 'note("c4 eb4 g4").s("sine").gain(.25)';
    let part: Part | undefined;
    for (let attempt = 0; attempt < 30 && !part; attempt++) {
        part = environment.addPart(position, name, code, kind);
        position[offsetAxis] += 20;
    }
    if (!part) { notify('Move the cursor to a free spot and try again.', true); return; }
    openEditor(part);
    if (!kind) input('part-name').select();
}
function togglePartMix(part: Part, key: 'muted' | 'solo') {
    if (part.kind === 'function' || !part.notes.length) return;
    part[key] = !part[key];
    environment.recordEdit();
    renderParts();
    applyMix();
}

function applyMix() {
    if (!playingProject || !transport.running) return;
    const stacks = new Map(environment.graph.containers.map(container => [container.id, container]));
    const mix = new Map(environment.graph.nodes.map(node => [node.id, node]));
    const graph = {
        ...playingProject.graph,
        nodes: playingProject.graph.nodes.map(node => {
            const current = mix.get(node.id);
            return current ? { ...node, muted: current.muted, solo: current.solo } : node;
        }),
        containers: playingProject.graph.containers?.map(container => {
            const current = stacks.get(container.id);
            return current ? { ...container, muted: current.muted } : container;
        }),
    };
    // Apply the mixer to the running code, including when a draft is incomplete.
    void play({ ...playingProject, graph });
}

function renderParts() {
    const nodes = environment.graph.nodes.filter(node => node.notes.length);
    const fingerprint = JSON.stringify(nodes.map(node => [node.id, node.name, node.kind, node.savedColor]));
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
            dot.className = node.kind === 'function' ? 'function-badge' : 'part-dot';
            if (node.kind === 'function') dot.textContent = 'ƒ';
            dot.style.setProperty('--part-color', partTint(node.savedColor));
            title.prepend(dot);
            title.onclick = () => { const part = byId(node.id); if (part) openEditor(part); };
            row.append(title);
            for (const [key, label] of node.kind === 'function' ? [] : [['muted', 'Mute'], ['solo', 'Solo']] as const) {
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
    const mutedMembers = environment.graph.mutedStackMembers();
    const stackIsAudible = (node: Part) => node.kind !== 'function' && !mutedMembers.has(node.index);
    const soloActive = hasSoloParts(nodes.filter(stackIsAudible));
    for (const node of nodes) {
        const row = partRows.get(node.id)!;
        const audible = stackIsAudible(node) && partIsAudible(node, soloActive);
        row.classList.toggle('selected', environment.graph.state.selected.includes(node.index));
        if (node.kind === 'function') continue;
        row.classList.toggle('muted', node.muted);
        row.classList.toggle('dimmed', !audible);
        row.classList.toggle('sounding', visualEnabled && audible && playing.has(node.id));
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
        if (await transport.apply(project) && request === transportRequest) {
            playingProject = project;
            playingSequences = arrangementSequences(project.graph);
        }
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
    playingSequences = [];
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
    return name.endsWith('.strudel.js') || name.endsWith('.json') ? name : `${name}.strudel.js`;
}
async function save(name = filename) {
    if (!name) { await filePrompt('save'); return; }
    if (busy) return;
    const project = snapshot();
    const source = serialize(project);
    const body = name.endsWith('.json')
        ? JSON.stringify({ ...project, graph: { ...project.graph, selected: [] } }, null, 2) + '\n'
        : source;
    busy = true;
    button('save').disabled = true;
    try {
        const writingCurrent = name === filename && revision;
        const headers = new Headers({ 'Content-Type': 'text/plain' });
        headers.set(writingCurrent ? 'If-Match' : 'If-None-Match', writingCurrent ? revision : '*');
        const result = await api<{ revision: string }>(name, { method: 'PUT', headers, body });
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
const fileDialog = dialog('file-dialog');
for (const cancel of fileDialog.querySelectorAll<HTMLButtonElement>('[data-file-cancel]')) {
    cancel.onclick = () => fileDialog.close();
}

async function filePrompt(mode: 'open' | 'save') {
    if (busy || fileDialog.open) return;
    const modal = fileDialog;
    const form = modal.querySelector('form')!;
    const name = input('file-name');
    const error = element('file-error');
    const list = element('file-list');
    const submit = button('file-submit');
    const request = new AbortController();
    modal.addEventListener('close', () => request.abort(), { once: true });
    let candidates: string[] = [];
    let cycling = false;
    error.textContent = '';
    list.replaceChildren();
    element('file-title').textContent = mode === 'open' ? 'Open composition' : 'Save composition as';
    submit.textContent = mode === 'open' ? 'Open' : 'Save';
    submit.disabled = false;
    name.value = mode === 'save' ? filename.replace(/\.strudel\.js$/, '') || 'composition' : '';
    name.placeholder = mode === 'open' ? 'Tab to cycle through files' : '';
    name.required = true;
    name.oninput = () => { cycling = false; };
    name.onkeydown = event => {
        if (mode !== 'open' || event.key !== 'Tab' || (!cycling && name.value.trim()) ||
            !candidates.length || event.ctrlKey || event.metaKey || event.altKey) return;
        event.preventDefault();
        const index = candidates.indexOf(name.value);
        const step = event.shiftKey ? -1 : 1;
        const next = index === -1 ? (event.shiftKey ? candidates.length - 1 : 0)
            : (index + step + candidates.length) % candidates.length;
        name.value = candidates[next];
        name.select();
        cycling = true;
    };
    modal.showModal();
    name.select();
    if (mode === 'open') {
        api<string[]>('', { signal: request.signal }).then(files => {
            if (request.signal.aborted || !modal.open) return;
            candidates = files;
            if (!files.length) list.textContent = 'No valid compositions found.';
            for (const file of files) {
                const item = document.createElement('button');
                item.type = 'button'; item.textContent = file.replace(/\.strudel\.js$/, '');
                item.onclick = () => { name.value = file; cycling = true; name.focus(); };
                list.append(item);
            }
        }).catch(reason => {
            if (!request.signal.aborted) error.textContent = message(reason);
        });
    }
    form.onsubmit = async event => {
        event.preventDefault();
        if (submit.disabled || busy) return;
        error.textContent = '';
        submit.disabled = true;
        try {
            const requested = fileName(name.value);
            if (mode === 'save') await save(requested);
            else {
                const file = await api<{ source: string; revision: string }>(requested, { signal: request.signal });
                if (request.signal.aborted || !modal.open) return;
                const project = requested.endsWith('.json') ? parseProjectJson(file.source) : parseProject(file.source);
                if (!confirmReplace()) return;
                loadProject(project, requested, file.revision);
                notify(`Opened ${requested}`);
            }
            if (request.signal.aborted || !modal.open) return;
            modal.close();
            if (editor) editor.focus(); else scene.focus();
        } catch (reason) {
            if (!request.signal.aborted) error.textContent = message(reason);
        } finally {
            if (!request.signal.aborted) submit.disabled = false;
        }
    };
}
function saveAction() { void save().catch(error => notify(message(error), true)); }
const instrumentHelp = element('help-instruments');
for (const [label, snippet] of [
    ...Object.entries(instruments).map(([name, instrument]) => [instrument.label, `s("${name}")`]),
    ...Object.entries(percussionSounds).map(([name, sound]) => [sound.label, `s("${name}")`]),
    ['303 square wave', 's("tb303:1")'],
    ['Roland TR-909', '.bank("RolandTR909")'],
]) {
    const name = document.createElement('dt');
    name.textContent = label;
    const description = document.createElement('dd');
    const code = document.createElement('code');
    code.textContent = snippet;
    description.append(code);
    instrumentHelp.append(name, description);
}
const help = dialog('help-dialog');
function showHelp() {
    if (help.open) return;
    help.showModal();
    help.scrollTop = 0;
}
function installScrollKeys(modal: HTMLDialogElement, scroller: HTMLElement = modal) {
    let jumpPending = false;
    const reset = () => { jumpPending = false; };
    modal.addEventListener('pointerdown', reset);
    modal.addEventListener('close', reset);
    modal.addEventListener('keydown', event => {
        if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey || !['j', 'k', 'g', 'G'].includes(event.key)) {
            reset();
            return;
        }
        event.preventDefault();
        if (event.key === 'g' && event.repeat) return;
        const bottom = event.key === 'G' || event.key === 'g' && jumpPending;
        jumpPending = event.key === 'g' && !bottom;
        if (bottom) scroller.scrollTop = scroller.scrollHeight;
        else if (event.key === 'g') scroller.scrollTop = 0;
        else scroller.scrollTop += event.key === 'j' ? 48 : -48;
    });
}
installScrollKeys(help);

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
button('add-function').onclick = () => addPart(false, 'function');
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
const openArrangement = installArrangementEditor(environment, {
    beforeOpen: () => closeEditor(),
    toggleMute: id => {
        const part = byId(id);
        if (part) { togglePartMix(part, 'muted'); return; }
        const stack = environment.graph.containers.find(container => container.id === id);
        if (!stack) return;
        stack.muted = !stack.muted;
        environment.recordEdit();
        renderParts();
        applyMix();
    },
});
installVisualEditor(environment, {
    beforeOpen: () => closeEditor(),
    play: () => void play(),
    stop,
});
button('zen').onclick = toggleZen;
button('view').onclick = () => { environment.setView(environment.view === '2d' ? '3d' : '2d'); scene.focus(); };
const sourceDialog = dialog('source-dialog');
const sourceCode = element('source-code');
const sourceStatus = element('source-status');
const sourceEscapeHint = element('source-escape-hint');
installScrollKeys(sourceDialog, sourceCode);
const resetSourceEscape = () => { sourceEscapeHint.textContent = ''; };
sourceDialog.addEventListener('pointerdown', resetSourceEscape);
sourceDialog.addEventListener('cancel', event => event.preventDefault());
sourceDialog.addEventListener('keydown', event => {
    if (event.key !== 'Escape') { resetSourceEscape(); return; }
    if (event.isComposing) return;
    event.preventDefault();
    if (event.repeat) return;
    if (sourceEscapeHint.textContent) sourceDialog.close();
    else sourceEscapeHint.textContent = 'Press Esc again to close';
});
async function showSource(savedFile: boolean) {
    if (sourceDialog.open) return;
    const name = filename;
    element('source-title').textContent = savedFile ? 'Saved source' : 'Composition preview';
    element('source-filename').textContent = savedFile ? name : '';
    sourceStatus.textContent = savedFile ? (name ? 'Loading saved file…' : 'Save or open a composition to view its file.') : '';
    sourceCode.textContent = savedFile ? '' : buildComposition(snapshot()).source;
    sourceCode.hidden = savedFile;
    button('download').hidden = savedFile;
    resetSourceEscape();
    sourceDialog.showModal();
    sourceCode.scrollTop = 0;
    sourceCode.scrollLeft = 0;
    if (!savedFile || !name) return;
    const request = new AbortController();
    sourceDialog.addEventListener('close', () => request.abort(), { once: true });
    try {
        const file = await api<{ source: string }>(name, { signal: request.signal });
        if (!sourceDialog.open || request.signal.aborted) return;
        sourceCode.textContent = file.source;
        sourceCode.hidden = false;
        sourceStatus.textContent = '';
    } catch (error) {
        if (sourceDialog.open && !request.signal.aborted) sourceStatus.textContent = message(error);
    }
}
button('preview').onclick = () => void showSource(false);
button('download').onclick = () => {
    const url = URL.createObjectURL(new Blob([serialize(snapshot())], { type: 'text/javascript' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename.replace(/\.json$/, '.strudel.js') || 'composition.strudel.js';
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
environment.onSequenceLinkMessage = notify;
environment.onAddPart = () => addPart(true);
environment.onAddFunction = () => addPart(true, 'function');
environment.onEditPart = openEditor;
environment.onTogglePartMix = togglePartMix;
environment.onSaveProject = saveAction;
environment.onOpenProject = () => void filePrompt('open');
scene.addEventListener('dblclick', event => {
    const part = environment.pickPart(event);
    if (part) openEditor(part);
    else {
        const visual = environment.pickVisual(event);
        if (visual) environment.onEditVisual?.(visual.id);
    }
});
window.addEventListener('resize', () => environment.resize());
Vim.defineEx('write', 'w', cm => {
    const inputForm = cm.getWrapperElement().closest<HTMLFormElement>('#visual-link-code-form');
    if (inputForm) inputForm.requestSubmit();
    else saveAction();
});
Vim.defineEx('edit', 'e', () => void filePrompt('open'));
Vim.defineEx('load', 'l', () => void filePrompt('open'));
Vim.defineEx('arrange', 'arrange', () => queueMicrotask(openArrangement));
Vim.defineEx('source', 'source', () => queueMicrotask(() => void showSource(true)));

const commandDialog = dialog('command-dialog');
const commandForm = element<HTMLFormElement>('command-form');
const commandInput = input('command-input');
const commandStatus = element('command-status');
const commands = new Map<string, () => void>([
    ['arrange', openArrangement],
    ['source', () => void showSource(true)],
    ['w', saveAction],
    ['l', () => void filePrompt('open')],
]);
function showCommandPrompt() {
    commandInput.value = '';
    commandStatus.textContent = '';
    commandDialog.showModal();
}
commandForm.onsubmit = event => {
    event.preventDefault();
    const name = commandInput.value.trim().replace(/^:/, '');
    const action = commands.get(name);
    if (!action) { commandStatus.textContent = 'Enter arrange or source.'; return; }
    commandDialog.close();
    action();
};
commandInput.onkeydown = event => {
    if (event.isComposing || event.repeat || commandInput.value || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'w' || event.key === 'l') {
        event.preventDefault();
        commandInput.value = event.key;
        commandForm.requestSubmit();
    }
};
const partName = input('part-name');
let editorJumpPending = false;
partName.onpointerdown = () => { partName.readOnly = false; };
partName.onblur = () => { partName.readOnly = true; };
window.addEventListener('pointerdown', resetEditorEscape, { capture: true });

element('editor-panel').addEventListener('keydown', event => {
    if (!editor || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
    if (!(event.target instanceof HTMLElement)) return;
    const target = event.target;
    const code = editor.contentDOM;
    const inCode = editor.dom.contains(target);
    const handled = () => { event.preventDefault(); event.stopPropagation(); };
    if (target === partName && !partName.readOnly) {
        if (event.key === 'Enter') { handled(); partName.readOnly = true; }
        return;
    }
    const controls = [button('close-editor'), partName, code, ...element('function-callers').querySelectorAll('button'), button('remove-part'), button('done')]
        .filter(control => !control.closest('[hidden]') && !control.matches(':disabled'));
    if (inCode) {
        editorJumpPending = false;
        if (completionStatus(editor.state) === 'active') {
            if (event.key === 'Enter' || event.key === 'Tab' && !event.shiftKey) {
                handled();
                acceptCompletion(editor);
                return;
            }
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                handled();
                moveCompletionSelection(event.key === 'ArrowDown')(editor);
                return;
            }
        }
        const state = getCM(editor)?.state.vim;
        if (event.key !== 'Tab' || state?.insertMode || state?.visualMode || editor.dom.querySelector('.cm-vim-panel')) return;
        const adjacent = controls[controls.indexOf(code) + (event.shiftKey ? -1 : 1)];
        if (adjacent) { handled(); adjacent.focus(); }
        return;
    }
    const jump = editorJumpPending;
    editorJumpPending = event.key === 'g' && !jump && !event.repeat;
    if (event.key === 'j' || event.key === 'k') {
        handled();
        const index = controls.indexOf(target);
        controls[Math.max(0, Math.min(controls.length - 1, index + (event.key === 'j' ? 1 : -1)))]?.focus();
    } else if (event.key === 'g' || event.key === 'G') {
        handled();
        if (event.key === 'G') controls.at(-1)?.focus();
        else if (jump && !event.repeat) controls[0]?.focus();
    } else if (!event.repeat && event.key === 'i') {
        if (target === partName) {
            handled();
            partName.readOnly = false;
            partName.setSelectionRange(partName.value.length, partName.value.length);
        } else if (target instanceof HTMLButtonElement) {
            handled();
            target.click();
        }
    } else if (!event.repeat && event.key === 'q') {
        handled();
        closeEditor(true);
    }
}, { capture: true });

window.addEventListener('keydown', event => {
    if (event.key !== 'Escape') resetEditorEscape();
    if (event.isComposing || document.querySelector('dialog[open]')) return;
    if ((event.ctrlKey || event.metaKey) && !event.altKey) {
        const action = event.key === 'Enter' ? () => void play() : event.key === '.' ? stop :
            event.key.toLowerCase() === 's' ? event.shiftKey ? () => void filePrompt('save') : saveAction : undefined;
        if (action) { event.preventDefault(); event.stopPropagation(); if (!event.repeat) action(); }
    } else if (event.key === 'Escape' && editor) {
        if (event.repeat) {
            event.preventDefault(); event.stopPropagation();
            return;
        }
        const needsSecondEscape = editing !== 'setup' && editorHintBeforeEscape === undefined;
        if (needsSecondEscape) {
            const hint = element('editor-hint');
            editorHintBeforeEscape = hint.textContent ?? '';
            hint.textContent = 'Press Esc again to close';
        }
        if (event.target === partName && !partName.readOnly) {
            partName.readOnly = true;
            event.preventDefault(); event.stopPropagation();
            return;
        }
        if (editor.hasFocus && completionStatus(editor.state) === 'active' && closeCompletion(editor)) {
            event.preventDefault(); event.stopPropagation();
            return;
        }
        const vimState = getCM(editor)?.state.vim;
        if (editor.hasFocus && (vimState?.insertMode || vimState?.visualMode || editor.dom.querySelector('.cm-vim-panel'))) return;
        if (!needsSecondEscape) closeEditor(true);
        event.preventDefault(); event.stopPropagation();
    } else if (event.key === 'Escape' && event.target === scene && (environment.cancelVisualAction() || environment.cancelSequenceLink())) {
        event.preventDefault();
        event.stopPropagation();
    } else if (!event.repeat && (event.key === 'Escape' && zen || event.key === 'z' && event.target === scene)) {
        event.preventDefault(); event.stopPropagation(); toggleZen();
    } else if (event.key === '?' && !event.repeat && event.target === scene) {
        event.preventDefault(); showHelp();
    } else if (event.key === ':' && event.target === scene && !environment.isWidgetOpen) {
        event.preventDefault();
        event.stopPropagation();
        if (!event.repeat) showCommandPrompt();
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
        visualEnabled && !zen ? eventCanvas : undefined, environment.visualScene.inputs);
    const cycle = transport.cycle;
    environment.call(transport.running && playingSequences.length ? activeSequenceSteps(playingSequences, cycle) : undefined, transport, timestamp);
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
    element('cycle').textContent = transport.running ? `Cycle ${Math.floor(Math.max(0, cycle)) + 1}` : 'Stopped';
}
renderParts();
scene.focus({ preventScroll: true });
requestAnimationFrame(frame);
