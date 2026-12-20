// The Bliss rotation: clips, then texts, then motifs.
// Run: npm test
import { describe, it, expect } from 'vitest';
import { onPositions, nextPos, posToItem, itemToPos } from './rotation.js';

describe('onPositions', () => {
  it('lists the ticked positions: clips, then texts, then motifs', () => {
    expect(onPositions([true, false], [true], [false, true])).toEqual([0, 2, 4]);
  });

  it('is empty when nothing is ticked', () => {
    expect(onPositions([false], [], [false])).toEqual([]);
  });
});

describe('nextPos', () => {
  it('goes to the next ticked position, in order', () => {
    expect(nextPos([0, 2, 4], 2, false)).toBe(4);
  });

  it('wraps around after the last one', () => {
    expect(nextPos([0, 2, 4], 4, false)).toBe(0);
  });

  it('starts at the first one when nothing plays', () => {
    expect(nextPos([0, 2, 4], -1, false)).toBe(0);
  });

  it('gives -1 when nothing is ticked', () => {
    expect(nextPos([], -1, false)).toBe(-1);
  });

  it('never picks the current one again in shuffle', () => {
    const draws = [0, 0.9];
    const rand = () => draws.shift();
    expect(nextPos([0, 2, 4], 0, true, rand)).toBe(4);
  });

  it('keeps the only ticked one in shuffle', () => {
    expect(nextPos([3], 3, true, () => 0.5)).toBe(3);
  });
});

describe('posToItem / itemToPos', () => {
  it('finds a clip, a text and a motif', () => {
    expect(posToItem(1, 2, 2)).toEqual({ kind: 'clip', index: 1 });
    expect(posToItem(3, 2, 2)).toEqual({ kind: 'text', index: 1 });
    expect(posToItem(4, 2, 2)).toEqual({ kind: 'motif', index: 0 });
  });

  it('gives null for nothing playing', () => {
    expect(posToItem(-1, 2, 2)).toBe(null);
  });

  it('turns an item back into its position', () => {
    expect(itemToPos({ kind: 'text', index: 1 }, 2, 2)).toBe(3);
    expect(itemToPos({ kind: 'motif', index: 0 }, 2, 2)).toBe(4);
    expect(itemToPos(null, 2, 2)).toBe(-1);
  });

  it('keeps pointing at the same text after an earlier text is removed', () => {
    // text 1 of 2 plays; text 0 is removed: the playing text is now index 0
    expect(posToItem(itemToPos({ kind: 'text', index: 0 }, 2, 1), 2, 1)).toEqual({ kind: 'text', index: 0 });
  });
});
