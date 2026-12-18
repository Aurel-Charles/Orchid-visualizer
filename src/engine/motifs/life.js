import { S } from '../state.js';
import { M, DT, ink, lastKick, newChord } from './helpers.js';

// Life: Conway's Game of Life. Cells live and die by themselves; each chord drops new seeds
// where its notes are (C on the left … B on the right, high notes higher up).
// (v: the notes held, D: the colour picture to fill, e: how hard you play 0–1, k: 1 at each chord, then fading)
export default function life(v, D, e, k) {
  const { GW, GH, t, srcX } = S; // what this motif uses from the shared state (engine/state.js)
  const c = srcX,
    C = 56,
    R = 48,
    NC = C * R;
  const s =
    M.life ||
    (M.life = {
      a: new Uint8Array(NC),
      b: new Uint8Array(NC),
      glow: new Float32Array(NC),
      born: new Float32Array(NC),
      acc: 0,
      lastK: lastKick(),
    });
  if (!s.started) {
    s.started = true;
    for (let i = 0; i < NC; i++)
      if (Math.random() < 0.22) {
        s.a[i] = 1;
        s.glow[i] = 1;
        s.born[i] = t;
      }
  }
  const PAT = [
    [
      [1, 0],
      [2, 1],
      [0, 2],
      [1, 2],
      [2, 2],
    ],
    [
      [1, 0],
      [2, 0],
      [0, 1],
      [1, 1],
      [1, 2],
    ],
    [
      [1, 0],
      [3, 1],
      [0, 2],
      [1, 2],
      [4, 2],
      [5, 2],
      [6, 2],
    ],
    [
      [6, 0],
      [0, 1],
      [1, 1],
      [1, 2],
      [5, 2],
      [6, 2],
      [7, 2],
    ],
    [
      [1, 0],
      [4, 0],
      [0, 1],
      [0, 2],
      [4, 2],
      [0, 3],
      [1, 3],
      [2, 3],
      [3, 3],
    ],
  ];
  if (newChord(s)) {
    // seeds: C on the left … B on the right, high notes higher up
    for (const p of v) {
      const P = PAT[Math.floor(Math.random() * PAT.length)],
        fx = Math.random() < 0.5 ? 1 : -1,
        fy = Math.random() < 0.5 ? 1 : -1,
        sw = Math.random() < 0.5;
      const ox = Math.floor((((p.note % 12) + 0.5) / 12) * C),
        oy = Math.floor(R * (1 - Math.min(1, Math.max(0, (p.note - 30) / 66))));
      for (let [dx, dy] of P) {
        if (sw) [dx, dy] = [dy, dx];
        const X = (((ox + dx * fx) % C) + C) % C,
          Y = (((oy + dy * fy) % R) + R) % R,
          i = Y * C + X;
        s.a[i] = 1;
        s.glow[i] = 1;
        s.born[i] = t;
      }
    }
  }
  s.acc += DT * (7 + 9 * e);
  while (s.acc >= 1) {
    s.acc -= 1;
    const A = s.a,
      B = s.b;
    for (let y = 0; y < R; y++) {
      const ym = ((y + R - 1) % R) * C,
        y0 = y * C,
        yp = ((y + 1) % R) * C;
      for (let x = 0; x < C; x++) {
        const xm = (x + C - 1) % C,
          xp = (x + 1) % C;
        const n = A[ym + xm] + A[ym + x] + A[ym + xp] + A[y0 + xm] + A[y0 + xp] + A[yp + xm] + A[yp + x] + A[yp + xp],
          i = y0 + x;
        B[i] = n === 3 || (n === 2 && A[i]) ? 1 : 0;
        if (B[i] && !A[i]) s.born[i] = t;
        s.glow[i] = B[i] ? 1 : s.glow[i] * 0.72;
      }
    }
    s.a = B;
    s.b = A;
  }
  c.save();
  c.fillStyle = ink([4, 2, 10], 0.02);
  c.fillRect(0, 0, GW, GH);
  const cw = GW / C,
    ch = GH / R,
    gp = cw >= 5 ? cw * 0.12 : 0;
  for (let i = 0; i < NC; i++) {
    const gl = s.glow[i];
    if (gl < 0.04) continue;
    const x = (i % C) * cw,
      y = Math.floor(i / C) * ch;
    if (s.a[i]) {
      const age = Math.min(1, (t - s.born[i]) / 1.5);
      c.fillStyle = ink([160 - 100 * age, 255 - 120 * age, 255], 0.95 - 0.15 * age);
    } else c.fillStyle = ink([120, 50, 200], 0.5 * gl, gl);
    c.fillRect(x + gp, y + gp, cw - 2 * gp, ch - 2 * gp);
  }
  c.restore();
  return false;
}
