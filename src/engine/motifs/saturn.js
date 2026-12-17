import { S } from '../state.js';
import { M, DT, hash2, smooth, put, ink, isOrig, field, placeVoices, sinceKick } from './helpers.js';

// Saturn: the banded planet and its rings, each casting its shadow on the other.
// A little moon goes round, faster when you play.
// (v: the notes held, D: the colour picture to fill, e: how hard you play 0–1, k: 1 at each chord, then fading)
export default function saturn(v, D, e, k) {
  const { GW, GH, t, lum, srcX, kicks } = S;   // the screen's size, the time, the buffers
  const N = GW * GH;
  const s = M.saturn || (M.saturn = { m: 0, star: null });
  if (!s.star) { s.star = new Float32Array(N); for (let py = 0, i = 0; py < GH; py++) for (let px = 0; px < GW; px++, i++) { const h = hash2(Math.floor(px * 192 / GH) + 3, Math.floor(py * 192 / GH)); s.star[i] = h > .993 ? h : 0; } }
  s.m += DT * (.35 + 1.1 * e + 2 * k);
  const R = GH * .19, cx = GW / 2, cy = GH / 2;
  const th = .4 + .05 * Math.sin(t * .13), roll = -.33 + .05 * Math.sin(t * .09);
  const ct = Math.cos(th), st = Math.sin(th), cr = Math.cos(roll), sr = Math.sin(roll);
  let Lx = -.6, Ly = .42, Lz = .68; const ln = Math.hypot(Lx, Ly, Lz); Lx /= ln; Ly /= ln; Lz /= ln;
  const LpY = Ly * ct + Lz * st, LpZ = -Ly * st + Lz * ct;          // the sun, in the planet's own frame
  const ringD = rho => {                                 // how dense the rings are at this distance (in planet radii)
    if (rho < 1.24 || rho > 2.28) return 0;
    let d = .55 + .25 * Math.sin(rho * 37) * Math.sin(rho * 11) + .15 * Math.sin(rho * 83);
    if (rho > 1.95 && rho < 2.03) d *= .08;               // the Cassini gap
    if (rho > 2.17 && rho < 2.19) d *= .3;
    if (rho < 1.5) d *= .45;                              // the faint inner ring
    return Math.max(0, Math.min(1, d)) * smooth(1.24, 1.3, rho) * smooth(2.28, 2.2, rho);
  };
  // the little moon: in the ring plane, further out
  const mo = 3.05, mX = Math.cos(s.m) * mo, mZ = Math.sin(s.m) * mo;
  const mvx = mX, mvy = -mZ * st, mvz = mZ * ct, mr = .1;
  const orig = isOrig();
  for (let py = 0, i = 0; py < GH; py++) for (let px = 0; px < GW; px++, i++) {
    const x0 = (px + .5 - cx) / R, y0 = -(py + .5 - cy) / R;
    const x = x0 * cr + y0 * sr, y = -x0 * sr + y0 * cr;
    const r2 = x * x + y * y, zs = r2 < 1 ? Math.sqrt(1 - r2) : -99;
    const Z = -y / st, zr = Z * ct, rho = Math.hypot(x, Z), rd = ringD(rho);
    let l = 0, cR = 0, cG = 0, cB = 0;
    // background stars
    if (s.star[i]) { l = .45 + .4 * Math.sin(t * 2 + s.star[i] * 600); cR = cG = cB = 255 * l; }
    // the planet: bands, lit from the left, with the rings' shadow across it
    if (zs > -99) {
      const Y = y * ct + zs * st, Zp = -y * st + zs * ct;
      const dif = Math.max(0, (x * Lx + y * Ly + zs * Lz + .15) / 1.15);
      let b = .62 + .1 * Math.sin(Y * 13 + 1) + .06 * Math.sin(Y * 29) + .04 * Math.sin(Y * 51 + 2);
      if (LpY !== 0) { const tt = -Y / LpY; if (tt > 0) { const qx = x + tt * Lx, qz = Zp + tt * LpZ; b *= 1 - .6 * ringD(Math.hypot(qx, qz)); } }
      l = b * (.06 + .94 * Math.pow(dif, .9));
      const band = .5 + .5 * Math.sin(Y * 13 + 1);
      cR = l * (255 - 20 * band); cG = l * (222 - 40 * band); cB = l * (165 - 60 * band);
    }
    // the rings: in front of the planet, or where there's no planet
    if (rd > 0 && (zs <= -99 || zr > zs)) {
      let rl = .3 + .65 * Math.abs(LpY);
      const b = x * Lx + y * Ly + zr * Lz, c = x * x + y * y + zr * zr - 1, disc = b * b - c;   // the planet's shadow on them
      if (disc > 0 && -b - Math.sqrt(disc) > 0) rl *= .15;
      rl *= (.8 + .2 * k);
      const a = rd * .9, ringL = rl * (.6 + .4 * rd);
      l = l * (1 - a) + ringL * a;
      cR = cR * (1 - a) + ringL * 232 * a; cG = cG * (1 - a) + ringL * 210 * a; cB = cB * (1 - a) + ringL * 170 * a;
    }
    // the little moon
    const dmx = x - mvx, dmy = y - mvy, dm = dmx * dmx + dmy * dmy;
    if (dm < mr * mr) {
      const mz = Math.sqrt(mr * mr - dm), depth = mvz + mz;
      if (zs <= -99 || depth > zs) {
        const ml = Math.max(0, (dmx * Lx + dmy * Ly + mz * Lz) / mr) * .85 + .04;
        l = ml; cR = cG = cB = 230 * ml;
      }
    }
    lum[i] = Math.min(1, l);
    if (orig) put(D, i, cR, cG, cB);
  }
  return true;
}
