# Superstrudel implementation checklist

## Product goal

Build a spatial Strudel music editor using Three.js, closely following the interaction and appearance of `/Users/doki/main/threets`. Users arrange editable note cards as instruments and musical parts, navigate with Vim-like commands, hear the full composition, see musical activity, and save or reload their work. A local backend persists one executable Strudel composition file assembled from the cards.

This document is the implementation plan. Unchecked boxes describe future work. The proposed defaults below resolve details the initial request left open and can be revised during implementation.

## First implementation

- [x] Adapt the `threets` scene, note cards, navigation, grouping, and graph history in a standalone Vite project.
- [x] Create and edit musical parts with CodeMirror Vim, with transport controls outside the code editor.
- [x] Combine parts into Strudel source and play them with one browser scheduler. Keep the prior pattern running on compile failure.
- [x] Save, reopen, and download one `.strudel.js` per composition, with embedded layout and camera data.
- [x] Show a scheduled event strip and activity for sounding parts. Include mute, solo, tempo, and master volume.
- [x] Add the keybindings guide and Zen mode.
- [x] Route card and bottom visuals from Strudel code and use shared pitch and spectrum scales.
- [x] Browse and preview registered sounds and load the Roland TR-909 bank on demand.
- [x] Highlight the mini-notation tokens that produce the currently playing events.
- [x] Add color schemes with light and dark palettes and remember browser preferences.
- [ ] Evaluate cycle-quantized changes.
- [ ] Add plain Strudel import and format migration support. Version 1 uses source ranges and may reject files edited externally.
- [ ] Profile larger scenes and expand checks for async samples, recovery, and 3D interaction.

## Proposed defaults

- [ ] Use TypeScript, Vite, and Three.js, matching the reference project.
- [ ] Build a local browser application with a localhost file backend. Playback runs in the browser through Strudel and Web Audio.
- [ ] Treat a “note” as an editable spatial card containing a musical part. Use “event” or “pitch” for individual musical notes.
- [ ] Give each music card one pattern expression, such as `s("bd*4")` or `note("c2 eb2 g2").s("sawtooth")`.
- [ ] Provide one shared setup editor for tempo, sample loading, constants, and helper functions.
- [ ] Stack all enabled part expressions into one composition. Spatial position and decorative edges initially affect organization only.
- [ ] Keep grouping organizational initially. Add group audio processing only after defining its musical semantics.
- [ ] Default to explicit evaluation with Ctrl/Cmd+Enter. Save edits independently of evaluating them.
- [ ] Preserve unfinished or invalid drafts when saving. Keep the currently playing revision visible in status.
- [ ] Use a single `composition.strudel.js` file per project, with versioned editor metadata embedded in comments. Store layout and source together so Save/Open restores the workspace from that file.

## Reference project findings

The reference currently uses vanilla TypeScript and Three.js with Vite. Its entry point creates `Environment`, starts in 2D with a point grid, and calls the environment each animation frame. Its graph supports point/name, note, face, and media representations. These are implementation references, rather than additional product requirements.

| Reference location | Reuse or adaptation |
| --- | --- |
| `src/main.ts` and `src/lib.ts` | Environment lifecycle, scene, cameras, resize, interaction dispatch |
| `src/uxlib.ts` and `src/quadrant.ts` | Modal commands, counted movement, grid/work planes, quadrant/octant navigation |
| `src/graphing.ts`, `src/graphlib.ts`, `src/container.ts` | Nodes, cards, edges, selection, grouping and bounds |
| `src/widgets.ts` | Existing editing forms as a starting point for the code editor overlay |
| `src/graph-json.ts` | Validated graph snapshots, stable IDs and reference repair |
| `src/history.ts` | Graph patch history and action boundaries |
| `src/constants.ts` and `src/style.css` | Appearance, card dimensions, cursor, selection and overlays |
| `server/graph-files.js` and `vite.config.js` | Local file service, path confinement, atomic file replacement |
| `tests/graph-json.test.mjs` and `tests/graph-files.test.mjs` | Existing persistence regression cases to preserve when adapting code |

