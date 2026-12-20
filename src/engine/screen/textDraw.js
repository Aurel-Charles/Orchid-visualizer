// Bliss texts on the screen: fixed, scrolling, word by word or letter by letter, with the stretched or the pixel font.
// Words and scrolling move with the tempo (tempo.js), counted from when the text came up (S.textStart).
import { S } from '../state.js';
import { readLum } from './picture.js';
import { tempo } from '../tempo.js';
import { plainSegs, measureSegs, stretchScales, clearSource, drawSegs } from './chordText.js';
import { wordsOf, lettersOf, stepAt, progressAt, pick, scrollX } from '../text/steps.js';
import { GLYPH_H, ADVANCE, pixelWidth, pixelScale, drawPixelText } from '../text/pixelFont.js';
import { resolveDisplay } from '../text/layout.js';

// Measuring text with the canvas costs a little: done once per text and screen size, not every frame.
// Keyed by the text itself, so an edited text is measured again.
const cache = new Map();
function cached(key, make) {
  if (!cache.has(key)) {
    if (cache.size > 300) cache.clear();
    cache.set(key, make());
  }
  return cache.get(key);
}
const measured = str => cached(`m|${str}|${S.GW}x${S.GH}`, () => measureSegs(plainSegs(str)));

// What decides how a text is shown: how squashed it would be stretched, how big it fits in pixels, its words
function infoOf(str) {
  return cached(`i|${str}|${S.GW}x${S.GH}`, () => {
    const m = measured(str);
    const { sx, sy } = stretchScales(m);
    return {
      stretchRatio: m.w ? sx / sy : 1,
      pixelScale: pixelScale(str, S.GW, S.GH),
      words: wordsOf(str),
      letters: lettersOf(str),
    };
  });
}

// The whole string over the screen: stretched to fill it, or in pixels as big as fits
// (a pixel word too long for the screen stays at scale 1, centred and cut at both edges)
function drawFit(str, pixel) {
  const { GW, GH, srcX } = S;
  if (pixel) {
    const s = pixelScale(str, GW, GH) || 1;
    const x = Math.round((GW - pixelWidth(str) * s) / 2),
      y = Math.round((GH - GLYPH_H * s) / 2);
    drawPixelText(srcX, str, x, y, s);
    return;
  }
  const m = measured(str);
  if (!m.w) return;
  const { sx, sy, margin } = stretchScales(m);
  drawSegs(m, sx, sy, margin, margin);
}

// The string moving right to left (reversed: left to right), one character per step, looping with a screen-wide gap
function drawScroll(str, pixel, progress, reverse) {
  const { GW, GH, srcX } = S;
  let width, step, place;
  if (pixel) {
    const s = Math.max(1, Math.floor((GH * 0.4) / GLYPH_H)); // letters about 40% of the screen's height
    width = pixelWidth(str) * s;
    step = ADVANCE * s;
    place = x => drawPixelText(srcX, str, x, Math.round((GH - GLYPH_H * s) / 2), s);
  } else {
    const m = measured(str);
    if (!m.w) return;
    const { margin, sy } = stretchScales(m); // full height, natural proportions (sx = sy)
    width = m.w * sy;
    step = width / Math.max(1, [...str].length);
    place = x => drawSegs(m, sy, sy, x, margin);
  }
  place(Math.round(scrollX({ progress, step, width, screen: GW, reverse })));
}

// Draw the text t ({ text, display, speed, font, timing, reverse }) into the source picture
export function sampleText(t) {
  clearSource();
  if (tempo.beats < S.textStart) S.textStart = tempo.beats; // the Orchid's Start put the count back to 0: begin again
  const pixel = t.font === 'pixel';
  const info = infoOf(t.text);
  const mode = resolveDisplay(t.display, t.font, info);
  const pos = { beats: tempo.beats, startBeat: S.textStart, speed: t.speed, timing: t.timing };
  if (mode === 'words' || mode === 'letters') drawFit(pick(info[mode], stepAt(pos), t.reverse), pixel);
  else if (mode === 'scroll') drawScroll(t.text, pixel, progressAt(pos), t.reverse);
  else drawFit(t.text, pixel);
  readLum();
  return true;
}
