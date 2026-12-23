// Bliss texts as saved in the settings: cleaning, adding, editing, removing, loading.
// Run: npm test
import { describe, it, expect } from 'vitest';
import {
  MAX_TEXT,
  TEXT_DEFAULTS,
  cleanText,
  addText,
  updateText,
  removeText,
  loadTexts,
  editPatch,
  DEFAULT_TEXTS,
  initialTexts,
} from './model.js';

describe('cleanText', () => {
  it('trims and collapses spaces', () => {
    expect(cleanText('  a   b  ')).toBe('a b');
  });

  it('cuts at 200 characters', () => {
    expect(MAX_TEXT).toBe(200);
    expect(cleanText('x'.repeat(250))).toHaveLength(200);
  });

  it('turns line breaks and tabs into spaces', () => {
    expect(cleanText('a\n\tb')).toBe('a b');
  });
});

describe('addText', () => {
  it('adds a text with the defaults and the next id', () => {
    const texts = [{ id: 3, text: 'old', ...TEXT_DEFAULTS }];
    expect(addText(texts, 'Hi').at(-1)).toEqual({
      id: 4,
      text: 'Hi',
      on: true,
      display: 'auto',
      speed: 1,
      font: 'stretched',
      reverse: false,
      timing: 'beat',
    });
  });

  it('starts ids at 1', () => {
    expect(addText([], 'Hi')[0].id).toBe(1);
  });

  it('keeps the options given', () => {
    expect(addText([], 'Hi', { display: 'words', speed: 2 })[0]).toMatchObject({ display: 'words', speed: 2 });
  });

  it('returns the same array for an empty text', () => {
    const texts = [];
    expect(addText(texts, '   ')).toBe(texts);
  });
});

describe('updateText', () => {
  const texts = [
    { id: 1, text: 'a', ...TEXT_DEFAULTS },
    { id: 2, text: 'b', ...TEXT_DEFAULTS },
  ];

  it('changes one text without touching the original array', () => {
    const next = updateText(texts, 2, { text: '  new  ', speed: 4 });
    expect(next[1]).toMatchObject({ id: 2, text: 'new', speed: 4 });
    expect(texts[1].text).toBe('b');
    expect(next).not.toBe(texts);
  });

  it('refuses an empty text', () => {
    expect(updateText(texts, 1, { text: ' ' })).toBe(texts);
  });
});

describe('removeText', () => {
  it('removes by id', () => {
    const texts = [
      { id: 1, text: 'a', ...TEXT_DEFAULTS },
      { id: 2, text: 'b', ...TEXT_DEFAULTS },
    ];
    expect(removeText(texts, 1).map(t => t.id)).toEqual([2]);
  });
});

describe('loadTexts', () => {
  it('gives an empty list when nothing was saved', () => {
    expect(loadTexts(undefined)).toEqual([]);
    expect(loadTexts('nope')).toEqual([]);
  });

  it('drops broken entries and fixes invalid fields', () => {
    const out = loadTexts([{ text: 'a', speed: 3, display: 'big', on: 'yes' }, { nope: 1 }, { text: '   ' }]);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ text: 'a', speed: 1, display: 'auto', on: true });
    expect(typeof out[0].id).toBe('number');
  });

  it('keeps valid fields, including unticked', () => {
    const t = {
      id: 5,
      text: 'a',
      on: false,
      display: 'scroll',
      speed: 0.5,
      font: 'pixel',
      timing: 'chord',
      reverse: true,
    };
    expect(loadTexts([t])).toEqual([t]);
  });

  it('fixes duplicate ids', () => {
    expect(
      loadTexts([
        { id: 1, text: 'a' },
        { id: 1, text: 'b' },
      ]).map(t => t.id),
    ).toEqual([1, 2]);
  });
});

describe('editPatch', () => {
  it('keeps only what the editor changes, never the tick (so Save cannot undo a tick made meanwhile)', () => {
    const draft = {
      id: 1,
      text: 'a',
      on: false,
      display: 'words',
      speed: 2,
      font: 'pixel',
      timing: 'chord',
      reverse: true,
    };
    expect(editPatch(draft)).toEqual({
      text: 'a',
      display: 'words',
      speed: 2,
      font: 'pixel',
      timing: 'chord',
      reverse: true,
    });
  });
});

describe('quarter-beat speed and reverse', () => {
  it('accepts a quarter beat per step', () => {
    expect(addText([], 'a', { speed: 0.25 })[0].speed).toBe(0.25);
  });

  it('keeps reverse only when it is a boolean', () => {
    expect(addText([], 'a', { reverse: true })[0].reverse).toBe(true);
    expect(addText([], 'a', { reverse: 'yes' })[0].reverse).toBe(false);
  });

  it('texts saved before reverse existed load with reverse off', () => {
    expect(loadTexts([{ id: 1, text: 'a', speed: 1 }])[0].reverse).toBe(false);
  });
});

describe('letter by letter display', () => {
  it('is a valid display', () => {
    expect(addText([], 'a', { display: 'letters' })[0].display).toBe('letters');
  });
});

describe('the default text', () => {
  it('is one scrolling text, "Let\'s ABCDEFG"', () => {
    expect(DEFAULT_TEXTS).toEqual([{ id: 1, text: "Let's ABCDEFG", ...TEXT_DEFAULTS, display: 'scroll' }]);
  });

  it('is what a browser with nothing saved starts with', () => {
    expect(initialTexts({})).toEqual(DEFAULT_TEXTS);
  });

  it('never comes back once the saved list is empty (the text was deleted)', () => {
    expect(initialTexts({ texts: [] })).toEqual([]);
  });

  it('gives way to the saved texts', () => {
    expect(initialTexts({ texts: [{ id: 4, text: 'Hello' }] })).toEqual([{ id: 4, text: 'Hello', ...TEXT_DEFAULTS }]);
  });
});
