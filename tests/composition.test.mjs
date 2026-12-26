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

test('stack and sequence generation preserves loose playback and muted slots', async () => {
    const { arrange, cat, pure, silence, stack } = await import('@strudel/core');
    const original = project();
    original.setup = '';
    const [bass, lead] = original.graph.nodes;
    bass.notes[0].content = 'pure("bass")';
    lead.notes[0].content = 'pure("lead")';
    original.graph.nodes.push({ ...structuredClone(lead), id: 'drums', notes: [{ title: 'Drums', content: 'pure("drums")' }] });
    original.graph.containers.push({ id: 'rhythm', name: 'Rhythm', nodes: ['bass'], tightness: 2 });
    original.graph.sequenceEdges = [{ id: 'next', from: 'rhythm', to: 'lead' }];
    function play() {
        const { source } = buildComposition(original);
        const start = source.lastIndexOf('\nstack(');
        return new Function('setcps', 'arrange', 'cat', 'pure', 'silence', 'stack',
            source.slice(0, start) + '\nreturn ' + source.slice(start + 1))(() => {}, arrange, cat, pure, silence, stack);
    }
    const cycle = (pattern, i) => pattern.queryArc(i, i + 1).map(event => event.value).sort();
    assert.match(buildComposition(original).source, /cat\(stack\(/);
    assert.deepEqual(cycle(play(), 0), ['bass', 'drums']);
    assert.deepEqual(cycle(play(), 1), ['drums', 'lead']);
    lead.cycles = 2;
    lead.muted = true;
    const time = play();
    assert.match(buildComposition(original).source, /arrange\(\[1, stack\(.+\)\], \[2, silence\]\)/);
    assert.deepEqual([0, 1, 2, 3].map(i => cycle(time, i)), [['bass', 'drums'], ['drums'], ['drums'], ['bass', 'drums']]);
    original.graph.containers[0].muted = true;
    lead.muted = false;
    assert.deepEqual([0, 1, 2, 3].map(i => cycle(play(), i)), [['drums'], ['drums', 'lead'], ['drums', 'lead'], ['drums']]);
    assert.deepEqual(parseProject(serialize(original)), original);
});

test('older composition files with decorative containers still load', () => {
    const original = project();
    const previous = serialize(original);
    const [header, ...code] = previous.split('\n');
    const prefix = '// Superstrudel v1 ';
    const metadata = JSON.parse(header.slice(prefix.length));
    const container = { id: 'rhythm', name: 'Rhythm', nodes: ['bass', 'lead'], tightness: 2 };
    metadata.graph.containers.push(container);
    const imported = parseProject([prefix + JSON.stringify(metadata), ...code].join('\n'));
    assert.deepEqual(imported.graph.containers, [container]);
    assert.match(buildComposition(imported).source, /stack\(__ss_part_0\(\), __ss_part_1\(\)\)/);
});

test('sequence validation rejects loops, branches, stacked parts and invalid lengths', async () => {
    const { parseGraphJson } = await import('../src/graph-json.ts');
    const { graph } = project();
    graph.nodes.push({ ...structuredClone(graph.nodes[1]), id: 'third' });
    graph.sequenceEdges = [{ id: 'one', from: 'bass', to: 'lead' }];
    assert.deepEqual(parseGraphJson(graph), graph);
    graph.sequenceEdges.push({ id: 'two', from: 'lead', to: 'bass' });
    assert.throws(() => parseGraphJson(graph), /without a loop/);
    graph.sequenceEdges[1] = { id: 'two', from: 'bass', to: 'third' };
    assert.throws(() => parseGraphJson(graph), /one incoming and one outgoing/);
    graph.sequenceEdges.pop();
    graph.containers.push({ id: 'stack', name: 'Stack', nodes: ['bass'], tightness: 2 });
    assert.throws(() => parseGraphJson(graph), /loose parts or entire stacks/);
    graph.sequenceEdges[0].from = 'stack';
    graph.nodes[1].cycles = 0;
    assert.throws(() => parseGraphJson(graph), /lead.cycles/);
});

test('active steps follow their applied cycle lengths through silent slots and loops', async () => {
    const { activeSequenceSteps, arrangementSequences } = await import('../src/arrangement.ts');
    const original = project();
    const [bass, lead] = original.graph.nodes;
    lead.cycles = 2;
    lead.muted = true;
    original.graph.sequenceEdges = [{ id: 'arrow', from: bass.id, to: lead.id }];
    const applied = arrangementSequences(original.graph);

    // Draft edits must not change the running sequence's timing.
    lead.cycles = 5;
    for (const [cycle, id] of [[-.1, undefined], [0, bass.id], [.99, bass.id], [1, lead.id],
        [2.99, lead.id], [3, bass.id], [4, lead.id]]) {
        assert.deepEqual([...activeSequenceSteps(applied, cycle)], id ? [id] : []);
    }
    const parallel = [...applied, [{ id: 'a', cycles: 1 }, { id: 'b', cycles: 1 }]];
    assert.deepEqual([...activeSequenceSteps(parallel, 3)], [bass.id, 'b']);
});

test('visual objects and input code save with the composition without changing playable Strudel', async () => {
    const { linkWeight, visualLinkStyle } = await import('../src/visual-model.ts');
    const original = project();
    const source = buildComposition(original, true).source;
    original.graph.visualObjects = [{
        id: 'orbit', name: 'Orbit', shape: 'orbit', position: [10, 4, -2],
        size: 60, response: 1.4, pulse: .4, color: '#818aff',
    }];
    original.graph.visualObjects.push({ ...original.graph.visualObjects[0], id: 'form', name: 'Form', shape: 'form' });
    const style = visualLinkStyle(JSON.parse('{"color":"#3bbcab","intensity":2,"pulse":0.5}'));
    original.graph.visualLinks = [{ id: 'send', kind: 'part', source: 'bass', target: 'orbit', ...style }];
    assert.equal(buildComposition(original, true).source, source);
    assert.deepEqual(parseProject(serialize(original)), original);
    assert.equal(linkWeight(style, 0), 2);
    assert.equal(linkWeight(style, .5), 1);
    assert.throws(() => visualLinkStyle({ color: style.color, intensity: 30, pulse: 0 }), /Intensity/);
    original.graph.visualLinks[0].source = 'missing';
    assert.throws(() => parseProject(serialize(original)), /endpoints/);
});

test('spectrum reads power on a fixed decibel scale', async () => {
    const { spectrumHeight } = await import('../src/visual-model.ts');
    assert.equal(spectrumHeight(0), 0);
    assert.equal(spectrumHeight(10 ** -9), 0);
    assert.equal(spectrumHeight(10 ** -6), 1 / 3);
    assert.equal(spectrumHeight(10 ** -3), 2 / 3);
    assert.equal(spectrumHeight(1), 1);
    assert.equal(spectrumHeight(2), 1);
});

test('Form tracks levels on a fixed time window and expires old readings', async () => {
    const { FormHistory, formPointCount, formWindowMs } = await import('../src/visual-model.ts');
    const history = new FormHistory();
    const newest = formPointCount - 1;
    history.record(0, 0.001);
    history.record(20, 0);
    assert.ok(Math.abs(history.levelAt(20, newest) - 2 / 3) < 1e-6);
    assert.equal(history.levelAt(formWindowMs, newest), 0);
    assert.ok(history.levelAt(formWindowMs, 0) > 0);
    history.record(formWindowMs + 40, 1);
    assert.equal(history.levelAt(formWindowMs + 40, 0), 0);
    assert.equal(history.levelAt(formWindowMs + 40, newest), 1);
    assert.equal(history.levelAt(formWindowMs * 3, newest), 0);
});

test('piano roll directives select the card and dock without changing code offsets', () => {
    const code = 's("hh bd")._pianoroll()\n  .pianoroll()\n  .gain(.4)';
    const result = visualDirectives(code);
    assert.equal(result.inline, 'pianoroll');
    assert.deepEqual([...result.global], ['pianoroll']);
    assert.equal(result.source.length, code.length);
    assert.equal(result.source.indexOf('.gain'), code.indexOf('.gain'));
    assert.doesNotMatch(result.source, /pianoroll/);
});

test('event displays keep different drum sounds and parts on separate lanes', async () => {
    const { eventLanes } = await import('../src/event-lanes.ts');
    const parts = [{ id: 'drums', name: 'Drums' }, { id: 'bass', name: 'Bass' }, { id: 'keys', name: 'Keys' }];
    const events = [
        { id: 'drums', sound: 'hh' }, { id: 'drums', sound: 'bb' }, { id: 'drums', sound: 'hh' },
        { id: 'bass', note: 'C3' }, { id: 'keys', note: 48 }, { id: 'drums', sound: 'sd', time: 25 },
    ].map(event => ({ time: 10, duration: .1, ...event }));
    const punch = eventLanes(events, parts, 10, false);
    assert.deepEqual(punch.rows.map(row => row.label), ['bb', 'hh']);
    assert.equal(punch.hits[0].lane, punch.hits[2].lane);
    assert.notEqual(punch.hits[0].lane, punch.hits[1].lane);
    assert.equal(punch.hits[3].midi, 48);
    const piano = eventLanes(events, parts, 10, true);
    assert.deepEqual(piano.rows.map(row => [row.part, row.label]), [
        ['drums', 'bb'], ['drums', 'hh'], ['bass', 'C3'], ['keys', 'C3'],
    ]);
});

test('function nodes share scope with parts and round-trip even with an invalid draft', async () => {
    const { functionName, referencesFunction } = await import('../src/function-nodes.ts');
    const original = project();
    const [bass] = original.graph.nodes;
    const helper = {
        ...structuredClone(bass), id: 'fx', name: 'effect1', kind: 'function',
        notes: [{ title: 'ƒ effect1', content: 'const effect1 = x => x.room(0.5)' }],
    };
    bass.notes[0].content = 'effect1(note("c3"))';
    original.graph.nodes.push(helper);
    assert.equal(functionName(helper.notes[0].content), 'effect1');
    assert.equal(referencesFunction(bass.notes[0].content, 'effect1'), true);
    assert.equal(referencesFunction('s("effect1").effect1()', 'effect1'), false);
    const compiled = buildComposition(original);
    assert.equal(compiled.ranges.length, 2);
    assert.equal(compiled.functionRanges.length, 1);
    assert.ok(compiled.source.indexOf('const effect1') < compiled.source.indexOf('const __ss_part_0'));
    assert.deepEqual(parseProject(serialize(original)), original);
    helper.notes[0].content = 'const effect1 = (';
    assert.deepEqual(parseProject(serialize(original)), original);
});

test('function edges track direct instrument and function references as code changes', async () => {
    const { functionDependencies } = await import('../src/function-nodes.ts');
    const helper = { id: 'fx', kind: 'function', notes: [{ content: 'const effect1 = x => x' }] };
    const caller = { id: 'part', notes: [{ content: 'effect1(effect1(input))' }] };
    const anotherHelper = { id: 'nested', kind: 'function', notes: [{ content: 'const nested = x => nested(effect1(x))' }] };
    const decoy = { id: 'decoy', notes: [{ content: '(effect1 => effect1(input))(other).effect1("effect1") /* effect1 */' }] };
    const nodes = [caller, decoy, helper, anotherHelper];
    assert.deepEqual(functionDependencies(nodes), [{ from: 'fx', to: 'part' }, { from: 'fx', to: 'nested' }]);

    anotherHelper.notes[0].content = 'const nested = effect1 => effect1(input)';
    assert.deepEqual(functionDependencies(nodes), [{ from: 'fx', to: 'part' }]);

    helper.notes[0].content = 'const renamed = x => x';
    assert.deepEqual(functionDependencies(nodes), []);
    caller.notes[0].content = 'input.fmap(renamed)';
    assert.deepEqual(functionDependencies(nodes), [{ from: 'fx', to: 'part' }]);
    assert.deepEqual(functionDependencies(nodes.filter(node => node !== helper)), []);
    caller.notes[0].content = 'input.fmap(renamed';
    assert.deepEqual(functionDependencies(nodes), []);
});

test('function rename updates shared references and preserves local bindings and property names', async () => {
    const { renameFunctionReferences } = await import('../src/function-nodes.ts');
    const code = 'const layer = x => effect1(x).stack(((effect1) => effect1(x))(other), ({effect1}).effect1(x)) // effect1';
    const renamed = renameFunctionReferences(code, 'effect1', 'bright', 'function');
    assert.equal(renamed, 'const layer = x => bright(x).stack(((effect1) => effect1(x))(other), ({effect1: bright}).effect1(x)) // effect1');
    assert.equal(renameFunctionReferences('effect1(s("effect1"))', 'effect1', 'bright', 'part'), 'bright(s("effect1"))');
    assert.equal(renameFunctionReferences('const bright = x => effect1(x)', 'effect1', 'bright', 'function', true),
        'const bright = x => bright(x)');
    assert.throws(() => renameFunctionReferences('(bright => effect1(s("hh")))(other)', 'effect1', 'bright', 'part'), /scope/);
    assert.throws(() => renameFunctionReferences('effect1(', 'effect1', 'bright', 'part'), /Fix this code/);
});
