import { S } from '../state.js';
import { field, placeVoices } from './helpers.js';

// Ripples: rings spreading out from each note, closer together for higher notes.
// (v: the notes held, D: the colour picture to fill, e: how hard you play 0–1, k: 1 at each chord, then fading)
export default function ripples(v, D, e, k) {
  const { t } = S; // what this motif uses from the shared state (engine/state.js)
  const vs = placeVoices(v);
  return field(
    D,
    (nx, ny) => {
      let b = 0;
      for (const p of vs) {
        const dx = (nx - p.x) * 1.17,
          dy = ny - p.y,
          d = Math.sqrt(dx * dx + dy * dy);
        b += (0.5 + 0.5 * Math.sin(d * (30 + (p.note % 24) * 2) - t * 6)) * Math.exp(-d * 4);
      }
      return Math.min(1, b);
    },
    b => [120 * b * b, 240 * b, 255 * Math.min(1, b * 1.2)],
  );
}
