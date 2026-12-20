import { registerHooks } from 'node:module';
import assert from 'node:assert/strict';
import { test } from 'node:test';

registerHooks({
    resolve(specifier, context, next) {
        if (context.parentURL?.includes('/src/') && specifier.startsWith('./') && specifier.endsWith('.js')) {
            return next(specifier.replace(/\.js$/, '.ts'), context);
        }
        return next(specifier, context);
    },
});
const { buildComposition, parseProject, serialize } = await import('../src/composition.ts');

function project() {
    const part = (id, name, content, position) => ({
        id, name, position,
        notes: [{ title: name, content }], faces: [], media: [],
        display: { look: 'note', showName: true, activeNote: 0, noteOrder: [0], color: '#52624b', visible: true },
    });
    const pose = { position: [10, 5, 80], target: [10, 5, 0], zoom: 1.3 };
    return {
        bpm: 115, setup: 'const octave = 3;\n// 🎹\u2028',
        camera: { view: '2d', plane: 'xy', offset: 0, flat: pose, spatial: pose },
        graph: { format: 'threets', version: 1, nodes: [
            part('bass', 'Bass 🌿', 'note(`c${octave}`)\n// Superstrudel v1 marker-like text', [0, 3, 0]),
            part('lead', 'Lead', 'note("a4 b4")\n.s("sine")', [20, 2, 0]),
        ], edges: [], containers: [], selected: [] },
    };
}

test('one composition file round trips multiline Strudel source and spatial metadata', () => {
    const original = project();
    const source = serialize(original);
    const restored = parseProject(source);
    assert.deepEqual(restored, original);
    assert.equal(serialize(restored), source);
    assert.equal(source.match(/note\(`c\$\{octave\}`\)/g).length, 1);
    assert.throws(() => parseProject(source.replace('stack(', 'silence; stack(')), /source ranges/);
});

test('card display modes persist without changing the generated program', () => {
    const original = project();
    const expectedSource = buildComposition(original).source;
    original.graph.nodes[0].partDisplay = 'waveform';
    original.graph.nodes[1].partDisplay = 'spectrum';
    assert.deepEqual(parseProject(serialize(original)), original);
    assert.equal(buildComposition(original).source, expectedSource);
    original.graph.nodes[0].partDisplay = 'invalid';
    assert.throws(() => parseProject(serialize(original)), /partDisplay/);
});

test('mute and solo preserve disabled drafts while excluding them from evaluation', () => {
    const original = project();
    const [bass, lead] = original.graph.nodes;
    bass.notes[0].content = 'note(';
    lead.solo = true;
    assert.equal(buildComposition(original).source.includes('note(\n'), false);
    assert.deepEqual(parseProject(serialize(original)), original);
    lead.muted = true;
    assert.equal(buildComposition(original).source.trimEnd().endsWith('\nsilence'), true);
});

const { visualDirectives } = await import('../src/visual-directives.ts');

test('visual calls route independently without moving Strudel source offsets', () => {
    const code = 'note("c2 c4 c6")\n  ._spectrum()\n  .waveform()\n  .punchcard() // ._waveform()\n  .s("triangle")';
    const result = visualDirectives(code);
    assert.equal(result.inline, 'spectrum');
    assert.deepEqual([...result.global], ['waveform', 'punchcard']);
    assert.equal(result.source.length, code.length);
    assert.equal(result.source.indexOf('"triangle"'), code.indexOf('"triangle"'));
    assert.equal(result.source.split('\n').length, code.split('\n').length);
    assert.doesNotMatch(result.source, /\._spectrum\(\)|\.punchcard\(\)/);
    assert.match(result.source, /\/\/ \._waveform\(\)/);
});

test('visual scanning preserves quoted text and leaves unfinished code for Strudel to diagnose', () => {
    const source = 's("._spectrum()")';
    assert.equal(visualDirectives(source).source, source);
    assert.equal(visualDirectives(source).inline, undefined);
    const draft = 'note("c4")._spectrum(';
    assert.equal(visualDirectives(draft).source, draft);
});
