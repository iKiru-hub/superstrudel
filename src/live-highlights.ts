import { StateEffect, StateField } from '@codemirror/state';
import { EditorView } from 'codemirror';
import { Decoration } from '@codemirror/view';
import type { DecorationSet } from '@codemirror/view';

export type TextRange = { from: number; to: number };
export const showLiveRanges = StateEffect.define<TextRange[]>();
const mark = Decoration.mark({ class: 'cm-live-note' });

export const liveHighlights = StateField.define<DecorationSet>({
    create: () => Decoration.none,
    update(previous, transaction) {
        for (const effect of transaction.effects) {
            if (effect.is(showLiveRanges)) {
                return Decoration.set(effect.value.map(({ from, to }) => mark.range(from, to)), true);
            }
        }
        return transaction.docChanged ? Decoration.none : previous;
    },
    provide: field => EditorView.decorations.from(field),
});
