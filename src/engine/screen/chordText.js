// Text stretched to fill the screen, like Orchid V's chord name. Used by Chord mode (sampleChord) and by the
// Bliss texts (textDraw.js), which also draw it at its natural proportions to scroll it.
import { S } from '../state.js';
import { readLum } from './picture.js';

const font = px => `500 ${px}px "Helvetica Neue", Helvetica, Arial, sans-serif`;

// Chord names like "D[♭]m[7]": plain parts full size, [bracketed] parts small and raised
export const parseChord = text =>
  text
    .split(/(\[[^\]]*\])/)
    .filter(Boolean)
    .map(p => (p[0] === '[' ? { t: p.slice(1, -1), sup: true } : { t: p, sup: false }));

// Any other text: one plain part, brackets and all
export const plainSegs = text => [{ t: text, sup: false }];

// Lay the parts out left to right at the screen's height (font size F = GH): their places, the total width w,
// the height of the capitals and the depth below the baseline
export function measureSegs(segs) {
  const { GH, srcX } = S;
  const F = GH,
    SF = F * 0.5,
    gap = F * 0.03;
  srcX.textBaseline = 'alphabetic';
  srcX.textAlign = 'left';
  srcX.font = font(F);
  const capH = srcX.measureText('H').actualBoundingBoxAscent;
  let desc = 0,
    x = 0;
  const laid = segs.map(s => {
    srcX.font = font(s.sup ? SF : F);
    const m = srcX.measureText(s.t);
    const g = { ...s, left: m.actualBoundingBoxLeft, w: m.actualBoundingBoxRight + m.actualBoundingBoxLeft };
    g.asc = m.actualBoundingBoxAscent;
    if (!s.sup) desc = Math.max(desc, m.actualBoundingBoxDescent);
    g.x = x + (s.sup ? gap : 0);
    x = g.x + g.w;
    return g;
  });
  return { segs: laid, w: x, capH, desc, F, SF };
}

// The scales that stretch measured text to fill the screen inside a small margin
export function stretchScales(m) {
  const { GW, GH } = S;
  const margin = Math.round(GW * 0.04);
  return {
    sx: (GW - margin * 2) / m.w,
    sy: (GH - margin * 2) / (m.capH + Math.max(0, m.desc)),
    margin,
  };
}

// A black source picture
export function clearSource() {
  const { GW, GH, srcX } = S;
  srcX.setTransform(1, 0, 0, 1, 0, 0);
  srcX.fillStyle = '#000';
  srcX.fillRect(0, 0, GW, GH);
}

// Draw measured text in white, scaled by sx × sy, its left edge at x0 and the top of its capitals at top
export function drawSegs(m, sx, sy, x0, top) {
  const { srcX } = S;
  srcX.fillStyle = '#fff';
  srcX.setTransform(sx, 0, 0, sy, x0, top + m.capH * sy);
  for (const g of m.segs) {
    srcX.font = font(g.sup ? m.SF : m.F);
    srcX.fillText(g.t, g.x + g.left, g.sup ? -m.capH + g.asc : 0); // superscript: top-aligned with the capitals
  }
  srcX.setTransform(1, 0, 0, 1, 0, 0);
}

// Fill the screen with the text, stretched
export function drawStretched(segs) {
  clearSource();
  const m = measureSegs(segs);
  if (!m.w) return;
  const { sx, sy, margin } = stretchScales(m);
  drawSegs(m, sx, sy, margin, margin);
}

// Chord mode: the chord name stretched to fill the screen
export function sampleChord(text) {
  drawStretched(parseChord(text));
  readLum();
}
