import * as C from './constants.js';
import { isPngFilename } from './media.js';



// Reusable modal name form. Dimensions are CSS pixels, capped to the viewport.
export class AddNodeWidget {
    public readonly element = document.createElement('dialog');
    private form = document.createElement('form');
    protected input = document.createElement('input');
    protected validate: ((value: string) => string) | undefined;
    protected resolveName(value: string): string { return value.trim(); }
    private onSubmit: ((name: string) => void) | null = null;
    private onClose: (() => void) | null = null;

    public get isOpen(): boolean { return this.element.open; }

    constructor(width = 360, height = 120) {
        if (!Number.isFinite(width) || width <= 0 ||
            !Number.isFinite(height) || height <= 0) {
            throw new Error('Widget dimensions must be positive finite numbers');
        }
        this.element.className = 'node-widget';
        this.element.style.width = `${width}px`;
        this.element.style.height = `${height}px`;
        this.element.setAttribute('aria-label', 'Create simple node');
        // this.element.setAttribute('aria-label', 'Create simple node');
        // const title = document.createElement('h2');
        // title.textContent = 'New node';
        const label = document.createElement('label');
        // label.textContent = 'Name';
        this.input.type = 'text';
        this.input.name = 'name';
        this.input.setAttribute('aria-label', 'Node name');
        this.input.required = true;
        this.input.maxLength = 100;
        this.input.autocomplete = 'off';
        label.append(this.input);
        const actions = document.createElement('div');
        actions.className = 'node-widget__actions';
        // const cancel = document.createElement('button');
        // cancel.type = 'button';
        // cancel.textContent = 'Cancel';
        // cancel.addEventListener('click', this.close);
        // const submit = document.createElement('button');
        // submit.type = 'submit';
        // submit.textContent = 'Create';
        // actions.append(cancel, submit);
        // this.form.append(title, label, actions);
        this.form.append(label, actions);
        this.element.append(this.form);
        this.form.addEventListener('submit', this.submit);
        this.element.addEventListener('keydown', this.onKeyDown);
        this.input.addEventListener('input', () => this.input.setCustomValidity(''));
        this.element.addEventListener('cancel', (event) => {
            event.preventDefault();
            this.close();
        });
        document.body.append(this.element);
    }

    private onKeyDown = (event: KeyboardEvent) => {
        // Keep widget input separate from scene shortcuts.
        event.stopPropagation();
        if (event.isComposing) return;
        if (event.key === 'Enter') {
            event.preventDefault();
            if (!event.repeat) this.form.requestSubmit();
        } //else if (event.key === 'Enter') {
          //  event.preventDefault(); // Only the configured accept key submits.
        // }
        else if (event.key === 'Escape') {
            event.preventDefault();
            this.close();
        }
    };

    public open(nodeName: string, onSubmit: (name: string) => void, onClose?: () => void) {
        if (this.isOpen) return;
        this.input.value = nodeName;
        this.input.setCustomValidity('');
        this.onSubmit = onSubmit;
        this.onClose = onClose ?? null;
        this.element.showModal();
        this.input.focus();
        this.input.select();
    }

    private submit = (event: SubmitEvent) => {
        event.preventDefault();
        const name = this.resolveName(this.input.value);
        this.input.setCustomValidity(name ? this.validate?.(name) ?? '' : 'Please enter a name.');
        if (!this.form.reportValidity()) return;
        const onSubmit = this.onSubmit;
        this.close();
        onSubmit?.(name);
    };

    public close = () => {
        if (!this.isOpen) return;
        this.element.close();
        const onClose = this.onClose;
        this.onSubmit = this.onClose = null;
        onClose?.();
    };

    public dispose() {
        this.close();
        this.element.removeEventListener('keydown', this.onKeyDown);
        this.element.remove();
    }
}



// Reusable modal name form. Dimensions are CSS pixels, capped to the viewport.
export class AddMediaWidget extends AddNodeWidget {
    constructor(width = 360, height = 90) {
        super(width, height);
        this.element.setAttribute('aria-label', 'Add PNG image');
        this.input.setAttribute('aria-label', 'PNG filename in store/media');
        this.validate = value => isPngFilename(value) ? '' : 'Enter a .png filename from store/media (no folders).';
    }
}

