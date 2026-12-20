# Bliss Texts Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Saved user texts that join the Bliss rotation (clips → texts → motifs) and show fixed, scrolling or word by
word, in time with the Orchid's MIDI clock or a manual BPM.

**Architecture:** All decisions that can be pure (rotation order, text model, tempo counter, word stepping, pixel
font, Auto rule) live in small DOM-free modules with Vitest tests (Vitest runs in Node: modules that touch `document`
at import, like `engine/state.js`, cannot be imported by tests). Thin engine glue (`clips.js`, `notes.js`, `midi.js`,
`render.js`, new `screen/textDraw.js`) and a React menu section use them.

**Tech Stack:** React 18, Vite 7, plain JS engine, Canvas 2D, Web MIDI, Vitest 4.

**Spec:** `docs/superpowers/specs/2026-12-20-bliss-text-design.md`

## Global Constraints

- Settings keys (exact): `texts` (array), `textTempo` (`'orchid' | 'manual'`, default `'orchid'`), `textBpm` (40–240,
  default `120`). Text object: `{ id, text, on, display, speed, font, timing }` with `display`
  `'auto' | 'fixed' | 'scroll' | 'words'` (default `'auto'`), `speed` `0.5 | 1 | 2 | 4` (default `1`), `font`
  `'stretched' | 'pixel'` (default `'stretched'`), `timing` `'beat' | 'chord'` (default `'beat'`), `on` default `true`.
- Text: trimmed, max **200** characters, single line; an empty text is never saved.
- Rotation order: clips `0…n-1`, texts `n…n+T-1`, motifs `n+T…`.
- MIDI clock: 24 ticks per beat; clock "alive" = a tick in the last **0.5 s**; `0xFA` resets the beat counter to 0;
  clock messages (`0xF8 0xFA 0xFB 0xFC`) are **never logged**.
- Never mutate a settings array/object in place: `set('texts', newArray)`.
- Time-based motion uses `S.dt` / `DT`, never a per-frame constant.
- Code, comments, commits in English; conventional commits; each commit ends with
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Never push.
- `npm test`, `npm run lint`, `npm run format:check`, `npm run build` pass after every task.

## Review Focus

1. **Clock stops mid-text** → the beat counter keeps going from where it was at the manual BPM, never jumps back;
   pinned in Task 3 (`continues at manual bpm when ticks stop`).
2. **The text on screen is edited** → the screen shows the new text at the next frame (layout cache keyed on the text
   content, not the id); pinned in Task 6 (manual check step) and Task 4 (`wordsOf` is recomputed from the string).
3. **The text on screen is deleted or unticked** → screen goes dark, `S.textIndex` stays right for the others;
   pinned in Task 1 (`posToItem` after removal) and Task 7 (manual check).
4. **Characters the pixel font lacks** (emoji, `œ`, `ß`, CJK) → no crash, base letter or skipped; pinned in Task 5
   (`falls back for unsupported characters`).
5. **Start (`0xFA`) while a text is showing** → counter goes back to 0; steps never go negative and the text restarts
   at its first word; pinned in Task 4 (`never negative when beats < startBeat`).

---

### Task 1: Rotation with three groups

**Files:**

- Create: `src/engine/rotation.js`, `src/engine/rotation.test.js`
- Modify: `src/engine/state.js` (add `textIndex: -1`, `textStart: 0`), `src/store/settings.js` (defaults `texts: []`,
  `textTempo: 'orchid'`, `textBpm: 120`), `src/engine/clips.js:134-160` (`playPos`, `nextClip`),
  `src/engine/notes.js:20-40` (`keepCurrent`, log line), `src/engine/screen/render.js:66-82` (only: treat a text as
  "nothing to draw" for now), `src/engine/actions.js` (`tickMotif`/`tickAllMotifs` unchanged)

**Interfaces:**

- Produces (pure, `rotation.js`):
  - `onPositions(clipsOn: boolean[], textsOn: boolean[], motifsOn: boolean[]): number[]` — ticked positions in order.
  - `nextPos(on: number[], cur: number, shuffle: boolean, rand = Math.random): number` — `-1` if `on` is empty;
    in order: first `> cur`, else `on[0]`; shuffle: random, never `cur` when `on.length > 1`.
  - `posToItem(pos: number, nClips: number, nTexts: number): { kind: 'clip' | 'text' | 'motif', index: number } | null`
  - `itemToPos(item, nClips, nTexts): number` (inverse; `-1` for null).
