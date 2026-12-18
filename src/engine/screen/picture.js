// The source picture: once something is drawn on S.srcX (chord name, clip, drawn motif),
// read it back: its colours (S.srcRGB, for the ORIGINAL look) and its brightness (S.lum, 0–1 per pixel).
import { S } from '../state.js';

export function readLum() {
  const { GW, GH, lum } = S;
  const d = S.srcX.getImageData(0, 0, GW, GH).data;
  S.srcRGB = d;
  for (let i = 0; i < GW * GH; i++) lum[i] = (d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114) / 255;
}
