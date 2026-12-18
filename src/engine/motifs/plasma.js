import { S } from '../state.js';
import { field } from './helpers.js';

// Plasma: flowing bands of light, shaped by the notes you hold.
// (v: the notes held, D: the colour picture to fill, e: how hard you play 0–1, k: 1 at each chord, then fading)
export default function plasma(v, D, e, k) {
  const { t } = S; // what this motif uses from the shared state (engine/state.js)
  return field(
    D,
    (nx, ny) => {
      let s = 0;
      for (const p of v) s += Math.sin(nx * (4 + (p.note % 12)) + ny * (3 + (p.note % 7)) + t * (1 + p.vel * 2));
      return 0.5 + 0.5 * Math.sin(s * 1.2 + Math.sin(nx * 5 + t * 0.5) + Math.cos(ny * 4 - t * 0.4));
    },
    b => [
      127 + 127 * Math.cos(6.283 * b),
      127 + 127 * Math.cos(6.283 * (b + 0.33)),
      127 + 127 * Math.cos(6.283 * (b + 0.67)),
    ],
  );
}