- Produces (engine, `clips.js`): `playing(): { kind, index } | null` (from `S.clipIndex`, `S.textIndex`,
  `S.genMode`); `playPos()` now counts texts; `nextClip()` sets exactly one of the three indexes (others `-1`) and
  sets `S.textStart = tempo beats` in Task 3 (leave a `// Task 3` placeholder setting `0` now).
- Produces: `textOn(t) => t.on` exported from `clips.js`.

- [ ] **Step 1: Write the failing tests** in `rotation.test.js`:
  - `onPositions([true,false],[true],[false,true])` → `[0, 2, 4]`.
  - `nextPos([0,2,4], 2, false)` → `4`; `nextPos([0,2,4], 4, false)` → `0`; `nextPos([], -1, false)` → `-1`.
  - shuffle with `rand` returning `0` then `0.9`: `nextPos([0,2,4], 0, true, rand)` → `4` (skips `cur`).
  - `posToItem(3, 2, 2)` → `{ kind: 'text', index: 1 }`; `posToItem(4, 2, 2)` → `{ kind: 'motif', index: 0 }`;
    `posToItem(-1, 2, 2)` → `null`; `itemToPos({ kind: 'text', index: 1 }, 2, 2)` → `3`.
  - **(Review Focus 3)** after removing text 0 of 2 while text 1 plays: `posToItem(itemToPos({kind:'text',index:0},
2, 1), 2, 1)` → `{ kind: 'text', index: 0 }` (the index the engine must shift to).
- [ ] **Step 2: Run** `npx vitest run src/engine/rotation.test.js` — expect FAIL (module missing).
- [ ] **Step 3: Implement `rotation.js`**, then rewrite `playPos` / `nextClip` in `clips.js` on top of it (texts from
      `settings.texts`), add `playing()` and `textOn`, and use `playing()` in `notes.js` for `keepCurrent` (a text counts
      as "still shown" if it is ticked) and the log line (`→ text 2/3: "Dans la nuit"`). `render.js`: a playing text
      draws nothing yet (`have = false`).
- [ ] **Step 4: Run** `npm test && npm run lint` — expect all PASS.
- [ ] **Step 5: Manual check** with `npm run dev`: Bliss rotation through clips and motifs works exactly as before;
      the TV frame's channel number still matches.
- [ ] **Step 6: Commit** `feat: rotation with clips, texts and motifs`

### Task 2: Text model

**Files:**

- Create: `src/engine/text/model.js`, `src/engine/text/model.test.js`
- Modify: `src/store/settings.js` (after loading: `settings.texts = loadTexts(saved.texts)`)

**Interfaces:**

- Produces (pure):
  - `MAX_TEXT = 200`, `TEXT_DEFAULTS = { on: true, display: 'auto', speed: 1, font: 'stretched', timing: 'beat' }`
  - `cleanText(s: string): string` — trims, collapses runs of whitespace to one space, cuts at 200.
  - `addText(texts, s, opts = {}): Text[]` — returns a new array with a new text (id = max id + 1, defaults merged),
    or the same array if `cleanText(s)` is empty.
  - `updateText(texts, id, patch): Text[]` — new array; if `patch.text` cleans to empty, returns `texts` unchanged.
  - `removeText(texts, id): Text[]`
  - `loadTexts(saved: unknown): Text[]` — `[]` if not an array; drops entries without a non-empty string `text`;
    fills missing / invalid fields with defaults; fixes duplicate or missing ids.

