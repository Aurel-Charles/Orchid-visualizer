// The 5×7 pixel font of the Bliss texts.
// Run: npm test
import { describe, it, expect } from 'vitest';
import { GLYPH_W, GLYPH_H, ADVANCE, SUPPORTED, glyphOf, pixelWidth, pixelScale } from './pixelFont.js';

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
