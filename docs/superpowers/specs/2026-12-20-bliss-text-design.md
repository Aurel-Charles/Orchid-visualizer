# Bliss texts: design

Status: draft after the builder check, waiting for Aurel's approval. Branch: `feat/bliss-text`.

## Intent

Bliss mode today rotates through clips (videos, photos, webcam) and 10 built-in motifs: a new item at each new chord.
Aurel wants a third kind of item: **texts he writes himself**, saved with their own settings, that enter the Bliss
rotation like a clip or a motif.

The use he described: he holds a chord, the rotation lands on a text, and **for as long as the chord is held** the
phrase shows **word by word, in time with the tempo, looping**. The tempo comes from the Orchid (MIDI clock) or from a
BPM he sets. The next chord moves the rotation on, as it does today.

## Goals

- Create, edit, tick / untick, delete texts in a new **Text** section of the menu.
- Texts are **saved** in the browser (they survive a reload, unlike user clips).
- Each ticked text is **one item in the rotation**, between clips and motifs: clips → texts → motifs.
- Four display modes per text:
  - **Auto** (default): Fixed if the text fits legibly on screen, otherwise Scroll.
  - **Fixed**: the whole text stretched over the screen, like the chord name.
  - **Scroll**: the text moves right to left, looping, like an LED ticker.
  - **Word by word**: one word at a time, advancing with the tempo, looping while the text is on screen.
- **Tempo**, shared by all texts:
  - source **Orchid**: follow incoming MIDI clock (24 ticks per beat);
  - source **Manual**: a BPM setting;
  - in Orchid mode, with no clock arriving, fall back to the manual BPM (the text never freezes).
- **Speed per text**, relative to the tempo: one step every ½, 1, 2 or 4 beats (a step = one word, or one character of
  scroll).
- **Timing per text** (Aurel: both are interesting, make it a setting):
  - **On the beat** (default): the first word shows at once when the text comes up, then words change on the tempo's
    beat grid (so in time with the Orchid; the first word may last less than a full step);
  - **From the chord**: steps are counted from the moment the text came up (a word every N beats after the chord).
- Two fonts per text: **Stretched** (Helvetica stretched to fill the screen, like Chord mode; default) and **Pixel**
  (a bitmap font drawn for the grid, sharp even at Coarse).
- On release, texts follow the existing **When released** setting (Keep / Hold: keeps looping; Off: screen goes dark).

## Non-goals (v1)

- Colours, sizes or positions per text; several lines on screen at once; animations other than the four modes.
- Syncing words to song position (MIDI Song Position Pointer) or to the start of a bar.
- Import / export of texts; sending MIDI clock out.
- A "play this text now" preview button (the rotation and ticking cover testing).

## Anti-goals (a failure even if it works)

- **Typing a text plays notes or triggers shortcuts** (Space hides the screen, Tab switches mode, letters play the
  computer-keyboard Orchid). `useShortcuts.js` already ignores `<input>` but **not `<textarea>`**: the editor must be
  covered.
- **The MIDI log floods** with clock messages (24 per beat): clock ticks are never logged.
- **Text unreadable at Fine** (224 × 192): Auto must not squash a long sentence into a thin smear.
- **Breaking the shared settings**: the old `orchid-pixel-screen.html` reads the same localStorage key. New keys are
  fine (it ignores them); existing keys keep their meaning.
- **Frame drops**: measuring and laying out a text must not happen from scratch every frame in a way that costs more
  than drawing the chord name does today.

## Constraints from the existing code

- Rotation lives in `src/engine/clips.js`: `nextClip()` builds the list of ticked positions (clips `0…n-1`, then
  motifs `n…`), `playPos()` gives the current one, `S.clipIndex` / `S.genMode` say what plays (-1 = none).
- `src/engine/notes.js` calls `nextClip()` on a new chord, except in Hold mode while the current item is still shown
  (`keepCurrent`), and logs what was chosen.
- `src/engine/screen/render.js` draws the current clip (threshold from its average brightness + Contrast) or motif
  (ordered dithering, `cut = -1`). Text is drawn with the same path as the chord name (`sampleChord`, which draws on
  `S.srcX` then `readLum()`), and should be thresholded the same way the chord name is (`cut = 0.5`).
- `src/engine/screen/chordText.js` stretches a string to fill the screen; its `[bracket]` syntax makes superscripts.
  User text must be drawn literally (brackets are just characters).
