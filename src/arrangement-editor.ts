import { arrangementRoots, maximumCycles, sequenceChains, validCycles } from './arrangement.js';
import type { Environment } from './lib.js';

export function installArrangementEditor(environment: Environment, options: {
    beforeOpen: () => void;
    toggleMute: (id: string) => void;
}) {
    const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
    const dialog = get<HTMLDialogElement>('arrangement-dialog');
    const stackBuilder = get<HTMLDetailsElement>('stack-builder');
    const stackForm = get<HTMLFormElement>('stack-form');
    const sequenceForm = get<HTMLFormElement>('sequence-form');
    const name = get<HTMLInputElement>('stack-name');
    const from = get<HTMLSelectElement>('sequence-from');
    const to = get<HTMLSelectElement>('sequence-to');
    const status = get('arrangement-status');
    const graph = environment.graph;
    let jumpPending = false;

    function allowEditing(input: HTMLInputElement) {
        input.readOnly = true;
        input.onpointerdown = () => { input.readOnly = false; };
        input.onblur = () => { input.readOnly = true; };
    }
    allowEditing(name);

    function action(text: string, label: string, onClick: () => void) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = text;
        button.setAttribute('aria-label', label);
        button.onclick = onClick;
        return button;
    }

    function mute(id: string, title: string, muted: boolean) {
        const button = action('Mute', `Mute ${title}`, () => {
            options.toggleMute(id);
            const pressed = button.getAttribute('aria-pressed') !== 'true';
            for (const control of dialog.querySelectorAll<HTMLButtonElement>('[data-mute-step]')) {
                if (control.dataset.muteStep === id) control.setAttribute('aria-pressed', String(pressed));
            }
        });
        button.dataset.muteStep = id;
        button.setAttribute('aria-pressed', String(muted));
        return button;
    }

    function commit(focus: HTMLElement = from) {
        environment.recordEdit();
        render();
        if (focus.closest('[hidden]')) dialog.querySelector<HTMLButtonElement>('.panel-title button')?.focus();
        else focus.focus();
    }

    function render() {
        status.textContent = '';
        const data = graph.snapshot();
        const roots = arrangementRoots(data);
        const rootById = new Map(roots.map(root => [root.id, root]));
        const chains = sequenceChains(graph.sequenceEdges);
        const sequenceList = get('sequence-list');
        const stackList = get('stack-list');
        stackList.replaceChildren();
        sequenceList.replaceChildren();
        for (const container of graph.containers) {
            const row = document.createElement('div');
            row.className = 'arrangement-row';
            const details = document.createElement('div');
            const title = document.createElement('strong');
            title.textContent = container.name;
            const members = document.createElement('div');
            members.className = 'stack-members';
            if (!container.nodeIndices.length) members.textContent = 'Empty stack';
            for (const index of container.nodeIndices) {
                const part = graph.nodes[index];
                const detach = action(`${part.name} ×`, `Detach ${part.name} from ${container.name}`, () => {
                    if (graph.removeStackMember(container.id, index)) {
                        commit(stackBuilder.querySelector('summary')!);
                    }
                });
                detach.title = `Detach ${part.name} from ${container.name}`;
                members.append(detach);
            }
            details.append(title, members);
            row.append(details, mute(container.id, container.name, container.muted),
                action('Ungroup', `Ungroup ${container.name}`, () => {
                    graph.removeContainer(container.id);
                    commit(stackBuilder.querySelector('summary')!);
                }));
            stackList.append(row);
        }
        const available = graph.nodes.filter(node => node.notes.length && graph.canStack(node.index));
        stackBuilder.hidden = available.length === 0;
        get('stack-empty').hidden = !stackBuilder.hidden || graph.containers.length > 0;
        const stackParts = get('stack-parts');
        stackParts.replaceChildren();
        for (const node of available) {
            const label = document.createElement('label');
            const check = document.createElement('input');
            check.type = 'checkbox';
            check.name = 'member';
            check.value = node.id;
            label.append(check, node.name);
            stackParts.append(label);
        }
        for (const chain of chains) {
            const section = document.createElement('div');
            section.className = 'sequence-chain';
            const heading = document.createElement('h4');
            const refreshHeading = () => {
                const cycles = chain.map(id => rootById.get(id)?.cycles ?? 1);
                const total = cycles.reduce((sum, count) => sum + count, 0);
                heading.textContent = `${cycles.every(count => count === 1) ? 'cat' : 'arrange'} · ${total} cycles`;
            };
            refreshHeading();
            section.append(heading);
            chain.forEach((id, index) => {
                const root = rootById.get(id)!;
                const target = graph.nodes.find(node => node.id === id) ?? graph.containers.find(container => container.id === id)!;
                const row = document.createElement('div');
                row.className = 'sequence-step';
                const title = document.createElement('strong');
                title.textContent = `${index + 1}. ${root.name}`;
                const label = document.createElement('label');
                const count = document.createElement('input');
                count.type = 'number';
                count.min = '1';
                count.max = String(maximumCycles);
                count.step = '1';
                count.value = String(target.cycles);
                allowEditing(count);
                count.setAttribute('aria-label', `Cycles for ${root.name}`);
                count.onchange = () => {
                    if (!validCycles(count.valueAsNumber)) {
                        status.textContent = `Enter a whole number from 1 to ${maximumCycles}.`;
                        count.value = String(target.cycles);
                        return;
                    }
                    status.textContent = '';
                    target.cycles = root.cycles = count.valueAsNumber;
                    environment.recordEdit();
                    refreshHeading();
                };
                label.append('Cycles', count);
                row.append(title, label, mute(id, root.name, target.muted));
                if (index + 1 < chain.length) {
                    row.append(action('Remove arrow →', `Remove arrow from ${root.name}`, () => {
                        if (graph.unlinkSequence(id)) commit();
                    }));
                }
                section.append(row);
            });
            sequenceList.append(section);
        }
        const selectedFrom = from.value;
        const selectedTo = to.value;
        const choices = roots.filter(root => 'nodes' in root ? root.nodes.length : root.notes.length);
        for (const [select, selected] of [[from, selectedFrom], [to, selectedTo]] as const) {
            select.replaceChildren(new Option('Choose a step', ''));
            for (const root of choices) select.add(new Option('nodes' in root ? `▧ ${root.name}` : root.name, root.id));
            if (choices.some(root => root.id === selected)) select.value = selected;
        }
        sequenceForm.hidden = choices.length < 2;
        get('sequence-empty').hidden = !sequenceForm.hidden || chains.length > 0;
    }

    stackForm.onsubmit = event => {
        event.preventDefault();
        const selected = new Set(new FormData(stackForm).getAll('member'));
        const members = graph.nodes.filter(node => selected.has(node.id) && graph.canStack(node.index));
        if (!members.length) {
            status.textContent = 'Select at least one loose part to create a stack.';
            return;
        }
        const used = new Set(graph.containers.map(container => container.name));
        let number = 1;
        while (used.has(`Stack ${number}`)) number++;
        graph.addContainer(members.map(node => node.index), name.value.trim() || `Stack ${number}`);
        stackForm.reset();
        stackBuilder.open = false;
        commit();
    };
    sequenceForm.onsubmit = event => {
        event.preventDefault();
        if (!from.value || !to.value) {
            status.textContent = 'Choose a starting step and a destination.';
            return;
        }
        const problem = graph.linkSequence(from.value, to.value);
        if (problem) { status.textContent = problem; return; }
        from.value = to.value;
        to.value = '';
        commit(to);
    };
    function open() {
        if (dialog.open) return;
        options.beforeOpen();
        jumpPending = false;
        render();
        environment.setEditorOpen(true);
        dialog.showModal();
    }
    get<HTMLButtonElement>('arrangement').onclick = open;
    dialog.addEventListener('keydown', event => {
        const target = event.target;
        if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey || !(target instanceof HTMLElement)) {
            jumpPending = false;
            return;
        }
        const field = target instanceof HTMLInputElement && (target.type === 'text' || target.type === 'number') ? target : undefined;
        if (field && !field.readOnly) {
            jumpPending = false;
            if (event.key === 'Escape' || event.key === 'Enter') {
                event.preventDefault();
                if (event.repeat) return;
                field.blur();
                field.focus();
            }
            return;
        }
        const jumpToFirst = event.key === 'g' && jumpPending && !event.repeat;
        if (!event.repeat || event.key !== 'g') jumpPending = event.key === 'g' && !jumpToFirst;
        if (event.key === 'j' || event.key === 'k' || event.key === 'G' || jumpToFirst) {
            const controls = Array.from(dialog.querySelectorAll<HTMLElement>('button, input, select, summary'))
                .filter(control => !control.matches(':disabled') && control.getClientRects().length);
            const index = controls.indexOf(target);
            const next = jumpToFirst ? 0 : event.key === 'G' ? controls.length - 1
                : Math.max(0, Math.min(controls.length - 1, index + (event.key === 'j' ? 1 : -1)));
            event.preventDefault();
            controls[next]?.focus();
        } else if (event.key === 'g') {
            event.preventDefault();
        } else if (event.key === 'h' || event.key === 'l') {
            const step = event.key === 'l' ? 1 : -1;
            if (target instanceof HTMLSelectElement) {
                target.selectedIndex = Math.max(0, Math.min(target.options.length - 1, target.selectedIndex + step));
            } else if (field?.type === 'number') {
                field.stepUp(step);
                field.dispatchEvent(new Event('change', { bubbles: true }));
            }
            event.preventDefault();
        } else if (event.key === 'i') {
            event.preventDefault();
            if (event.repeat) return;
            if (field) {
                field.readOnly = false;
                field.select();
            } else if (target.matches('button, summary, input[type="checkbox"]')) target.click();
        } else if (event.key === 'q') {
            event.preventDefault();
            if (!event.repeat) dialog.close();
        } else if (event.key === 'Escape' && event.repeat) {
            event.preventDefault();
        }
    });
    dialog.onclose = () => {
        if (document.querySelector('dialog[open]')) return;
        environment.setEditorOpen(false);
        environment.renderer.domElement.focus();
    };
    return open;
}
