import type { Keystroke } from './uxlib.js';
import * as C from './constants.js';


// ------------------------------------------------------------
// ------------------------------------------------------------
// functions

export function euclideanDistance(u: number[], v: number[]): number {
    let res: number = 0;
    const mdim: number = Math.min(u.length, v.length);
    if (mdim === 0) { return 0; }

    for (let i=0; i<mdim; i++) {
        res += (u[i] - v[i]) * (u[i] - v[i]);
    }
    return Math.sqrt(res);
}

export function grid_fixture(x: number, s: number=C.GRID_SPACING): number {
    return Math.round(x/s)*s;
}


// ------------------------------------------------------------
// ------------------------------------------------------------
// helper text

// Browser UI: independent of the scene, camera, and command input queue.
export class KeystrokeOverlay {
    public readonly element = document.createElement('aside');
    private historyElement = document.createElement('div');
    private lastStroke: Keystroke | undefined;
    private lastCount = -1;
    private limit = C.KEYSTROKE_DISPLAY_LIMIT;

    constructor(limit = C.KEYSTROKE_DISPLAY_LIMIT) {
        this.element.className = 'keystroke-overlay';
        this.element.setAttribute('aria-label', 'Keystroke history');
        this.historyElement.className = 'keystroke-overlay__history';
        this.element.append(this.historyElement);
        this.setLimit(limit);
        this.update([]);
        document.body.appendChild(this.element);
    }

    public setLimit(limit: number) {
        if (!Number.isInteger(limit) || limit < 1) {
            throw new Error('Keystroke display limit must be a positive integer');
        }
        this.limit = limit;
        this.lastCount = -1;
    }

    private label(stroke: Keystroke): string {
        const key = stroke.key === ' ' ? 'Space' : stroke.key === '_' ? ' ': stroke.key;
        const modifiers = [
            stroke.ctrl && key !== 'Control' ? 'Ctrl' : '',
            stroke.alt && key !== 'Alt' ? 'Alt' : '',
            stroke.shift && key !== 'Shift' ? 'Shift' : '',
            stroke.meta && key !== 'Meta' ? 'Meta' : '',
        ].filter(Boolean);
        return [...modifiers, key].join(' + ');
    }

    public update(history: readonly Keystroke[]) {
        const latest = history.at(-1);
        // Avoid rebuilding DOM on every animation frame.
        if (latest === this.lastStroke && history.length === this.lastCount) return;
        this.lastStroke = latest;
        this.lastCount = history.length;
        const recent = history.slice(-this.limit);


        // let content = recent.reduce((c, stroke)=>c+=stroke.key==='_'?' ':' '+stroke.key, '');
        // this.historyElement.textContent = content;
        this.historyElement.textContent = recent.map(stroke => this.label(stroke)).join(' ');
        // Keep the newest strokes visible when the single line overflows.
        this.historyElement.scrollLeft = this.historyElement.scrollWidth;
    }

    public dispose() { this.element.remove(); }
}





// Browser UI: independent of the scene, camera, and command input queue.
export class LogOverlay {
    public readonly element = document.createElement('aside');
    private historyElement = document.createElement('div');
    private content: string = '';

    constructor() {
        this.element.className = 'log-overlay';
        this.element.setAttribute('aria-label', 'Log hud');
        this.historyElement.className = 'log-overlay__history';
        this.element.append(this.historyElement);
        // this.setLimit(limit);
        this.update('');
        document.body.appendChild(this.element);
    }

    public update(text: string) {
        this.content = text;
        this.historyElement.textContent = this.content;
        this.historyElement.scrollLeft = this.historyElement.scrollWidth;
    }

    public dispose() { this.element.remove(); }
}