The README and code differ in some shortcuts. For example, the face editor source currently uses `w` and `Q` where the README describes `s` and `q`. Audit executable command dispatch before carrying bindings over.

### Reference parity checklist

- [ ] Run the reference and record its initial camera, grid, spacing, typography, card colors, hover and selected states.
- [ ] Preserve its uncluttered full-window canvas, point grid, spatial cursor, floating cards, and compact status overlays.
- [ ] Preserve 2D/3D switching, work planes, zoom, camera rotation, node movement, selection and grouping.
- [ ] Preserve counted `h/j/k/l` movement and quadrant/octant search.
- [ ] Preserve grab behavior, occupied-position handling, and edge/container updates after moves.
- [ ] Preserve copy/paste with new stable IDs and graph undo/redo.
- [ ] Add code-specific cards while retaining reference card wrapping, readable sizing and depth behavior.
- [ ] Use a real DOM code editor while editing, positioned over or alongside the selected card. Keep passive card previews in the scene.
- [ ] Verify keyboard focus survives camera changes, opening/closing editors, and save/load.
- [ ] Replace the reference's absolute `GRAPH_PATH` with a project-relative backend configuration.
- [ ] Review reusable source and its license before copying it into this project.

## End-to-end user workflow

- [ ] Start the local application and open an empty spatial workspace or a saved composition.
- [ ] Create a part card at the cursor and name it “Drums”.
- [ ] Edit its code with syntax highlighting and Vim motions.
- [ ] Create “Bass” and “Melody” cards, then arrange or group them spatially.
- [ ] Set tempo and samples in the shared setup editor.
- [ ] Start audio with a deliberate user action and evaluate the full composition.
- [ ] Edit a part while music continues, then apply the new composition.
- [ ] Mute or solo a part and see which cards are sounding.
- [ ] Save under a filename, close the application, reopen it, and restore source, positions, groups, camera and musical settings.
- [ ] Export the same file and play its musical source in a compatible Strudel environment.

## Architecture and ownership

```text
DOM code editor + Three.js workspace
                 |
          Project document
           /           \
 Composition builder    File client
          |                 |
 Browser Strudel runtime    Local file backend
          |                 |
 Web Audio + event feed     composition.strudel.js
          |
 Scene activity + visual panels
```

- [ ] Keep project data independent of Three.js objects, DOM elements and audio runtime handles.
- [ ] Use one project document as the editable state. Derive generated source, scene objects, and runtime state from it.
- [ ] Track editable revision, saved revision, and running revision separately.
- [ ] Rebuild musical source after source, order, mute/solo or setup changes. Camera movement should only change workspace metadata.
- [ ] Use one transport and scheduler for the whole composition.
- [ ] Keep an explicit part order independent of graph array indices, names and coordinates.
- [ ] Route code errors through generated-source ranges back to the relevant card and local line/column.
- [ ] Keep runtime-specific Strudel calls behind a small adapter so package changes remain localized.

### Suggested modules

| Module | Responsibility |
| --- | --- |
| `src/project/document.ts` | Versioned serializable state and stable IDs |
| `src/project/commands.ts` | User actions, history boundaries and dirty tracking |
| `src/composition/build.ts` | Setup + expressions → executable source and source ranges |
| `src/composition/file-format.ts` | Read/write source blocks and embedded metadata |
| `src/audio/strudel-runtime.ts` | Initialization, evaluation, transport and teardown |
| `src/editor/code-editor.ts` | CodeMirror, Vim, diagnostics and decorations |
| `src/input/commands.ts` | Scene mode and editor focus routing |
| `src/scene/` | Adapted reference environment, graph and card rendering |
| `src/visuals/` | Event-driven activity, piano roll and optional scope |
| `src/storage/client.ts` | Open, Save, Save As, conflict handling and recovery |
| `server/project-files.ts` | Restricted local file reads/writes and project listing |

## Project model and single-file format

