// Chord names, checked against what Orchid writes on its own screen (project doc "orchid-chord-notation").
// Run: npm test
import { describe, it, expect } from 'vitest';
import { nameOrchid, nameChord, chordOf } from './chords.js';

// Play Orchid's buttons on a root, the way Orchid sends it: chord notes, and the root an octave down as bass
const play = (pads, root = 60) => {
  const notes = chordOf(new Set(pads));
  return notes ? nameOrchid(notes.map(i => root + i), root - 12) : null;
};

describe('chordOf: Orchid buttons → notes', () => {
  it('plays the four chord types', () => {
    expect(chordOf(new Set(['Maj']))).toEqual([0, 4, 7]);
    expect(chordOf(new Set(['Min']))).toEqual([0, 3, 7]);
    expect(chordOf(new Set(['Sus']))).toEqual([0, 5, 7]);
    expect(chordOf(new Set(['Dim']))).toEqual([0, 3, 6]);
  });

  it('does nothing with extensions alone, like Orchid', () => {
    expect(chordOf(new Set(['m7', '9']))).toBeNull();
    expect(chordOf(new Set())).toBeNull();
  });

  it('adds the extensions above the chord type', () => {
    expect(chordOf(new Set(['Maj', 'm7', 'M7', '6', '9']))).toEqual([0, 4, 7, 10, 11, 9, 14]);
  });

  it('plays a minor 6th with Dim + Min + 6', () => {
    expect(chordOf(new Set(['Dim', 'Min', '6']))).toEqual([0, 3, 7, 8]);
  });
});

describe('nameOrchid: Orchid buttons → name on screen', () => {
  it.each([
    [['Maj'], 'C'],
    [['Min'], 'Cm'],
    [['Sus'], 'Csus'],
    [['Dim'], 'Cdim'],
    [['Maj', 'm7'], 'C[7]'],
    [['Min', 'm7'], 'Cm[7]'],
    [['Maj', 'M7'], 'C[M7]'],
    [['Min', 'M7'], 'Cm[M7]'],
    [['Maj', '6', '9'], 'C[69]'],              // extensions in Orchid's order: 7, M7, 6, 9
    [['Maj', 'Sus'], 'C+'],                     // two chord types together
    [['Dim', 'Sus'], 'C5'],
    [['Min', 'Sus'], 'Cmadd4'],
    [['Dim', 'Min'], 'Cm'],                     // Orchid sends a plain minor chord
    [['Dim', 'Min', '6', '9'], 'Cm[9m6]'],      // checked on Orchid
    [['Maj', 'm7', 'M7', '6'], 'C[JAZZ]'],      // three extensions
  ])('%j → %s', (pads, name) => {
    expect(play(pads)).toBe(name);
  });

  it('writes accidentals small and raised, with Orchid\'s spelling', () => {
    expect(play(['Maj'], 61)).toBe('D[♭]');
    expect(play(['Min', 'm7'], 66)).toBe('F[♯]m[7]');
  });

  it('lets the bass (channel 2) choose the root when the notes could be two chords', () => {
    const notes = [60, 64, 67, 69];               // C E G A: C6 or Am7
    expect(nameOrchid(notes, 48)).toBe('C[6]');   // bass C
    expect(nameOrchid(notes, 45)).toBe('Am[7]');  // bass A
  });

  it('names too many notes by how many different notes sound: 6 JAZZ, 7 WTF, 8 or more ???', () => {
    const notes = [60, 61, 62, 63, 64, 65, 66, 67];
    expect(nameOrchid(notes.slice(0, 6), 48)).toBe('C[JAZZ]');
    expect(nameOrchid(notes.slice(0, 7), 48)).toBe('C[WTF]');
    expect(nameOrchid(notes, 48)).toBe('C[???]');
  });

  it('returns null with no notes', () => {
    expect(nameOrchid([])).toBeNull();
  });
});

describe('nameChord: generic names (not an Orchid shape)', () => {
  it('names a single note, a triad and an inversion', () => {
    expect(nameChord([60])).toBe('C');
    expect(nameChord([60, 64, 67])).toBe('C');
    expect(nameChord([64, 67, 72])).toBe('C/E');
  });

  it('names a diminished 7th', () => {
    expect(nameChord([60, 63, 66, 69])).toBe('Cdim7');
  });

  it('marks a cluster it cannot name with ?', () => {
    expect(nameChord([60, 61, 62])).toBe('C?');
  });
});
