import { registerHooks, stripTypeScriptTypes } from 'node:module';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';

// Run the existing .js-specifier TypeScript sources without emitting build files.
registerHooks({
    resolve(specifier, context, next) {
        if (context.parentURL?.includes('/src/') && specifier.startsWith('./') && specifier.endsWith('.js')) {
            return { url: new URL(specifier.replace(/\.js$/, '.ts'), context.parentURL).href, shortCircuit: true };
        }
        return next(specifier, context);
    },
    load(url, context, next) {
        if (url.endsWith('.ts')) return {
            format: 'module', shortCircuit: true,
            source: stripTypeScriptTypes(readFileSync(new URL(url), 'utf8')),
        };
        return next(url, context);
    },
});
// Canvas text layout is enough here; these tests exercise data, not raster output.
const context = new Proxy({ measureText: text => ({ width: text.length * 24 }) }, {
    get: (target, key) => target[key] ?? (() => {}),
});
globalThis.document = { createElement: () => ({ width: 1, height: 1, getContext: () => context }) };
const { Graph } = await import('../src/graphing.ts');
const { NodeMedia } = await import('../src/media.ts');
const { Scene } = await import('three');

test('round trip restores content, stable ids, display, selection, edges and scene', () => {
    const scene = new Scene();
    const graph = new Graph(scene);
    scene.add(graph.addNode([1, 2, 3], 'Unicode 🌍'));
    scene.add(graph.addNode([4, 5, 6], 'Other'));
    const node = graph.nodes[0];
    node.addNote('Line one\n"quoted" \\ text', 'Title');
    node.addNote('Second', '');
    node.addFace('Face content', ['a'], 'face');
    node.faces[0].methods = ['m'];
    node.media.push(new NodeMedia(node.location, 0));
    node.media[0].head = 'media';
    node.stateQueue.media.push(0);
    node.changeColor('#123456');
    node.toggleNodeName(true);
    const [body, old] = graph.setNodeLook(0, 'note');
    scene.remove(old); scene.add(body);
    scene.add(graph.addEdge({ index: 1, arrow: 'arrow' }, { index: 0, arrow: 'arrow' }));
    graph.edges[0].changeColor('#abcdef');
    graph.edges[0].toggle(false);
    graph.selectNode(0);
    const text = graph.toJson();
    const oldBody = node.activeBody;
    graph.load(text);
    assert.equal(graph.toJson(), text);
    assert.equal(oldBody.parent, null);
    assert.equal(scene.children.length, 3);
    assert.deepEqual(graph.nodes.map(n => n.edgerefs), [[0], [0]]);
    assert.deepEqual(graph.nodes[0].location, [1, 2, 3]);
    graph.setNodeLook(0, 'note');
    assert.equal(graph.nodes[0].activeNote.content, 'Second');
    graph.deselectAll();
    assert.equal(graph.nodes[0].body.material.color.getHexString(), '123456');
});

test('invalid documents leave the existing graph and scene untouched', () => {
    const scene = new Scene();
    const graph = new Graph(scene);
    scene.add(graph.addNode([0, 0, 0]));
    const text = graph.toJson();
    const body = graph.nodes[0].body;
    const invalid = [null, '{', { ...JSON.parse(text), version: 2 }];
    for (const mutate of [
        d => d.nodes.push(d.nodes[0]),
        d => d.nodes[0].position[0] = Infinity,
        d => d.nodes[0].display.noteOrder = [0],
        d => d.selected = ['missing'],
        d => d.edges.push({ id: 'e', head: { node: 'missing', arrow: 'arrow' }, tail: { node: d.nodes[0].id, arrow: 'none' }, visible: true, color: '#ffffff' }),
    ]) {
        const data = JSON.parse(text); mutate(data); invalid.push(data);
    }
    for (const data of invalid) {
        assert.throws(() => graph.load(data));
        assert.equal(graph.toJson(), text);
        assert.equal(graph.nodes[0].body, body);
        assert.equal(body.parent, scene);
    }
});

test('empty graphs and parsed objects are supported', () => {
    const graph = new Graph();
    const text = graph.toJson();
    graph.load(JSON.parse(text));
    assert.equal(graph.toJson(), text);
});

test('dn deletes the displayed note, keeps cycle order and restores the base after the last note', () => {
    const scene = new Scene();
    const graph = new Graph(scene);
    scene.add(graph.addNode([0, 0, 0]));
    const node = graph.nodes[0];
    for (const content of ['first', 'second', 'third']) node.addNote(content);
    assert.equal(graph.deleteNote([0, 0, 0]), undefined);
    const [body, old] = graph.setNodeLook(0, 'note');
    scene.remove(old); scene.add(body);
    assert.equal(node.activeNote.content, 'first');
    let disposed = false;
    body.geometry.addEventListener('dispose', () => { disposed = true; });
    assert.equal(graph.deleteNote([0, 0, 0]), body);
    assert.equal(disposed, true);
    assert.equal(body.parent, null);
    assert.deepEqual(node.notes.map(n => n.content), ['second', 'third']);
    assert.equal(node.activeNote.content, 'second');
    assert.equal(node.activeBody.parent, scene);
    assert.deepEqual(node.stateQueue.notes, [1, 0]);
    assert.deepEqual(node.notes.map(n => n.index), [0, 1]);
    // Delete a nonzero active index, then the last remaining note.
    const [next, previous] = graph.setNodeLook(0, 'note');
    scene.remove(previous); scene.add(next);
    graph.deleteNote([0, 0, 0]);
    assert.equal(node.activeNote.content, 'second');
    graph.deleteNote([0, 0, 0]);
    assert.equal(node.look, 'base');
    assert.equal(node.stateQueue.index, 0);
    assert.deepEqual(node.stateQueue.notes, []);
    assert.deepEqual(scene.children, [node.body]);
    assert.equal(graph.deleteNote([0, 0, 0]), undefined);
    node.addNote('new');
    graph.setNodeLook(0, 'note');
    assert.equal(node.activeNote.content, 'new');
    assert.doesNotThrow(() => graph.load(graph.toJson()));
});

test('dd removes exactly one node and its edges, remaps indices, and preserves stable ids', () => {
    const scene = new Scene();
    const graph = new Graph(scene);
    for (let i = 0; i < 4; i++) scene.add(graph.addNode([i * 10, 0, 0], `node${i}`));
    const ids = graph.nodes.map(n => n.id);
    for (const [tail, head] of [[0, 1], [1, 2], [2, 3], [0, 3]]) {
        scene.add(graph.addEdge({ index: head, arrow: 'arrow' }, { index: tail, arrow: 'none' }));
    }
    const removedEdges = graph.edges.slice(0, 2);
    const node = graph.nodes[1];
    node.addNote('visible');
    const [body, old] = graph.setNodeLook(1, 'note');
    scene.remove(old); scene.add(body);
    assert.equal(graph.deleteNode([10, 0, 0]), undefined); // Selection required.
    graph.selectNode(1); graph.selectNode(3); graph.hover([30, 0, 0]);
    assert.equal(graph.deleteNode([10, 0, 0]), body);
    assert.equal(body.parent, null);
    assert.ok(removedEdges.every(e => e.body.parent === null));
    assert.deepEqual(graph.nodes.map(n => n.id), [ids[0], ids[2], ids[3]]);
    assert.deepEqual(graph.nodes.map(n => n.index), [0, 1, 2]);
    assert.deepEqual(graph.state.selected, [2]);
    assert.deepEqual(graph.edges.map(e => [e.index, e.tail.index, e.head.index]), [[0, 1, 2], [1, 0, 2]]);
    assert.deepEqual(graph.nodes.map(n => n.edgerefs), [[1], [0], [0, 1]]);
    graph.deselectAll();
    assert.equal(graph.nodes[2].state, 'hovered');
    assert.doesNotThrow(() => graph.updateEdges());
    assert.doesNotThrow(() => graph.load(graph.toJson()));
    // First and last deletion followed by creating new nodes/edges remain valid.
    graph.selectNode(0); graph.deleteNode([0, 0, 0]);
    graph.selectNode(1); graph.deleteNode([30, 0, 0]);
    graph.addNode([50, 0, 0]);
    graph.addEdge({ index: 1, arrow: 'none' }, { index: 0, arrow: 'none' });
    assert.doesNotThrow(() => graph.load(graph.toJson()));
});

test('dd and dn are decoded as deletion commands in visual mode', async () => {
    const { UxController } = await import('../src/uxlib.ts');
    for (const [keys, expected] of [['dd', 'delete-node'], ['dn', 'delete-note'], ['cc', 'cycle-base'], ['af', 'add-face'], ['df', 'delete-face'], ['cf', 'cycle-face'], ['i', 'edit'], ['ce', 'cycle-edge'], ['de', 'delete-edge']]) {
        for (const uxstate of ['node-visual', 'graph-visual']) {
            const history = [];
            let pending = [];
            const controller = Object.assign(Object.create(UxController.prototype), {
                mousePosition: null, mouse: { isPressed: false }, view: '2d', uxstate,
                keyboard: {
                    fetch: () => { const strokes = pending; pending = []; return strokes; },
                    getHistory: () => history,
                    addMarker: () => history.push({ key: '_' }),
                },
            });
            let command;
            for (const key of keys) {
                const stroke = { key, ctrl: false, alt: false, meta: false };
                history.push(stroke); pending.push(stroke);
                command = controller.codify();
            }
            assert.deepEqual(command, { on: true, arg1: 'visual', arg2: expected });
            assert.equal(controller.codify().on, false); // No replay on the next frame.
        }
    }
});

test('default cycling alternates point/name on the same body and survives notes and reloads', () => {
    const scene = new Scene();
    const graph = new Graph(scene);
    scene.add(graph.addNode([0, 0, 0], 'Name'));
    const node = graph.nodes[0];
    const apply = look => {
        const [next, previous] = graph.setNodeLook(0, look);
        if (previous && previous !== next) scene.remove(previous);
        if (next) scene.add(next);
    };
    assert.equal(node.look, 'name');
    assert.deepEqual(node.stateQueue.defaults, [0, 1]);
    for (const expected of ['base', 'name', 'base', 'name']) {
        apply('base');
        assert.equal(node.look, expected);
        assert.equal(node.stateQueue.look, expected);
        assert.equal(node.stateQueue.index, expected === 'name' ? 1 : 0);
        assert.equal(node.isNameVisible, expected === 'name');
        assert.equal(node.body.material.visible, expected === 'base');
        assert.deepEqual(scene.children, [node.body]);
    }
    node.addNote('Note');
    apply('note');
    const noteBody = node.activeBody;
    node.toggleNodeName(false); // The global name toggle must not leave note mode.
    assert.equal(node.look, 'note');
    assert.equal(node.activeBody, noteBody);
    apply('base');
    assert.equal(node.look, 'name');
    assert.equal(noteBody.parent, null);
    assert.deepEqual(scene.children, [node.body]);
    apply('base');
    assert.equal(node.look, 'base');
    const json = graph.toJson();
    graph.load(json);
    assert.equal(graph.toJson(), json);
    apply('base');
    assert.equal(graph.nodes[0].look, 'name');
    apply('note');
    const noteJson = graph.toJson();
    graph.load(noteJson);
    assert.equal(graph.toJson(), noteJson);
    apply('base');
    assert.equal(graph.nodes[0].look, 'base');
});

test('legacy name files load and malformed default queues are rejected', () => {
    const graph = new Graph();
    graph.addNode([0, 0, 0]);
    const legacy = JSON.parse(graph.toJson());
    legacy.nodes[0].display.look = 'base';
    delete legacy.nodes[0].display.defaultOrder;
    graph.load(legacy);
    assert.equal(graph.nodes[0].look, 'name');
    assert.deepEqual(graph.nodes[0].stateQueue.defaults, [0, 1]);
    const before = graph.toJson();
    const bad = JSON.parse(before);
    bad.nodes[0].display.defaultOrder = [0, 0];
    assert.throws(() => graph.load(bad));
    assert.equal(graph.toJson(), before);
});

