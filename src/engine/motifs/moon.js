import { S } from '../state.js';
import { M, DT, hash2, smooth, put, ink, isOrig, field, placeVoices, sinceKick } from './helpers.js';

// Moon: seas and craters, lit from the side. Its phase moves on an eighth of the cycle at each chord.
// (v: the notes held, D: the colour picture to fill, e: how hard you play 0–1, k: 1 at each chord, then fading)
export default function moon(v, D, e, k) {
  const { GW, GH, t, lum, srcX, kicks } = S;   // the screen's size, the time, the buffers
  const N = GW * GH;
  let s = M.moon;
  if (!s) {                                             // per pixel, once: surface brightness and bumps
    s = M.moon = { ph: 2.4, target: 2.4, lastK: kicks[kicks.length - 1], nx: new Float32Array(N), ny: new Float32Array(N), nz: new Float32Array(N), alb: new Float32Array(N), star: new Float32Array(N) };
    const R = GH * .4, cx = GW / 2, cy = GH / 2;
    // seas (dark plains), roughly where they are on the near side: x, y on the disc, size
    const MARIA = [[-.35, .4, .27], [.2, .42, .17], [.36, .12, .22], [.68, .3, .12], [.55, -.12, .14], [.33, -.27, .1], [-.6, .05, .36], [-.15, -.35, .18], [-.47, -.4, .1], [-.05, .12, .1]];
    // craters: a few big named-looking ones, many small random ones (fixed seed, same Moon every time)
    let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const CR = [[-.13, -.66, .045, 1], [-.28, .17, .05, .6], [-.62, .33, .035, .4]];
    for (let i = 0; i < 90; i++) { const a = rnd() * 6.2832, r = Math.sqrt(rnd()) * .93; CR.push([Math.cos(a) * r, Math.sin(a) * r, .012 + Math.pow(rnd(), 3) * .07, 0]); }
    const C3 = CR.map(([x, y, r, ray]) => [x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y)), r, ray]);
    for (let py = 0, i = 0; py < GH; py++) for (let px = 0; px < GW; px++, i++) {
      const x = (px + .5 - cx) / R, y = -(py + .5 - cy) / R, r2 = x * x + y * y;
      if (r2 >= 1) { s.nz[i] = -1; const h = hash2(Math.floor(px * 192 / GH), Math.floor(py * 192 / GH)); s.star[i] = h > .993 ? h : 0; continue; }
      const z = Math.sqrt(1 - r2);
      let a = .62 + .04 * Math.sin(x * 23 + y * 9) * Math.sin(y * 17 - x * 5);   // highlands, a little uneven
      for (const [mx, my, mr] of MARIA) { const d = Math.hypot(x - mx, y - my); a -= .24 * smooth(mr * 1.15, mr * .65, d) * (.85 + .15 * Math.sin(x * 31 + y * 27)); }
      let nx = x, ny = y, nz = z;
      for (const [qx, qy, qz, qr, ray] of C3) {
        const dx = x - qx, dy = y - qy;
        if (!ray && (dx > 1.6 * qr || dx < -1.6 * qr || dy > 1.6 * qr || dy < -1.6 * qr)) continue;
        const dz = z - qz, d = Math.sqrt(dx * dx + dy * dy + dz * dz) / qr;
        if (ray) {                                       // bright rays around the young craters
          const an = Math.atan2(dy, dx), dd = d * qr;
          if (dd > qr * 1.6) a += ray * .2 * Math.pow(.5 + .5 * Math.cos(an * 13 + Math.sin(an * 5) * 2.2), 24) * Math.exp(-dd / .55);
        }
        if (d > 1.5) continue;
        // the bowl: lower inside, a raised rim; tilt the surface so the light picks them out
        let tx = dx - (dx * x + dy * y + dz * z) * x, ty = dy - (dx * x + dy * y + dz * z) * y, tz = dz - (dx * x + dy * y + dz * z) * z;
        const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
        const slope = d < 1 ? -1.6 * d : 1.6 * (1.5 - d) / .5;
        nx += tx * slope * .35; ny += ty * slope * .35; nz += tz * slope * .35;
        a += d < 1 ? -.05 : d < 1.15 ? .08 : .03;
        if (ray && d < 1.6) a += .15;
      }
      const nl = Math.hypot(nx, ny, nz); s.nx[i] = nx / nl; s.ny[i] = ny / nl; s.nz[i] = nz / nl; s.alb[i] = Math.max(.15, a);
    }
  }
  const kt = kicks[kicks.length - 1];
  if (kt !== s.lastK) { s.lastK = kt; s.target += Math.PI / 4; }   // an eighth of the cycle per chord
  s.ph += (s.target - s.ph) * (1 - Math.pow(.95, DT * 60));   // eases towards the new phase, same speed at any refresh rate
  let Lx = Math.sin(s.ph), Ly = .12, Lz = -Math.cos(s.ph); const ln = Math.hypot(Lx, Ly, Lz); Lx /= ln; Ly /= ln; Lz /= ln;
  const orig = isOrig();
  for (let i = 0; i < N; i++) {
    const nz = s.nz[i];
    if (nz < -.5) {
      const star = s.star[i] ? .45 + .4 * Math.sin(t * 2.1 + s.star[i] * 700) : 0;
      lum[i] = star; if (orig) put(D, i, 255 * star, 255 * star, 255 * star); continue;
    }
    const dt = s.nx[i] * Lx + s.ny[i] * Ly + nz * Lz, lit = Math.max(0, (dt + .08) / 1.08);
    const l = Math.min(1, s.alb[i] * (1.25 * Math.pow(lit, .8) + .035));   // + a faint earthshine on the dark side
    lum[i] = l;
    if (orig) put(D, i, 255 * l, 248 * l, 232 * l);
  }
  return true;
}