- [ ] Define a versioned `ProjectDocument` with project ID, title, setup source, ordered parts, graph structure, camera/work plane and visual preferences.
- [ ] Give every part an immutable ID, editable title, source expression, order, mute, solo, color, position and visual settings.
- [ ] Keep card display state separate from musical enablement. Hiding or collapsing a card must preserve its sound.
- [ ] Persist code as authored, including whitespace and comments.
- [ ] Keep source expressions in marked source blocks and layout in metadata. Avoid duplicating editable source inside metadata.
- [ ] Use a parser/tokenizer to identify real marker comments and source boundaries. Marker-like strings inside user code must round-trip safely.
- [ ] Encode metadata safely so card titles and arbitrary text cannot terminate a block comment.
- [ ] Include format version and stable part IDs in markers. Reject duplicate IDs, malformed metadata, unsupported future versions and broken references with a recoverable error.
- [ ] Make file serialization deterministic so equivalent documents produce stable diffs.
- [ ] Validate an entire file before replacing the current project.
- [ ] Restore camera and work plane explicitly, since the reference graph format excludes them.

A proposed generated file has a metadata comment, a shared setup block, part expressions assigned to generated identifiers, and a final `stack(...)` expression. Its music must run after comments are ignored. Generated identifiers should derive from stable IDs and avoid collisions with setup bindings.

- [ ] Build a concrete fixture with drums, bass and melody before finalizing the grammar.
- [ ] Keep every part expression in the file, including muted parts. Generate the final stack from the effective enabled set.
- [ ] Define solo behavior as all soloed, unmuted parts when any solo is set. Otherwise include every unmuted part.
- [ ] Emit a valid silent pattern for an empty composition or an all-muted composition.
- [ ] Parenthesize multiline expressions correctly. Parse each expression and report statements such as `const`, labels or `.play()` as unsupported part content with guidance toward shared setup.
- [ ] Support shared helper declarations and sample loading in setup. Await asynchronous setup before activating a candidate composition.
- [ ] Define reserved generated names and validate setup conflicts.
- [ ] Support reopening generated files after external code edits while retaining IDs and layout.
- [ ] Import arbitrary Strudel files through a whole-program card mode that preserves their source. Offer manual extraction into expression cards rather than guessing how arbitrary JavaScript should split.
- [ ] Treat edits to generated scaffolding as an import conflict and preserve the original file for recovery.

## Strudel integration spike

Resolve these before committing to the runtime implementation. Documentation confirms the package roles, but scheduler replacement and visual hooks must be exercised against the selected versions.

- [ ] Install and pin compatible Strudel package versions in a lockfile.
- [ ] Start with `@strudel/web` as the browser library. Verify access to evaluation, transpilation, scheduler updates, source locations and cleanup.
- [ ] If required, use the lower-level `core`, `mini`, `transpiler` and `webaudio` packages to expose the needed hooks.
- [ ] Prove that the same generated source plays in the app and a compatible Strudel REPL.
- [ ] Verify Strudel syntax transformation for mini-notation and multiline patterns. Plain JavaScript evaluation alone cannot establish compatibility.
- [ ] Initialize samples and synthesis once, handle loading failures, and retry initialization without duplicating output.
- [ ] Prove replacement of the active pattern while retaining clock phase.
- [ ] Verify any cycle-boundary update feature before offering it in the UI.
- [ ] Verify how runtime events retain part identity and source locations after transformations.
- [ ] Record which visuals work independently and which require the REPL editor integration.
- [ ] Review Strudel's AGPL license and dependency/sample licenses before distribution, and include the required notices/source availability in release work.

## Playback and live editing

- [ ] Provide Play, Stop, Evaluate, tempo and master volume with clear loading/running/error states.
- [ ] Resume the audio context from a user gesture and handle suspended audio contexts.
- [ ] Define tempo in BPM using an explicit beats-per-cycle setting. Convert to cycles per second consistently.
- [ ] Keep one authoritative tempo setting and generated setup value. Diagnose conflicting user tempo calls.
- [ ] Compile the entire candidate composition before replacing the running pattern.
- [ ] Assign each evaluation a revision token. Ignore stale asynchronous completions after newer edits, Stop, Load or project replacement.
- [ ] Retain the previous playable pattern on syntax or pattern-construction errors and identify the failed card.
- [ ] Acknowledge setup side effects and late audio errors in runtime handling. Dispose candidate resources where possible and offer immediate Stop when recovery cannot preserve playback.
- [ ] Prevent repeated evaluation from accumulating schedulers, audio nodes, callbacks or visual loops.
- [ ] Apply mute/solo by rebuilding the effective composition without changing stored source.
- [ ] Keep an immediate Stop control available in every editing mode.
- [ ] Leave loaded projects stopped until the user starts playback.
- [ ] Dispose audio, timers, event subscriptions and visuals on project/runtime teardown.

