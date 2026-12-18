// Chord mode: the chord name stretched to fill the screen, like Orchid V.
import { S } from '../state.js';
import { readLum } from './picture.js';

// text like "D[♭]m[7]": plain parts full size, [bracketed] parts small and raised
export function sampleChord(text) {
  const { GW, GH, srcX } = S;
  const segs = text
    .split(/(\[[^\]]*\])/)
    .filter(Boolean)
    .map(p => (p[0] === '[' ? { t: p.slice(1, -1), sup: true } : { t: p, sup: false }));
  srcX.setTransform(1, 0, 0, 1, 0, 0);
  srcX.fillStyle = '#000';
  srcX.fillRect(0, 0, GW, GH);
  const margin = Math.round(GW * 0.04),
    F = GH,
    SF = F * 0.5,
    gap = F * 0.03;
  const font = px => `500 ${px}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
  srcX.textBaseline = 'alphabetic';
  srcX.textAlign = 'left';
  srcX.font = font(F);
  const capH = srcX.measureText('H').actualBoundingBoxAscent;
  let desc = 0,
    x = 0;
  for (const g of segs) {
    // lay the parts out left to right
    srcX.font = font(g.sup ? SF : F);
    const m = srcX.measureText(g.t);
    g.left = m.actualBoundingBoxLeft;
    g.w = m.actualBoundingBoxRight + m.actualBoundingBoxLeft;
    g.asc = m.actualBoundingBoxAscent;
    if (!g.sup) desc = Math.max(desc, m.actualBoundingBoxDescent);
    g.x = x + (g.sup ? gap : 0);
    x = g.x + g.w;
  }
  // stretch the whole name to fill the screen
  const sxScale = (GW - margin * 2) / x,
    syScale = (GH - margin * 2) / (capH + Math.max(0, desc));
  srcX.fillStyle = '#fff';
  srcX.setTransform(sxScale, 0, 0, syScale, margin, margin + capH * syScale);
  for (const g of segs) {
    srcX.font = font(g.sup ? SF : F);
    srcX.fillText(g.t, g.x + g.left, g.sup ? -capH + g.asc : 0); // superscript: top-aligned with the capitals
  }
  srcX.setTransform(1, 0, 0, 1, 0, 0);
  readLum();
}