- Settings: `src/store/settings.js`, saved to localStorage key `orchid-pixel-screen` on every `set()` / `touch()`.
  Components must not mutate settings objects in place (see `setFold`, `CctvSection`): new arrays / objects.
- `S.dt` / `DT` hold the real frame time; anything time-based must use them (60 Hz and 120 Hz screens).
- MIDI parsing: `src/engine/midi.js` `onMessage`, today only note on / off and CC. Web MIDI delivers system real-time
  messages (`0xF8` clock, `0xFA` start, `0xFB` continue, `0xFC` stop) without sysex permission.
- **Unknown, to check with the real Orchid:** whether the Orchid sends MIDI clock over USB, and when (always, or only
  while its arpeggiator / sequencer runs). The fallback to the manual BPM covers both answers.

## Approaches considered

- **A. Texts as a new clip kind** inside `S.clips` (`kind: 'text'`). Rotation, ticking and NOW would work at once, but
  the clip list isn't saved (texts would have to be re-inserted at load), "Remove all" would delete texts, and a text
  editor does not belong in a list built for files.
- **B. Texts as a third group in the rotation** (chosen): own saved list in settings, own menu section, rotation order
  clips → texts → motifs. Costs a change to the rotation code (three groups instead of two), but each kind stays
  clean.
- **C. A single "Text" motif** reading the texts from settings. Least work, but all texts share one rotation slot and
  can't be ticked one by one: it does not match the request. Dropped.

Aurel chose **B**.

## Design

### Data (settings)

```js
texts: [
  // id: a number unique within texts; text: what was typed (trimmed, max 200 characters)
  { id: 1, text: 'Dans la nuit', on: true, display: 'auto', speed: 1, font: 'stretched', timing: 'beat' },
],
textTempo: 'orchid',   // 'orchid' (MIDI clock, falls back to textBpm) | 'manual'
textBpm: 120,          // 40–240
```

- `display`: `'auto' | 'fixed' | 'scroll' | 'words'`.
- `speed`: beats per step, `0.5 | 1 | 2 | 4`.
- `font`: `'stretched' | 'pixel'`.
- `timing`: `'beat'` (on the beat grid) | `'chord'` (counted from when the text came up).
- Every change replaces the array (`set('texts', …)`), never mutates it.
- An empty text (after trimming) is not saved.

### Engine