test('containers follow member bounds, project onto each work plane, and survive deletion/reload', () => {
    const scene = new Scene();
    const graph = new Graph(scene);
    graph.addNode([0, 0, 0]); graph.addNode([10, 20, 30], 'Second'); graph.addNode([100, 100, 100], 'Third');
    graph.nodes.forEach(node => node.toggleNodeName(false));
    const body = graph.addContainer([0, 1, 1], 'Group', 2);
    const container = graph.containers[0];
    assert.equal(body.parent, scene);
    assert.deepEqual(container.nodeIndices, [0, 1]);
    assert.deepEqual(container.bounds.min.toArray(), [-3, -3, -3]);
    assert.deepEqual(container.bounds.max.toArray(), [13, 23, 33]);
    assert.deepEqual(container.location, [5, 10, 15]);
    assert.deepEqual(body.scale.toArray(), [16, 26, 36]);
    graph.nodes[1].body.position.set(20, 30, 40);
    for (const [plane, axis] of [['xy', 'z'], ['xz', 'y'], ['yz', 'x']]) {
        graph.updateContainers('2d', plane);
        const lines = body.children[0].geometry;
        lines.computeBoundingBox();
        assert.ok(Math.abs(lines.boundingBox.max[axis]) < 1e-6);
        assert.ok(Math.abs(lines.boundingBox.min[axis]) < 1e-6);
    }
    assert.deepEqual(container.bounds.max.toArray(), [23, 33, 43]);
    graph.updateContainers();
    const text = graph.toJson();
    const id = container.id;
    graph.load(text);
    assert.equal(body.parent, null);
    assert.equal(graph.toJson(), text);
    assert.equal(graph.containers[0].id, id);
    assert.equal(graph.containers[0].body.parent, scene);
    graph.selectNode(0); graph.deleteNode([0, 0, 0]);
    assert.deepEqual(graph.containers[0].nodeIndices, [0]);
    assert.deepEqual(graph.containers[0].location, [20, 30, 40]);
    graph.selectNode(0); graph.deleteNode([20, 30, 40]);
    assert.deepEqual(graph.containers[0].nodeIndices, []);
    assert.equal(graph.containers[0].body.visible, false);
    assert.doesNotThrow(() => graph.load(graph.toJson()));
});

test('invalid container input is rejected without changing the graph', () => {
    const graph = new Graph();
    graph.addNode([0, 0, 0]);
    for (const members of [[-1], [1], [0.5]]) assert.throws(() => graph.addContainer(members));
    assert.throws(() => graph.addContainer([0], 'Bad', -1));
    assert.equal(graph.containers.length, 0);
    graph.addContainer([0], 'One', 0);
    const text = graph.toJson();
    for (const mutate of [c => c.nodes = ['missing'], c => c.tightness = -1]) {
        const data = JSON.parse(text); mutate(data.containers[0]);
        assert.throws(() => graph.load(data));
        assert.equal(graph.toJson(), text);
    }
    const legacy = JSON.parse(text); delete legacy.containers;
    graph.load(legacy);
    assert.equal(graph.containers.length, 0);
});

test('position queries return typed node hits including index zero', () => {
    const graph = new Graph();
    graph.addNode([0, 0, 0]);
    graph.addNode([10, 0, 0], 'Second');
    assert.deepEqual(graph.checkPosition([0, 0, 0]), { kind: 'node', index: 0 });
    assert.deepEqual(graph.checkPosition([10, 0, 0]), { kind: 'node', index: 1 });
    assert.equal(graph.checkPosition(null), undefined);
    assert.equal(graph.checkPosition([100, 0, 0]), undefined);
    graph.addNote([0, 0, 0], 'First note');
    assert.equal(graph.nodes[0].notes[0].content, 'First note');
    assert.equal(graph.hover([0, 0, 0], true), 0);
    assert.deepEqual(graph.state.selected, [0]);
});

test('node-only query consumers ignore container hits', () => {
    const graph = new Graph();
    graph.addNode([0, 0, 0]);
    const node = graph.nodes[0];
    node.addNote('Keep');
    graph.setNodeLook(0, 'note');
    graph.selectNode(0);
    graph.hover([0, 0, 0]);
    // Future container hit handling must not confuse container 0 with node 0.
    graph.checkPosition = () => ({ kind: 'container', index: 0 });
    assert.equal(graph.deleteNode([0, 0, 0]), undefined);
    assert.equal(graph.deleteNote([0, 0, 0]), undefined);
    graph.addNote([0, 0, 0], 'Ignored');
    assert.doesNotThrow(() => graph.addFace([0, 0, 0]));
    graph.deselectAll();
    assert.equal(graph.hover([0, 0, 0], true), undefined);
    assert.equal(node.state, 'base');
    assert.deepEqual(graph.state.selected, []);
    assert.equal(graph.nodes.length, 1);
    assert.deepEqual(node.notes.map(n => n.content), ['Keep']);
});

test('container implements shared look/state capabilities and persists its look', () => {
    const graph = new Graph();
    graph.addNode([0, 0, 0]);
    graph.addContainer([0], 'Group', 0);
    const container = graph.containers[0];
    const body = container.body;
    assert.equal(container.state, 'base');
    assert.deepEqual(container.setLook('base'), [body, body]);
    assert.equal(container.look, 'name');
    assert.equal(container.stateQueue.index, 1);
    assert.deepEqual(container.stateQueue.defaults, [0, 1]);
    const label = body.children.find(child => child.isSprite);
    assert.ok(label?.visible);
    assert.ok(label.scale.toArray().every(Number.isFinite));
    for (const state of ['hovered', 'selected', 'base']) {
        container.pushState(state);
        assert.equal(container.state, state);
        assert.equal(label.material.color.getHexString(), body.children[0].material.color.getHexString());
    }
    container.name = 'Renamed';
    graph.updateContainers();
    assert.equal(body.children.filter(child => child.isSprite).length, 1);
    const json = graph.toJson();
    graph.load(json);
    assert.equal(graph.toJson(), json);
    const restored = graph.containers[0];
    restored.setLook('base');
    assert.equal(restored.look, 'base');
    assert.equal(restored.stateQueue.index, 0);
    assert.equal(restored.body.children.find(child => child.isSprite).visible, true);
    assert.equal(restored.body.children[0].visible, true);
});

test('container widget submission uses captured members; cancel preserves selection and restores controls', async () => {
    const { Environment } = await import('../src/lib.ts');
    const graph = new Graph(new Scene());
    graph.addNode([0, 0, 0]); graph.addNode([10, 0, 0], 'Second');
    graph.selectNode(0); graph.selectNode(1);
    let submit, close;
    let focused = 0;
    const widget = {
        isOpen: false,
        open(_name, onSubmit, onClose) { this.isOpen = true; submit = onSubmit; close = onClose; },
    };
    const environment = Object.assign(Object.create(Environment.prototype), {
        graph, scene: graph.scene, view: '2d',
        controls2d: { enabled: true }, controls3d: { enabled: false },
        renderer: { domElement: { focus() { focused++; } } },
        ux: { mousePosition: null, keyboard: { fetch() {} }, setUxState() {} },
        AddNodeWidget: { isOpen: false }, AddNoteWidget: { isOpen: false }, AddContainerWidget: widget, AddFaceWidget: { isOpen: false }, AddMediaWidget: { isOpen: false },
    });
    environment.addContainer(); // Needs selection, not a cursor position.
    assert.equal(widget.isOpen, true);
    assert.equal(environment.isWidgetOpen, true);
    assert.equal(environment.controls2d.enabled, false);
    assert.deepEqual(graph.state.selected, [0, 1]);
    // The widget closes before invoking its submission callback.
    widget.isOpen = false; close();
    assert.equal(graph.containers.length, 0);
    assert.deepEqual(graph.state.selected, [0, 1]);
    assert.equal(environment.controls2d.enabled, true);
    assert.equal(focused, 1);
    environment.addContainer();
    graph.deselectAll(); // Submission still uses the captured members.
    widget.isOpen = false; close(); submit('Group');
    assert.equal(graph.containers.length, 1);
    assert.deepEqual(graph.containers[0].nodeIndices, [0, 1]);
    assert.equal(graph.containers[0].name, 'Group');
    assert.equal(graph.containers[0].body.visible, true);
    assert.equal(graph.containers[0].body.parent, graph.scene);
    assert.deepEqual(graph.state.selected, []);
    graph.selectNode(0); graph.selectNode(1);
    environment.AddNoteWidget.isOpen = true;
    environment.addContainer();
    assert.equal(widget.isOpen, false); // No overlapping modals.
});

test('addNode rejects occupied positions without mutating the graph', () => {
    const graph = new Graph();
    const first = graph.addNode([0, 0, 0]);
    assert.ok(first);
    const before = graph.toJson();
    assert.equal(graph.addNode([0, 0, 0], 'Different'), undefined);
    assert.equal(graph.addNode([0.05, 0, 0], 'Nearby'), undefined);
    assert.equal(graph.toJson(), before);
    const second = graph.addNode([10, 0, 0], 'Second');
    assert.ok(second);
    assert.equal(graph.nodes[1].index, 1);
    assert.equal(graph.nodes[0].body, first);
    assert.doesNotThrow(() => graph.load(graph.toJson()));
});

test('loading older files with duplicate names/positions restores every node', () => {
    const graph = new Graph();
    graph.addNode([0, 0, 0], 'First');
    graph.addNode([10, 0, 0], 'Second');
    const saved = JSON.parse(graph.toJson());
    saved.nodes[1].name = saved.nodes[0].name;
    saved.nodes[1].position = [...saved.nodes[0].position];
    graph.load(saved);
    assert.equal(graph.nodes.length, 2);
    assert.deepEqual(graph.nodes.map(n => n.id), saved.nodes.map(n => n.id));
    assert.deepEqual(JSON.parse(graph.toJson()), saved);
});

test('node widget does not add an undefined body when graph rejects a duplicate', async () => {
    const { Environment } = await import('../src/lib.ts');
    const graph = new Graph();
    graph.addNode([0, 0, 0], 'Existing');
    let submit;
    const added = [];
    const environment = Object.assign(Object.create(Environment.prototype), {
        graph, scene: { add(body) { assert.ok(body); added.push(body); } },
        controls2d: {}, controls3d: {},
        ux: { mousePosition: [0, 0, 0], keyboard: { fetch() {} } },
        AddNodeWidget: { isOpen: false, open(_name, callback) { submit = callback; } },
        AddNoteWidget: { isOpen: false }, AddContainerWidget: { isOpen: false }, AddFaceWidget: { isOpen: false }, AddMediaWidget: { isOpen: false },
    });
    environment.addSimpleNode();
    submit('Existing');
    assert.equal(added.length, 0);
    assert.equal(graph.nodes.length, 1);
    environment.ux.mousePosition = [10, 0, 0];
    environment.addSimpleNode();
    submit('New');
    assert.equal(added.length, 1);
    assert.equal(graph.nodes.length, 2);
});

test('faces render, cycle, delete the displayed face and preserve state through reload', () => {
    const scene = new Scene();
    const graph = new Graph(scene);
    scene.add(graph.addNode([0, 0, 0], 'Person'));
    const node = graph.nodes[0];
    graph.addFace([0, 0, 0], 'A person', ['name: Ada', 'role: engineer']);
    node.addFace('Second face', ['a very long attribute '.repeat(100)]);
    const apply = look => {
        const [next, previous] = graph.setNodeLook(0, look);
        if (previous && previous !== next) scene.remove(previous);
        if (next) scene.add(next);
    };
    apply('face');
    assert.equal(node.activeFace.head, 'Person');
    assert.equal(node.activeFace.content, 'A person');
    assert.deepEqual(node.activeFace.attributes, ['name: Ada', 'role: engineer']);
    assert.equal(node.activeCard, node.activeFace);
    assert.equal(node.activeBody.parent, scene);
    node.pushState('selected'); node.setOpacity(0.4);
    assert.equal(node.activeFace.body.material.color.getHexString(), node.body.material.color.getHexString());
    assert.equal(node.activeFace.sprite.material.opacity, 0.4);
    apply('face');
    assert.equal(node.activeFace.content, 'Second face');
    assert.ok(node.activeFace.isScrollable);
    node.activeFace.scrollBy(100);
    const text = graph.toJson();
    graph.load(text);
    assert.equal(graph.toJson(), text);
    const restored = graph.nodes[0];
    assert.equal(restored.look, 'face');
    assert.equal(restored.activeFace.content, 'Second face');
    const removed = restored.activeBody;
    let disposed = false;
    removed.geometry.addEventListener('dispose', () => { disposed = true; });
    graph.deleteFace([0, 0, 0]);
    assert.ok(disposed);
    assert.equal(removed.parent, null);
    assert.equal(restored.activeFace.content, 'A person');
    assert.deepEqual(restored.stateQueue.faces, [0]);
    graph.deleteFace([0, 0, 0]);
    assert.equal(restored.look, 'base');
    assert.deepEqual(restored.faces, []);
    assert.deepEqual(restored.stateQueue.faces, []);
    assert.equal(restored.body.parent, scene);
    assert.equal(graph.deleteFace([0, 0, 0]), undefined);
    assert.doesNotThrow(() => graph.load(graph.toJson()));
});

