// How a Bliss text is shown once its display, font and size on screen are known.
// Run: npm test
import { describe, it, expect } from 'vitest';
import { AUTO_MIN_RATIO, AUTO_MIN_PIXEL_SCALE, resolveDisplay } from './layout.js';

describe('resolveDisplay', () => {
  it('shows a short text fixed in Auto (stretched font)', () => {
    expect(AUTO_MIN_RATIO).toBe(0.5);
    expect(resolveDisplay('auto', 'stretched', { stretchRatio: 0.9 })).toBe('fixed');
    expect(resolveDisplay('auto', 'stretched', { stretchRatio: 0.5 })).toBe('fixed');
  });

  it('scrolls a long text in Auto (stretched font)', () => {
    expect(resolveDisplay('auto', 'stretched', { stretchRatio: 0.2 })).toBe('scroll');
  });

  it('scrolls a pixel text that does not fit, in Auto and Fixed', () => {
    expect(resolveDisplay('auto', 'pixel', { pixelScale: 0 })).toBe('scroll');
    expect(resolveDisplay('fixed', 'pixel', { pixelScale: 0 })).toBe('scroll');
  });

  it('scrolls a pixel text in Auto when it only fits at scale 1 (letters 7 pixels tall)', () => {
    expect(AUTO_MIN_PIXEL_SCALE).toBe(2);
    expect(resolveDisplay('auto', 'pixel', { pixelScale: 1 })).toBe('scroll');
  });

  it('keeps a pixel text that fits fixed', () => {
    expect(resolveDisplay('auto', 'pixel', { pixelScale: 2 })).toBe('fixed');
    expect(resolveDisplay('fixed', 'pixel', { pixelScale: 1 })).toBe('fixed');
  });

  it('keeps Fixed with the stretched font, however squashed', () => {
    expect(resolveDisplay('fixed', 'stretched', { stretchRatio: 0.1 })).toBe('fixed');
  });

  it('leaves Scroll and Word by word as chosen', () => {
    expect(resolveDisplay('words', 'stretched', { stretchRatio: 0.1 })).toBe('words');
    expect(resolveDisplay('words', 'pixel', { pixelScale: 0 })).toBe('words');
    expect(resolveDisplay('scroll', 'stretched', { stretchRatio: 2 })).toBe('scroll');
  });
});

describe('letter by letter', () => {
  it('stays letter by letter whatever the size', () => {
    expect(resolveDisplay('letters', 'pixel', { pixelScale: 0 })).toBe('letters');
    expect(resolveDisplay('letters', 'stretched', { stretchRatio: 0.1 })).toBe('letters');
  });
});
