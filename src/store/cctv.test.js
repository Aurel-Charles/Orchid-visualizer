// The CCTV sliders' response curves and the conversion of values saved before the curves existed.
// Run: npm test
import { describe, it, expect } from 'vitest';
import { curveOf, migrateCctv, fmtCctv, CCTV_DEFAULT, CCTV_ROWS } from './cctv.js';

describe('curveOf', () => {
  it('maps a pow slider from 0 to 1, slow at the start', () => {
    expect(curveOf('tear', 0)).toBe(0);
    expect(curveOf('tear', 1)).toBe(1);
    expect(curveOf('tear', 0.5)).toBeCloseTo(0.25);
  });

  it('maps an exp slider from its min to its max by equal ratios', () => {
    expect(curveOf('speed', 0)).toBeCloseTo(0.01);
    expect(curveOf('speed', 1)).toBeCloseTo(0.6);
    expect(curveOf('speed', 0.5)).toBeCloseTo(Math.sqrt(0.01 * 0.6));
  });

  it('leaves a slider without a curve straight', () => {
    expect(curveOf('width', 0.37)).toBe(0.37);
  });
});

describe('migrateCctv: old straight values keep the same picture', () => {
  it('gives the same amount for a pow slider', () => {
    const v = migrateCctv({ tear: 40 }).tear;
    expect(curveOf('tear', v / 100)).toBeCloseTo(0.4, 2);
  });

  it('gives the same speed for an exp slider', () => {
    const old = 24,
      oldSpeed = 0.02 + (old / 100) * 0.4; // the old straight formula
    const v = migrateCctv({ speed: old }).speed;
    expect(curveOf('speed', v / 100)).toBeCloseTo(oldSpeed, 2);
  });
});

describe('defaults and menu', () => {
  it('has a default value within its slider for every row of the menu', () => {
    for (const [k, label, min, max] of CCTV_ROWS) {
      if (label === null) continue; // a group title
      expect(CCTV_DEFAULT[k], k).toBeGreaterThanOrEqual(min);
      expect(CCTV_DEFAULT[k], k).toBeLessThanOrEqual(max);
    }
  });

  it('shows speeds in real units', () => {
    expect(fmtCctv('speed', 0)).toBe('100.0 s');
    expect(fmtCctv('waveSpeed', 100)).toBe('3.00/s');
    expect(fmtCctv('tear', 12.5)).toBe('12.5');
  });
});

describe('defaults', () => {
  it('starts Screen wave at 7.5', () => {
    expect(CCTV_DEFAULT.wave).toBe(7.5);
  });
});