test('face widget targets the captured selected node and displays the new face', async () => {
    const { Environment } = await import('../src/lib.ts');
    const graph = new Graph(new Scene());
    graph.addNode([0, 0, 0], 'Target'); graph.addNode([10, 0, 0], 'Other');
    graph.nodes[0].addFace('Old', []);
    graph.selectNode(0);
    let submit, close;
    const faceWidget = { isOpen: false, open(_value, callback, onClose) {
        this.isOpen = true; submit = callback; close = onClose;
    } };
    const environment = Object.assign(Object.create(Environment.prototype), {
        graph, scene: graph.scene, view: '2d',
        controls2d: { enabled: true }, controls3d: { enabled: false },
        renderer: { domElement: { focus() {} } },
        ux: { keyboard: { fetch() {} }, setUxState() {} },
        AddNodeWidget: { isOpen: false }, AddNoteWidget: { isOpen: false },
        AddContainerWidget: { isOpen: false }, AddFaceWidget: faceWidget, AddMediaWidget: { isOpen: false },
    });
    environment.addFace();
    assert.ok(environment.isWidgetOpen);
    assert.equal(environment.controls2d.enabled, false);
    graph.deselectAll(); graph.selectNode(1);
    faceWidget.isOpen = false; close(); submit({ content: 'New', attributes: ['x: 1'] });
    assert.equal(graph.nodes[0].activeFace.content, 'New');
    assert.equal(graph.nodes[1].faces.length, 0);
    assert.equal(environment.controls2d.enabled, true);
    assert.deepEqual(graph.state.selected, []);
});

test('face JSON validates the active face and queue and accepts older data', () => {
    const graph = new Graph();
    graph.addNode([0, 0, 0]); graph.nodes[0].addFace('content', ['a']);
    graph.setNodeLook(0, 'face');
    const text = graph.toJson();
    for (const mutate of [d => d.activeFace = 99, d => d.faceOrder = [1]]) {
        const data = JSON.parse(text); mutate(data.nodes[0].display);
        assert.throws(() => graph.load(data)); assert.equal(graph.toJson(), text);
    }
    const old = JSON.parse(text);
    old.nodes[0].display.look = 'base'; old.nodes[0].display.activeFace = -1;
    delete old.nodes[0].display.faceOrder;
    delete old.nodes[0].faces[0].content;
    graph.load(old);
    assert.equal(graph.nodes[0].faces[0].content, '');
    graph.setNodeLook(0, 'face');
    assert.equal(graph.nodes[0].activeFace.attributes[0], 'a');
});

test('face widget follows visual/edit navigation, stages saves, quits and cancels without buttons', async () => {
    const { AddFaceWidget } = await import('../src/widgets.ts');
    const original = globalThis.document;
    class Element extends EventTarget {
        constructor(tag) { super(); this.tag = tag; this.children = []; this.style = {}; this.value = ''; this.open = false; }
        append(...items) { items.forEach(item => { this.children.push(item); item.parent = this; }); }
        replaceChildren() { this.children = []; }
        setAttribute() {}
        setCustomValidity(value) { this.error = value; }
        showModal() { this.open = true; }
        close() { this.open = false; }
        focus() {} select() {}
        remove() { if (this.parent) this.parent.children = this.parent.children.filter(item => item !== this); }
        reportValidity() { return walk(this).every(item => !item.error && (!item.required || item.value)); }
        requestSubmit() { this.dispatchEvent(new Event('submit', { cancelable: true })); }
    }
    const walk = element => [element, ...element.children.flatMap(walk)];
    globalThis.document = { createElement: tag => new Element(tag), body: new Element('body') };
    try {
        const widget = new AddFaceWidget();
        let result; let closes = 0;
        const open = () => widget.open('', data => { result = data; }, () => { closes++; });
        const key = (value, overrides = {}) => {
            const event = new Event('keydown', { cancelable: true });
            Object.assign(event, { key: value, repeat: false, ...overrides });
            widget.element.dispatchEvent(event);
            return event;
        };
        open();
        const form = widget.element.children[0];
        const content = walk(form).find(item => item.tag === 'textarea');
        const cells = () => walk(form).filter(item => item.name === 'attribute');
        assert.equal(walk(form).some(item => item.tag === 'button'), false);
        assert.equal(content.value, ''); assert.ok(content.readOnly);
        assert.ok(walk(form).every(item => !item.placeholder));
        key('w'); // Invalid content enters content editing, without saving.
        assert.equal(content.readOnly, false); assert.equal(result, undefined);
        content.value = '  Face content\nline two  ';
        const literal = key('j'); assert.equal(literal.defaultPrevented, false);
        key('Escape'); assert.equal(widget.isOpen, true); assert.ok(content.readOnly);
        key('j'); key('Enter'); cells()[0].value = '  first: value  ';
        key('Escape'); key('j'); // Moving past the last attribute adds a blank row.
        assert.equal(cells().length, 2);
        key('Enter'); cells()[1].value = 'remove this'; key('Escape');
        key('d'); key('d'); assert.equal(cells().length, 1);
        key('w'); assert.ok(widget.isOpen); assert.equal(result, undefined);
        key('Enter'); cells()[0].value = 'unsaved change'; key('Escape'); key('Q');
        assert.deepEqual(result, { content: 'Face content\nline two', attributes: ['first: value'] });
        assert.equal(widget.isOpen, false); assert.equal(closes, 1);
        result = undefined;
        widget.open({ content: 'Old content', attributes: ['old one', 'old two'] },
            data => { result = data; }, () => { closes++; });
        assert.equal(content.value, 'Old content');
        assert.deepEqual(cells().map(input => input.value), ['old one', 'old two']);
        key('Q'); assert.equal(result, undefined); // No new save: existing face remains unchanged.
        assert.equal(closes, 2);
        open(); key('Enter'); content.value = 'Saved but cancelled'; key('Escape'); key('w');
        key('Escape'); assert.equal(widget.isOpen, false); assert.equal(result, undefined);
        assert.equal(closes, 3);
        open(); key('Enter'); content.value = 'Draft';
        widget.element.dispatchEvent(new Event('cancel', { cancelable: true }));
        assert.equal(widget.isOpen, true); assert.ok(content.readOnly);
        widget.element.dispatchEvent(new Event('cancel', { cancelable: true }));
        assert.equal(widget.isOpen, false); assert.equal(closes, 4);
        widget.dispose();
    } finally { globalThis.document = original; }
});

test('edit prefills and updates the same node, note, or face without cycling or creating elements', async () => {
    const { Environment } = await import('../src/lib.ts');
    const graph = new Graph(new Scene());
    graph.addNode([0, 0, 0], 'Original'); graph.addNode([10, 0, 0], 'Other');
    const node = graph.nodes[0];
    graph.selectNode(0);
    let opened;
    const widget = kind => ({ isOpen: false, open(value, submit, close) {
        this.isOpen = true; opened = { kind, value, submit, close, widget: this };
    } });
    const environment = Object.assign(Object.create(Environment.prototype), {
        graph, scene: graph.scene, view: '2d',
        controls2d: { enabled: true }, controls3d: { enabled: false },
        renderer: { domElement: { focus() {} } },
        ux: { mousePosition: [100, 0, 0], keyboard: { fetch() {} }, setUxState() {} },
        AddNodeWidget: widget('node'), AddNoteWidget: widget('note'),
        AddFaceWidget: widget('face'), AddMediaWidget: widget('media'), AddContainerWidget: widget('container'),
    });
    const finish = value => { opened.widget.isOpen = false; opened.close(); opened.submit(value); };
    const body = node.body;
    environment.edit();
    assert.equal(opened.kind, 'node'); assert.equal(opened.value, 'Original');
    assert.equal(environment.controls2d.enabled, false);
    finish('Renamed');
    assert.equal(node.name, 'Renamed'); assert.equal(node.body, body);
    assert.equal(node.isNameVisible, true); assert.equal(node.body.name, 'Renamed');
    assert.equal(environment.controls2d.enabled, true); assert.equal(graph.nodes.length, 2);
    node.addNote('Body\nMore', 'Title'); node.addNote('Other note');
    environment.setLook(0, 'note');
    const note = node.activeNote; const noteBody = note.body;
    const oldTexture = note.sprite.material.map;
    let disposed = false; oldTexture.addEventListener('dispose', () => { disposed = true; });
    const order = [...node.stateQueue.notes];
    environment.edit();
    assert.equal(opened.value, 'Title\nBody\nMore');
    finish('Changed title\nChanged body');
    assert.equal(note.title, 'Changed title'); assert.equal(note.content, 'Changed body');
    assert.equal(note.body, noteBody); assert.equal(node.activeNote, note);
    assert.deepEqual(node.stateQueue.notes, order); assert.ok(disposed);
    assert.equal(node.notes.length, 2);
    node.addFace('Face', ['a', 'b']);
    environment.setLook(0, 'face');
    const face = node.activeFace; const faceBody = face.body;
    environment.edit();
    assert.deepEqual(opened.value, { content: 'Face', attributes: ['a', 'b'] });
    finish({ content: 'Edited face', attributes: ['new'] });
    assert.equal(node.activeFace, face); assert.equal(face.body, faceBody);
    assert.deepEqual(face.attributes, ['new']); assert.equal(face.content, 'Edited face');
    assert.equal(node.faces.length, 1);
    const before = graph.toJson();
    environment.edit(); opened.widget.isOpen = false; opened.close(); // Cancel.
    assert.equal(graph.toJson(), before);
    assert.doesNotThrow(() => graph.load(graph.toJson()));
});

test('edit supports titleless multiline notes, ignores container hits, and avoids editing stale nodes', async () => {
    const { Environment } = await import('../src/lib.ts');
    const graph = new Graph(); graph.addNode([0, 0, 0]);
    const node = graph.nodes[0]; node.addNote('First\nSecond'); graph.setNodeLook(0, 'note');
    let opened;
    const make = () => ({ isOpen: false, open(value, submit, close) { opened = { value, submit, close }; } });
    const environment = Object.assign(Object.create(Environment.prototype), {
        graph, view: '3d', controls2d: {}, controls3d: {},
        renderer: { domElement: { focus() {} } },
        ux: { mousePosition: [0, 0, 0], keyboard: { fetch() {} } },
        AddNodeWidget: make(), AddNoteWidget: make(), AddFaceWidget: make(), AddMediaWidget: make(), AddContainerWidget: make(),
    });
    environment.edit(); assert.equal(opened.value, 'First\nSecond');
    opened.close(); opened.submit('New\nMultiline');
    assert.equal(node.activeNote.title, ''); assert.equal(node.activeNote.content, 'New\nMultiline');
    graph.checkPosition = () => ({ kind: 'container', index: 0 });
    opened = undefined; environment.edit(); assert.equal(opened, undefined);
    graph.selectNode(0); environment.edit(); assert.ok(opened); // Selected node wins over container hit.
    graph.load(new Graph().toJson());
    opened.close(); opened.submit('Stale');
    assert.equal(node.activeNote.content, 'New\nMultiline'); assert.equal(graph.nodes.length, 0);
});

