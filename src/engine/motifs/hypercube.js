import { S } from '../state.js';
import { M, DT, ink } from './helpers.js';

// Hypercube: a cube in four dimensions (a tesseract) turning; faster when you play harder.
// (v: the notes held, D: the colour picture to fill, e: how hard you play 0–1, k: 1 at each chord, then fading)
export default function hypercube(v, D, e, k) {
  const { GW, GH, srcX } = S; // what this motif uses from the shared state (engine/state.js)
  const c = srcX,
    u = GH / 192,
    cx = GW / 2,
    cy = GH / 2;
  const s = M.cube || (M.cube = { a: 0, b: 0, c: 0 });
  s.a += DT * (0.35 + 1.1 * e + 1.5 * k);
  s.b += DT * (0.22 + 0.6 * e);
  s.c += DT * 0.13;
  const ca = Math.cos(s.a),
    sa = Math.sin(s.a),
    cb = Math.cos(s.b),
    sb = Math.sin(s.b),
    cc = Math.cos(s.c),
    sc = Math.sin(s.c);
  const P = [];
  for (let i = 0; i < 16; i++) {
    let x = i & 1 ? 1 : -1,
      y = i & 2 ? 1 : -1,
      z = i & 4 ? 1 : -1,
      w = i & 8 ? 1 : -1;
    [x, w] = [x * ca - w * sa, x * sa + w * ca]; // turn in the x–w plane (the 4th dimension)
    [y, z] = [y * cb - z * sb, y * sb + z * cb];
    [z, w] = [z * cc - w * sc, z * sc + w * cc];
    [x, z] = [x * Math.cos(0.5) - z * Math.sin(0.5), x * Math.sin(0.5) + z * Math.cos(0.5)];
    const f4 = 1 / (2.6 - w),
      x3 = x * f4,
      y3 = y * f4,
      z3 = z * f4;
    const f3 = 1.7 / (3.2 - z3),
      sz = GH * 0.72 * (1 + 0.1 * k);
    P.push({ x: cx + x3 * f3 * sz, y: cy + y3 * f3 * sz, z: z3, w });
  }
  c.save();
  c.fillStyle = ink([3, 3, 10], 0);
  c.fillRect(0, 0, GW, GH);
  c.lineCap = 'round';
  const E = [];
  for (let i = 0; i < 16; i++)
    for (let b = 1; b < 16; b <<= 1) {
      const j = i ^ b;
      if (j > i) E.push([i, j, (P[i].z + P[j].z) / 2, (P[i].w + P[j].w) / 2]);
    }
  E.sort((p, q) => p[2] - q[2]); // far edges first
  for (const [i, j, z, w] of E) {
    const n = Math.max(0, Math.min(1, (z + 1) / 2)),
      inner = w < 0;
    c.lineWidth = (1.2 + 1.4 * n) * u;
    c.strokeStyle = ink(inner ? [255, 70, 200] : [70, 230, 255], 0.35 + 0.65 * n);
    c.beginPath();
    c.moveTo(P[i].x, P[i].y);
    c.lineTo(P[j].x, P[j].y);
    c.stroke();
  }
  for (const p of P) {
    c.fillStyle = ink([255, 255, 255], 0.6 + 0.4 * Math.max(0, Math.min(1, (p.z + 1) / 2)));
    c.beginPath();
    c.arc(p.x, p.y, 2.3 * u, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
  return false;
}
