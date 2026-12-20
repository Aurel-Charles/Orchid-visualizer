// The 5×7 pixel font of the Bliss texts.
// Run: npm test
import { describe, it, expect } from 'vitest';
import {
  GLYPH_W,
  GLYPH_H,
  ADVANCE,
  SUPPORTED,
  glyphOf,
  glyphsOf,
  pixelWidth,
  pixelScale,
  drawPixelText,
} from './pixelFont.js';

describe('glyphs', () => {
  it('has 7 rows of 5 pixels for every supported character', () => {
    expect([GLYPH_W, GLYPH_H, ADVANCE]).toEqual([5, 7, 6]);
    for (const ch of SUPPORTED) {
      const g = glyphOf(ch);
      expect(g, ch).toHaveLength(7);
      for (const row of g) expect(row >= 0 && row < 32, ch).toBe(true);
    }
  });

  it('supports letters, digits, punctuation and French accented capitals', () => {
    for (const ch of 'AZ09.,!?\'"-:;()/&+=#% ÉÈÊËÀÂÇÔÛÙÎÏ') expect(SUPPORTED, ch).toContain(ch);
  });

  it('draws every letter and digit with at least one pixel', () => {
    for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789') expect(glyphOf(ch).some(Boolean), ch).toBe(true);
  });

  it('draws lowercase as uppercase', () => {
    expect(glyphOf('a')).toEqual(glyphOf('A'));
    expect(glyphOf('é')).toEqual(glyphOf('É'));
  });

  it('tells accented letters apart from plain ones', () => {
    expect(glyphOf('É')).not.toEqual(glyphOf('E'));
  });
});

describe('falls back for unsupported characters', () => {
  it('uses the base letter of other accented letters', () => {
    expect(glyphOf('Ã')).toEqual(glyphOf('A'));
    expect(glyphOf('ñ')).toEqual(glyphOf('N'));
  });

  it('skips what it cannot draw, without throwing', () => {
    expect(glyphOf('😀')).toBe(null);
    expect(glyphOf('œ')).toBe(null);
    expect(glyphOf('中')).toBe(null);
  });
});

describe('sizes', () => {
  it('measures a text: 6 pixels per character, minus the last space', () => {
    expect(pixelWidth('AB')).toBe(11);
    expect(pixelWidth('')).toBe(0);
  });

  it('does not count characters it skips', () => {
    expect(pixelWidth('A😀B')).toBe(11);
  });

  it('finds the largest whole scale that fits', () => {
    expect(pixelScale('BLISS', 224, 192)).toBe(7);
  });

  it('gives 0 when the text does not fit at scale 1', () => {
    expect(pixelScale('x'.repeat(40), 224, 192)).toBe(0);
  });
});

describe('drawing cost', () => {
  // a canvas stand-in that only counts the squares drawn and where
  const fakeCtx = width => {
    const rects = [];
    return { canvas: { width }, rects, fillRect: (x, y, w, h) => rects.push([x, y, w, h]), fillStyle: '' };
  };

  it('skips glyphs entirely off the screen', () => {
    const ctx = fakeCtx(60);
    drawPixelText(ctx, 'H'.repeat(100), -300, 0, 2); // 1200 px of text, screen 60 px wide
    expect(ctx.rects.length).toBeGreaterThan(0);
    for (const [x, , w] of ctx.rects) expect(x + w > 0 && x < 60).toBe(true);
  });

  it('draws the same squares as before for a text fully on screen', () => {
    const ctx = fakeCtx(200);
    drawPixelText(ctx, 'HI', 0, 0, 1);
    expect(ctx.rects).toHaveLength(17 + 11); // lit pixels of H (17) and I (11)
  });

  it('works out the glyphs of a string once', () => {
    expect(glyphsOf('Bonsoir')).toBe(glyphsOf('Bonsoir'));
  });
});
