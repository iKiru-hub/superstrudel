# Superstrudel

A local Three.js workspace for composing with Strudel. Each spatial note card is a musical part. Superstrudel combines the parts into one Strudel program and uses Web Audio to play it in the editor.

## Run locally

Use Node.js 22.15 or newer.

```sh
npm ci
npm run dev
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173). Press **Play** to hear the starter composition. It uses synthesized sounds and works without downloading a sample library.

- Click a part in the sidebar or double-click its canvas card to edit it. Press `i` for Vim insert mode, `Esc` for normal mode, and `Esc` again to close, keep the draft, and clear the card selection. **Done** does the same.
- Click **Play** or press Ctrl/Cmd+Enter to apply the current composition. While playing, edit freely and then select **Apply edits**. A failed evaluation leaves the previous pattern running. The event strip shows scheduled activity by part.
- Focus the canvas for the `threets` controls. Use `h/j/k/l` for motion, `a a` to add at the cursor, `v` to select, `i` to edit, `g` to grab and release, and `x` to find by region. The **Keybindings** button and `?` open the shortcut guide. Right-click and drag to pan, and scroll to zoom outside a card.
- Add `._punchcard()`, `._waveform()`, or `._spectrum()` to a part's pattern to draw on its card. Use `.punchcard()`, `.waveform()`, or `.spectrum()` to send a part to the bottom panel. Multiple parts can share a chart. The bottom punchcard uses a shared pitch axis and the spectra use fixed 30 Hz–12 kHz and −90–0 dBFS scales. Waveforms and spectra show the voices before shared orbit effects. Add `.color("#ff11cc")` to color the visual, including individual punchcard events.
- Open **Sounds** to browse the registered samples and synths and audition individual variants without starting the composition. The **Roland TR-909** filter includes the instruments from the [upstream Tidal Drum Machines collection](https://github.com/geikha/tidal-drum-machines/tree/main/machines/RolandTR909). Its samples are fetched on first use. Try `s("bd sd, hh*8").bank("RolandTR909")`.
- Click **Zen** or press `z` on the canvas to focus on the cards and transport. Press `Esc`, `z` on the canvas, or **Exit Zen** to bring the panels back. Keyboard editing and playback controls still work in Zen mode.
- The editor highlights mini-notation tokens as they play. While a draft differs from the running code, highlights pause until you apply the edit or return to the running text.
- Pick **Studio**, **Gruvbox**, **Cyberpunk**, or **Catppuccin** in the top bar. **Dark mode** switches the current scheme between its light and dark palettes. Your choice is remembered in this browser.
- Common drum names (`bd`, `sd`, `hh`, `oh`, `cp`) use a small built-in kit of synthesized samples and work without internet access. **Setup** contains shared code such as `await samples('github:tidalcycles/dirt-samples')`. Each part should be a Strudel pattern expression such as `s("bd sd")`. Use **M** and **S** to mute and solo parts. On the canvas, hover a card and press `v` then `m` to toggle mute or `v` then `s` to toggle solo. Muted cards and parts outside the solo mix appear dimmer.
- **Save**, **Save as**, and **Open** use the local `store/` directory. By default, projects use `.strudel.js` files with playable source and editor metadata. Superstrudel also supports `.json` project files. Use Tab in an empty Open prompt to cycle through valid files. After opening a file, Save updates that file. **Source** shows the generated program and downloads a copy of the complete file.

Invalid drafts can be saved and reopened. An active part must compile before it plays. The v1 editor format records source ranges, so changes to a saved file in an external editor can invalidate the layout metadata. Keep a copy of externally edited code before reopening it. Playback evaluates the composition as JavaScript. Play files you trust.

## Development

```sh
npm test
npm run build
npm run preview
```

The local file API runs in both Vite dev and preview. Three.js scene, graph, and navigation code are adapted from the supplied `threets` project. Strudel integration uses `@strudel/web`, which is distributed under AGPL-3.0-or-later. See the [implementation checklist](IMPLEMENTATION_CHECKLIST.md) for the plan and work still ahead.

### Instrument samples

**Sounds → Instruments** includes five pitched voices. Try `note("c4 e4 g4 c5").s("piano")` or replace `piano` with `synth`, `acoustic_guitar`, `organ`, or `bass`. These samples are fetched on first use.

- Piano recordings are from [Salamander Grand Piano V3](https://archive.org/details/SalamanderGrandPianoV3) by Alexander Holm, distributed by [dough-samples](https://github.com/felixroos/dough-samples#piano) under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
- FM synth and Renaissance organ recordings are from the [Versilian Community Sample Library](https://github.com/sgossner/VCSL), released under [CC0](https://creativecommons.org/publicdomain/zero/1.0/).
- Acoustic guitar (University of Iowa) and electric bass (Karoryfer) recordings are sourced from Nicholaus P. Brosowsky’s [tonejs-instruments collection](https://github.com/nbrosowsky/tonejs-instruments/blob/master/sample-source-info.txt), distributed under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Superstrudel uses a subset of the original files and repitches them for notes between recordings.
