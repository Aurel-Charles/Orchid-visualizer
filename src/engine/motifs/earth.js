import { S } from '../state.js';
import { M, DT, hash2, smooth, put, isOrig } from './helpers.js';
import { LAND } from './land.js';

// Earth: the planet turning, lit by the sun, with a soft dusk and city lights on the night side.
// It turns faster when you play harder. The continents come from land.js.
// (v: the notes held, D: the colour picture to fill, e: how hard you play 0–1, k: 1 at each chord, then fading)
export default function earth(v, D, e, k) {
  const { GW, GH, t, lum } = S; // what this motif uses from the shared state (engine/state.js)
  const N = GW * GH;
  let s = M.earth;
  if (!s) {
    // per pixel, once: where it lands on the globe
    s = M.earth = {
      rot: 1.2,
      lat: new Float32Array(N),
      lon: new Float32Array(N),
      lit: new Float32Array(N),
      z: new Float32Array(N),
      star: new Float32Array(N),
    };
    const R = GH * 0.4,
      cx = GW / 2,
      cy = GH / 2,
      tl = (23.4 * Math.PI) / 180,
      ct = Math.cos(tl),
      st = Math.sin(tl);
    let Lx = -0.82,
      Ly = 0.34,
      Lz = 0.46;
    const ln = Math.hypot(Lx, Ly, Lz);
    Lx /= ln;
    Ly /= ln;
    Lz /= ln; // the sun: upper left, in front
    for (let py = 0, i = 0; py < GH; py++)
      for (let px = 0; px < GW; px++, i++) {
        const x = (px + 0.5 - cx) / R,
          y = -(py + 0.5 - cy) / R,
          r2 = x * x + y * y;
        if (r2 < 1) {
          const z = Math.sqrt(1 - r2),
            x1 = x * ct - y * st,
            y1 = x * st + y * ct; // axis tilted 23.4°
          s.lat[i] = Math.asin(y1);
          s.lon[i] = Math.atan2(x1, z);
          s.lit[i] = x * Lx + y * Ly + z * Lz;
          s.z[i] = z;
        } else {
          const r = Math.sqrt(r2);
          s.z[i] = -r;
          s.lit[i] = (x * Lx + y * Ly) / r;
          const h = hash2(Math.floor((px * 192) / GH), Math.floor((py * 192) / GH));
          s.star[i] = h > 0.992 ? h : 0;
        }
      }
  }
  s.rot += DT * (0.2 + 0.55 * e + 0.8 * k);
  const orig = isOrig(),
    R = GH * 0.4,
    haloW = (4.5 * GH) / 192 / R;
  for (let i = 0; i < N; i++) {
    const z = s.z[i];
    if (z >= 0) {
      const lat = s.lat[i];
      let uu = ((s.lon[i] + s.rot) / 6.2832 + 0.5) % 1;
      if (uu < 0) uu += 1;
      const fx = uu * 360 - 0.5,
        fy = (0.5 - lat / Math.PI) * 180 - 0.5;
      const x0 = Math.floor(fx),
        ax = fx - x0,
        xa = (x0 + 360) % 360,
        xb = (x0 + 361) % 360;
      const y0 = Math.max(0, Math.min(178, Math.floor(fy))),
        ay = Math.max(0, Math.min(1, fy - y0));
      const r0 = y0 * 360,
        r1 = r0 + 360;
      const land =
        (LAND[r0 + xa] * (1 - ax) + LAND[r0 + xb] * ax) * (1 - ay) +
        (LAND[r1 + xa] * (1 - ax) + LAND[r1 + xb] * ax) * ay;
      const lit = s.lit[i],
        dif = Math.max(0, (lit + 0.3) / 1.3),
        day = smooth(-0.55, 0.45, lit),
        alat = Math.abs(lat) * 57.3; // wide, soft dusk
      const ice = smooth(60, 72, alat),
        spec = Math.pow(dif, 28) * (1 - land) * 0.6,
        rim = Math.pow(1 - z, 3);
      const sea = 0.03 + 0.13 * dif + spec,
        ground = 0.26 + 0.74 * dif + ice * 0.15 * dif;
      let l = (sea * (1 - land) + ground * land) * (0.05 + 0.95 * day) + rim * (0.35 + 0.4 * k) * (0.2 + 0.8 * day);
      const city = land > 0.6 && hash2(xa, y0) > 0.86 ? smooth(-0.15, -0.5, lit) : 0; // city lights fade in with the night
      if (city) l = Math.max(l, 0.55 * city);
      lum[i] = Math.min(1, l);
      if (orig) {
        const L = uu * 6.2832,
          patch = 0.5 + 0.3 * Math.sin(L * 3 + 1.1) * Math.cos(lat * 4) + 0.2 * Math.sin(L * 7 - lat * 9); // dry patches, not stripes
        const desert = smooth(8, 20, alat) * (1 - smooth(30, 44, alat)) * smooth(0.35, 0.7, patch) * 0.8 * (1 - ice);
        const gr = [55 + 130 * desert + 180 * ice, 115 + 45 * desert + 125 * ice, 45 + 50 * desert + 200 * ice];
        const sh = (0.22 + 0.85 * dif) * (0.05 + 0.95 * day),
          so = (0.25 + 0.9 * dif) * (0.05 + 0.95 * day);
        let r = (10 * so + 255 * spec) * (1 - land) + gr[0] * sh * land,
          g = (45 * so + 255 * spec) * (1 - land) + gr[1] * sh * land,
          b = (110 * so + 255 * spec) * (1 - land) + gr[2] * sh * land;
        const a = rim * (0.6 + 0.4 * k) * (0.2 + 0.8 * day);
        r += 90 * a;
        g += 150 * a;
        b += 255 * a;
        const tw = Math.exp(-Math.pow((lit + 0.05) / 0.22, 2)) * 0.32; // dusk: a warm glow along the line between day and night
        r += 110 * tw;
        g += 45 * tw;
        b += 10 * tw;
        if (city) {
          r = Math.max(r, 255 * city);
          g = Math.max(g, 190 * city);
          b = Math.max(b, 80 * city);
        }
        put(D, i, r, g, b);
      }
    } else {
      const d = -z - 1,
        side = 0.2 + 0.8 * smooth(-0.65, 0.7, s.lit[i]);
      const halo = Math.exp(-d / haloW) * side * (0.5 + 0.3 * k);
      const star = s.star[i] ? 0.5 + 0.45 * Math.sin(t * 2.3 + s.star[i] * 900) : 0;
      lum[i] = Math.max(halo * 0.6, star);
      if (orig)
        put(D, i, Math.max(70 * halo, 255 * star), Math.max(130 * halo, 255 * star), Math.max(255 * halo, 255 * star));
    }
  }
  return true;
}