test('e0-e3 require graph visual mode and a selected pair, consume once, and create the right arrows', async () => {
    const { UxController } = await import('../src/uxlib.ts');
    const { Environment } = await import('../src/lib.ts');
    const make = (state = 'graph-visual') => {
        const history = []; let pending = [];
        const controller = Object.assign(Object.create(UxController.prototype), {
            mousePosition: null, mouse: { isPressed: false }, view: '2d', uxstate: state,
            keyboard: {
                fetch() { const result = pending; pending = []; return result; },
                getHistory: () => history,
                addMarker: () => history.push({ key: '_' }),
            },
        });
        return { controller, key(key, pair = true, modifiers = {}) {
            const stroke = { key, ctrl: false, alt: false, meta: false, shift: false, repeat: false, ...modifiers };
            history.push(stroke); pending.push(stroke); return controller.codify(pair);
        } };
    };
    for (const feature of [0, 1, 2, 3]) {
        const input = make();
        assert.equal(input.key('e').on, false);
        const command = input.key(String(feature));
        assert.deepEqual(command, { on: true, arg1: 'visual', arg2: 'add-edge', arg3: String(feature) });
        assert.equal(input.controller.codify(true).on, false);
        assert.equal(input.key(String(feature)).on, false);
        const graph = new Graph(new Scene());
        graph.addNode([0, 0, 0]); graph.addNode([10, 0, 0], 'Other');
        graph.selectNode(1); graph.selectNode(0); graph.setUxState('graph-visual');
        const env = Object.assign(Object.create(Environment.prototype), { graph, scene: graph.scene, ux: input.controller });
        assert.equal(env.addSelectedEdge(Number(command.arg3)), true);
        const edge = graph.edges[0];
        assert.equal(edge.tail.index, 1); assert.equal(edge.head.index, 0);
        assert.equal(edge.head.arrow, feature === 1 || feature === 3 ? 'arrow' : 'none');
        assert.equal(edge.tail.arrow, feature === 2 || feature === 3 ? 'arrow' : 'none');
        assert.equal(edge.body.parent, graph.scene);
        assert.deepEqual(graph.state.selected, []);
        assert.equal(graph.uxstate, 'base'); assert.equal(input.controller.uxstate, 'base');
        assert.equal(env.addSelectedEdge(feature), false);
    }
    for (const state of ['base', 'node-visual', 'container-visual']) {
        const input = make(state); input.key('e'); assert.equal(input.key('1').on, false);
    }
    const noPair = make(); noPair.key('e', false); assert.equal(noPair.key('1', false).on, false);
    for (const digit of ['4', '9', ' ', '-1']) {
        const input = make(); input.key('e'); assert.equal(input.key(digit).on, false);
    }
    for (const modifier of ['ctrl', 'alt', 'meta', 'shift', 'repeat']) {
        for (const position of ['e', '1']) {
            const input = make();
            input.key('e', true, position === 'e' ? { [modifier]: true } : {});
            assert.equal(input.key('1', true, position === '1' ? { [modifier]: true } : {}).on, false);
        }
    }
    const interrupted = make(); interrupted.key('e'); interrupted.key('_');
    assert.equal(interrupted.key('1').on, false);
});

test('grab follows cursor, synchronizes cards, survives hover, and locks on release', () => {
    const graph = new Graph();
    graph.addNode([0, 0, 0]); graph.addNode([20, 0, 0], 'Other');
    const node = graph.nodes[0]; node.addNote('Note'); node.addFace('Face', ['a']);
    graph.addEdge({ index: 1, arrow: 'arrow' }, { index: 0, arrow: 'none' });
    graph.selectNode(0); graph.grab([0, 0, 0]);
    assert.equal(node.state, 'grabbed');
    graph.hover(null); assert.equal(node.state, 'grabbed');
    graph.updateGrab([10, 5, 2]);
    graph.updateEdges();
    assert.deepEqual(node.location, [10, 5, 2]);
    assert.deepEqual(node.body.position.toArray(), node.location);
    for (const card of [...node.notes, ...node.faces]) {
        assert.deepEqual(card.location, node.location);
        assert.deepEqual(card.body.position.toArray(), node.location);
    }
    assert.equal(graph.checkPosition([0, 0, 0]), undefined);
    assert.deepEqual(graph.checkPosition([10, 5, 2]), { kind: 'node', index: 0 });
    graph.setNodeLook(0, 'face');
    assert.deepEqual(node.activeBody.position.toArray(), node.location);
    graph.updateGrab(null); assert.deepEqual(node.location, [10, 5, 2]);
    graph.grab([12, 5, 2]); // Release commits the latest position.
    assert.equal(node.state, 'selected');
    graph.updateGrab([30, 0, 0]); assert.deepEqual(node.location, [12, 5, 2]);
    const text = graph.toJson(); graph.load(text); assert.equal(graph.toJson(), text);
});

test('stack bounds follow an individually grabbed member', () => {
    const graph = new Graph();
    graph.addNode([0, 0, 0]); graph.addNode([10, 0, 0], 'Other');
    graph.nodes.forEach(node => node.toggleNodeName(false));
    graph.addContainer([0, 1]);
    const container = graph.containers[0];
    graph.grab([0, 0, 0]); graph.updateGrab([20, 10, 0]);
    graph.updateContainers();
    assert.deepEqual(container.location, [15, 5, 0]);
    assert.deepEqual(graph.nodes[1].location, [10, 0, 0]);
});

test('a grabbed stack keeps its member offsets and moves as one undoable edit', async () => {
    const { GraphHistory } = await import('../src/history.ts');
    const graph = new Graph();
    for (const x of [0, 10, 40]) graph.addNode([x, 0, 0]);
    graph.nodes[0].addNote('silence');
    graph.addContainer([0, 1]);
    const stack = graph.containers[0];
    const history = new GraphHistory(graph);
    stack.pushState('selected');
    graph.grab([4, 2, 0], stack);
    assert.equal(stack.state, 'grabbed');
    graph.updateGrab([4, 2, 0]);
    assert.deepEqual(graph.nodes[0].location, [0, 0, 0]);
    graph.updateGrab([34, 2, 0]); // Would move the second member onto the obstacle.
    assert.deepEqual(graph.nodes.slice(0, 2).map(node => node.location), [[0, 0, 0], [10, 0, 0]]);
    graph.grab([24, 7, 3]);
    assert.equal(graph.isGrabbed, false);
    assert.equal(stack.state, 'selected');
    assert.deepEqual(graph.nodes.slice(0, 2).map(node => node.location), [[20, 5, 3], [30, 5, 3]]);
    assert.deepEqual(graph.nodes[0].notes[0].location, [20, 5, 3]);
    assert.ok(history.record());
    assert.ok(history.undo());
    assert.deepEqual(graph.nodes.slice(0, 2).map(node => node.location), [[0, 0, 0], [10, 0, 0]]);
});

test('dropping a loose part joins a stack by its 2D outline or 3D volume', () => {
    for (const [view, depth, joins] of [['2d', 30, true], ['3d', 30, false], ['3d', 0, true]]) {
        const graph = new Graph();
        graph.addNode([0, 0, 0]);
        graph.addNode([20, 0, 0]);
        graph.addNode([40, 0, depth]);
        graph.nodes[2].addNote('silence');
        graph.addContainer([0, 1]);
        const stack = graph.containers[0];
        graph.grab([40, 0, depth]);
        graph.updateGrab([10, 0, depth]);
        assert.deepEqual(stack.nodeIndices, [0, 1]);
        assert.equal(graph.dropGrab([10, 0, depth], view, 'xy'), joins ? stack : undefined);
        assert.deepEqual(stack.nodeIndices, joins ? [0, 1, 2] : [0, 1]);
    }
});

test('grabbing empty space is harmless and deletion/loading clears the grabbed target', () => {
    const graph = new Graph(); graph.addNode([0, 0, 0]);
    graph.grab(null); graph.grab([50, 0, 0]); graph.updateGrab([10, 0, 0]);
    assert.deepEqual(graph.nodes[0].location, [0, 0, 0]);
    graph.grab([0, 0, 0]);
    const saved = graph.toJson(); graph.load(saved);
    graph.updateGrab([10, 0, 0]); assert.deepEqual(graph.nodes[0].location, [0, 0, 0]);
    graph.grab([0, 0, 0]); graph.selectNode(0); graph.deleteNode([0, 0, 0]);
    assert.doesNotThrow(() => graph.updateGrab([10, 0, 0]));
    graph.addNode([10, 0, 0]); graph.grab([10, 0, 0]);
    assert.equal(graph.nodes[0].state, 'grabbed');
});

test('g toggles through the UX command parser but held-key repeats do not', async () => {
    const { UxController } = await import('../src/uxlib.ts');
    const history = []; let pending = [];
    const controller = Object.assign(Object.create(UxController.prototype), {
        mousePosition: null, mouse: { isPressed: false }, view: '2d', uxstate: 'base',
        keyboard: {
            fetch() { const result = pending; pending = []; return result; },
            getHistory: () => history, addMarker: () => history.push({ key: '_' }),
        },
    });
    for (const repeat of [false, true, false]) {
        const stroke = { key: 'g', repeat, ctrl: false, alt: false, meta: false };
        history.push(stroke); pending.push(stroke);
        const command = controller.codify();
        assert.equal(command.on, !repeat);
        if (!repeat) assert.equal(command.arg2, 'grab');
    }
});

test('edge cycling is personal to each node and highlights only one edge', async () => {
    const C = await import('../src/constants.ts');
    const graph = new Graph();
    for (let i = 0; i < 4; i++) graph.addNode([i * 10, 0, 0], `n${i}`);
    for (const [tail, head] of [[0, 1], [0, 2], [1, 3]]) {
        graph.addEdge({ index: head, arrow: 'arrow' }, { index: tail, arrow: 'none' });
    }
    const [first, second, third] = graph.edges;
    first.changeColor('#123456');
    assert.equal(graph.cycleEdge([0, 0, 0]), first);
    assert.equal(first.state, 'selected');
    assert.equal(first.color, '#' + new (await import('three')).Color(C.EDGE_SELECT_COLOR).getHexString());
    assert.equal(graph.cycleEdge([10, 0, 0]), first); // Node 1 starts its own cycle.
    assert.equal(graph.cycleEdge([0, 0, 0]), second); // Node 0 resumes at its second edge.
    assert.equal(first.state, 'base'); assert.equal(first.color, '#123456');
    assert.equal(graph.cycleEdge([10, 0, 0]), third);
    assert.equal(second.state, 'base'); assert.equal(third.state, 'selected');
    assert.equal(graph.edges.filter(edge => edge.state === 'selected').length, 1);
    assert.equal(graph.cycleEdge([0, 0, 0]), first); // Wraps.
    assert.equal(graph.cycleEdge(null), undefined);
    assert.equal(graph.selectedEdge, first);
    graph.deselectAll(); assert.equal(first.state, 'base'); assert.equal(graph.selectedEdge, undefined);
});

test('de deletes the selected edge, releases resources and repairs all references and queues', () => {
    const scene = new Scene(); const graph = new Graph(scene);
    for (let i = 0; i < 4; i++) graph.addNode([i * 10, 0, 0], `n${i}`);
    for (const [tail, head] of [[0, 1], [0, 2], [1, 3]]) {
        scene.add(graph.addEdge({ index: head, arrow: 'none' }, { index: tail, arrow: 'none' }));
    }
    graph.cycleEdge([0, 0, 0]);
    const removed = graph.cycleEdge([0, 0, 0]); // Middle edge.
    let disposed = false;
    removed.body.children[0].children[0].geometry.addEventListener('dispose', () => { disposed = true; });
    assert.ok(graph.deleteSelectedEdge());
    assert.ok(disposed); assert.equal(removed.body.parent, null);
    assert.equal(graph.selectedEdge, undefined); assert.equal(graph.deleteSelectedEdge(), false);
    assert.deepEqual(graph.edges.map(edge => edge.index), [0, 1]);
    assert.deepEqual(graph.nodes.map(node => node.edgerefs), [[0], [0, 1], [], [1]]);
    assert.deepEqual(graph.nodes.map(node => node.stateQueue.edges), [[0], [0, 1], [], [1]]);
    assert.equal(graph.cycleEdge([0, 0, 0]), graph.edges[0]);
    assert.equal(graph.cycleEdge([20, 0, 0]), undefined); // Isolated node clears highlight.
    assert.equal(graph.selectedEdge, undefined);
    graph.cycleEdge([10, 0, 0]); graph.cycleEdge([10, 0, 0]);
    graph.selectNode(1); graph.deleteNode([10, 0, 0]);
    assert.equal(graph.selectedEdge, undefined);
    assert.deepEqual(graph.nodes.map(node => node.stateQueue.edges), [[], [], []]);
    assert.doesNotThrow(() => graph.load(graph.toJson()));
});