export class AddNoteWidget {
    public readonly element = document.createElement('dialog');
    private form = document.createElement('form');
    private input = document.createElement('textarea');
    private onSubmit: ((name: string) => void) | null = null;
    private onClose: (() => void) | null = null;

    public get isOpen(): boolean { return this.element.open; }

    constructor(width = 360, height = 320) {
        if (!Number.isFinite(width) || width <= 0 ||
            !Number.isFinite(height) || height <= 0) {
            throw new Error('Widget dimensions must be positive finite numbers');
        }
        this.element.className = 'node-widget node-widget--note';
        this.element.style.width = `${width}px`;
        this.element.style.height = `${height}px`;
        this.element.setAttribute('aria-label', 'Create note');
        const label = document.createElement('label');
        // label.textContent = 'Name';
        this.input.name = 'content';
        this.input.setAttribute('aria-label', 'Note content');
        this.input.required = true;
        this.input.autocomplete = 'off';
        label.append(this.input);
        const actions = document.createElement('div');
        actions.className = 'node-widget__actions';
        this.form.append(label, actions);
        this.element.append(this.form);
        this.form.addEventListener('submit', this.submit);
        this.element.addEventListener('keydown', this.onKeyDown);
        this.input.addEventListener('input', () => this.input.setCustomValidity(''));
        this.element.addEventListener('cancel', (event) => {
            event.preventDefault();
            this.close();
        });
        document.body.append(this.element);
    }

    private onKeyDown = (event: KeyboardEvent) => {
        // Keep widget input separate from scene shortcuts.
        event.stopPropagation();
        if (event.isComposing) return;
        if (event.key === C.WIDGET_ACCEPT_KEY) {
            event.preventDefault();
            if (!event.repeat) this.form.requestSubmit();
        } else if (event.key === 'Escape') {
            event.preventDefault();
            this.close();
        }
    };

    public open(nodeName: string, onSubmit: (name: string) => void, onClose?: () => void) {
        if (this.isOpen) return;
        this.input.value = nodeName;
        this.input.setCustomValidity('');
        this.onSubmit = onSubmit;
        this.onClose = onClose ?? null;
        this.element.showModal();
        this.input.focus();
        this.input.select();
    }

    private submit = (event: SubmitEvent) => {
        event.preventDefault();
        const name = this.input.value.trim();
        this.input.setCustomValidity(name ? '' : 'Please enter note content.');
        if (!this.form.reportValidity()) return;
        const onSubmit = this.onSubmit;
        this.close();
        onSubmit?.(name);
    };

    public close = () => {
        if (!this.isOpen) return;
        this.element.close();
        const onClose = this.onClose;
        this.onSubmit = this.onClose = null;
        onClose?.();
    };

    public dispose() {
        this.close();
        this.element.removeEventListener('keydown', this.onKeyDown);
        this.element.remove();
    }
}


// Reusable modal name form. Dimensions are CSS pixels, capped to the viewport.
export class AddContainerWidget {
    public readonly element = document.createElement('dialog');
    private form = document.createElement('form');
    private input = document.createElement('input');
    private onSubmit: ((name: string) => void) | null = null;
    private onClose: (() => void) | null = null;

    public get isOpen(): boolean { return this.element.open; }

    constructor(width = 360, height = 120) {
        if (!Number.isFinite(width) || width <= 0 ||
            !Number.isFinite(height) || height <= 0) {
            throw new Error('Widget dimensions must be positive finite numbers');
        }
        this.element.className = 'node-widget';
        this.element.style.width = `${width}px`;
        this.element.style.height = `${height}px`;
        this.element.setAttribute('aria-label', 'Create container');
        const label = document.createElement('label');
        // label.textContent = 'Name';
        this.input.type = 'text';
        this.input.name = 'name';
        this.input.setAttribute('aria-label', 'Container name');
        this.input.required = true;
        this.input.maxLength = 100;
        this.input.autocomplete = 'off';
        label.append(this.input);
        const actions = document.createElement('div');
        actions.className = 'node-widget__actions';
        this.form.append(label, actions);
        this.element.append(this.form);
        this.form.addEventListener('submit', this.submit);
        this.element.addEventListener('keydown', this.onKeyDown);
        this.input.addEventListener('input', () => this.input.setCustomValidity(''));
        this.element.addEventListener('cancel', (event) => {
            event.preventDefault();
            this.close();
        });
        document.body.append(this.element);
    }

