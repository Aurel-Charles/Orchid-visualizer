// The animation loop: at each screen refresh (60 or 120 times a second), make the picture and draw it.
// Everything that moves uses the real time between frames (S.dt), so speeds are the same at any refresh rate.
//   1. the source picture: chord name (Chord mode), clip or motif (Bliss)  → S.lum, S.srcRGB
//   2. the pixel screen: each pixel on or off (or its colour, ORIGINAL look) → S.lowC
//   3. the tube on top (crt.js) → the canvas on the page
import { S } from '../state.js';
import { settings } from '../../store/settings.js';
import { current, sampleClip } from '../clips.js';
import { MOTIFS, motifOn, sampleGen } from '../motifs/index.js';
import { sampleChord } from './chordText.js';
import { sampleText } from './textDraw.js';
import { curTheme } from './theme.js';
import { setRes, resize } from './resolution.js';
import { present } from './crt.js';
import { setDT } from '../motifs/helpers.js';
import { tempo } from '../tempo.js';
import { log } from '../log.js';
import { midiStore } from '../../store/live.js';
import { bootPhase, drawLogo, midiHint, drawLines } from './boot.js';

// 4×4 ordered dithering (Bayer): turns greys into a regular pattern of on / off pixels (used by the motifs)
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);

// Noise: a big table of random numbers made once, read from a random place each frame. Much cheaper than
// calling Math.random() for every pixel (up to 270 000 per frame with Pixels Off), and it looks the same.
const NOISE = new Float32Array(1 << 18).map(() => Math.random() - 0.5),
  NMASK = NOISE.length - 1;

// a colour [r, g, b] as one 32-bit number, to write a whole pixel at once (byte order: r, g, b, a)
const pack = c => ((255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0;
const view32 = a => new Uint32Array(a.buffer, a.byteOffset, a.length >> 2);

let frame = 0,
  lastNow = 0,
  lastError = '';

// When the page opens: the boot animation once, then the MIDI hint while the screen is idle.
// A note ends both; the hint comes back if the MIDI state changes (Orchid unplugged…).
let bootT0 = null,
  bootOver = false,
  hintGone = false,
  hintState = '';

// Draws the boot animation or the MIDI hint into S.lum when the screen has nothing else to show. True if it did.
function drawIdle() {
  const { GW, GH, lum } = S,
    state = midiStore.value.state;
  if (state !== hintState) {
    hintState = state;
    hintGone = false;
  }
  if (bootT0 === null) bootT0 = S.t;
  const b = bootOver ? null : bootPhase(S.t - bootT0);
  if (b && b.phase === 'done') bootOver = true;
  if (b && b.phase === 'dark') return false;
  const hint = !hintGone && midiHint(state);
  if (bootOver && !hint) return false;
  lum.fill(0);
  if (!bootOver) drawLogo(lum, GW, GH, b.p);
  else drawLines(lum, GW, GH, hint);
  return true;
}

// One frame. The next one is asked for first: if something goes wrong in this frame (a motif, a clip…),
// the error goes to the MIDI log (once) and the screen keeps running, rather than freezing during a show.
function render(now) {
  frame = requestAnimationFrame(render);
  try {
    drawFrame(now);
  } catch (e) {
    const msg = String((e && e.message) || e);
    if (msg !== lastError) {
      lastError = msg;
      log('! screen error: ' + msg);
      console.error(e);
    }
  }
}

function drawFrame(now) {
  // real time since the last frame; at most 0.1 s, so coming back to a hidden tab doesn't make things jump
  S.dt = lastNow ? Math.min(0.1, Math.max(0, (now - lastNow) / 1000)) : 1 / 60;
  lastNow = now;
  S.t += S.dt;
  setDT(S.dt);
  tempo.advance(S.dt, now, { source: settings.textTempo, manualBpm: settings.textBpm });
  const { GW, GH, lum } = S,
    th = curTheme(),
    d = S.img.data;
  let have = false,
    cut = 0.5,
    gen = false;
  if (settings.mode === 'chord' && S.chordText && (S.lit || S.clipShown)) {
    sampleChord(S.chordText);
    have = true;
  }
  // Bliss: show the clip or motif while notes are held, and after release in Keep / Hold
  if (settings.mode === 'bliss' && (S.lit || S.clipShown)) {
    const c = current();
    if (c && c.on) {
      have = sampleClip(c);
      // threshold: the clip's average brightness (so dark and bright clips both show), + Contrast
      if (have) {
        let m = 0;
        for (let i = 0; i < lum.length; i++) m += lum[i];
        cut = Math.min(0.8, Math.max(0.2, m / lum.length)) + settings.thr / 100;
      }
    } else if (S.textIndex >= 0 && settings.texts[S.textIndex]?.on) {
      have = sampleText(settings.texts[S.textIndex]); // thresholded like the chord name (cut 0.5)
    } else if (S.genMode >= 0 && motifOn(MOTIFS[S.genMode])) {
      sampleGen();
      have = true;
      gen = true;
      cut = -1;
    } // motif: -1 → ordered dithering
  }
  let idle = false; // the boot animation or the MIDI hint
  if (have) bootOver = hintGone = true;
  else have = idle = drawIdle();
  const noiseAmt = Math.pow(settings.noise / 100, 2) * 0.5; // curved: fine control on light noise
  // ORIGINAL look: the clip or motif keeps its own colours, just made of big pixels
  const original =
    settings.theme === 'Original' && have && !idle && (cut >= 0 || gen) && S.srcRGB && S.srcRGB.length === GW * GH * 4;
  const px = view32(d),
    ON = pack(th.on),
    OFF = pack(th.off);
  if (original) {
    // the source's own colours, fully opaque
    const src = view32(S.srcRGB);
    for (let i = 0; i < px.length; i++) px[i] = src[i] | 0xff000000;
  } else if (!have)
    px.fill(OFF); // dark screen
  else {
    let n = (Math.random() * NOISE.length) | 0;
    for (let y = 0, i = 0; y < GH; y++) {
      const row = (y & 3) * 4;
      for (let x = 0; x < GW; x++, i++) {
        const r = NOISE[n++ & NMASK] * noiseAmt; // noise: edges fizz like Orchid V
        const on = cut < 0 ? lum[i] > 0.02 && lum[i] > BAYER[row + (x & 3)] + r * 0.5 : lum[i] > cut + r;
        px[i] = on ? ON : OFF;
      }
    }
  }
  S.lx.putImageData(S.img, 0, 0);
  present();
}

// Called by <Screen> when the canvas appears on the page, and when it goes
export function startScreen(canvas) {
  S.screen = canvas;
  setRes(settings.res);
  addEventListener('resize', resize);
  cancelAnimationFrame(frame);
  lastNow = 0;
  frame = requestAnimationFrame(render);
}

export function stopScreen() {
  cancelAnimationFrame(frame);
  removeEventListener('resize', resize);
}