test('edge cycle order survives reload while highlight remains transient', () => {
    const graph = new Graph();
    for (let i = 0; i < 3; i++) graph.addNode([i * 10, 0, 0], `n${i}`);
    graph.addEdge({ index: 1, arrow: 'none' }, { index: 0, arrow: 'none' });
    graph.addEdge({ index: 2, arrow: 'none' }, { index: 0, arrow: 'none' });
    graph.edges[0].changeColor('#abcdef'); graph.cycleEdge([0, 0, 0]);
    const text = graph.toJson();
    assert.equal(JSON.parse(text).edges[0].color, '#abcdef');
    const nextId = graph.edges[1].id;
    graph.load(text); assert.equal(graph.toJson(), text);
    assert.equal(graph.selectedEdge, undefined);
    assert.equal(graph.edges[0].state, 'base'); assert.equal(graph.edges[0].color, '#abcdef');
    assert.equal(graph.cycleEdge([0, 0, 0]).id, nextId);
    const invalid = JSON.parse(text); invalid.nodes[0].display.edgeOrder = ['missing'];
    assert.throws(() => graph.load(invalid));
    const legacy = JSON.parse(text); legacy.nodes.forEach(node => { delete node.display.edgeOrder; });
    graph.load(legacy);
    assert.deepEqual(graph.nodes[0].stateQueue.edges, [0, 1]);
});

test('note wrapping returns separate lines rather than joining them with commas', () => {
    const graph = new Graph(); graph.addNode([0, 0, 0]);
    graph.nodes[0].addNote('alpha beta gamma delta');
    const note = graph.nodes[0].notes[0];
    const measured = { measureText: text => ({ width: [...text].length }) };
    const lines = note.wrapText(measured, 'alpha beta gamma delta', 10);
    assert.deepEqual(lines, ['alpha beta', 'gamma', 'delta']);
    assert.ok(lines.every(line => measured.measureText(line).width <= 10));
    assert.deepEqual(note.wrapText(measured, 'first\n\nsecond\r\nthird', 20), ['first', '', 'second', 'third']);
    assert.deepEqual(note.wrapText(measured, '', 10), ['']);
    const url = 'https://example.com/verylongpath';
    const chunks = note.wrapText(measured, url, 8);
    assert.equal(chunks.join(''), url);
    assert.ok(chunks.every(line => line.length <= 8));
    const attributes = note.wrapText(measured, 'alpha beta gamma', 10, '+ ');
    assert.equal(attributes[0], '+ alpha');
    assert.ok(attributes.slice(1).every(line => line.startsWith('  ')));
    assert.ok(attributes.every(line => line.length <= 10));
});

test('note canvas draws wrapped lines individually within the padded width', async () => {
    const C = await import('../src/constants.ts');
    const original = globalThis.document;
    const draws = [];
    const measured = new Proxy({
        measureText: text => ({ width: [...text].length * 24 }),
        fillText: (text, x, y) => draws.push({ text, x, y }),
    }, { get: (target, key) => target[key] ?? (() => {}) });
    globalThis.document = { createElement: () => ({ width: 1, height: 1, getContext: () => measured }) };
    try {
        const graph = new Graph(); graph.addNode([0, 0, 0]);
        draws.length = 0;
        graph.nodes[0].addNote('alpha beta gamma delta epsilon zeta eta theta');
        const note = graph.nodes[0].notes[0];
        const canvas = note.sprite.material.map.image;
        draws.length = 0;
        note.drawNoteCanvas(canvas);
        const width = canvas.width - 2 * (C.NOTE_PADDING + C.NOTE_BORDER_WIDTH);
        assert.ok(draws.length > 1);
        assert.ok(draws.every(line => measured.measureText(line.text).width <= width));
        assert.ok(draws.every(line => !line.text.includes(',')));
        assert.equal(new Set(draws.map(line => line.y)).size, draws.length);
    } finally { globalThis.document = original; }
});

test('history patches undo/redo compound deletion, preserve navigation, and branch after edits', async () => {
    const { GraphHistory } = await import('../src/history.ts');
    const graph = new Graph(new Scene());
    const history = new GraphHistory(graph);
    graph.addNode([0, 0, 0], 'A'); history.record();
    graph.addNode([10, 0, 0], 'B');
    graph.addEdge({ index: 1, arrow: 'arrow' }, { index: 0, arrow: 'none' });
    graph.addContainer([0, 1]); history.record();
    graph.setNodeLook(0, 'base'); graph.selectNode(0);
    assert.equal(history.record(), false);
    const id = graph.nodes[0].id, edgeId = graph.edges[0].id;
    graph.deleteNode([0, 0, 0]); history.record();
    assert.ok(history.undo());
    assert.equal(graph.nodes[0].id, id); assert.equal(graph.edges[0].id, edgeId);
    assert.deepEqual(graph.containers[0].nodeIndices, [0, 1]);
    assert.ok(history.redo()); assert.equal(graph.nodes.length, 1); assert.equal(graph.edges.length, 0);
    assert.ok(history.undo());
    graph.nodes[0].name = 'Edited'; history.record();
    assert.equal(history.canRedo, false);
    assert.ok(history.undo()); assert.equal(graph.nodes[0].name, 'A');
    assert.ok(history.redo()); assert.equal(graph.nodes[0].name, 'Edited');
    history.clear(); assert.equal(history.undo(), false); assert.equal(history.redo(), false);
});

test('history groups grabs and widget edits and repairs card queues on restoration', async () => {
    const { GraphHistory } = await import('../src/history.ts');
    const graph = new Graph(); graph.addNode([0, 0, 0]);
    const history = new GraphHistory(graph, 2);
    graph.grab([0, 0, 0]); graph.updateGrab([10, 0, 0]); graph.updateGrab([20, 0, 0]); graph.grab(null);
    history.record(); history.undo(); assert.deepEqual(graph.nodes[0].location, [0, 0, 0]);
    history.redo(); assert.deepEqual(graph.nodes[0].location, [20, 0, 0]);
    graph.nodes[0].addNote('A'); graph.setNodeLook(0, 'note'); history.record();
    history.undo(); assert.equal(graph.nodes[0].notes.length, 0); assert.notEqual(graph.nodes[0].look, 'note');
    history.redo(); assert.equal(graph.nodes[0].notes[0].content, 'A');
    graph.nodes[0].notes[0].updateContent('B'); history.record();
    graph.nodes[0].notes[0].updateContent('C'); history.record();
    history.undo(); history.undo(); assert.equal(graph.nodes[0].notes[0].content, 'A');
    assert.equal(history.undo(), false); // Oldest history discarded by the limit.
});

test('history shortcuts support Ctrl/Cmd+Z, Shift+Z and Ctrl+Y without repeats', async () => {
    const { UxController } = await import('../src/uxlib.ts');
    for (const [key, ctrl, meta, shift, expected] of [
        ['z', true, false, false, 'undo'], ['z', false, true, false, 'undo'],
        ['Z', true, false, true, 'redo'], ['z', false, true, true, 'redo'], ['y', true, false, false, 'redo'],
    ]) {
        let pending = [{ key, ctrl, meta, shift, alt: false, repeat: false }];
        const controller = Object.assign(Object.create(UxController.prototype), {
            mousePosition: null, mouse: { isPressed: false },
            keyboard: { fetch() { const value = pending; pending = []; return value; }, getHistory: () => [], addMarker() {} },
        });
        assert.deepEqual(controller.codify(), { on: true, arg1: 'ux', arg2: expected });
        assert.equal(controller.codify().on, false);
    }
});

test('Environment undo/redo records pending edits, blocks forms, and undoes an active grab', async () => {
    const { Environment } = await import('../src/lib.ts');
    const { GraphHistory } = await import('../src/history.ts');
    const graph = new Graph(); graph.addNode([0, 0, 0]);
    const widget = { isOpen: false };
    const environment = Object.assign(Object.create(Environment.prototype), {
        graph, history: new GraphHistory(graph), ux: { setUxState() {} },
        AddNodeWidget: widget, AddNoteWidget: { isOpen: false },
        AddFaceWidget: { isOpen: false }, AddMediaWidget: { isOpen: false }, AddContainerWidget: { isOpen: false },
    });
    graph.nodes[0].name = 'Edited';
    widget.isOpen = true; assert.equal(environment.undo(), false);
    widget.isOpen = false; assert.ok(environment.undo()); assert.equal(graph.nodes[0].name, 'Node');
    assert.ok(environment.redo()); assert.equal(graph.nodes[0].name, 'Edited');
    graph.grab([0, 0, 0]); graph.updateGrab([10, 0, 0]); graph.updateGrab([20, 0, 0]);
    assert.ok(environment.undo()); assert.equal(graph.isGrabbed, false);
    assert.deepEqual(graph.nodes[0].location, [0, 0, 0]);
    assert.ok(environment.redo()); assert.deepEqual(graph.nodes[0].location, [20, 0, 0]);
});


test('grab rejects occupied positions for the whole node, resumes on free space, and releases safely', () => {
    const graph = new Graph(); graph.addNode([0, 0, 0]); graph.addNode([10, 0, 0], 'Other');
    const node = graph.nodes[0]; node.addNote('Note'); node.addFace('Face', ['a']);
    graph.setNodeLook(0, 'face'); graph.grab([0, 0, 0]);
    const positions = () => [node.body.position.toArray(), node.location,
        ...[...node.notes, ...node.faces].flatMap(card => [card.body.position.toArray(), card.location])];
    graph.updateGrab([5, 0, 0]);
    graph.updateGrab([10, 0, 0]);
    assert.ok(positions().every(position => JSON.stringify(position) === '[5,0,0]'));
    assert.equal(graph.isGrabbed, true);
    graph.updateGrab([10.05, 0, 0]);
    assert.deepEqual(node.location, [5, 0, 0]);
    graph.updateGrab([15, 0, 0]);
    assert.ok(positions().every(position => JSON.stringify(position) === '[15,0,0]'));
    graph.grab([10, 0, 0]); // Release over an occupied point keeps the last free one.
    assert.equal(graph.isGrabbed, false); assert.deepEqual(node.location, [15, 0, 0]);
    graph.updateGrab([20, 0, 0]); assert.deepEqual(node.location, [15, 0, 0]);
    graph.grab([15, 0, 0]); graph.updateGrab([15, 0, 0]); // Ignore self as an obstacle.
    assert.equal(graph.isGrabbed, true);
});