    private onKeyDown = (event: KeyboardEvent) => {
        // Keep widget input separate from scene shortcuts.
        event.stopPropagation();
        if (event.isComposing) return;
        if (event.key === 'Enter') {
            event.preventDefault();
            if (!event.repeat) this.form.requestSubmit();
        } //else if (event.key === 'Enter') {
          //  event.preventDefault(); // Only the configured accept key submits.
        // }
        else if (event.key === 'Escape') {
            event.preventDefault();
            this.close();
        }
    };

    public open(nodeName: string, onSubmit: (name: string) => void, onClose?: () => void) {
        if (this.isOpen) return;
        this.input.value = nodeName;
        this.input.setCustomValidity('');
        this.onSubmit = onSubmit;
        this.onClose = onClose ?? null;
        this.element.showModal();
        this.input.focus();
        this.input.select();
    }

    private submit = (event: SubmitEvent) => {
        event.preventDefault();
        const name = this.input.value.trim();
        this.input.setCustomValidity(name ? '' : 'Please enter a name.');
        if (!this.form.reportValidity()) return;
        const onSubmit = this.onSubmit;
        this.close();
        onSubmit?.(name);
    };

    public close = () => {
        if (!this.isOpen) return;
        this.element.close();
        const onClose = this.onClose;
        this.onSubmit = this.onClose = null;
        onClose?.();
    };

    public dispose() {
        this.close();
        this.element.removeEventListener('keydown', this.onKeyDown);
        this.element.remove();
    }
}

// -----------------------------------------------------------------------------------

// Reusable modal name form. Dimensions are CSS pixels, capped to the viewport.
type FaceInput = { content: string; attributes: string[] };

export class AddFaceWidget {
    public readonly element = document.createElement('dialog');
    private form = document.createElement('form');
    private input = document.createElement('textarea');
    private rows = document.createElement('div');
    private status = document.createElement('output');
    private attributeInputs: HTMLInputElement[] = [];
    private onSubmit: ((face: FaceInput) => void) | null = null;
    private onClose: (() => void) | null = null;
    private mode: 'visual' | 'edit' = 'visual';
    private index = 0;
    private saved: FaceInput | undefined;
    private deletePending = false;

    public get isOpen(): boolean { return this.element.open; }
    private get fields(): (HTMLInputElement | HTMLTextAreaElement)[] {
        return [this.input, ...this.attributeInputs];
    }