## Vim-like interaction

Use context-dependent bindings because the reference already uses `i` for diagonal movement in base mode and editing in visual mode. Retain its scene bindings where practical and use a mature CodeMirror Vim extension for text editing.

| Context | Proposed bindings |
| --- | --- |
| Scene base | `h/j/k/l`, counts, reference diagonals/depth keys, `g` grab, `x` spatial search, `aa` create |
| Scene selection | `v` select, `i` edit, `yy` copy, `pp` paste, `dd` delete with undo |
| Code editor | Vim normal/insert/visual modes, motions, operators, search, undo/redo |
| Composition | Ctrl/Cmd+Enter evaluate, explicit transport controls for play/stop |
| File commands | `:w`, `:w name`, `:e name`, Save/Open controls, Ctrl/Cmd+S |
| Help | `?` outside text editing shows bindings for the current context |

- [ ] Maintain one focus owner among canvas, code editor, command line and dialog.
- [ ] Show scene mode or Vim mode and any pending command prefix in a compact status area.
- [ ] Let Escape leave Vim insert/visual mode first. A further Escape from Vim normal mode returns focus to the scene and retains the draft.
- [ ] Intercept file Ex commands through the editor integration so `:w` saves the project consistently.
- [ ] Clear pending scene commands when focus changes, Escape is pressed or a dialog opens.
- [ ] Keep typed letters, clipboard shortcuts, IME composition and text undo inside the editor.
- [ ] Commit one graph-history action per completed card edit or grab. Retain CodeMirror history while the editor owns focus.
- [ ] Keep undo/redo model changes synchronized with source, dirty status and generated preview. Apply changes to playback only through Evaluate unless explicitly configured otherwise.
- [ ] Test Ctrl and Cmd variants and keyboard layouts without requiring the reference's special `ì` submit key.

## Visual feedback inside the editor

- [ ] First show transport cycle progress and a short activity pulse on each sounding part card.
- [ ] Drive event timing from the audio scheduler clock and account for scheduled lookahead. Avoid triggering pulses when events are merely queued.
- [ ] Keep selection, hover, mute, errors and activity distinguishable.
- [ ] Add a selected-part piano roll in an anchored DOM canvas or scene texture.
- [x] Add mini-notation highlighting through transpiler source locations mapped into each CodeMirror document.
- [ ] Keep visual annotations tied to the running revision. Clear or mark them stale after the source changes.
- [ ] Verify transformed patterns, rests, simultaneous events and sustained notes display correctly.
- [ ] Offer a master scope after event visuals work. Label it as the master signal unless true per-part audio routing is implemented.
- [ ] Bound event buffers, throttle texture updates, and suspend offscreen visual work.
- [ ] Dispose textures/materials and detach editor decorations on delete, reload and runtime replacement.
- [ ] Offer reduced animation and a visual toggle while preserving playback.

## Save, load and recovery

- [ ] Adapt the reference file backend to read/write the single composition format within a configured project directory.
- [ ] Provide New, Open, Save and Save As through keyboard and visible controls.
- [ ] Send source and layout as one document with a base file revision/hash.
- [ ] Validate request size and document structure, restrict file paths including symlink escapes, and bind the local service to loopback with origin checks.
- [ ] Write to a temporary file in the same directory and atomically replace the destination only after successful serialization.
- [ ] Serialize saves per project and reject stale base revisions to prevent out-of-order writes or overwriting external edits.
- [ ] Update the saved revision only for the exact snapshot acknowledged by the backend. Edits made during a save must remain dirty.
- [ ] Detect external file conflicts and offer reload, save a copy, or deliberate overwrite while retaining the current draft.
- [ ] Show filename, dirty/saving/saved/error state, and actionable error text.
- [ ] Preserve the current project when Open fails validation or the backend is unavailable.
- [ ] Warn before replacing unsaved work and provide recovery on accidental reload.
- [ ] Debounce local recovery snapshots in IndexedDB and offer restoration after a crash. Keep explicit disk-save status distinct from recovery status.
- [ ] Offer file download/upload as a fallback when a writable backend is unavailable.
- [ ] Test saves containing invalid musical drafts and clarify that such files require fixing before playback.

