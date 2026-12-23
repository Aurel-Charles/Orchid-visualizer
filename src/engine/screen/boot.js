// What the screen shows when the page opens, before any note: the boot animation (three piano keys sweep up from
// the bottom left and stand up, like Orchid at power-up), then a hint when MIDI isn't working yet.
// No page here: everything is drawn straight into a luminance buffer (1 = pixel on), so the tests can run it.
import { GLYPH_H, ADVANCE, glyphsOf, pixelWidth } from '../text/pixelFont.js';

// Timeline in seconds: dark, the keys forming, the logo held. Then the screen goes dark again.
// (Timed on a video of Orchid starting up.)
export const BOOT = { dark: 0.4, form: 0.8, hold: 1.5 };
export const BOOT_END = BOOT.dark + BOOT.form + BOOT.hold;

export function bootPhase(t) {
  if (t < BOOT.dark) return { phase: 'dark', p: 0 };
  if (t < BOOT.dark + BOOT.form) return { phase: 'form', p: (t - BOOT.dark) / BOOT.form };
  if (t < BOOT_END) return { phase: 'hold', p: 1 };
  return { phase: 'done', p: 1 };
}

// The logo in its own pixels (lx across, ly up from its bottom left corner, W wide, H high):
// three white keys, thin gaps between them, a black key over the left gap, rounded outer corners
function inLogo(lx, ly, W, H) {
  if (lx < 0 || ly < 0 || lx >= W || ly >= H) return false;
  const r = H * 0.08,
    cx = Math.min(lx, W - lx),
    cy = Math.min(ly, H - ly);
  if (cx < r && cy < r && (r - cx) ** 2 + (r - cy) ** 2 > r * r) return false;
  const gap = Math.max(1, W * 0.04) / 2;
  for (const k of [W / 3, (2 * W) / 3]) if (Math.abs(lx - k) < gap) return false;
  if (Math.abs(lx - W / 3) < W * 0.085 && ly > H * 0.42) return false; // the black key
  return true;
}

// How the strips move, as parts of the animation: each one slides for SLIDE, the top one starting LAG after the
// bottom one
const SLIDE = 0.55,
  LAG = 1 - SLIDE;

// The logo at progress p (0 → 1), as Orchid draws it: cut into thin horizontal strips that slide in from the
// left to their place, each a little after the one below it. The bottom settles first while the top still
// trails to the left, so the logo looks bent; the steps between the strips break the thin gaps into dots.
export function drawLogo(buf, GW, GH, p) {
  const H = Math.round(GH * 0.42),
    W = Math.round(H * 0.95),
    left = Math.round((GW - W) / 2),
    top = Math.round((GH - H) / 2),
    band = Math.max(1, Math.round(GH / 96)); // a strip: one Orchid pixel high, whatever the Pixels size
  for (let row = 0; row < H; row++) {
    const ly = H - 1 - row + 0.5, // up from the bottom of the logo
      strip = Math.floor((H - 1 - row) / band) * band, // the strip's bottom row, counted from the bottom
      q = Math.min(1, Math.max(0, (p - (strip / H) * LAG) / SLIDE)),
      shift = Math.round((1 - (1 - q) ** 3) * (left + W) - (left + W)), // from just off the left edge, slowing down
      y = top + row;
    if (y < 0 || y >= GH) continue;
    for (let col = 0; col < W; col++) {
      const x = left + col + shift;
      if (x >= 0 && x < GW && inLogo(col + 0.5, ly, W, H)) buf[y * GW + x] = 1;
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
