// Chord names, written the way Orchid writes them on its own screen.
// Checked chord by chord against Orchid (see the project doc "orchid-chord-notation").
//
//   nameOrchid([60, 63, 67, 70], 48)  →  "Cm[7]"     ([ ] = small and raised on screen)

export const NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']; // Orchid's spelling (for the log)
// MIDI note number → name, middle C = C3 like Ableton and Orchid V: 60 → "C3"
export const noteName = n => NAMES[n % 12] + (Math.floor(n / 12) - 2);

// On screen, Orchid writes accidentals small and raised: D♭, F♯. [ ] = superscript.
export const DISP = ['C', 'D[♭]', 'D', 'E[♭]', 'E', 'F', 'F[♯]', 'G', 'A[♭]', 'A', 'B[♭]', 'B'];
const CHORDS = [
  ['', [0, 4, 7]],
  ['m', [0, 3, 7]],
  ['sus2', [0, 2, 7]],
  ['sus4', [0, 5, 7]],
  ['dim', [0, 3, 6]],
  ['+', [0, 4, 8]],
  ['5', [0, 7]],
  ['6', [0, 4, 7, 9]],
  ['m6', [0, 3, 7, 9]],
  ['7', [0, 4, 7, 10]],
  ['maj7', [0, 4, 7, 11]],
  ['m7', [0, 3, 7, 10]],
  ['mMaj7', [0, 3, 7, 11]],
  ['m7b5', [0, 3, 6, 10]],
  ['dim7', [0, 3, 6, 9]],
  ['7sus4', [0, 5, 7, 10]],
  ['add9', [0, 2, 4, 7]],
  ['madd9', [0, 2, 3, 7]],
  ['9', [0, 2, 4, 7, 10]],
  ['maj9', [0, 2, 4, 7, 11]],
  ['m9', [0, 2, 3, 7, 10]],
  ['6/9', [0, 2, 4, 7, 9]],
  ['11', [0, 2, 4, 5, 7, 10]],
  ['m11', [0, 2, 3, 5, 7, 10]],
  ['13', [0, 2, 4, 7, 9, 10]],
];
// Orchid's own chord names (from the Orchid manual): 4 chord types × 4 extension buttons.
// Display: Major shows only the root; m / sus / dim after it; extensions in superscript
// (M7, 7, 6, 9 — "m7" is written "7" except on Sus); 3 extensions = JAZZ, 4 = ???.
const O_TYPES = [
  ['', [0, 4, 7]],
  ['m', [0, 3, 7]],
  ['sus', [0, 5, 7]],
  ['dim', [0, 3, 6]],
  ['+', [0, 4, 8]],
  ['5', [0, 7]],
  ['madd4', [0, 3, 5]],
]; // + = Maj + Sus, 5 = Dim + Sus, madd4 = Min + Sus (Orchid sends C Eb F, no 5th)
const O_EXTS = [
  ['7', 10],
  ['M7', 11],
  ['6', 9],
  ['9', 2],
]; // display order checked on Orchid: 7, M7, 6, 9
// Dim + Min together: Orchid plays a minor chord, but the 6 button adds a minor 6th
// (Ab on C) shown "m6", written after the 9: Dim + Min + 6 + 9 on C = Cm^9m6 (checked).
// Combos without the 6 have the same notes as plain Min, so plain Min wins those.
const O_DIMMIN_EXTS = [
  ['7', 10],
  ['M7', 11],
  ['9', 2],
  ['m6', 8],
];
const ORCHID = [];
for (const [type, tri, extList] of [...O_TYPES, ['m', [0, 3, 7], O_DIMMIN_EXTS]])
  for (let mask = 0; mask < 16; mask++) {
    const exts = (extList || O_EXTS).filter((_, i) => mask & (1 << i));
    const pcs = new Set([...tri, ...exts.map(e => e[1])]);
    let sup = exts.map(([n]) => n).join('');
    if (exts.length === 3) sup = 'JAZZ';
    else if (exts.length >= 4) sup = 'WTF';
    ORCHID.push({ type, sup, pcs: [...pcs].sort((a, b) => a - b).join(','), n: exts.length, rank: ORCHID.length });
  }