- [ ] **Step 1: Write the failing tests**: `cleanText('  a   b  ')` → `'a b'`; 250 × `'x'` → length 200;
      `addText([], '   ')` returns the same array; `addText([{id:3,…}], 'Hi').at(-1)` → `{ id: 4, text: 'Hi', on: true,
display: 'auto', speed: 1, font: 'stretched', timing: 'beat' }`; `updateText` does not mutate its input
      (`Object.isFrozen`-style check: compare the original array's first item afterwards); `updateText(t, 1, { text: ' ' })`
      → unchanged; `loadTexts(undefined)` → `[]`; `loadTexts([{ text: 'a', speed: 3 }, { nope: 1 }])` → one text with
      `speed: 1` and an id; `loadTexts([{id:1,text:'a'},{id:1,text:'b'}])` → ids `1` and `2`.
- [ ] **Step 2: Run** `npx vitest run src/engine/text/model.test.js` — expect FAIL.
- [ ] **Step 3: Implement `model.js`** and the one-line load in `settings.js`.
- [ ] **Step 4: Run** `npm test` — expect PASS. Check in the browser that old settings (no `texts`) load fine.
- [ ] **Step 5: Commit** `feat: text model for Bliss texts`

### Task 3: Tempo and MIDI clock

**Files:**

- Create: `src/engine/tempo.js`, `src/engine/tempo.test.js`
- Modify: `src/engine/midi.js` (`onMessage`: handle real-time bytes first, return before logging),
  `src/engine/screen/render.js` (advance the tempo each frame), `src/engine/clips.js` (`nextClip`: `S.textStart =
tempo.beats` when a text comes up)

**Interfaces:**

- Produces (pure factory, `tempo.js`):
  - `createTempo()` → object with
    - `tick(nowMs)`, `start(nowMs)`, `stop()` — from `0xF8`, `0xFA` (`0xFB` = continue: ignore), `0xFC`;
    - `advance(dtSec, nowMs, { source, manualBpm })` — called once per frame;
    - read-only `beats` (number, never decreases except on `start`), `bpm` (number), `fromClock` (boolean).
  - `export const tempo = createTempo()` — the app's instance.
- Behaviour: ticks received since the last `advance` add `ticks / 24` beats; when `source === 'orchid'` and the last
  tick is within 500 ms, beats come only from ticks and `bpm` is the average of the last 24 tick intervals
  (`60000 / (avgMs * 24)`, rounded to 0.1); otherwise `beats += dtSec * manualBpm / 60` and `bpm = manualBpm`,
  `fromClock = false`. `source === 'manual'` ignores ticks for counting.

- [ ] **Step 1: Write the failing tests** (`tempo.test.js`, fake times):
  - manual: `advance(0.5, …, { source: 'manual', manualBpm: 120 })` → `beats` `1`, `fromClock` `false`.
  - clock: 48 ticks 20.833 ms apart then `advance` → `beats` `2`, `bpm` ≈ `120`, `fromClock` `true`.
  - **(Review Focus 1)** `continues at manual bpm when ticks stop`: after the clock case, `advance(0.5, now + 600, {
source: 'orchid', manualBpm: 60 })` → `beats` `2.5`, `fromClock` `false` (never below 2).
  - `start()` → `beats` `0`.
  - `source: 'manual'` with ticks arriving → beats follow `manualBpm`, not the ticks.
- [ ] **Step 2: Run** `npx vitest run src/engine/tempo.test.js` — expect FAIL.
- [ ] **Step 3: Implement `tempo.js`**; in `midi.js`, `if (st >= 0xf8)` → route `0xF8`/`0xFA`/`0xFC` to `tempo` with
      `performance.now()` and `return` (no log); in `render.js` call
      `tempo.advance(S.dt, now, { source: settings.textTempo, manualBpm: settings.textBpm })` next to `setDT`.
- [ ] **Step 4: Run** `npm test && npm run lint` — expect PASS.
- [ ] **Step 5: Manual check** with the Orchid plugged in: note in the commit message body whether clock arrives
      (MIDI log stays clean either way).
- [ ] **Step 6: Commit** `feat: follow the Orchid's MIDI clock, with a manual BPM fallback`

### Task 4: Word stepping

**Files:**

- Create: `src/engine/text/steps.js`, `src/engine/text/steps.test.js`

**Interfaces:**

- Produces (pure):
  - `wordsOf(text: string): string[]` — split on whitespace, no empty words.
  - `stepAt({ beats, startBeat, speed, timing }): number` — `'beat'`: `floor(beats / speed) - floor(startBeat /
speed)`; `'chord'`: `floor((beats - startBeat) / speed)`; both clamped to `≥ 0`.
  - `progressAt(...)`: same inputs, fractional step (for smooth scroll), clamped to `≥ 0`.
  - `pick(list, step)` → `list[step % list.length]` (`''` for an empty list).

- [ ] **Step 1: Write the failing tests**: `wordsOf(' Dans  la nuit ')` → `['Dans','la','nuit']`;
      beat timing, `speed 1`, `startBeat 2.7`: beats `2.7` → `0`, `2.99` → `0`, `3.0` → `1`; chord timing same start:
      `3.0` → `0`, `3.7` → `1`; speed `0.5` and `4` cases; `pick(['a','b','c'], 4)` → `'b'`;
      **(Review Focus 5)** `never negative when beats < startBeat`: `stepAt({ beats: 0, startBeat: 5, speed: 1, timing:
'beat' })` → `0`.
- [ ] **Step 2: Run** `npx vitest run src/engine/text/steps.test.js` — expect FAIL.
- [ ] **Step 3: Implement `steps.js`.**
- [ ] **Step 4: Run** `npm test` — expect PASS.
- [ ] **Step 5: Commit** `feat: word stepping on the beat or from the chord`

### Task 5: Pixel font

**Files:**

- Create: `src/engine/text/pixelFont.js`, `src/engine/text/pixelFont.test.js`

**Interfaces:**

- Produces (pure):
  - `GLYPH_W = 5`, `GLYPH_H = 7`, `ADVANCE = 6` (5 + 1 space).
  - `glyphOf(ch: string): number[] | null` — 7 row bitmasks (bit 4 = leftmost); lowercase → uppercase; supports
    `A–Z 0–9`, space, `. , ! ? ' " - : ; ( ) / & + = # %` and `É È Ê Ë À Â Ç Ô Û Ù Î Ï`; anything else → glyph of
    `ch.normalize('NFD')[0].toUpperCase()` if supported, else `null` (skipped).
  - `pixelWidth(text): number` — `ADVANCE × visible chars − 1` (0 for empty).
  - `pixelScale(text, GW, GH): number` — largest whole scale with `pixelWidth × s ≤ GW` and `GLYPH_H × s ≤ GH × 0.8`;
    `0` if it doesn't fit at scale 1.
  - `drawPixelText(ctx, text, x, y, scale)` — fills white squares (the only non-pure export; tests don't call it).

- [ ] **Step 1: Write the failing tests**: every supported character returns 7 numbers each `< 32`; `glyphOf('a')`
      equals `glyphOf('A')`; **(Review Focus 4)** `falls back for unsupported characters`: `glyphOf('Ã')` equals
      `glyphOf('A')`, `glyphOf('😀')` → `null`, `glyphOf('œ')` → `null` (no throw); `pixelWidth('AB')` → `11`;
      `pixelScale('BLISS', 224, 192)` → `7`; `pixelScale('x'.repeat(40), 224, 192)` → `0`.
- [ ] **Step 2: Run** `npx vitest run src/engine/text/pixelFont.test.js` — expect FAIL.
- [ ] **Step 3: Implement `pixelFont.js`** (glyph shapes: the builder's call; legible at scale 1).
- [ ] **Step 4: Run** `npm test` — expect PASS.
- [ ] **Step 5: Commit** `feat: 5×7 pixel font for Bliss texts`

### Task 6: Drawing texts on the screen

**Files:**

- Create: `src/engine/text/layout.js` (pure Auto rule), `src/engine/text/layout.test.js`,
  `src/engine/screen/textDraw.js`
- Modify: `src/engine/screen/chordText.js` (factor out the stretch), `src/engine/screen/render.js` (draw the text)

**Interfaces:**

- Consumes: `tempo` (Task 3), `wordsOf` / `stepAt` / `progressAt` / `pick` (Task 4), pixel font (Task 5),
  `playing()` (Task 1), `S.textStart`.
- Produces:
  - `layout.js`: `AUTO_MIN_RATIO = 0.5`; `resolveDisplay(display, font, { stretchRatio, pixelFits }): 'fixed' |
'scroll' | 'words'` — `'auto'` → `'fixed'` if (stretched and `stretchRatio ≥ AUTO_MIN_RATIO`) or (pixel and
    `pixelFits`), else `'scroll'`; `'fixed'` + pixel + `!pixelFits` → `'scroll'`; others unchanged.
    (`stretchRatio` = horizontal scale / vertical scale of the stretched text.)
  - `chordText.js`: `drawStretched(segs, { GW, GH, srcX })` used by both `sampleChord` and texts;
    `measureStretched(text, …) → { sx, sy }`.
  - `textDraw.js`: `sampleText(t: Text): boolean` — draws on `S.srcX` and calls `readLum()`; returns `true`.
    Words with Stretched font: each word stretched to fill (like the chord name). Words with Pixel font: the largest
    whole scale that fits, a too-long word centred at scale 1 and cut. Scroll: one line at full height in natural
    proportions (stretched) or pixel scale fitted to height, moving left by one character advance per step,
    positioned from `progressAt`, looping with a gap ≈ screen width. Cache measurements in a `Map` keyed by
    `` `${t.text}|${t.font}|${GW}x${GH}` ``.
  - `render.js`: when `playing()` is a ticked text → `have = sampleText(t)`, `cut = 0.5`.

- [ ] **Step 1: Write the failing tests** (`layout.test.js`): `resolveDisplay('auto','stretched',{stretchRatio:0.9})`
      → `'fixed'`; ratio `0.2` → `'scroll'`; `('auto','pixel',{pixelFits:false})` → `'scroll'`;
      `('fixed','pixel',{pixelFits:false})` → `'scroll'`; `('fixed','stretched',{stretchRatio:0.1})` → `'fixed'`;
      `('words', …)` → `'words'`.
- [ ] **Step 2: Run** `npx vitest run src/engine/text/layout.test.js` — expect FAIL.
- [ ] **Step 3: Implement `layout.js`, the `chordText.js` refactor, `textDraw.js` and the `render.js` branch.**
- [ ] **Step 4: Run** `npm test && npm run lint` — expect PASS; chord names look identical to before (compare a
      screenshot of `C[maj7]` before and after the refactor).
- [ ] **Step 5: Manual check** (temporarily add a text through the console: `set('texts', addText(settings.texts,
'Dans la nuit', { display: 'words' }))`): all four displays × both fonts at Fine, Medium and Coarse; words change
      on the beat at 120 BPM; **(Review Focus 2)** edit the text on screen via `updateText` → the new text appears at
      once; change Pixels while it shows → re-laid out, no stretch artefacts; 60 fps kept (Performance panel).
- [ ] **Step 6: Commit** `feat: draw Bliss texts fixed, scrolling or word by word`

### Task 7: Menu section

**Files:**

- Create: `src/components/menu/TextSection.jsx`
- Modify: `src/components/menu/Menu.jsx` (after `<BlissSection />`), `src/engine/actions.js` (text actions),
  `src/components/menu/BlissSection.jsx` (note mentions texts), `src/components/menu/ClipList.jsx` (count includes
  ticked texts), `src/components/menu/menu.css` (editor rows only if existing classes don't fit),
  `src/hooks/useShortcuts.js` (Esc while the text field has focus cancels the edit, doesn't close the menu)

**Interfaces:**

- Consumes: model functions (Task 2), `tempo` (Task 3), `playing()` (Task 1), controls `Section`, `Row`, `Seg`,
  `RangeRow`, `fmt1` from `controls.jsx`.
- Produces (`actions.js`):
  - `saveNewText(s, opts)` — `set('texts', addText(…))`; switches to Bliss if in Chord mode (like `addClips`).
  - `editText(id, patch)`, `tickText(id, on)`, `deleteText(id)` — if the text affected is on screen and becomes
    unticked / deleted: `S.clipShown = false`, `S.textIndex = -1`; deleting a text before the playing one shifts
    `S.textIndex` down by 1; `clipStore.bump()`.

- [ ] **Step 1: Build `TextSection.jsx`** as in the spec's sketch: title "Bliss texts", fold key `texts`, list rows
      (checkbox, text, summary like `Words · 1 beat`, `NOW`, ✎, ×), "+ New text", editor (`<input type="text"
maxLength={200}>`, Display / Speed / Timing / Font `Seg`s; Speed and Timing only for Scroll and Word by word;
      Cancel / Save; Enter saves, Esc cancels), Tempo `Seg` (Orchid / Manual) + BPM `RangeRow` (40–240), status line
      `Orchid clock: 118 BPM` or `No clock from the Orchid: using 120 BPM` (`Manual: 120 BPM` in manual mode), refreshed
      about once a second (not every frame).
- [ ] **Step 2: Add the actions** and wire the section into `Menu.jsx`; update the Bliss note to "Everything ticked
      takes turns, your clips, texts and the built-in motifs: a new one at each chord." and the ClipList count.
- [ ] **Step 3: Run** `npm test && npm run lint && npm run format:check` — expect PASS.
- [ ] **Step 4: Manual check** in the browser: create, edit, tick, delete; reload → texts and their settings are
      kept; typing letters / Space / Tab / Enter in the field plays no note and triggers no shortcut; Esc cancels the
      edit only; **(Review Focus 3)** delete and untick the text on screen while a chord is held → dark screen, no error,
      next chord continues the rotation; adding a text in Chord mode switches to Bliss.
- [ ] **Step 5: Commit** `feat: Bliss texts section in the menu`

### Task 8: Docs and final check

**Files:**

- Modify: `README.md` (feature list: texts and tempo; file map: `engine/rotation.js`, `engine/tempo.js`,
  `engine/text/`, `screen/textDraw.js`, `menu/TextSection.jsx`)

- [ ] **Step 1: Update the README.**
- [ ] **Step 2: Run** `npm test && npm run lint && npm run format:check && npm run build` — expect all PASS.
- [ ] **Step 3: Commit** `docs: Bliss texts in the README`