test('container fits current label/card extents and keeps its name above the outline', async () => {
    const { PerspectiveCamera, Vector3, Box3 } = await import('three');
    const graph = new Graph();
    graph.addNode([0, 0, 0], 'A very long node name');
    graph.addContainer([0], 'Container title', 2);
    const node = graph.nodes[0], container = graph.containers[0];
    const camera = new PerspectiveCamera(); camera.position.set(0, 0, 100); camera.lookAt(0, 0, 0);
    graph.updateContainers('3d', 'xy', camera);
    const nameWidth = container.bounds.getSize(new Vector3()).x;
    assert.ok(nameWidth > 6);
    const title = container.body.children.find(child => child.isSprite);
    assert.ok(title.visible); assert.ok(container.body.children[0].visible);
    const titlePosition = title.getWorldPosition(new Vector3());
    assert.ok(titlePosition.y > container.bounds.max.y);
    node.toggleNodeName(false);
    graph.updateContainers('3d', 'xy', camera);
    assert.deepEqual(container.bounds.getSize(new Vector3()).toArray(), [6, 6, 6]);
    node.addNote('Long text '.repeat(100)); graph.setNodeLook(0, 'note');
    graph.updateContainers('3d', 'xy', camera);
    const noteBounds = node.getBounds(new Box3(), camera);
    assert.ok(container.bounds.containsBox(noteBounds));
    assert.ok(container.bounds.getSize(new Vector3()).y > 6);
    const noteBody = node.activeBody;
    camera.position.set(100, 0, 0); camera.lookAt(0, 0, 0);
    graph.updateContainers('3d', 'xy', camera);
    const rotated = node.getBounds(new Box3(), camera).getSize(new Vector3());
    assert.ok(rotated.z > 1); assert.ok(rotated.x < 1e-6);
    assert.ok(container.bounds.containsBox(node.getBounds(new Box3(), camera)));
    node.addFace('Face text', ['long attribute '.repeat(10)]); graph.setNodeLook(0, 'face');
    graph.updateContainers('3d', 'xy', camera);
    assert.ok(container.bounds.containsBox(node.getBounds(new Box3(), camera)));
    assert.notEqual(node.activeBody, noteBody);
    node.activeFace.updateFace('Short', []);
    graph.updateContainers('2d', 'yz', camera);
    assert.ok(container.bounds.containsBox(node.getBounds(new Box3(), camera)));
});

test('grid toggles preserve per-view settings without showing both grids or detaching the shared parent', async () => {
    const { GridHelper, UxController } = await import('../src/uxlib.ts');
    const { Environment } = await import('../src/lib.ts');
    const scene = new Scene(); const grid = new GridHelper(80, 20); scene.add(grid.body);
    const ux = Object.assign(Object.create(UxController.prototype), { scene, grid, view: '2d' });
    const env = Object.assign(Object.create(Environment.prototype), { ux, controls2d: {}, controls3d: {} });
    const expect = (two, three) => {
        assert.equal(grid.grid2d.visible, two); assert.equal(grid.grid3d.visible, three);
        assert.equal(grid.body.parent, scene); assert.equal(scene.children.length, 1);
    };
    expect(false, false);
    env.setView('2d'); ux.toggleHelper2d(); expect(true, false);
    env.setView('3d'); expect(false, false);
    ux.toggleHelper3d(); expect(false, true);
    ux.toggleHelper3d(); expect(false, false);
    env.setView('2d'); expect(true, false);
    ux.toggleHelper2d(); expect(false, false);
    env.setView('3d'); ux.toggleHelper3d(); expect(false, true);
    ux.toggleHelper2d(); expect(false, true); // Changing the inactive preference cannot reveal it.
    env.setView('2d'); expect(true, false);
    grid.setStyle('points'); grid.setSpacing(40); expect(true, false);
    env.setView('3d'); expect(false, true);
    grid.setStyle('lines'); expect(false, true);
    grid.dispose();
});

test('container visibility toggles independently and survives bounds updates', () => {
    const graph = new Graph(); graph.addNode([0, 0, 0]);
    graph.addContainer([0], 'A'); graph.addContainer([0], 'B'); graph.addContainer([], 'Empty');
    const [a, b, empty] = graph.containers;
    b.toggle(false);
    graph.containers.forEach(container => container.toggle()); graph.updateContainers();
    assert.equal(a.body.visible, false); assert.equal(b.body.visible, true);
    assert.equal(empty.body.visible, false);
    graph.nodes[0].body.position.x = 20; graph.updateContainers();
    assert.equal(a.body.visible, false); assert.equal(b.body.visible, true);
    graph.containers.forEach(container => container.toggle()); graph.updateContainers();
    assert.equal(a.body.visible, true); assert.equal(b.body.visible, false);
    assert.equal(empty.body.visible, false);
});

test('quadrant search narrows recursively, ignores empty choices, and selects a sole candidate', async () => {
    const { QuadrantNavigator } = await import('../src/quadrant.ts');
    const { PerspectiveCamera } = await import('three');
    const graph = new Graph();
    for (const [i, position] of [[-40, 40, 0], [-20, 20, 0], [20, -20, 0], [10, 10, 20]].entries()) graph.addNode(position, `n${i}`);
    const navigator = new QuadrantNavigator(); const camera = new PerspectiveCamera();
    navigator.start(graph.nodes, [0, 0, 0], '2d', 'xy', camera);
    const points = Array.from(navigator.body.geometry.attributes.position.array);
    assert.equal(navigator.choose('l'), undefined); // Off-plane node excluded; empty top-right.
    assert.deepEqual(Array.from(navigator.body.geometry.attributes.position.array), points);
    const first = navigator.choose('h'); assert.equal(first.node, undefined);
    assert.deepEqual(first.position, [-30, 30, 0]);
    assert.equal(navigator.choose('k').node, graph.nodes[1]);
    navigator.close(); assert.equal(navigator.body.visible, false);
    navigator.dispose();
});

test('quadrant search respects XZ/YZ axes and uses explicit depth halves in 3D', async () => {
    const { QuadrantNavigator } = await import('../src/quadrant.ts');
    const { PerspectiveCamera } = await import('three');
    const camera = new PerspectiveCamera(); camera.position.z = 100; camera.lookAt(0, 0, 0);
    for (const [plane, positions] of [
        ['xz', [[-20, 0, -20], [20, 0, 20]]],
        ['yz', [[0, 20, -20], [0, -20, 20]]],
    ]) {
        const graph = new Graph(); positions.forEach((p, i) => graph.addNode(p, `n${i}`));
        const navigator = new QuadrantNavigator(); navigator.start(graph.nodes, [0, 0, 0], '2d', plane, camera);
        assert.equal(navigator.choose('h').node, graph.nodes[0]); navigator.dispose();
    }
    const graph = new Graph(); graph.addNode([20, 20, 10]); graph.addNode([20, 20, 30], 'far');
    const navigator = new QuadrantNavigator(); navigator.start(graph.nodes, [0, 0, 0], '3d', 'xy', camera);
    navigator.choose('b');
    assert.equal(navigator.choose('l').node, undefined);
    navigator.choose('o');
    assert.equal(navigator.choose('l').node, graph.nodes[0]); navigator.dispose();
});

test('quadrant commands override normal movement and complete or cancel cleanly', async () => {
    const { UxController } = await import('../src/uxlib.ts');
    const { Environment } = await import('../src/lib.ts');
    const { QuadrantNavigator } = await import('../src/quadrant.ts');
    const { PerspectiveCamera } = await import('three');
    let pending = [];
    const ux = Object.assign(Object.create(UxController.prototype), {
        uxstate: 'quadrant', mousePosition: null, mouse: { isPressed: false },
        keyboard: { fetch() { const result = pending; pending = []; return result; }, getHistory: () => [], addMarker() {} },
    });
    for (const key of ['h', 'l', 'j', 'k', 'o', 'b', 'q', 'g']) {
        pending = [{ key, ctrl: false, alt: false, meta: false, repeat: false }];
        const cmd = ux.codify();
        assert.equal(cmd.on, key !== 'g'); if (cmd.on) assert.equal(cmd.arg1, 'quadrant');
    }
    const graph = new Graph(); graph.addNode([-20, 20, 0]); graph.addNode([20, -20, 0], 'other');
    const environment = Object.assign(Object.create(Environment.prototype), {
        graph, quadrant: new QuadrantNavigator(), view: '3d',
        controls2d: {}, controls3d: {}, ux: { uxstate: 'base', mousePosition: [0, 0, 0], planeref: 'xy', setUxState(state) { this.uxstate = state; } },
    });
    const camera = new PerspectiveCamera(); camera.position.z = 100; camera.lookAt(0, 0, 0);
    environment.navigateQuadrant('x', camera); assert.equal(graph.uxstate, 'quadrant');
    assert.equal(environment.controls3d.enabled, false);
    environment.navigateQuadrant('b', camera);
    environment.navigateQuadrant('h', camera);
    assert.deepEqual(graph.state.selected, [0]); assert.equal(graph.uxstate, 'node-visual');
    assert.deepEqual(environment.ux.mousePosition, [-20, 20, 0]);
    assert.equal(environment.quadrant.body.visible, false); assert.equal(environment.controls3d.enabled, true);
    graph.deselectAll(); graph.setUxState('base'); environment.ux.mousePosition = [0, 0, 0];
    environment.navigateQuadrant('x', camera); environment.navigateQuadrant('q', camera);
    assert.equal(graph.uxstate, 'base'); assert.deepEqual(graph.state.selected, []);
    environment.quadrant.dispose();
});

test('3D navigation selects all eight octants with depth then quadrant and draws three orthogonal axes', async () => {
    const { QuadrantNavigator } = await import('../src/quadrant.ts');
    const { PerspectiveCamera, Vector3 } = await import('three');
    const graph = new Graph();
    for (const x of [-20, 20]) for (const y of [-20, 20]) for (const z of [-20, 20]) graph.addNode([x, y, z], `${x},${y},${z}`);
    const camera = new PerspectiveCamera();
    const keys = { '-1,1': 'h', '1,1': 'l', '-1,-1': 'j', '1,-1': 'k' };
    for (const node of graph.nodes) {
        const nav = new QuadrantNavigator(); nav.start(graph.nodes, [0, 0, 0], '3d', 'xy', camera);
        const geometry = nav.body.geometry.attributes.position;
        assert.equal(geometry.count, 6);
        const axes = [0, 2, 4].map(i => new Vector3().fromBufferAttribute(geometry, i + 1)
            .sub(new Vector3().fromBufferAttribute(geometry, i)).normalize());
        assert.equal(axes[0].dot(axes[1]), 0); assert.equal(axes[1].dot(axes[2]), 0); assert.equal(axes[0].dot(axes[2]), 0);
        assert.equal(nav.choose('h'), undefined); // Depth must be chosen first.
        nav.choose(node.location[2] < 0 ? 'o' : 'b');
        assert.equal(nav.choose(keys[`${Math.sign(node.location[0])},${Math.sign(node.location[1])}`]).node, node);
        nav.dispose();
    }
});

test('fast x + depth + quadrant input enters navigation and preserves key order across frames', async () => {
    const { UxController } = await import('../src/uxlib.ts');
    const stroke = key => ({ key, ctrl: false, alt: false, meta: false, repeat: false });
    let pending = ['x', 'b', 'h'].map(stroke);
    const ux = Object.assign(Object.create(UxController.prototype), {
        uxstate: 'base', mousePosition: null, mouse: { isPressed: false },
        keyboard: { fetch() { const result = pending; pending = []; return result; },
            getHistory: () => ['x', 'b', 'h'].map(stroke), addMarker() {} },
    });
    assert.deepEqual(ux.codify(), { on: true, arg1: 'ux', arg2: 'quadrant' });
    ux.setUxState('quadrant');
    assert.deepEqual(ux.codify(), { on: true, arg1: 'quadrant', arg2: 'b' });
    assert.deepEqual(ux.codify(), { on: true, arg1: 'quadrant', arg2: 'h' });
    assert.equal(ux.codify().on, false);
    pending = ['o', 'l', 'j'].map(stroke);
    ux.codify(); ux.setUxState('node-visual');
    assert.equal(ux.queuedKeys.length, 0); // Completion never leaks queued cursor movement.
});

test('helpers grow from two axes to three and a single candidate waits for an explicit choice', async () => {
    const { QuadrantNavigator } = await import('../src/quadrant.ts');
    const { PerspectiveCamera } = await import('three');
    const graph = new Graph(); graph.addNode([0, 0, 0]);
    const nav = new QuadrantNavigator(); const camera = new PerspectiveCamera();
    assert.equal(nav.start(graph.nodes, [0, 0, 0], '2d', 'xz', camera), undefined);
    assert.equal(nav.body.geometry.attributes.position.count, 4);
    nav.close();
    assert.equal(nav.start(graph.nodes, [0, 0, 0], '3d', 'xz', camera), undefined);
    assert.equal(nav.body.geometry.attributes.position.count, 6);
    assert.equal(nav.body.visible, true); assert.equal(nav.choose('l'), undefined);
    nav.choose('b'); assert.equal(nav.choose('l').node, graph.nodes[0]);
    nav.close(); nav.start(graph.nodes, [0, 0, 0], '2d', 'xy', camera);
    assert.equal(nav.body.geometry.attributes.position.count, 4); nav.dispose();
});

