// Which word (or how far the scroll has gone) for a Bliss text, from the tempo's beat count.
// Run: npm test
import { describe, it, expect } from 'vitest';
import { wordsOf, stepAt, progressAt, pick } from './steps.js';

describe('wordsOf', () => {
  it('splits on spaces, without empty words', () => {
    expect(wordsOf(' Dans  la nuit ')).toEqual(['Dans', 'la', 'nuit']);
  });

  it('gives no word for an empty text', () => {
    expect(wordsOf('')).toEqual([]);
  });
});

describe('stepAt, on the beat', () => {
  const at = (beats, speed = 1) => stepAt({ beats, startBeat: 2.7, speed, timing: 'beat' });

  it('shows the first word at once, until the next beat', () => {
    expect(at(2.7)).toBe(0);
    expect(at(2.99)).toBe(0);
  });

  it('changes on each beat', () => {
    expect(at(3)).toBe(1);
    expect(at(4.5)).toBe(2);
  });

  it('changes every half beat at speed 0.5', () => {
    expect(at(3, 0.5)).toBe(1);
    expect(at(3.5, 0.5)).toBe(2);
  });

  it('changes every 4 beats at speed 4', () => {
    expect(at(3.9, 4)).toBe(0);
    expect(at(4, 4)).toBe(1);
  });
});

describe('stepAt, from the chord', () => {
  const at = (beats, speed = 1) => stepAt({ beats, startBeat: 2.7, speed, timing: 'chord' });

  it('counts whole steps from the start', () => {
    expect(at(3)).toBe(0);
    expect(at(3.7)).toBe(1);
    expect(at(4.7)).toBe(2);
  });

  it('follows the speed', () => {
    expect(at(3.2, 0.5)).toBe(1);
    expect(at(6.6, 4)).toBe(0);
    expect(at(6.7, 4)).toBe(1);
  });
});

describe('never negative when beats < startBeat', () => {
  it('stays on the first step after a start (0xFA) puts the count back to 0', () => {
    expect(stepAt({ beats: 0, startBeat: 5, speed: 1, timing: 'beat' })).toBe(0);
    expect(stepAt({ beats: 0, startBeat: 5, speed: 1, timing: 'chord' })).toBe(0);
    expect(progressAt({ beats: 0, startBeat: 5, speed: 1 })).toBe(0);
  });
});

describe('progressAt', () => {
  it('gives the fractional number of steps since the start', () => {
    expect(progressAt({ beats: 4.2, startBeat: 3, speed: 0.5 })).toBeCloseTo(2.4);
  });
});

describe('pick', () => {
  it('loops through the list', () => {
    expect(pick(['a', 'b', 'c'], 4)).toBe('b');
  });

  it('gives an empty string for an empty list', () => {
    expect(pick([], 3)).toBe('');
  });
});
