// What the screen shows when the page opens, before any note: the boot animation (three piano keys sweep up from
// the bottom left and stand up, like Orchid at power-up), then a hint when MIDI isn't working yet.
// No page here: everything is drawn straight into a luminance buffer (1 = pixel on), so the tests can run it.
import { GLYPH_H, ADVANCE, glyphsOf, pixelWidth } from '../text/pixelFont.js';

// Timeline in seconds: dark, the keys forming, the logo held. Then the screen goes dark again.
// (Timed on a video of Orchid starting up.)
export const BOOT = { dark: 0.4, form: 0.75, hold: 1.5 };
export const BOOT_END = BOOT.dark + BOOT.form + BOOT.hold;

export function bootPhase(t) {
  if (t < BOOT.dark) return { phase: 'dark', p: 0 };
  if (t < BOOT.dark + BOOT.form) return { phase: 'form', p: (t - BOOT.dark) / BOOT.form };
  if (t < BOOT_END) return { phase: 'hold', p: 1 };
  return { phase: 'done', p: 1 };
}

// The finished logo, measured on the video: its height and centre as parts of the screen's height, its width
// as a part of its height
export const LOGO = { h: 0.46, w: 1.02, cy: 0.53 };

// The logo in its own pixels (lx across, ly up from its bottom left corner, W wide, H high): three white keys
// with thin gaps (at 38% and 64% of the width), a black key over the top of the first gap, rounded corners
function inLogo(lx, ly, W, H) {
  if (lx < 0 || ly < 0 || lx >= W || ly >= H) return false;
  const r = H * 0.1,
    cx = Math.min(lx, W - lx),
    cy = Math.min(ly, H - ly);
  if (cx < r && cy < r && (r - cx) ** 2 + (r - cy) ** 2 > r * r) return false;
  const gap = Math.max(1, W * 0.022);
  for (const k of [KEYS[1], KEYS[2]]) if (lx > W * k - gap && lx < W * k) return false;
  if (lx > W * 0.24 && lx < W * KEYS[1] && ly > H * 0.55) return false; // the black key
  return true;
}

// Distances of the nearest logo point, per screen pixel: one buffer, reused while the size stays the same
let nearBuf = new Float32Array(0);
function nearBuffer(n) {
  if (nearBuf.length !== n) nearBuf = new Float32Array(n);
  return nearBuf.fill(Infinity);
}

// Where each key starts, as parts of the logo's width (the thin gaps end there), and how much more or less
// than the logo each key leans while it stands up
const KEYS = [0, 0.38, 0.64, 1];
const FAN = [1.18, 1, 0.82];

const clamp01 = x => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
// A value read off the video at a few moments (progress → value), straight lines in between
function track(keys, p) {
  for (let i = 1; i < keys.length; i++)
    if (p <= keys[i][0]) {
      const [p0, v0] = keys[i - 1],
        [p1, v1] = keys[i];
      return v0 + ((v1 - v0) * (p - p0)) / (p1 - p0);
    }
  return keys[keys.length - 1][1];
}
// How far the top of the keys leans to the left (degrees), along the animation
const TOP_LEAN = [
  [0, 90],
  [0.12, 76],
  [0.23, 66],
  [0.35, 58],
  [0.47, 58],
  [0.59, 48],
  [0.7, 25],
  [0.82, 10],
  [0.94, 3],
  [1, 0],
];