test('3D quadrant labels follow camera orientation even when the working plane is edge-on', async () => {
    const { QuadrantNavigator } = await import('../src/quadrant.ts');
    const { PerspectiveCamera, Vector3 } = await import('three');
    const graph = new Graph();
    const camera = new PerspectiveCamera(); camera.position.set(100, 70, 50); camera.lookAt(0, 0, 0); camera.updateMatrixWorld();
    const right = new Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const up = new Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    const depth = new Vector3().setFromMatrixColumn(camera.matrixWorld, 2);
    const target = right.clone().multiplyScalar(-20).addScaledVector(up, 20).addScaledVector(depth, 20);
    graph.addNode(target.toArray(), 'top left near'); graph.addNode(target.clone().negate().toArray(), 'other');
    const nav = new QuadrantNavigator(); nav.start(graph.nodes, [0, 0, 0], '3d', 'xz', camera);
    nav.choose('b'); assert.equal(nav.choose('h').node, graph.nodes[0]); nav.dispose();
});

test('quadrant cues follow screen directions, show depth selection, and release textures', async () => {
    const { QuadrantNavigator } = await import('../src/quadrant.ts');
    const { PerspectiveCamera, Vector3 } = await import('three');
    const graph = new Graph(); graph.addNode([-20, 20, 20]); graph.addNode([20, -20, -20], 'other');
    const camera = new PerspectiveCamera(60, 1, 0.1, 1000); camera.position.z = 100; camera.lookAt(0, 0, 0);
    const nav = new QuadrantNavigator(); nav.start(graph.nodes, [0, 0, 0], '3d', 'xy', camera);
    nav.updateHints(camera, 800);
    const hints = Object.fromEntries(nav.body.children.map(child => [child.name.split(' ')[1], child]));
    assert.deepEqual(Object.keys(hints), ['h', 'l', 'j', 'k', 'o', 'b']);
    for (const [key, x, y] of [['h', -1, 1], ['l', 1, 1], ['j', -1, -1], ['k', 1, -1]]) {
        const point = hints[key].position.clone().project(camera);
        assert.equal(Math.sign(point.x), x); assert.equal(Math.sign(point.y), y);
        assert.equal(hints[key].material.opacity, 0.5);
    }
    assert.ok(hints.b.position.z > 0); assert.ok(hints.o.position.z < 0);
    nav.choose('b'); nav.updateHints(camera, 800);
    assert.equal(hints.h.material.opacity, 1);
    assert.notEqual(hints.b.material.color.getHexString(), hints.o.material.color.getHexString());
    const size = hints.h.scale.y;
    camera.position.z = 200; nav.updateHints(camera, 800);
    assert.ok(Math.abs(hints.h.scale.y - size * 2) < 1e-8);
    nav.close(); assert.equal(nav.body.visible, false);
    nav.start(graph.nodes, [0, 0, 0], '2d', 'xy', camera); nav.updateHints(camera, 800);
    assert.equal(hints.o.visible, false); assert.equal(hints.b.visible, false); assert.equal(hints.h.visible, true);
    let disposed = 0;
    Object.values(hints).forEach(hint => hint.material.map.addEventListener('dispose', () => { disposed++; }));
    nav.dispose(); assert.equal(disposed, 6);
});

test('yank/paste deep-copies content and display with fresh IDs and no graph relationships', () => {
    const graph = new Graph(); graph.addNode([0, 0, 0]); graph.addNode([20, 0, 0], 'other');
    const node = graph.nodes[0]; node.addNote('original', 'Title'); node.addFace('Face', ['a']);
    node.media.push(new NodeMedia(node.location, 0));
    node.media[0].head = 'media';
    node.stateQueue.media.push(0);
    graph.setNodeLook(0, 'face');
    graph.addEdge({ index: 1, arrow: 'arrow' }, { index: 0, arrow: 'none' });
    graph.addContainer([0, 1]); graph.selectNode(0);
    graph.deselectAll();
    assert.ok(graph.yankNode([0, 0, 0]));
    node.faces[0].updateFace('changed', ['b']);
    assert.equal(graph.pasteNode([20, 0, 0]), undefined);
    const body = graph.pasteNode([40, 0, 0]); const copy = graph.nodes[2];
    assert.equal(body, copy.activeBody); assert.notEqual(copy.id, node.id);
    assert.equal(copy.name, node.name); assert.equal(copy.look, 'face');
    assert.equal(copy.activeFace.content, 'Face'); assert.deepEqual(copy.activeFace.attributes, ['a']);
    assert.equal(copy.notes[0].title, 'Title'); assert.equal(copy.notes[0].content, 'original');
    assert.deepEqual(copy.location, [40, 0, 0]); assert.equal(copy.index, 2);
    assert.deepEqual(copy.edgerefs, []); assert.deepEqual(copy.stateQueue.edges, []);
    assert.deepEqual(graph.containers[0].nodeIndices, [0, 1]);
    copy.notes[0].updateContent('independent'); assert.equal(node.notes[0].content, 'original');
    graph.pasteNode([60, 0, 0]); assert.notEqual(graph.nodes[3].id, copy.id);
    assert.equal(graph.nodes[3].notes[0].content, 'original');
    assert.doesNotThrow(() => graph.load(graph.toJson()));
});


test('yank uses cursor hit instead of selection and preserves clipboard on empty space', () => {
    const graph = new Graph(); graph.addNode([0, 0, 0], 'Cursor'); graph.addNode([20, 0, 0], 'Selected');
    graph.selectNode(1);
    assert.ok(graph.yankNode([0, 0, 0]));
    assert.equal(graph.yankNode(null), false); assert.equal(graph.yankNode([100, 0, 0]), false);
    graph.pasteNode([40, 0, 0]); assert.equal(graph.nodes[2].name, 'Cursor');
    assert.deepEqual(graph.state.selected, [1]);
});

test('pasting a yanked stack clones its parts and settings as one edit', async () => {
    const { GraphHistory } = await import('../src/history.ts');
    const graph = new Graph();
    graph.addNode([0, 0, 0], 'First');
    graph.addNode([20, 0, 0], 'Second');
    graph.addNode([60, 0, 0], 'Obstacle');
    graph.nodes[0].addNote('silence');
    graph.addContainer([0, 1], 'Rhythm', 2);
    const stack = graph.containers[0];
    stack.muted = true;
    stack.cycles = 3;
    const history = new GraphHistory(graph);
    assert.ok(graph.yankNode(stack.location));
    const anchor = [...stack.location];
    assert.equal(graph.pasteNode([anchor[0] + 40, anchor[1], anchor[2]]), undefined);
    assert.equal(graph.nodes.length, 3);

    const body = graph.pasteNode([anchor[0] + 100, anchor[1], anchor[2]]);
    const pasted = graph.containers[1];
    assert.equal(body, pasted.body);
    assert.notEqual(pasted.id, stack.id);
    assert.deepEqual([pasted.name, pasted.muted, pasted.cycles, pasted.tightness], ['Rhythm', true, 3, 2]);
    assert.deepEqual(pasted.nodeIndices, [3, 4]);
    assert.deepEqual(graph.nodes.slice(3).map(node => node.location), [[100, 0, 0], [120, 0, 0]]);
    assert.equal(graph.nodes[3].notes[0].content, 'silence');
    assert.notEqual(graph.nodes[3].id, graph.nodes[0].id);
    assert.ok(history.record());
    assert.ok(history.undo());
    assert.equal(graph.containers.length, 1);
    assert.equal(graph.nodes.length, 3);
    assert.ok(history.redo());
    assert.deepEqual(graph.containers[1].nodeIndices, [3, 4]);
});

test('yy and pp are available without visual selection', async () => {
    const { UxController } = await import('../src/uxlib.ts');
    for (const [keys, expected] of [['yy', 'yank-node'], ['pp', 'paste-node']]) {
        let pending = []; const history = [];
        const ux = Object.assign(Object.create(UxController.prototype), {
            uxstate: 'base', mousePosition: null, mouse: { isPressed: false },
            keyboard: { fetch() { const result = pending; pending = []; return result; }, getHistory: () => history, addMarker() { history.push({ key: '_' }); } },
        });
        let command;
        for (const key of keys) { const stroke = { key }; history.push(stroke); pending.push(stroke); command = ux.codify(); }
        assert.deepEqual(command, { on: true, arg1: 'ux', arg2: expected });
    }
});

test('PNG cards fit default size, cycle, serialize, copy, move, undo and dispose', async () => {
    const { Texture, TextureLoader } = await import('three');
    const { GraphHistory } = await import('../src/history.ts');
    const { isPngFilename } = await import('../src/media.ts');
    const C = await import('../src/constants.ts');
    const load = TextureLoader.prototype.loadAsync;
    TextureLoader.prototype.loadAsync = async () => new Texture({ width: 200, height: 100 });
    try {
        const graph = new Graph(); graph.addNode([0, 0, 0]);
        const history = new GraphHistory(graph);
        const node = graph.nodes[0];
        const texture = new Texture({ width: 200, height: 100 });
        node.addMedia('photo.png', texture); node.addMedia('second.PNG', new Texture({ width: 100, height: 200 }));
        graph.setNodeLook(0, 'media');
        assert.equal(node.activeMedia.filename, 'photo.png');
        assert.equal(node.activeMedia.sprite.scale.x, Math.min(C.MEDIA_DEFAULT_WIDTH, C.MEDIA_DEFAULT_HEIGHT * 2));
        assert.equal(node.activeMedia.sprite.scale.x / node.activeMedia.sprite.scale.y, 2);
        node.setOpacity(0.5); assert.equal(node.activeMedia.sprite.material.opacity, 0.5);
        graph.grab([0, 0, 0]); graph.updateGrab([20, 0, 0]); graph.grab(null);
        assert.deepEqual(node.activeMedia.location, [20, 0, 0]);
        graph.yankNode([20, 0, 0]); graph.pasteNode([40, 0, 0]);
        assert.equal(graph.nodes[1].activeMedia.filename, 'photo.png');
        history.record(); history.undo(); assert.equal(graph.nodes[0].media.length, 0);
        history.redo(); assert.equal(graph.nodes[0].media.length, 2);
        graph.setNodeLook(0, 'media');
        await Promise.resolve();
        const json = graph.toJson(); graph.load(json); await Promise.resolve();
        assert.equal(graph.toJson(), json);
        const restored = graph.nodes[0]; const first = restored.activeMedia;
        let disposed = false; first.sprite.material.addEventListener('dispose', () => { disposed = true; });
        restored.deleteMedia(); assert.ok(disposed); assert.equal(restored.activeMedia.filename, 'second.PNG');
        restored.deleteMedia(); assert.equal(restored.look, 'base');
        assert.deepEqual(restored.stateQueue.media, []);
        for (const invalid of ['../photo.png', 'sub/photo.png', 'photo.jpg', '/photo.png']) assert.equal(isPngFilename(invalid), false);
    } finally { TextureLoader.prototype.loadAsync = load; }
});

test('media widget creation commits a decoded PNG and reports missing files without adding cards', async () => {
    const { Environment } = await import('../src/lib.ts');
    const { TextureLoader, Texture } = await import('three');
    const graph = new Graph(new Scene()); graph.addNode([0, 0, 0]); graph.selectNode(0);
    let submit;
    const widget = { isOpen: false, open(_value, callback) { submit = callback; } };
    const env = Object.assign(Object.create(Environment.prototype), {
        graph, scene: graph.scene, ux: { keyboard: { fetch() {} }, setUxState() {} },
        controls2d: {}, controls3d: {}, AddMediaWidget: widget,
        AddNodeWidget: { isOpen: false }, AddNoteWidget: { isOpen: false }, AddFaceWidget: { isOpen: false }, AddContainerWidget: { isOpen: false },
    });
    const load = TextureLoader.prototype.loadAsync; const log = console.error;
    try {
        TextureLoader.prototype.loadAsync = async () => new Texture({ width: 100, height: 100 });
        env.addMedia(); submit('sample.png'); await Promise.resolve(); await Promise.resolve();
        assert.equal(graph.nodes[0].media.length, 1); assert.equal(graph.nodes[0].look, 'media');
        assert.equal(graph.nodes[0].activeBody.parent, graph.scene); assert.ok(env.historyDirty);
        graph.selectNode(0);
        TextureLoader.prototype.loadAsync = async () => { throw new Error('missing'); };
        console.error = () => {};
        env.addMedia(); submit('missing.png'); await Promise.resolve(); await Promise.resolve();
        assert.equal(graph.nodes[0].media.length, 1); assert.equal(env.cmd, ':image failed: missing.png');
    } finally { TextureLoader.prototype.loadAsync = load; console.error = log; }
});