- **`S.textIndex`** (new, in `state.js`): index into `settings.texts` of the text on screen, -1 if none.
- **Rotation** (`clips.js`): positions become clips `0…n-1`, texts `n…n+T-1`, motifs `n+T…`. `playPos()`,
  `nextClip()` and the "what is playing" checks (`notes.js` `keepCurrent`, the log line, `render.js`, the menu's NOW
  marks, the TV frame's channel number in `Frames.jsx`, which also uses `playPos()`) use one shared helper rather than each re-deriving it, so adding a fourth group later is one change.
  Unticking or deleting the text on screen makes the screen go dark, as unticking a clip does today. Deleting a text
  keeps `S.textIndex` pointing at the right text (same care as `dropClip`).
- **When a text comes up**, its start beat is recorded; word-by-word starts on the first word and scroll starts from
  the right edge each time it appears.
- **Tempo** (new `src/engine/tempo.js`):
  - `midi.js` passes `0xF8` / `0xFA` / `0xFC` to it, before the note handling, and never logs them.
  - It keeps a running **beat counter** `beats` (its fractional part is the phase within the beat) advanced every frame: by received ticks / 24 when the clock is alive (a tick in
    the last 0.5 s), otherwise by `DT × bpm / 60` with `bpm = textBpm`.
  - It exposes the current BPM and where it comes from (clock or manual), estimated from the recent tick intervals
    (averaged so it doesn't jitter), for the menu to show.
  - `0xFA` (start) resets the counter to 0, so the beat grid lines up with the Orchid's start. With no clock, the
    grid is simply the manual BPM's, running continuously.
- **Drawing** (new `src/engine/screen/textDraw.js`):
  - The current step depends on the text's timing:
    - **On the beat**: step 0 from the moment the text comes up until the next grid boundary
      (`floor(beats / speed)` changes), then one step per boundary: `step = floor(beats / speed) - floor(startBeat / speed)`.
    - **From the chord**: `step = floor((beats - startBeat) / speed)`.
  - **Fixed**: the whole text with the chosen font, fit to the screen.
  - **Word by word**: words split on whitespace; word = `words[step % words.length]`. With the Stretched font, **each word
    is stretched on its own to fill the screen**, exactly like the chord name (Aurel's choice: punchy, Orchid-like; a
    short word becomes a wide block, a long one is squashed, and the size changes from word to word). The Auto
    legibility rule does not apply to single words.
  - **Scroll**: the text on one line, moving left by one character width per step, smoothly between steps (position
    interpolated from the fractional step), looping with a gap of about the screen width.
  - **Auto**: Fixed if the text fits legibly, otherwise Scroll. "Legibly" = the stretched text's horizontal scale is at
    least about half its vertical scale (a squash below that is unreadable at Fine). The exact threshold is tuned by
    eye at Fine and Medium.
  - **Stretched font**: reuse the stretching code from `chordText.js` (factored into a shared function that both use),
    without the bracket / superscript parsing. In Scroll mode, the text keeps its natural proportions at full screen
    height instead of being squashed to the width.
  - **Pixel font**: a built-in 5 × 7 bitmap font (no dependency), uppercase A–Z, digits, common punctuation, and the
    French accented capitals (É È Ê Ë À Â Ç Ô Û Ù Î Ï). Lowercase is drawn as uppercase; other characters are reduced
    to their base letter (`normalize('NFD')`) or skipped. Scaled by a whole number of screen pixels so it stays sharp;
    vertically centred. When the text does not fit across the screen at scale 1 (about 37 characters at Fine, 26 at
    Medium, 18 at Coarse): in **Fixed** and **Auto** it **scrolls** instead; in **Word by word** a word that is too
    long (rare) is drawn centred and cut at both edges.
  - Layout work (measuring, splitting words, rasterising the pixel font) is cached per text and per screen size, not
    redone every frame.
- **Rendering**: `render.js` draws the current text when Bliss is showing (`S.lit || S.clipShown`) and thresholds it
  like the chord name. In the Original look, text is white on black (it has no colours of its own).

### Menu

A new **Bliss texts** section right after **Bliss clips** (`TextSection.jsx`), foldable like the others:

```
Bliss texts                                   2 / 3 on
 [x] Dans la nuit          Words · 1 beat   NOW   ✎ ×
 [x] BLISS                 Auto                   ✎ ×
 [ ] Bienvenue au Charl…   Scroll · ½             ✎ ×
 [ + New text ]

 ── editor (when adding or ✎) ──────────────────────
 [ Dans la nuit                                    ]
 Display  [Auto][Fixed][Scroll][Word by word]
 Speed    [½][1][2][4] beats      (Scroll and Word by word only)
 Timing   [On the beat][From the chord]   (Scroll and Word by word only)
 Font     [Stretched][Pixel]
                                   [Cancel] [Save]

 Tempo    [Orchid][Manual]      BPM ──●──── 120
 Orchid clock: 118 BPM          (or: "No clock from the Orchid: using 120 BPM")
```

- The text field is an `<input type="text">` (single line, `maxLength` 200), so the existing shortcut guard covers it.
  If a `<textarea>` is ever used, the guard in `useShortcuts.js` must be extended to it.
- `Enter` in the field saves, `Esc` cancels (and must not close the menu while editing).
- The Bliss clips note ("Everything ticked takes turns…") and the clip list count mention texts too.
- Adding a text while in Chord mode switches to Bliss, as adding a clip does (`actions.js`).

### Tests (Vitest)

- Rotation order and skipping with clips, texts and motifs ticked in various combinations, in order and shuffle.
- Word stepping: step → word, looping, speed ½ / 1 / 2 / 4, both timings (on the beat: first word at once, then
  changes on grid boundaries; from the chord: every N beats after the start).
- Tempo: BPM estimated from tick intervals; fallback to manual when ticks stop; start resets the phase.
- Auto: a short word → Fixed, a long sentence → Scroll at Fine; Pixel font: a text wider than the screen at scale 1
  scrolls (Fixed and Auto).
- Pixel font: every character it claims to support has a glyph; accented letters fall back correctly.
- Settings: texts survive a save / load round trip; old settings without `texts` load with an empty list.

### Docs

README: the Text section, its settings and the tempo source, in the feature list and the file map.

## Left to the builder

- Exact Auto threshold and scroll gap, tuned by eye.
- (Designer's call, Aurel can change it) Timing is per text, next to Speed, rather than one global setting.
- The pixel font's glyph shapes.
- The BPM smoothing method.
- Styling of the editor, reusing the existing menu controls (`Seg`, `RangeRow`, `Row`, pill buttons).