// The logo at progress p (0 → 1), as Orchid draws it. The keys come in lying down to the left, fanned and
// squeezed together at their bottom; their bottom stands up first and opens out to its place, then the tops
// follow, bent like a fan. The thin gaps between the keys break into dots while the keys are slanted.
export function drawLogo(buf, GW, GH, p) {
  p = clamp01(p);
  const H = Math.round(GH * LOGO.h),
    W = Math.round(H * LOGO.w),
    left = Math.round((GW - W) / 2),
    base = Math.round(GH * LOGO.cy + H / 2), // the bottom of the logo: it stays on this line
    top = (track(TOP_LEAN, p) * Math.PI) / 180,
    bottom = top * (1 - smooth(0.3, 0.47, p)), // the bottom straightens early
    open = smooth(0.08, 0.62, p), // the fan opens out
    len = H * (0.9 + 0.1 * smooth(0, 0.3, p)),
    x0 = GW * 0.47 + (left - GW * 0.47) * smooth(0, 0.62, p); // bottom left corner: in from the middle
  // Each key leans from its own bottom, the left one more and the right one less: their tops fan out while
  // they stand up. Each screen pixel takes the logo point that lands nearest its centre, on or off (like
  // Orchid: where the fan squeezes the thin gaps below a pixel, they break into dots).
  const steps = H * 3,
    near = nearBuffer(GW * GH),
    squeeze = v => (0.05 + 0.3 * v) * (1 - open) + open; // how much of its width the logo has, at height v
  for (let key = 0; key < 3; key++) {
    const from = KEYS[key] * W,
      to = KEYS[key + 1] * W,
      fan = 1 + (FAN[key] - 1) * smooth(0.25, 0.45, p); // the tops fan out only once the keys stand up
    // the logo's left edge as this key leans it, from the bottom up; the key's points are across from it
    let x = x0,
      y = 0;
    for (let i = 0; i < steps; i++) {
      const v = (i + 0.5) / steps,
        ly = v * H,
        a = (bottom + (top - bottom) * v ** 1.3) * fan,
        c = Math.cos(a),
        s = Math.sin(a),
        sq = squeeze(v);
      for (let lx = from + 0.15; lx < to; lx += 0.35) {
        const d = lx * sq,
          fx = x + d * c,
          fy = base - (y + d * s),
          X = Math.floor(fx),
          Y = Math.floor(fy);
        if (X < 0 || X >= GW || Y < 0 || Y >= GH) continue;
        const k = Y * GW + X,
          dist = (fx - X - 0.5) ** 2 + (fy - Y - 0.5) ** 2;
        if (dist < near[k]) {
          near[k] = dist;
          buf[k] = inLogo(lx, ly, W, H) ? 1 : 0;
        }
      }
      x -= (Math.sin(a) * len) / steps;
      y += (Math.cos(a) * len) / steps;
    }
  }
}

// What to tell the person, for each MIDI state (midiStore.state). Lines of at most 18 characters.
const HINTS = {
  pending: ['ALLOW MIDI', 'IN THE BROWSER BAR'],
  refused: ['MIDI BLOCKED', 'ALLOW IT IN THE', 'SITE SETTINGS'],
  unsupported: ['NO WEB MIDI', 'OPEN IN CHROME'],
  none: ['NO MIDI DEVICE', 'PLUG THE ORCHID', 'OR PICK ONE IN', 'SETTINGS / MIDI'],
};
export const midiHint = state => HINTS[state] || null;

// Lines centred on the screen, as big as fits; a little more space under the first line (the title)
export function hintLayout(texts, GW, GH) {
  const widths = texts.map(pixelWidth),
    tall = texts.length * (GLYPH_H + 2) - 2 + (texts.length > 1 ? 3 : 0);
  const scale = Math.max(1, Math.min(Math.floor((GW * 0.92) / Math.max(...widths)), Math.floor((GH * 0.85) / tall)));
  let y = Math.round((GH - tall * scale) / 2);
  const lines = texts.map((text, i) => {
    const w = widths[i] * scale,
      line = { text, x: Math.round((GW - w) / 2), y, w };
    y += (GLYPH_H + 2 + (i === 0 ? 3 : 0)) * scale;
    return line;
  });
  return { scale, lines };
}

export function drawLines(buf, GW, GH, texts) {
  const { scale, lines } = hintLayout(texts, GW, GH);
  for (const { text, x, y } of lines)
    glyphsOf(text).forEach((rows, g) => {
      const gx = x + g * ADVANCE * scale;
      rows.forEach((bits, r) => {
        for (let c = 0; c < 5; c++)
          if (bits & (16 >> c))
            for (let dy = 0; dy < scale; dy++)
              for (let dx = 0; dx < scale; dx++) {
                const X = gx + c * scale + dx,
                  Y = y + r * scale + dy;
                if (X >= 0 && X < GW && Y >= 0 && Y < GH) buf[Y * GW + X] = 1;
              }
      });
    });
}
