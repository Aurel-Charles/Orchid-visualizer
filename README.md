# Orchid Screen visualizer

[![CI](https://github.com/Aurel-Charles/Orchid-visualizer/actions/workflows/ci.yml/badge.svg)](https://github.com/Aurel-Charles/Orchid-visualizer/actions/workflows/ci.yml)

A recreation of the Orchid V pixel screen in the browser, driven live by a Telepathic Instruments Orchid (or any
MIDI instrument) over Web MIDI. It is the React + Vite rewrite of `orchid-pixel-screen.html`: same look and
behaviour, split into small files.

**Try it**: [orchid-screen.netlify.app](https://orchid-screen.netlify.app), in Chrome.

- **Chord mode** shows the name of the chord you play, stretched across the whole screen, written the way Orchid
  writes it.
- **Bliss mode** plays your clips (videos, photos, webcam) and 10 animated motifs (Blobs, Ripples, Plasma, Earth,
  Moon, Saturn, Hypercube, Radar, Life, Orchid) that react to the notes you hold, plus **your own texts**.
- **Bliss texts**: write texts in the menu; they are saved, and the ticked ones take turns with the clips and motifs
  (clips → texts → motifs). Each text is shown Auto, Fixed, Scrolling, Word by word or Letter by letter, with a
  stretched or a pixel font. Words and scrolling move with the tempo: the Orchid's MIDI clock while it plays, its
  tempo knob when it's stopped, otherwise a BPM you set. A first browser starts with one scrolling text,
  "Let's ABCDEFG".
- **Looks**: screen colours (ORC-1, N20…), pixel size, noise, a TV or Computer frame, a background, and a CRT tube
  effect (curvature, scanlines, glow…) drawn by a WebGL shader.
- **No Orchid?** The computer keyboard works as one (keys 1–8 are the chord pads), and the Demo button plays by
  itself.

## Requirements

- **Node.js** 20.19+ or 22.12+ to develop (`node -v` to check).
- A browser with **Web MIDI** and **WebGL2**: Chrome or Edge. Safari has no Web MIDI, so the Orchid cannot drive the
  screen there (the computer keyboard and the Demo still work).

## Getting started

```bash
npm install        # once: installs the dependencies into node_modules/
npm run dev        # starts the dev server: open http://localhost:5173 in Chrome
```

While `npm run dev` runs, every file you save is reloaded in the browser straight away. `Ctrl + C` stops it.

```bash
npm run build      # builds dist/index.html: one single file that opens with a double-click
```

| Command              | What it does                                                                         |
| -------------------- | ------------------------------------------------------------------------------------ |
| `npm test`           | runs the tests (`*.test.js`): chord names, CCTV curves, rotation, tempo, texts, boot |
| `npm run test:watch` | the same, rerun on every save                                                        |
| `npm run lint`       | looks for errors and unused code (ESLint)                                            |
| `npm run format`     | formats the code (Prettier); `npm run format:check` only checks it                   |

**CI**: on every push to `main` and every pull request, GitHub Actions runs the tests, the lint, the format check
and the build (`.github/workflows/ci.yml`). It only checks; it never deploys.

**Online**: Netlify builds and publishes `main` at [orchid-screen.netlify.app](https://orchid-screen.netlify.app)
after every push. The site is not listed by search engines for now (`noindex` in `index.html`, `public/robots.txt`
and `public/_headers`).

**When the page opens**, the screen plays a short boot animation, like Orchid at power-up: its three-key logo, cut
into thin strips, slides in from the left, each strip a little after the one below. Until the first note, it then
tells you what to do if MIDI isn't working: allow MIDI in the browser, open the page in Chrome, or plug the Orchid in
(or pick an input in Settings ▸ MIDI). A note hides it; it comes back if the MIDI state changes.

**Settings** are saved in the browser (`localStorage`, key `orchid-pixel-screen`). The built page
(`dist/index.html`) and the old `orchid-pixel-screen.html` share them; the dev server (localhost) has its own.
Defaults (for a browser with nothing saved) are in `src/store/settings.js`, and those of the CCTV effect in
`src/store/cctv.js`.

### Other instruments and DAWs

Any MIDI input Chrome can see works: pick it in Settings ▸ MIDI. Notes on any channel but 2 count (channel 2 is
taken as Orchid's bass and ignored), so a usual keyboard on channel 1 names chords and drives Bliss.

From **Logic** (or another DAW) on a Mac: in Audio MIDI Setup, turn the **IAC Driver** on; in Logic, make an
**External MIDI** track whose output is **IAC Driver Bus 1** (channel 1); in the page, pick IAC Driver Bus 1. To
have the texts follow Logic's tempo, send MIDI clock to the IAC bus (Project Settings ▸ Synchronization ▸ MIDI). If
notes double or hang, untick IAC as an input in Logic's MIDI settings, so Logic doesn't hear itself.

### Shortcuts

| Key        | Action                         |
| ---------- | ------------------------------ |
| `Esc`      | close the menu                 |
| `Enter`    | fullscreen                     |
| `Space`    | hide everything but the screen |
| `Tab`      | switch Chord / Bliss           |
| drop files | add clips                      |

Computer keyboard as an Orchid (when enabled in the menu): `1 2 3 4` = Dim, Min, Maj, Sus; `5 6 7 8` = 6, m7, M7, 9;
the letter rows are a piano (QWERTY or AZERTY); `Z` / `X` octave, `C` / `V` velocity. Details at the top of
`src/engine/keyboard.js`.

## How it works

Two parts talk to each other:

- **The engine** (`src/engine/`): plain JavaScript, no React. It listens to MIDI, names the chord, picks the clip
  or motif, and draws the screen 60 times a second. It must be fast, so it stays outside React.
- **The interface** (`src/components/`): React components for the menu, the TV / Computer frames and the
  background.

Between them, the **stores** (`src/store/`): the saved settings and the live state (clips, MIDI, log). The engine
reads and changes them; when it changes one it calls `bump()`, and the components that use it re-render.

Orchid sends chord notes on MIDI channel 3, the bass on channel 2 and performed notes (arp, strum) on channel 1.
The texts' tempo comes from MIDI clock (24 ticks per beat), which Orchid sends while it plays. If no tick arrived in
the last half second, it goes on at the Orchid's last known BPM: the one its tempo knob sends (CC112 on channel 1,
the value being the BPM), or else the last one measured from the clock. Before Orchid has sent either, the menu's
BPM is used. A CC stops at 127 while Orchid's tempo goes to 200, so above 127 the knob only says "127 or more": a BPM
above it measured from the clock is kept, otherwise 127 is used. Pressing play gives the exact tempo again. The MIDI
log says once when a clock starts arriving; the ticks themselves are never logged.

Each frame is made in three steps (`src/engine/screen/render.js`):

1. **The source picture**, small (224 × 192 at Fine): the chord name, the clip or the motif, read as a brightness
   per pixel (`S.lum`, 0–1).
2. **The pixel screen**: each pixel on or off, in the colours of the current look.
3. **The tube** (CCTV effect): a WebGL2 shader draws the screen full size with curvature, scanlines, glow…

Animation uses the real time between frames (`S.dt`, and `DT` in motifs), so it runs at the same speed on a 60 Hz
or a 120 Hz screen. An error in a motif is logged once and the loop carries on; each part of the interface has its
own error boundary.

## Files

```
index.html                    the empty page React mounts into: title, favicon ("WTF" in pixels), noindex
public/                       copied as is: clips/ (default videos), robots.txt, _headers
vite.config.js                Vite settings (single-file build)
eslint.config.js              ESLint rules
.prettierrc.json              Prettier settings
.github/workflows/ci.yml      the CI: tests, lint, format check, build

src/
  main.jsx                    starts React
  App.jsx                     the whole page: background, screen, corner, menu

  store/                      shared data
    createStore.js            the tiny store (value + bump + use)
    settings.js               every setting, loaded and saved (localStorage)
    cctv.js                   the CCTV sliders: curves, defaults, labels
    live.js                   live state: clips, MIDI, log, background files

  engine/                     the engine (no React)
    state.js                  S: the shared state (screen size, notes held, clips, time…)
    chords.js                 chord naming, Orchid style, and the notes of each pad
    notes.js                  notes in → chord name, "new chord", screen on / off
    clips.js                  videos, photos, webcam, and the rotation of clips, texts and motifs
    rotation.js               the rotation's order as plain numbers (tested)
    tempo.js                  the texts' tempo: MIDI clock, the Orchid's BPM, or the manual BPM (tested)
    actions.js                what some menu buttons do (mode, release, size, adding clips, texts…)
    midi.js                   finds the Orchid and listens to it
    keyboard.js               the computer keyboard as an Orchid
    log.js                    the MIDI log shown in the menu
    demo.js                   the Demo button
    screen/
      render.js               the animation loop (the three steps)
      resolution.js           pixel size (Off / Fine / Medium / Coarse) and on-screen size
      sizes.js                the pixel sizes themselves (no page needed, for the tests)
      boot.js                 the boot animation and the MIDI hints shown before the first note
      theme.js                the colours of each look
      chordText.js            text stretched across the screen: the chord name, and the texts
      textDraw.js             the Bliss texts on screen: fixed, scrolling, word or letter by letter
      picture.js              reads the source picture (colours + brightness)
      crt.js                  sends the screen and the settings to the shader
      crt.vert.glsl           the shader, vertex part (a plain rectangle)
      crt.frag.glsl           the shader, pixel part: the whole tube effect
    motifs/
      index.js                the motif list (GEN) and how a motif is drawn each frame
      helpers.js              shared tools (DT, M, ink, field, newChord…)
      land.js                 the continents map (for Earth)
      blobs.js … orchid.js    one file per motif
    text/                     the Bliss texts, as plain data (all tested)
      model.js                a saved text and its settings: add, edit, remove, load
      steps.js                which word now, from the tempo (on the beat or from the chord)
      layout.js               Auto: fixed or scrolling, from the text's size on screen
      pixelFont.js            the 5×7 pixel font (French accents included)

  components/                 the React interface
    ErrorBoundary.jsx         a crash shows a message in place, not a blank page
    Screen.jsx                the canvas, starts the engine (before the first paint: no size jump)
    Frames.jsx, frames.css    the TV and Computer frames
    Corner.jsx                the MIDI light and the menu button
    background/               the background (colour, video, photo) and its storage (IndexedDB)
    menu/                     the settings panel, one file per section (TextSection.jsx: the texts and the
                              tempo; AboutSection.jsx: what the page is and the GitHub link), plus shared
                              controls. Icons: Lucide (lucide-react), and Simple Icons for the GitHub mark

  hooks/useShortcuts.js       keyboard shortcuts, keys → piano, drag and drop
  styles/                     fonts (Geist, self-hosted) and base styles
```

## Creating a motif

A motif is one function in its own file in `src/engine/motifs/`. Adding one takes two steps, and the menu lists it
by itself.

### 1. Write the file

`src/engine/motifs/bars.js`, a complete example: one bar per note held, its height following how hard the note was
played; each new chord changes the colour and flashes the screen.

```js
import { S } from '../state.js';
import { M, DT, ink, newChord, lastKick } from './helpers.js';

const COLOURS = [
  [255, 90, 140],
  [90, 200, 255],
  [255, 210, 80],
];

// Bars: one bar per note held, as tall as the note is loud. Each chord changes the colour and flashes.
// (v: the notes held, D: the colour picture to fill, e: how hard you play 0–1, k: 1 at each chord, then fading)
export default function bars(v, D, e, k) {
  const { GW, GH, srcX: c } = S; // what this motif uses from the shared state (engine/state.js)
  const s = M.bars || (M.bars = { lastK: lastKick(), colour: 0, phase: 0 });
  if (newChord(s)) s.colour = (s.colour + 1) % COLOURS.length;
  s.phase += DT * (1 + 3 * e); // moves faster when you play harder

  c.fillStyle = ink([0, 0, 0], 0);
  c.fillRect(0, 0, GW, GH);

  const notes = [...v].sort((a, b) => a.note - b.note);
  const w = GW / Math.max(1, notes.length);
  notes.forEach((p, i) => {
    const h = GH * (0.2 + 0.7 * p.vel) * (0.9 + 0.1 * Math.sin(s.phase * 3 + i));
    c.fillStyle = ink(COLOURS[s.colour], 0.4 + 0.6 * p.vel);
    c.fillRect(i * w + w * 0.15, GH - h, w * 0.7, h);
  });

  if (k > 0.01) {
    c.fillStyle = ink([255, 255, 255], 1, k * 0.5);
    c.fillRect(0, 0, GW, GH);
  }
  return false; // drawn on the canvas: the engine reads its brightness
}
```

### 2. Register it

In `src/engine/motifs/index.js`, import it and add it to `GEN`. The key is the name shown in the menu, and the
order of `GEN` is the order of the menu and of the rotation:

```js
import bars from './bars.js';

export const GEN = {
  Blobs: blobs,
  // …
  Orchid: orchid,
  Bars: bars,
};
```

Save: with `npm run dev` running, switch to Bliss and **Bars** is in the list.

### What a motif receives

`motif(v, D, e, k)` is called once per frame while it is on screen:

| Argument | What it is                                                                                                                                                              |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `v`      | the notes held: an array of `{ ch, note, vel }` (`note` = MIDI number, `vel` = 0–1, `ch` = channel). After release, the last notes stay (Keep / Hold). It can be empty. |
| `D`      | a colour picture (`GW × GH`, 4 bytes per pixel) to fill if you draw pixel by pixel                                                                                      |
| `e`      | how much is being played, 0–1 (sum of velocities)                                                                                                                       |
| `k`      | 1 at each new chord, fading to 0 within about half a second                                                                                                             |

From the shared state `S` (`src/engine/state.js`): `GW`, `GH` (the source picture size, which changes with the
Pixels setting), `t` (time in seconds), `srcX` (the canvas 2D context to draw on), `lum` (brightness per pixel),
`kicks` (the times of the last chords).

### Two ways to draw

- **On the canvas** (`S.srcX`, as above): use the usual canvas tools, then `return false`. The engine reads the
  brightness of the canvas. Good for shapes, lines, text. Examples: Radar, Hypercube, Orchid.
- **Pixel by pixel**: fill `S.lum` (brightness 0–1 per pixel) and, in the Original look, the colours in `D`, then
  `return true`. The easy way is `field(D, f, col)` from `helpers.js`: `f(x, y)` returns the brightness at each
  point (x, y from 0 to 1) and `col(b)` its colour. Example, a whole motif in a few lines:

  ```js
  import { S } from '../state.js';
  import { field } from './helpers.js';

  // Waves: horizontal waves, one per note held.
  export default function waves(v, D, e, k) {
    const { t } = S;
    return field(
      D,
      (x, y) => {
        let b = 0;
        for (const p of v) b += p.vel * Math.sin(y * (6 + (p.note % 12)) + x * 3 + t * 2);
        return 0.5 + 0.5 * Math.tanh(b) * (0.6 + 0.4 * k);
      },
      b => [40 + 200 * b, 80 + 120 * b, 255 * b],
    );
  }
  ```

  For full control, write each pixel with `put(D, i, r, g, b)` and `S.lum[i]` yourself (Earth, Moon, Life).

### Rules to follow

- **Colours through `ink(rgb, l, a)`**. In the Original look it gives the colour `rgb`; in the other looks a grey of
  brightness `l` (0 black … 1 white), which becomes on / off pixels. Always choose `l` with care: it is what most
  looks show.
- **Movement times `DT`** (seconds since the last frame), never a fixed step per frame. Otherwise the motif runs
  twice as fast on a 120 Hz screen. For a damping like `x *= 0.95` per frame, write
  `x *= Math.pow(0.95, DT * 60)`.
- **State in `M.yourMotif`**, created on first use: `M.bars || (M.bars = { … })`. `M` is emptied when the Pixels
  size changes, so the motif starts again at the new size.
- **Sizes relative to the screen**: use `GW`, `GH`, or a unit like `u = GH / 192`, never fixed pixel values.
- **React to chords** with `k` (a fading pulse), or with `newChord(s)` (true once per chord; start the state with
  `lastK: lastKick()`).
- **Handle `v` being empty** (no note yet): the motif must still draw something.
- **Stay fast**: the motif runs 60 times a second. Do not create arrays or objects inside per-pixel loops; prepare
  heavy things once and keep them in `M`.
- **Do not rename a motif lightly**: settings remember unticked motifs by name.

## Other changes

- **A menu text**: `src/components/menu/…Section.jsx`
- **A look's colours**: `src/engine/screen/theme.js`
- **The CCTV defaults**: `CCTV_DEFAULT` in `src/store/cctv.js`
- **Chord naming**: `src/engine/chords.js`, with its tests in `chords.test.js`

## Credits

Made by Aurel. Fan-made, not affiliated with Telepathic Instruments.
