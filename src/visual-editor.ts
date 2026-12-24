import { basicSetup, EditorView } from 'codemirror';
import { javascript } from '@codemirror/lang-javascript';
import { syntaxHighlighting } from '@codemirror/language';
import { classHighlighter } from '@lezer/highlight';
import { getCM, vim } from '@replit/codemirror-vim';
import type { Environment } from './lib.js';
import { inVisualRange, rgbaHex, validVisualShape, visualLinkStyle, visualShapes } from './visual-model.js';
import type { VisualLinkData, VisualSource } from './visual-model.js';

export function installVisualEditor(environment: Environment, options: {
    beforeOpen: () => void;
    play: () => void;
    stop: () => void;
}) {
    const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
    const dialog = get<HTMLDialogElement>('visual-dialog');
    const picker = get<HTMLSelectElement>('visual-object');
    const name = get<HTMLInputElement>('visual-name');
    const shape = get<HTMLSelectElement>('visual-shape');
    for (const [value, label] of Object.entries(visualShapes)) shape.add(new Option(label, value));
    const color = get<HTMLInputElement>('visual-color');
    const sources = get<HTMLSelectElement>('visual-source');
    const code = get('visual-link-code');
    const codeForm = get<HTMLFormElement>('visual-link-code-form');
    const status = get('visual-status');
    const escapeHint = get('visual-escape-hint');
    const graph = environment.graph;
    let activeId: string | undefined;
    let editingLink: string | undefined;
    let inputEditor: EditorView | undefined;
    let jumpPending = false;
    const linkControls = new Map<string, { button: HTMLButtonElement; swatch: HTMLElement }>();
    name.readOnly = true;

    function current() { return graph.visualObjects.find(visual => visual.id === activeId); }

    function resetEscape() { escapeHint.textContent = ''; }

    function linkCode(link?: VisualLinkData) {
        resetEscape();
        inputEditor?.destroy();
        inputEditor = undefined;
        editingLink = link?.id;
        codeForm.hidden = !link;
        status.textContent = '';
        status.classList.remove('error');
        jumpPending = false;
        if (!link) return;
        const { color, intensity, pulse } = link;
        get('visual-link-label').textContent = `${graph.visualSource(link)?.name ?? 'Audio'} input code`;
        inputEditor = new EditorView({
            parent: code,
            doc: JSON.stringify({ color, intensity, pulse }, null, 2),
            extensions: [vim(), basicSetup, javascript(), syntaxHighlighting(classHighlighter),
                EditorView.contentAttributes.of({
                    'aria-labelledby': 'visual-link-label',
                    'aria-describedby': 'visual-code-hint',
                })],
        });
        inputEditor.focus();
    }

    function closeCode() {
        const previous = editingLink && linkControls.get(editingLink);
        linkCode();
        if (previous) previous.button.focus();
        else picker.focus();
    }

    function render() {
        const visual = current();
        environment.visualFocus = visual?.id;
        picker.replaceChildren(...graph.visualObjects.map(object => new Option(object.name, object.id)));
        if (visual) picker.value = visual.id;
        picker.hidden = !graph.visualObjects.length;
        get('visual-empty').hidden = !!visual;
        get('visual-settings-fields').hidden = !visual;
        get('delete-visual').hidden = !visual;
        linkCode();
        if (!visual) return;
        name.value = visual.name;
        color.value = visual.color;
        shape.value = visual.shape;
        for (const key of ['size', 'response', 'pulse'] as const) {
            get<HTMLInputElement>(`visual-${key}`).value = String(visual[key]);
            get<HTMLOutputElement>(`visual-${key}-value`).value = String(visual[key]);
        }
        const links = graph.visualLinks.filter(link => link.target === visual.id);
        const list = get('visual-links');
        list.replaceChildren();
        linkControls.clear();
        for (const link of links) {
            const source = graph.visualSource(link);
            if (!source) continue;
            const row = document.createElement('div');
            row.className = 'visual-input-row';
            const configure = document.createElement('button');
            configure.type = 'button';
            configure.setAttribute('aria-label', `Edit ${source.name} input code`);
            const swatch = document.createElement('span');
            swatch.className = 'visual-input-swatch';
            swatch.style.backgroundColor = link.color;
            linkControls.set(link.id, { button: configure, swatch });
            configure.append(swatch, link.kind === 'stack' ? `${source.name} · stack` : source.name);
            configure.onclick = () => linkCode(link);
            const remove = document.createElement('button');
            remove.type = 'button';
            remove.textContent = '×';
            remove.setAttribute('aria-label', `Remove ${source.name} input`);
            remove.onclick = () => {
                graph.removeVisualLink(link, link.target);
                environment.recordEdit();
                render();
                sources.focus();
            };
            row.append(configure, remove);
            list.append(row);
        }
        const placeholder = new Option('Choose a part or stack', '');
        sources.replaceChildren(placeholder);
        const addSource = (input: VisualSource, label: string) => {
            if (!links.some(link => link.source === input.source && link.kind === input.kind)) {
                sources.add(new Option(label, JSON.stringify(input)));
            }
        };
        graph.nodes.filter(part => part.kind !== 'function' && part.notes.length).forEach(part => addSource({ source: part.id, kind: 'part' }, part.name));
        graph.containers.forEach(stack => addSource({ source: stack.id, kind: 'stack' }, `${stack.name} · stack`));
        const disabled = sources.options.length === 1;
        sources.disabled = disabled;
        get<HTMLFormElement>('visual-link-form').querySelector('button')!.disabled = disabled;
    }

    function open(id?: string) {
        if (!dialog.open) {
            options.beforeOpen();
            environment.setEditorOpen(true);
            dialog.showModal();
        }
        activeId = id ?? current()?.id ?? graph.visualObjects[0]?.id;
        render();
        (current() ? picker : get('add-visual')).focus();
    }

    function add(atCursor = false) {
        const visual = environment.spawnVisual(atCursor);
        environment.recordEdit();
        open(visual.id);
    }

    get<HTMLButtonElement>('open-visuals').onclick = () => open();
    get<HTMLButtonElement>('add-visual').onclick = () => add();
    environment.onAddVisual = () => add(true);
    environment.onEditVisual = open;
    environment.onEditVisualLink = id => {
        const link = graph.visualLinks.find(candidate => candidate.id === id);
        if (!link) return;
        open(link.target);
        linkCode(link);
    };
    picker.onchange = () => { activeId = picker.value; render(); };
    get<HTMLButtonElement>('visual-play').onclick = options.play;
    get<HTMLButtonElement>('visual-stop').onclick = options.stop;

    name.onpointerdown = () => { name.readOnly = false; };
    name.onblur = () => { name.readOnly = true; };
    name.onchange = () => {
        const visual = current();
        if (!visual) return;
        visual.name = name.value.trim() || visual.name;
        name.value = visual.name;
        picker.selectedOptions[0].text = visual.name;
        environment.recordEdit();
    };
    shape.onchange = () => {
        const visual = current();
        if (!visual || !validVisualShape(shape.value)) return;
        visual.shape = shape.value;
        environment.recordEdit();
    };
    color.oninput = () => {
        const visual = current();
        if (visual && rgbaHex(color.value)) visual.color = color.value;
    };
    color.onchange = () => environment.recordEdit();
    for (const key of ['size', 'response', 'pulse'] as const) {
        const input = get<HTMLInputElement>(`visual-${key}`);
        const output = get<HTMLOutputElement>(`visual-${key}-value`);
        input.oninput = () => {
            const visual = current();
            if (!visual || !inVisualRange(input.valueAsNumber, key)) return;
            visual[key] = input.valueAsNumber;
            output.value = String(visual[key]);
        };
        input.onchange = () => environment.recordEdit();
    }

    get<HTMLFormElement>('visual-link-form').onsubmit = event => {
        event.preventDefault();
        if (!activeId || !sources.value) return;
        const link = graph.addVisualLink(JSON.parse(sources.value) as VisualSource, activeId);
        if (!link) return;
        environment.recordEdit();
        render();
        sources.focus();
    };
    get<HTMLButtonElement>('visual-link-cancel').onclick = closeCode;
    codeForm.onsubmit = event => {
        event.preventDefault();
        const link = graph.visualLinks.find(candidate => candidate.id === editingLink);
        if (!link || !inputEditor) return;
        try {
            Object.assign(link, visualLinkStyle(JSON.parse(inputEditor.state.doc.toString())));
            environment.recordEdit();
            const control = linkControls.get(link.id);
            if (control) control.swatch.style.backgroundColor = link.color;
            status.classList.remove('error');
            status.textContent = 'Input applied.';
        } catch (error) {
            status.classList.add('error');
            status.textContent = error instanceof Error ? error.message : 'Invalid input code.';
        }
    };
    function controls() {
        return Array.from(dialog.querySelectorAll<HTMLElement>('button, input, select'))
            .filter(control => !control.closest('[hidden]') && !control.matches(':disabled'));
    }

    function adjust(control: HTMLElement, step: number) {
        if (control instanceof HTMLInputElement && control.type === 'range') {
            control.stepUp(step);
            control.dispatchEvent(new Event('input', { bubbles: true }));
            control.dispatchEvent(new Event('change', { bubbles: true }));
        } else if (control instanceof HTMLSelectElement) {
            const index = Math.min(control.options.length - 1, Math.max(0, control.selectedIndex + step));
            if (index !== control.selectedIndex) {
                control.selectedIndex = index;
                control.dispatchEvent(new Event('change', { bubbles: true }));
            }
        }
    }

    dialog.addEventListener('pointerdown', resetEscape, { capture: true });
    dialog.addEventListener('keydown', event => {
        if (event.key !== 'Escape') resetEscape();
        if (event.isComposing || !(event.target instanceof HTMLElement)) return;
        const target = event.target;
        const handled = () => { event.preventDefault(); event.stopPropagation(); };
        if (event.key === 'Escape') {
            if (event.repeat) { handled(); return; }
            const confirmed = !!escapeHint.textContent;
            if (!confirmed) escapeHint.textContent = 'Press Esc again to close';
            jumpPending = false;
            if (inputEditor?.dom.contains(target)) {
                const state = getCM(inputEditor)?.state.vim;
                if (state?.insertMode || state?.visualMode || inputEditor.dom.querySelector('.cm-vim-panel')) return;
            }
            handled();
            if (target === name && !name.readOnly) {
                name.blur();
                name.focus();
            } else if (confirmed) {
                if (editingLink) closeCode();
                else dialog.close();
            }
            return;
        }
        if (inputEditor?.dom.contains(target)) {
            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                handled();
                codeForm.requestSubmit();
            }
            return;
        }
        if (event.ctrlKey || event.metaKey || event.altKey) return;

        if (target === name && !name.readOnly) {
            if (event.key === 'Enter') {
                handled();
                name.blur();
                name.focus();
            }
            return;
        }
        const keys = controls();
        const index = keys.indexOf(target);
        const firstOfJump = jumpPending;
        jumpPending = event.key === 'g' && !firstOfJump && !event.repeat;
        switch (event.key) {
            case 'j':
            case 'k': {
                handled();
                const next = index < 0 ? (event.key === 'j' ? 0 : keys.length - 1)
                    : Math.min(keys.length - 1, Math.max(0, index + (event.key === 'j' ? 1 : -1)));
                keys[next]?.focus();
                break;
            }
            case 'g':
                handled();
                if (firstOfJump && !event.repeat) keys[0]?.focus();
                break;
            case 'G':
                handled();
                keys.at(-1)?.focus();
                break;
            case 'h':
            case 'l':
                handled();
                adjust(target, event.key === 'h' ? -1 : 1);
                break;
            case 'i':
                if (event.repeat) break;
                if (target === name) {
                    handled();
                    name.readOnly = false;
                    name.setSelectionRange(name.value.length, name.value.length);
                } else if (target instanceof HTMLButtonElement ||
                    (target instanceof HTMLInputElement && target.type === 'color')) {
                    handled();
                    target.click();
                }
                break;
            case 'q':
                if (event.repeat) break;
                handled();
                if (editingLink) closeCode();
                else dialog.close();
                break;
        }
    }, { capture: true });
    dialog.addEventListener('cancel', event => event.preventDefault());
    get<HTMLButtonElement>('delete-visual').onclick = () => {
        if (!activeId) return;
        environment.deleteVisual(activeId);
        environment.recordEdit();
        activeId = graph.visualObjects[0]?.id;
        render();
        (activeId ? picker : get('add-visual')).focus();
    };
    dialog.onclose = () => {
        linkCode();
        environment.visualFocus = undefined;
        environment.recordEdit();
        environment.setEditorOpen(false);
        environment.renderer.domElement.focus();
    };
}
