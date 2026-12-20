// A 5×7 pixel font for the Bliss texts, drawn for the pixel grid: sharp at every Pixels size, because it is only
// ever enlarged by a whole number. Capitals only (lowercase is drawn as capitals), digits, common punctuation and
// the French accented capitals. Other accented letters fall back to their base letter (Ã → A); anything else
// (emoji, œ, other scripts) is skipped.

export const GLYPH_W = 5;
export const GLYPH_H = 7;
export const ADVANCE = 6; // a glyph and one blank column

// Each glyph: 7 rows of 5 pixels, # = on
const ROWS = {
  A: '.###. #...# #...# ##### #...# #...# #...#',
  B: '####. #...# #...# ####. #...# #...# ####.',
  C: '.###. #...# #.... #.... #.... #...# .###.',
  D: '####. #...# #...# #...# #...# #...# ####.',
  E: '##### #.... #.... ####. #.... #.... #####',
  F: '##### #.... #.... ####. #.... #.... #....',
  G: '.###. #...# #.... #.### #...# #...# .####',
  H: '#...# #...# #...# ##### #...# #...# #...#',
  I: '.###. ..#.. ..#.. ..#.. ..#.. ..#.. .###.',
  J: '..### ...#. ...#. ...#. ...#. #..#. .##..',
  K: '#...# #..#. #.#.. ##... #.#.. #..#. #...#',
  L: '#.... #.... #.... #.... #.... #.... #####',
  M: '#...# ##.## #.#.# #.#.# #...# #...# #...#',
  N: '#...# #...# ##..# #.#.# #..## #...# #...#',
  O: '.###. #...# #...# #...# #...# #...# .###.',
  P: '####. #...# #...# ####. #.... #.... #....',
  Q: '.###. #...# #...# #...# #.#.# #..#. .##.#',
  R: '####. #...# #...# ####. #.#.. #..#. #...#',
  S: '.#### #.... #.... .###. ....# ....# ####.',
  T: '##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..',
  U: '#...# #...# #...# #...# #...# #...# .###.',
  V: '#...# #...# #...# #...# #...# .#.#. ..#..',
  W: '#...# #...# #...# #.#.# #.#.# #.#.# .#.#.',
  X: '#...# #...# .#.#. ..#.. .#.#. #...# #...#',
  Y: '#...# #...# .#.#. ..#.. ..#.. ..#.. ..#..',
  Z: '##### ....# ...#. ..#.. .#... #.... #####',
  0: '.###. #...# #..## #.#.# ##..# #...# .###.',
  1: '..#.. .##.. ..#.. ..#.. ..#.. ..#.. .###.',
  2: '.###. #...# ....# ...#. ..#.. .#... #####',
  3: '##### ...#. ..#.. ...#. ....# #...# .###.',
  4: '...#. ..##. .#.#. #..#. ##### ...#. ...#.',
  5: '##### #.... ####. ....# ....# #...# .###.',
  6: '..##. .#... #.... ####. #...# #...# .###.',
  7: '##### ....# ...#. ..#.. .#... .#... .#...',
  8: '.###. #...# #...# .###. #...# #...# .###.',
  9: '.###. #...# #...# .#### ....# ...#. .##..',
  ' ': '..... ..... ..... ..... ..... ..... .....',
  '.': '..... ..... ..... ..... ..... .##.. .##..',
  ',': '..... ..... ..... ..... .##.. ..#.. .#...',
  '!': '..#.. ..#.. ..#.. ..#.. ..#.. ..... ..#..',
  '?': '.###. #...# ....# ...#. ..#.. ..... ..#..',
  "'": '..#.. ..#.. .#... ..... ..... ..... .....',
  '"': '.#.#. .#.#. ..... ..... ..... ..... .....',
  '-': '..... ..... ..... .###. ..... ..... .....',
  ':': '..... .##.. .##.. ..... .##.. .##.. .....',
  ';': '..... .##.. .##.. ..... .##.. ..#.. .#...',
  '(': '...#. ..#.. .#... .#... .#... ..#.. ...#.',
  ')': '.#... ..#.. ...#. ...#. ...#. ..#.. .#...',
  '/': '..... ....# ...#. ..#.. .#... #.... .....',
  '&': '.##.. #..#. #.#.. .#... #.#.# #..#. .##.#',
  '+': '..... ..#.. ..#.. ##### ..#.. ..#.. .....',
  '=': '..... ..... ##### ..... ##### ..... .....',
  '#': '.#.#. .#.#. ##### .#.#. ##### .#.#. .#.#.',
  '%': '##... ##..# ...#. ..#.. .#... #..## ...##',
  // accented capitals: the accent on top, the letter squeezed into the 5 rows below
  É: '...#. ..#.. ##### #.... ####. #.... #####',
  È: '.#... ..#.. ##### #.... ####. #.... #####',
  Ê: '..#.. .#.#. ##### #.... ####. #.... #####',
  Ë: '.#.#. ..... ##### #.... ####. #.... #####',
  À: '.#... ..#.. .###. #...# ##### #...# #...#',
  Â: '..#.. .#.#. .###. #...# ##### #...# #...#',
  Ç: '.###. #...# #.... #...# .###. ..#.. .##..',
  Ô: '..#.. .#.#. .###. #...# #...# #...# .###.',
  Û: '..#.. .#.#. #...# #...# #...# #...# .###.',
  Ù: '.#... ..#.. #...# #...# #...# #...# .###.',
  Î: '..#.. .#.#. .###. ..#.. ..#.. ..#.. .###.',
  Ï: '.#.#. ..... .###. ..#.. ..#.. ..#.. .###.',
};