test('v then m selects and mutes, preserving diagonal movement in base mode', async () => {
    const { UxController } = await import('../src/uxlib.ts');
    let pending = [];
    const ux = Object.assign(Object.create(UxController.prototype), {
        uxstate: 'base', mousePosition: null, mouse: { isPressed: false },
        keyboard: { fetch: () => pending, getHistory: () => pending, addMarker() {} },
    });
    pending = [{ key: 'v' }, { key: 'm' }];
    assert.deepEqual(ux.codify(), { on: true, arg1: 'ux', arg2: 'visual-mute' });
    pending = [{ key: 'm', repeat: true }];
    assert.equal(ux.codify().on, false);
    pending = [{ key: 'm' }];
    assert.deepEqual(ux.codify(), { on: true, arg1: 'move2d', arg2: 'downright' });
    ux.setUxState('node-visual');
    assert.deepEqual(ux.codify(), { on: true, arg1: 'visual', arg2: 'mute' });
    pending = [{ key: 'm', repeat: true }];
    assert.equal(ux.codify().on, false);
    ux.setUxState('base');
    assert.equal(ux.codify().on, false);
});

test('mute dimming multiplies depth fade in 2D and clears when unmuted', () => {
    const graph = new Graph();
    graph.addNode([0, 0, 10]);
    const part = graph.nodes[0];
    part.addNote('s("bd")', 'Drums');
    part.muted = true;
    graph.updateDepthFade('xy', 0, true, 10);
    const faded = part.notes[0].sprite.material.opacity;
    graph.updateDepthFade('xy', 0, false);
    assert.ok(part.notes[0].sprite.material.opacity < 1);
    assert.ok(faded < part.notes[0].sprite.material.opacity);
    part.muted = false;
    graph.updateDepthFade('xy', 0, false);
    assert.equal(part.notes[0].sprite.material.opacity, 1);
});

test('v then s selects and solos, with repeat ignored on a selected card', async () => {
    const { UxController } = await import('../src/uxlib.ts');
    let pending = [{ key: 'v' }, { key: 's' }];
    const ux = Object.assign(Object.create(UxController.prototype), {
        uxstate: 'base', mousePosition: null, mouse: { isPressed: false },
        keyboard: { fetch: () => pending, getHistory: () => pending, addMarker() {} },
    });
    assert.deepEqual(ux.codify(), { on: true, arg1: 'ux', arg2: 'visual-solo' });
    ux.setUxState('node-visual');
    pending = [{ key: 's' }];
    assert.deepEqual(ux.codify(), { on: true, arg1: 'visual', arg2: 'solo' });
    pending = [{ key: 's', repeat: true }];
    assert.equal(ux.codify().on, false);
});

test('solo dims excluded cards and removing the last solo restores their opacity', () => {
    const graph = new Graph();
    for (const x of [0, 20, 40]) graph.addNode([x, 0, 0]);
    const [first, second, third] = graph.nodes;
    for (const part of graph.nodes) part.addNote('s("sine")');
    first.solo = second.solo = true;
    graph.updateDepthFade('xy', 0, false);
    const opacity = () => graph.nodes.map(node => node.notes[0].sprite.material.opacity);
    assert.deepEqual(opacity(), [1, 1, .42]);
    first.muted = true;
    first.solo = second.solo = false;
    graph.updateDepthFade('xy', 0, false);
    assert.deepEqual(opacity(), [.42, 1, 1]);
    assert.equal(third.solo, false);
});

test('undo restores the stack, its duration, and its arrow after ungrouping', async () => {
    const { GraphHistory } = await import('../src/history.ts');
    const graph = new Graph(new Scene());
    graph.addNode([0, 0, 0], 'Drums');
    graph.addNode([20, 0, 0], 'Lead');
    graph.addContainer([0], 'Rhythm');
    const container = graph.containers[0];
    const edge = { id: 'arrow', from: container.id, to: graph.nodes[1].id };
    graph.sequenceEdges.push(edge);
    const history = new GraphHistory(graph);
    container.cycles = 4;
    container.muted = true;
    history.record();
    graph.removeContainer(container.id);
    history.record();
    assert.deepEqual(graph.sequenceEdges, []);
    assert.equal(history.undo(), true);
    assert.deepEqual(graph.sequenceEdges, [edge]);
    assert.equal(graph.containers[0].cycles, 4);
    assert.equal(graph.mutedStackMembers().has(0), true);
    assert.equal(graph.canStack(1), false);
    assert.equal(history.redo(), true);
    assert.equal(graph.canStack(1), true);
});

test('canvas unlink and detach commands preserve the cursor and existing td and dd bindings', async () => {
    const { UxController } = await import('../src/uxlib.ts');
    function controller(state = 'base') {
        const history = [];
        const pending = [];
        const ux = Object.assign(Object.create(UxController.prototype), {
            uxstate: state, mode: 'mouse', mousePosition: null, mouse: { isPressed: false },
            keyboard: { fetch: () => pending.splice(0), getHistory: () => history, addMarker() { history.push({ key: '_' }); } },
        });
        return { ux, press(key, repeat = false) {
            const stroke = { key, repeat };
            history.push(stroke);
            pending.push(stroke);
            return ux.codify();
        } };
    }
    const input = controller();
    assert.equal(input.press('d').on, false);
    assert.deepEqual(input.press('c'), { on: true, arg1: 'ux', arg2: 'detach-stack-member' });
    assert.deepEqual(input.press('<'), { on: true, arg1: 'ux', arg2: 'unlink-sequence' });
    assert.equal(input.press('<', true).on, false);
    assert.equal(input.ux.mode, 'mouse');
    input.press('t');
    assert.deepEqual(input.press('d'), { on: true, arg1: 'toggle', arg2: 'dim' });
    const visual = controller('node-visual');
    visual.press('d');
    assert.deepEqual(visual.press('d'), { on: true, arg1: 'visual', arg2: 'delete-node' });
});

test('detaching members keeps their cards, removes an empty stack, and preserves unrelated arrows', async () => {
    const { GraphHistory } = await import('../src/history.ts');
    const graph = new Graph(new Scene());
    for (const [index, title] of ['Drums', 'Bass', 'Lead', 'Ending'].entries()) {
        graph.addNode([index * 30, 0, 0], title);
    }
    const [drums, bass, lead, ending] = graph.nodes;
    graph.addContainer([drums.index, bass.index], 'Rhythm');
    const stack = graph.containers[0];
    graph.linkSequence(stack.id, lead.id);
    graph.linkSequence(lead.id, ending.id);
    const history = new GraphHistory(graph);

    assert.equal(graph.removeStackMember(stack.id, bass.index), true);
    assert.deepEqual(stack.nodeIndices, [drums.index]);
    assert.deepEqual(graph.nodes[bass.index].body.position.toArray(), [30, 0, 0]);
    assert.equal(graph.stackForPart(bass.index), undefined);
    assert.equal(graph.sequenceEdges.length, 2);
    history.record();

    assert.equal(graph.unlinkSequence(stack.id)?.to, lead.id);
    assert.deepEqual(graph.sequenceEdges.map(edge => edge.from), [lead.id]);
    history.record();
    assert.equal(history.undo(), true);
    assert.equal(graph.removeStackMember(stack.id, drums.index), true);
    assert.equal(graph.containers.length, 0);
    assert.deepEqual(graph.sequenceEdges.map(edge => edge.from), [lead.id]);
    assert.equal(graph.nodes.length, 4);
    history.record();
    assert.equal(history.undo(), true);
    assert.deepEqual(graph.containers[0].nodeIndices, [drums.index]);
    assert.equal(graph.sequenceEdges.length, 2);
});

test('canvas visual link changes clear selection and return to Normal mode', async () => {
    const { Environment } = await import('../src/lib.ts');
    const graph = new Graph();
    graph.addNode([0, 0, 0]);
    graph.nodes[0].addNote('silence');
    const visual = graph.addVisual([60, 0, 0], '#818aff');
    const ux = { state: 'base', setUxState(state) { this.state = state; } };
    const environment = Object.assign(Object.create(Environment.prototype), {
        graph, ux, selectedVisualStacks: new Set(),
    });

    for (const remove of [false, true]) {
        graph.selectNode(0);
        graph.setUxState('node-visual');
        ux.setUxState('visual-object');
        environment.selectedVisual = visual.id;
        environment.changeSelectedVisualLinks(remove);
        assert.equal(graph.visualLinks.length, remove ? 0 : 1);
        assert.deepEqual(graph.state.selected, []);
        assert.equal(environment.selectedVisual, undefined);
        assert.equal(graph.uxstate, 'base');
        assert.equal(ux.state, 'base');
    }
});

test('visual links follow graph deletion and undo for parts, stacks, and visual objects', async () => {
    const { GraphHistory } = await import('../src/history.ts');
    const graph = new Graph(new Scene());
    graph.addNode([0, 0, 0], 'Drums');
    graph.addNode([30, 0, 0], 'Bass');
    graph.addContainer([0, 1], 'Rhythm');
    const [part] = graph.nodes;
    const [stack] = graph.containers;
    const visual = graph.addVisual([60, 0, 0], '#818aff');
    const partLink = graph.addVisualLink({ kind: 'part', source: part.id }, visual.id);
    const stackLink = graph.addVisualLink({ kind: 'stack', source: stack.id }, visual.id);
    assert.ok(partLink && stackLink);
    assert.equal(graph.addVisualLink({ kind: 'part', source: part.id }, visual.id), undefined);
    const history = new GraphHistory(graph);

    graph.selectNode(part.index);
    graph.deleteNode([0, 0, 0]);
    assert.deepEqual(graph.visualLinks, [stackLink]);
    history.record();
    graph.removeContainer(stack.id);
    assert.deepEqual(graph.visualLinks, []);
    history.record();
    assert.equal(history.undo(), true);
    assert.equal(history.undo(), true);
    assert.deepEqual(graph.visualLinks, [partLink, stackLink]);
    graph.deleteVisual(visual.id);
    assert.deepEqual(graph.visualLinks, []);
    history.record();
    assert.equal(history.undo(), true);
    assert.deepEqual(graph.visualObjects, [visual]);
    assert.deepEqual(graph.visualLinks, [partLink, stackLink]);
});

test('visual selection preserves fast vdd and treats a held d as a single press', async () => {
    const { UxController } = await import('../src/uxlib.ts');
    const history = [];
    const pending = [];
    const ux = Object.assign(Object.create(UxController.prototype), {
        uxstate: 'base', mousePosition: null, mouse: { isPressed: false },
        keyboard: { fetch: () => pending.splice(0), getHistory: () => history, addMarker() { history.push({ key: '_' }); } },
    });
    function type(...keys) {
        for (const key of keys) {
            const stroke = typeof key === 'string' ? { key } : key;
            history.push(stroke);
            pending.push(stroke);
        }
        return ux.codify();
    }
    assert.deepEqual(type('v', 'd', 'd'), { on: true, arg1: 'ux', arg2: 'visual' });
    ux.setUxState('visual-object');
    assert.deepEqual(ux.codify(), { on: true, arg1: 'visual-object', arg2: 'delete' });
    assert.equal(type('d', { key: 'd', repeat: true }).on, false);
    assert.deepEqual(type('q'), { on: true, arg1: 'visual-object', arg2: 'quit' });
});