    constructor(width = 360, height = 320) {
        if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) {
            throw new Error('Widget dimensions must be positive finite numbers');
        }
        this.element.className = 'node-face-widget';
        this.element.style.width = `${width}px`;
        this.element.style.height = `${height}px`;
        this.input.name = 'content';
        this.input.setAttribute('aria-label', 'Face content');
        this.input.autocomplete = 'off';
        this.input.addEventListener('focus', () => { this.index = 0; this.renderState(); });
        this.status.className = 'node-face-widget__status';
        this.status.setAttribute('aria-live', 'polite');
        this.rows.className = 'node-face-widget__rows';
        this.form.append(this.input, this.rows, this.status);
        this.element.append(this.form);
        this.form.addEventListener('submit', event => event.preventDefault());
        this.element.addEventListener('keydown', this.onKeyDown);
        this.element.addEventListener('cancel', event => { event.preventDefault(); this.escape(); });
        document.body.append(this.element);
    }

    private renderState(message?: string) {
        this.fields.forEach((field, index) => {
            field.readOnly = this.mode === 'visual';
            field.setAttribute('data-current', String(index === this.index));
        });
        this.element.setAttribute('data-mode', this.mode);
        this.status.textContent = message ?? (this.mode === 'edit' ? 'edit' : this.saved ? 'visual · saved' : 'visual');
    }

    private focus(index: number) {
        this.index = Math.max(0, Math.min(index, this.fields.length - 1));
        this.fields[this.index].focus();
        this.renderState();
    }

    private escape() {
        if (this.mode === 'edit') {
            this.mode = 'visual';
            this.renderState();
        } else this.close();
    }

    private onKeyDown = (event: KeyboardEvent) => {
        event.stopPropagation();
        if (event.isComposing) return;
        if (event.key === 'Escape') {
            event.preventDefault();
            if (!event.repeat) this.escape();
            return;
        }
        // Text editing keeps native keys and undo; widget commands are visual-only.
        if (this.mode === 'edit' || event.ctrlKey || event.metaKey || event.altKey) return;
        if (!['j', 'k', 'i', 'Enter', 'w', 'Q', 'd'].includes(event.key)) {
            this.deletePending = false;
            return;
        }
        event.preventDefault();
        if (event.repeat && event.key !== 'j' && event.key !== 'k') return;
        const deleting = this.deletePending && event.key === 'd';
        this.deletePending = event.key === 'd' && !deleting;
        switch (event.key) {
            case 'j':
                if (this.index === this.fields.length - 1) this.addAttribute();
                this.focus(this.index + 1);
                break;
            case 'k': this.focus(this.index - 1); break;
            // case 'Enter':
            case 'i':
                this.mode = 'edit'; this.renderState();
                break;
            case 'Enter':
                this.mode = 'edit'; this.renderState();
                break;
            case 'w': this.save(); break;
            case 'Q': {
                const saved = this.saved;
                const submit = this.onSubmit;
                this.close();
                if (saved) submit?.(saved);
                break;
            }
            case 'd':
                if (deleting && this.index > 0) {
                    const field = this.attributeInputs.splice(this.index - 1, 1)[0];
                    field.remove();
                    this.focus(this.index);
                }
                break;
        }
    };

    public open(value: string | FaceInput, onSubmit: (face: FaceInput) => void, onClose?: () => void) {
        if (this.isOpen) return;
        this.input.value = typeof value === 'string' ? value : value.content;
        this.rows.replaceChildren();
        this.attributeInputs = [];
        for (const attribute of typeof value === 'string' ? [] : value.attributes) {
            this.addAttribute(attribute);
        }
        if (!this.attributeInputs.length) this.addAttribute();
        this.mode = 'visual'; this.index = 0; this.saved = undefined; this.deletePending = false;
        this.onSubmit = onSubmit; this.onClose = onClose ?? null;
        this.element.setAttribute('aria-label',
                                  typeof value === 'string' ? 'Create face' : 'Edit face');
        this.renderState();
        this.element.showModal();
        this.focus(0);
    }

    private addAttribute(value = '') {
        const input = document.createElement('input');
        input.type = 'text'; input.name = 'attribute'; input.value = value;
        // input.value = C.CIRC_LITERAL + ' ' + value;
        input.setAttribute('aria-label', 'Attribute');
        input.autocomplete = 'off';
        input.addEventListener('focus', () => {
            this.index = this.attributeInputs.indexOf(input) + 1;
            this.renderState();
        });
        this.attributeInputs.push(input);
        this.rows.append(input);
    }

    private save() {
        const content = this.input.value.trim();
        if (!content) {
            this.mode = 'edit'; this.focus(0);
            this.renderState('Content is required');
            return;
        }
        this.saved = {
            content,
            attributes: this.attributeInputs.map(input => input.value.trim()).filter(Boolean)
        };
        this.renderState('visual · saved');
    }

    public close = () => {
        if (!this.isOpen) return;
        this.element.close();
        const onClose = this.onClose;
        this.onSubmit = this.onClose = null;
        this.saved = undefined; this.deletePending = false;
        onClose?.();
    };

    public dispose() {
        this.close();
        this.element.removeEventListener('keydown', this.onKeyDown);
        this.element.remove();
    }
}