const ORCHID_BY_SET = new Map();
for (const c of ORCHID) {
  if (!ORCHID_BY_SET.has(c.pcs)) ORCHID_BY_SET.set(c.pcs, []);
  ORCHID_BY_SET.get(c.pcs).push(c);
}

// notes: chord notes; bassNote: Orchid's bass (channel 2), which plays the root
export function nameOrchid(notes, bassNote) {
  if (!notes.length) return null;
  const sorted = [...notes].sort((a, b) => a - b);
  const pcs = [...new Set(sorted.map(n => n % 12))];
  const bassPc = bassNote != null ? bassNote % 12 : null,
    lowPc = sorted[0] % 12;
  let best = null;
  for (const root of pcs) {
    const key = pcs
      .map(p => (p - root + 12) % 12)
      .sort((a, b) => a - b)
      .join(',');
    for (const c of ORCHID_BY_SET.get(key) || []) {
      const score =
        (root === bassPc ? 0 : bassPc != null ? 100 : 0) + (root === lowPc ? 0 : 10) + c.n * 2 + c.rank * 0.01;
      if (!best || score < best.score) best = { root, c, score };
    }
  }
  // Too many notes for a known shape (e.g. Min + Maj held together, plus extensions).
  // Checked on Orchid: the word depends on how many different notes sound —
  // 6 = JAZZ, 7 = WTF, 8 or more = ???
  if (!best && pcs.length >= 6)
    return (
      DISP[bassPc != null ? bassPc : lowPc] + '[' + (pcs.length >= 8 ? '???' : pcs.length === 7 ? 'WTF' : 'JAZZ') + ']'
    );
  if (!best) return nameChord(notes); // not an Orchid shape: generic name
  return DISP[best.root] + best.c.type + (best.c.sup ? '[' + best.c.sup + ']' : '');
}

export function nameChord(notes) {
  if (!notes.length) return null;
  const sorted = [...notes].sort((a, b) => a - b);
  const pcs = [...new Set(sorted.map(n => n % 12))],
    bass = sorted[0] % 12;
  if (pcs.length === 1) return DISP[pcs[0]];
  let best = null;
  for (const root of pcs) {
    const rel = new Set(pcs.map(p => (p - root + 12) % 12));
    for (const [suffix, iv] of CHORDS) {
      const ivSet = new Set(iv);
      const missing = iv.filter(i => !rel.has(i)).length,
        extra = [...rel].filter(i => !ivSet.has(i)).length;
      if (missing > (iv.length > 4 ? 1 : 0)) continue;
      const score = extra * 3 + missing * 2 + (root === bass ? 0 : 1) + iv.length * 0.01;
      if (!best || score < best.score) best = { root, suffix, score, extra };
    }
  }
  if (!best || best.extra > 1) return DISP[bass] + '?';
  return DISP[best.root] + best.suffix + (best.root === bass ? '' : '/' + DISP[bass]);
}

// Orchid's buttons held (a Set of 'Dim', 'Min', 'Maj', 'Sus', '6', 'm7', 'M7', '9') → the chord's notes above
// the root, as Orchid plays them (checked on a real Orchid: project doc "orchid-chord-notation"). Two chord types together make other chords (Maj + Sus = augmented…).
export function chordOf(pads) {
  const has = p => pads.has(p);
  let n = null;
  if (has('Maj') && has('Min')) n = [0, 3, 4, 7];
  else if (has('Maj') && has('Sus'))
    n = [0, 4, 8]; // C+  (augmented)
  else if (has('Dim') && has('Sus'))
    n = [0, 7]; // C5  (power chord)
  else if (has('Min') && has('Sus'))
    n = [0, 3, 5]; // Cmadd4
  else if (has('Dim') && has('Min'))
    n = [0, 3, 7]; // Orchid sends a plain minor chord
  else if (has('Maj')) n = [0, 4, 7];
  else if (has('Min')) n = [0, 3, 7];
  else if (has('Sus')) n = [0, 5, 7];
  else if (has('Dim')) n = [0, 3, 6];
  if (!n) return null; // extensions alone do nothing, like on Orchid
  if (has('m7')) n.push(10);
  if (has('M7')) n.push(11);
  if (has('6')) n.push(has('Dim') && has('Min') ? 8 : 9); // with Dim + Min, the 6 is a minor 6th
  if (has('9')) n.push(14);
  return n;
}
