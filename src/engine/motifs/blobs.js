import { S } from '../state.js';
import { field, placeVoices } from './helpers.js';

// Blobs: one soft light per note held, placed around the screen by pitch (C at the top, like a clock).
// (v: the notes held, D: the colour picture to fill, e: how hard you play 0–1, k: 1 at each chord, then fading)
export default function blobs(v, D, e, k) {
  const { t } = S; // what this motif uses from the shared state (engine/state.js)
  const vs = placeVoices(v);
  return field(
    D,
    (nx, ny) => {
      let f = 0;
      for (const p of vs) {
        const dx = (nx - p.x) * 1.17,
          dy = ny - p.y;
        f += ((0.004 + p.vel * 0.004) * (1 + 0.15 * Math.sin(t * 4 + p.note))) / (dx * dx + dy * dy + 0.0004);
      }
      return Math.min(1, f * 0.45);
    },
    b => [255 * Math.min(1, b * 1.3), 255 * Math.pow(b, 1.7), 255 * Math.pow(b, 4)],
  );
}