## Implementation order and acceptance gates

### Phase 1 — Reference workspace

- [ ] Bring the audited reference scene and interaction components into this project.
- [ ] Establish build scripts, pinned dependencies and relative storage configuration.
- [ ] Create, edit, move, duplicate, group, delete and undo cards.
- [ ] Compare initial and populated views against the reference at matching viewport sizes.
- [ ] Gate — a keyboard user can organize and edit a three-card workspace with the reference's navigation feel.

### Phase 2 — Composition and audio

- [ ] Implement the document model, deterministic composition builder and runtime spike.
- [ ] Add setup, tempo, evaluation, mute/solo, transport and diagnostics.
- [ ] Gate — drums, bass and melody run from one generated program. A broken edit identifies its card and preserves the prior playback when compilation fails.

### Phase 3 — Editing and persistence

- [ ] Integrate CodeMirror Vim and resolve scene/editor command ownership.
- [ ] Implement the single-file format, backend, conflict handling and recovery.
- [ ] Gate — save, restart and open restores source, part states, spatial layout and camera. The generated music plays through the chosen Strudel runtime.

### Phase 4 — Visuals and smoothness

- [ ] Add card activity, selected-part piano roll and source highlighting.
- [ ] Profile navigation and editing during playback on a named target machine/browser.
- [ ] Start with a target of 60 fps for 50 visible cards with three active visual panels. Record frame timing and audio behavior and revise the target if measurements require it.
- [ ] Gate — repeated edits, toggles, saves and reloads remain responsive without accumulating audio or GPU resources.

### Later enhancements

- [ ] Optional cycle-quantized evaluation after the runtime spike establishes support.
- [ ] Optional scoped visual panels, group processing, instrument templates and sample browser.
- [ ] Optional arrangement sections, dependency edges and automation only after defining their effects on generated source.
- [ ] Optional offline sample caching and desktop packaging after the local browser workflow is complete.

## Verification checklist

- [ ] Unit-test deterministic composition output, muted/solo combinations, empty projects and source range mapping.
- [ ] Round-trip Unicode, multiline code, comments, marker-like strings, duplicate titles, reordered/deleted parts and camera metadata.
- [ ] Verify old supported format versions migrate and unsupported versions preserve the open project.
- [ ] Test backend atomic writes, stale revisions, simultaneous save attempts, path restrictions and failed writes.
- [ ] Exercise typing while scene shortcuts are pending, Escape transitions, search, clipboard and separate editor/graph undo behavior.
- [ ] Test async sample failure, rapid evaluations, Stop during initialization and loading another project during evaluation.
- [ ] Confirm part duplication remaps IDs and callbacks, and deletion removes visuals/audio references.
- [ ] Compare the generated program against standalone Strudel playback with the same package version and sample resources.
- [ ] Check missing samples, malformed imported programs, a backend restart, external file edits and recovery after browser reload.
- [ ] Run the project build and focused regression checks before each phase gate.
- [ ] Complete the full user workflow above using keyboard navigation and again with pointer controls.

## Documentation sources

Reference inspection used local `threets` source, README, serialization types, command maps and Vite configuration on 2026-12-20. Runtime APIs and visual integration remain subject to the spike above.

- [Strudel integration guide](https://strudel.cc/technical-manual/project-start/) describes custom UI integration and license guidance.
- [Strudel packages](https://strudel.cc/technical-manual/packages/) identifies the browser, transpiler, core and output packages.
- [Strudel visual feedback](https://strudel.cc/learn/visual-feedback/) describes highlighting, piano rolls, punchcards and scopes.
