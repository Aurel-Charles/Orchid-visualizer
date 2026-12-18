import { S } from '../state.js';
import { M, DT, hash2, smooth, put, isOrig, lastKick, newChord } from './helpers.js';

// Moon: seas and craters, lit from the side. Its phase moves on an eighth of the cycle at each chord.
// (v: the notes held, D: the colour picture to fill, e: how hard you play 0–1, k: 1 at each chord, then fading)
export default function moon(v, D, e, k) {
  const { GW, GH, t, lum } = S; // what this motif uses from the shared state (engine/state.js)
  const N = GW * GH;
  let s = M.moon;
  if (!s) {
    // per pixel, once: surface brightness and bumps
    s = M.moon = {
      ph: 2.4,
      target: 2.4,
      lastK: lastKick(),
      nx: new Float32Array(N),
      ny: new Float32Array(N),
      nz: new Float32Array(N),
      alb: new Float32Array(N),
      star: new Float32Array(N),
    };
    const R = GH * 0.4,
      cx = GW / 2,
      cy = GH / 2;
    // seas (dark plains), roughly where they are on the near side: x, y on the disc, size
    const MARIA = [
      [-0.35, 0.4, 0.27],
      [0.2, 0.42, 0.17],
      [0.36, 0.12, 0.22],
      [0.68, 0.3, 0.12],
      [0.55, -0.12, 0.14],
      [0.33, -0.27, 0.1],
      [-0.6, 0.05, 0.36],
      [-0.15, -0.35, 0.18],
      [-0.47, -0.4, 0.1],
      [-0.05, 0.12, 0.1],
    ];
    // craters: a few big named-looking ones, many small random ones (fixed seed, same Moon every time)
    let sd = 7;
    const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const CR = [
      [-0.13, -0.66, 0.045, 1],
      [-0.28, 0.17, 0.05, 0.6],
      [-0.62, 0.33, 0.035, 0.4],
    ];
    for (let i = 0; i < 90; i++) {
      const a = rnd() * 6.2832,
        r = Math.sqrt(rnd()) * 0.93;
      CR.push([Math.cos(a) * r, Math.sin(a) * r, 0.012 + Math.pow(rnd(), 3) * 0.07, 0]);
    }
    const C3 = CR.map(([x, y, r, ray]) => [x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y)), r, ray]);
    for (let py = 0, i = 0; py < GH; py++)
      for (let px = 0; px < GW; px++, i++) {
        const x = (px + 0.5 - cx) / R,
          y = -(py + 0.5 - cy) / R,
          r2 = x * x + y * y;
        if (r2 >= 1) {
          s.nz[i] = -1;
          const h = hash2(Math.floor((px * 192) / GH), Math.floor((py * 192) / GH));
          s.star[i] = h > 0.993 ? h : 0;
          continue;
        }
        const z = Math.sqrt(1 - r2);
        let a = 0.62 + 0.04 * Math.sin(x * 23 + y * 9) * Math.sin(y * 17 - x * 5); // highlands, a little uneven
        for (const [mx, my, mr] of MARIA) {
          const d = Math.hypot(x - mx, y - my);
          a -= 0.24 * smooth(mr * 1.15, mr * 0.65, d) * (0.85 + 0.15 * Math.sin(x * 31 + y * 27));
        }
        let nx = x,
          ny = y,
          nz = z;
        for (const [qx, qy, qz, qr, ray] of C3) {
          const dx = x - qx,
            dy = y - qy;
          if (!ray && (dx > 1.6 * qr || dx < -1.6 * qr || dy > 1.6 * qr || dy < -1.6 * qr)) continue;
          const dz = z - qz,
            d = Math.sqrt(dx * dx + dy * dy + dz * dz) / qr;
          if (ray) {
            // bright rays around the young craters
            const an = Math.atan2(dy, dx),
              dd = d * qr;
            if (dd > qr * 1.6)
              a +=
                ray * 0.2 * Math.pow(0.5 + 0.5 * Math.cos(an * 13 + Math.sin(an * 5) * 2.2), 24) * Math.exp(-dd / 0.55);
          }
          if (d > 1.5) continue;
          // the bowl: lower inside, a raised rim; tilt the surface so the light picks them out
          let tx = dx - (dx * x + dy * y + dz * z) * x,
            ty = dy - (dx * x + dy * y + dz * z) * y,
            tz = dz - (dx * x + dy * y + dz * z) * z;
          const tl = Math.hypot(tx, ty, tz) || 1;
          tx /= tl;
          ty /= tl;
          tz /= tl;
          const slope = d < 1 ? -1.6 * d : (1.6 * (1.5 - d)) / 0.5;
          nx += tx * slope * 0.35;
          ny += ty * slope * 0.35;
          nz += tz * slope * 0.35;
          a += d < 1 ? -0.05 : d < 1.15 ? 0.08 : 0.03;
          if (ray && d < 1.6) a += 0.15;
        }
        const nl = Math.hypot(nx, ny, nz);
        s.nx[i] = nx / nl;
        s.ny[i] = ny / nl;
        s.nz[i] = nz / nl;
        s.alb[i] = Math.max(0.15, a);
      }
  }
  if (newChord(s)) s.target += Math.PI / 4; // an eighth of the cycle per chord
  s.ph += (s.target - s.ph) * (1 - Math.pow(0.95, DT * 60)); // eases towards the new phase, same speed at any refresh rate
  let Lx = Math.sin(s.ph),
    Ly = 0.12,
    Lz = -Math.cos(s.ph);
  const ln = Math.hypot(Lx, Ly, Lz);
  Lx /= ln;
  Ly /= ln;
  Lz /= ln;
  const orig = isOrig();
  for (let i = 0; i < N; i++) {
    const nz = s.nz[i];
    if (nz < -0.5) {
      const star = s.star[i] ? 0.45 + 0.4 * Math.sin(t * 2.1 + s.star[i] * 700) : 0;
      lum[i] = star;
      if (orig) put(D, i, 255 * star, 255 * star, 255 * star);
      continue;
    }
    const dt = s.nx[i] * Lx + s.ny[i] * Ly + nz * Lz,
      lit = Math.max(0, (dt + 0.08) / 1.08);
    const l = Math.min(1, s.alb[i] * (1.25 * Math.pow(lit, 0.8) + 0.035)); // + a faint earthshine on the dark side
    lum[i] = l;
    if (orig) put(D, i, 255 * l, 248 * l, 232 * l);
  }
  return true;
}
