// Which word (or how far the scroll has gone) for a Bliss text, from the tempo's beat count.
// Run: npm test
import { describe, it, expect } from 'vitest';
import { wordsOf, lettersOf, stepAt, progressAt, pick, scrollX } from './steps.js';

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

describe('pick, reversed', () => {
  it('goes from the last word to the first, then loops', () => {
    const w = ['a', 'b', 'c'];
    expect([0, 1, 2, 3].map(i => pick(w, i, true))).toEqual(['c', 'b', 'a', 'c']);
  });
});

describe('scrollX', () => {
  // text 100 px wide, screen 50 px, 10 px per step: a loop is 150 px
  const at = (progress, reverse) => scrollX({ progress, step: 10, width: 100, screen: 50, reverse });

  it('starts just off the right edge and moves left', () => {
    expect(at(0, false)).toBe(50);
    expect(at(1, false)).toBe(40);
    expect(at(15, false)).toBe(50); // looped
  });

  it('reversed: starts just off the left edge and moves right', () => {
    expect(at(0, true)).toBe(-100);
    expect(at(1, true)).toBe(-90);
    expect(at(15, true)).toBe(-100); // looped
  });
});

describe('lettersOf', () => {
  it('gives each character, the space between words included (a dark step)', () => {
    expect(lettersOf('Été ok')).toEqual(['É', 't', 'é', ' ', 'o', 'k']);
  });

  it('counts an emoji as one character', () => {
    expect(lettersOf('a😀')).toEqual(['a', '😀']);
  });

  it('gives nothing for an empty text', () => {
    expect(lettersOf('')).toEqual([]);
  });
});
