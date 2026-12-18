// Small tools shared by the motifs.
import { S } from '../state.js';
import { settings } from '../../store/settings.js';

// One frame, in seconds: the real time since the previous frame, set by the render loop each frame,
// so motifs move at the same speed on a 60 Hz or a 120 Hz screen.
export let DT = 1 / 60;
export function setDT(dt) {
  DT = dt;
}

// Each motif keeps its own state here (M.earth, M.moon…). Emptied when the Pixels size changes.
export const M = {};

// A random-looking but fixed number 0–1 for each (a, b): stars, city lights…
export const hash2 = (a, b) => {
  const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return h - Math.floor(h);
};
// 0 below a, 1 above b, a soft S-curve in between
export const smooth = (a, b, x) => {
  const v = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return v * v * (3 - 2 * v);
};

export const isOrig = () => settings.theme === 'Original';

// Colour for the drawn motifs: ORIGINAL look → the colour; other looks → a grey of brightness l
// (0 black … 1 white), which is then dithered into on / off pixels. a = opacity.
export function ink(rgb, l, a = 1) {
  if (isOrig()) return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`;
  const g = Math.round(Math.max(0, Math.min(1, l)) * 255);
  return `rgba(${g},${g},${g},${a})`;
}

// Write one pixel's colour into a picture D (4 numbers per pixel: red, green, blue, opacity)
export function put(D, i, r, g, b) {
  const o = i * 4;
  D[o] = r;
  D[o + 1] = g;
  D[o + 2] = b;
  D[o + 3] = 255;
}

// The time of the last chord, and the seconds since
export const lastKick = () => S.kicks[S.kicks.length - 1];
export const sinceKick = () => S.t - lastKick();

// True once per new chord, for a motif's state s (which starts with lastK: lastKick())
export function newChord(s) {
  if (s.lastK === lastKick()) return false;
  s.lastK = lastKick();
  return true;
}

// Blobs, Ripples: one light per note, around the screen by pitch
export function placeVoices(v) {
  return v.map(x => {
    const a = ((x.note % 12) / 12) * Math.PI * 2 - Math.PI / 2;
    return { ...x, x: 0.5 + Math.cos(a) * 0.28, y: 0.5 + Math.sin(a) * 0.33 };
  });
}

// Smooth pictures (Blobs, Ripples, Plasma): f(x, y) gives the brightness at each point (x, y from 0 to 1).
// Worked out on at most 224 points across (Fine), then enlarged smoothly. col(b) gives the ORIGINAL colour.
export function field(D, f, col) {
  const { GW, GH, lum } = S;
  const sc = Math.min(1, 224 / GW),
    w = Math.round(GW * sc),
    h = Math.round(GH * sc);
  const B = field.b && field.b.length === w * h ? field.b : (field.b = new Float32Array(w * h));
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) B[i] = f(x / w, y / h);
  const orig = isOrig(),
    lut = field.lut || (field.lut = new Uint8Array(768));
  if (orig)
    for (let j = 0; j < 256; j++) {
      const c = col(j / 255);
      lut[j * 3] = c[0];
      lut[j * 3 + 1] = c[1];
      lut[j * 3 + 2] = c[2];
    } // colours: a table of 256
  for (let y = 0, i = 0; y < GH; y++) {
    const fy = Math.max(0, Math.min(h - 1, ((y + 0.5) * h) / GH - 0.5)),
      y0 = Math.min(h - 2, Math.floor(fy)),
      ay = fy - y0;
    for (let x = 0; x < GW; x++, i++) {
      let b;
      if (sc === 1) b = B[i];
      else {
        const fx = Math.max(0, Math.min(w - 1, ((x + 0.5) * w) / GW - 0.5)),
          x0 = Math.min(w - 2, Math.floor(fx)),
          ax = fx - x0,
          o = y0 * w + x0;
        b = (B[o] * (1 - ax) + B[o + 1] * ax) * (1 - ay) + (B[o + w] * (1 - ax) + B[o + w + 1] * ax) * ay;
      }
      lum[i] = b;
      if (orig) {
        const j = Math.max(0, Math.min(255, (b * 255) | 0)) * 3;
        put(D, i, lut[j], lut[j + 1], lut[j + 2]);
      }
    }
  }
  return true;
}