// Curly quotes and long dashes are drawn as their plain versions
const ALIAS = { '’': "'", '‘': "'", '“': '"', '”': '"', '«': '"', '»': '"', '–': '-', '—': '-', '…': '.' };

// Rows as numbers: bit 4 = the leftmost pixel
const GLYPHS = Object.fromEntries(
  Object.entries(ROWS).map(([ch, rows]) => [
    ch,
    rows.split(' ').map(r => parseInt(r.replace(/#/g, '1').replace(/\./g, '0'), 2)),
  ]),
);

export const SUPPORTED = Object.keys(GLYPHS);

// The glyph of one character, or null if the font can't draw it
export function glyphOf(ch) {
  const up = ch.toUpperCase();
  if (GLYPHS[up]) return GLYPHS[up];
  if (ALIAS[ch]) return GLYPHS[ALIAS[ch]];
  const base = up.normalize('NFD')[0];
  return GLYPHS[base] || null;
}

// The glyphs of a string, skipping what the font can't draw (by code point, so an emoji counts as one character).
// Worked out once per string: the screen draws the same text 60 times a second.
const glyphCache = new Map();
export function glyphsOf(text) {
  let gs = glyphCache.get(text);
  if (!gs) {
    if (glyphCache.size > 300) glyphCache.clear();
    gs = [...text].map(glyphOf).filter(Boolean);
    glyphCache.set(text, gs);
  }
  return gs;
}

// Width in font pixels: 6 per character, without the blank column after the last one
export function pixelWidth(text) {
  const n = glyphsOf(text).length;
  return n ? n * ADVANCE - 1 : 0;
}

// The largest whole enlargement that fits the screen (height: at most 80% of it), 0 if it doesn't fit at 1
export function pixelScale(text, GW, GH) {
  const w = pixelWidth(text);
  if (!w) return 0;
  const s = Math.min(Math.floor(GW / w), Math.floor((GH * 0.8) / GLYPH_H));
  return s >= 1 ? s : 0;
}

// Draw in white on a canvas, top-left corner at (x, y), each font pixel a square of `scale` screen pixels.
// Glyphs outside the canvas are skipped (a long scrolling text is mostly off screen).
export function drawPixelText(ctx, text, x, y, scale) {
  ctx.fillStyle = '#fff';
  const right = ctx.canvas.width,
    step = ADVANCE * scale;
  for (const g of glyphsOf(text)) {
    if (x >= right) break;
    if (x + step > 0)
      for (let r = 0; r < GLYPH_H; r++)
        for (let c = 0; c < GLYPH_W; c++)
          if (g[r] & (1 << (GLYPH_W - 1 - c))) ctx.fillRect(x + c * scale, y + r * scale, scale, scale);
    x += step;
  }
}
