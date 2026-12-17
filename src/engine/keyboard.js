// The computer keyboard as an Orchid, with Orchid V's default key mapping (which follows Ableton):
//
//   1 2 3 4   Dim Min Maj Sus      (chord types)      hold one or two, then play a note → that chord
//   5 6 7 8   6  m7  M7  9         (extensions)       add them to a chord type
//
//   QWERTY:  W E   T Y U   O P          AZERTY:  Z E   T Y U   O P        ← black keys
//           A S D F G H J K L ; '                Q S D F G H J K L M ù    ← white keys (C D E F G A B C D E F)
//   Z / X (AZERTY: W / X): octave down / up      C / V: velocity down / up
//
// Without a chord type held, a key plays a single note. With one, it plays the chord the way Orchid
// sends it: chord notes on channel 3, the root as bass on channel 2 (so the name on screen is Orchid's).
// The number keys are read by their place on the keyboard, so on AZERTY they work without Shift.
// Note names: middle C = C3, like Ableton and Orchid V.
import { settings } from '../store/settings.js';
import { kbdStore } from '../store/live.js';
import { NAMES } from './chords.js';
import { noteOn, noteOff } from './notes.js';
import { log } from './log.js';

// note keys → semitones above the octave's C
const LAYOUTS = {
  qwerty: { a: 0, w: 1, s: 2, e: 3, d: 4, f: 5, t: 6, g: 7, y: 8, h: 9, u: 10, j: 11, k: 12, o: 13, l: 14, p: 15, ';': 16, "'": 17,
    octDown: 'z', octUp: 'x' },
  azerty: { q: 0, z: 1, s: 2, e: 3, d: 4, f: 5, t: 6, g: 7, y: 8, h: 9, u: 10, j: 11, k: 12, o: 13, l: 14, p: 15, m: 16, 'ù': 17,
    octDown: 'w', octUp: 'x' },
};
export const KEY_HELP = {
  qwerty: 'Notes: white keys A S D F G H J K L ; \' · black keys W E T Y U O P · Z / X octave · C / V velocity',
  azerty: 'Notes: white keys Q S D F G H J K L M ù · black keys Z E T Y U O P · W / X octave · C / V velocity',
};

// Orchid's 8 buttons, on the number keys 1–8
export const PADS = ['Dim', 'Min', 'Maj', 'Sus', '6', 'm7', 'M7', '9'];
const PAD_CODES = { Digit1: 'Dim', Digit2: 'Min', Digit3: 'Maj', Digit4: 'Sus', Digit5: '6', Digit6: 'm7', Digit7: 'M7', Digit8: '9' };

// The chord's notes above the root, as Orchid plays them (checked on a real Orchid: project doc
// "orchid-chord-notation"). Two chord types together make other chords (Maj + Sus = augmented…).
function chordOf(pads) {
  const has = p => pads.has(p);
  let n = null;
  if (has('Maj') && has('Min')) n = [0, 3, 4, 7];
  else if (has('Maj') && has('Sus')) n = [0, 4, 8];        // C+  (augmented)
  else if (has('Dim') && has('Sus')) n = [0, 7];           // C5  (power chord)
  else if (has('Min') && has('Sus')) n = [0, 3, 5];        // Cmadd4
  else if (has('Dim') && has('Min')) n = [0, 3, 7];        // Orchid sends a plain minor chord
  else if (has('Maj')) n = [0, 4, 7];
  else if (has('Min')) n = [0, 3, 7];
  else if (has('Sus')) n = [0, 5, 7];
  else if (has('Dim')) n = [0, 3, 6];
  if (!n) return null;                                    // extensions alone do nothing, like on Orchid
  if (has('m7')) n.push(10);
  if (has('M7')) n.push(11);
  if (has('6')) n.push(has('Dim') && has('Min') ? 8 : 9); // with Dim + Min, the 6 is a minor 6th
  if (has('9')) n.push(14);
  return n;
}

const VELS = [1, 20, 40, 60, 80, 100, 127];
const down = new Map();                       // key held → the notes it plays [[channel, note], …]
export const noteName = n => NAMES[n % 12] + (Math.floor(n / 12) - 2);   // 60 → "C3"

// Shown in the menu (kbdStore): octave 3 → the first key plays C3 (middle C, MIDI 60); the pads held
export const kbdState = kbdStore.value;
const changed = () => kbdStore.bump();

// Returns true when the key was used (so the page doesn't do anything else with it)
export function kbdKeyDown(e) {
  if (settings.kbd !== 'on' || e.metaKey || e.ctrlKey || e.altKey) return false;
  const L = LAYOUTS[settings.kbdLayout] || LAYOUTS.qwerty, k = e.key.toLowerCase();
  const pad = PAD_CODES[e.code];
  if (e.repeat) return !!pad || k in L || k === 'c' || k === 'v';
  if (pad) { kbdState.pads.add(pad); changed(); return true; }
  if (k === L.octDown || k === L.octUp) {
    kbdState.octave = Math.max(-2, Math.min(7, kbdState.octave + (k === L.octUp ? 1 : -1)));
    log('keyboard octave C' + kbdState.octave); changed(); return true;
  }
  if (k === 'c' || k === 'v') {                           // velocity steps, like Ableton
    const i = VELS.indexOf(kbdState.velocity);
    kbdState.velocity = VELS[Math.max(0, Math.min(VELS.length - 1, i + (k === 'v' ? 1 : -1)))];
    log('keyboard velocity ' + kbdState.velocity); changed(); return true;
  }
  if (!(k in L) || typeof L[k] !== 'number' || down.has(k)) return k in L;
  const root = (kbdState.octave + 2) * 12 + L[k], chord = chordOf(kbdState.pads);
  const notes = chord
    ? [[2, root - 12], ...chord.map(i => [3, root + i])]  // bass first, so the name is right at once
    : [[3, root]];
  const ok = notes.filter(([, n]) => n >= 0 && n <= 127);
  down.set(k, ok);
  log('keys ' + (chord ? `${[...kbdState.pads].join(' ')} + ` : '') + noteName(root));
  ok.forEach(([ch, n]) => noteOn(ch, n, kbdState.velocity));
  return true;
}

export function kbdKeyUp(e) {
  const pad = PAD_CODES[e.code];
  if (pad) { kbdState.pads.delete(pad); changed(); return; }   // the chord keeps sounding while its note key is held
  const k = e.key.toLowerCase(), notes = down.get(k);
  if (!notes) return;
  down.delete(k);
  notes.forEach(([ch, n]) => noteOff(ch, n));
}

// Lift every key (switching the keyboard off, or the window losing focus: no stuck notes)
export function kbdAllUp() {
  for (const notes of down.values()) notes.forEach(([ch, n]) => noteOff(ch, n));
  down.clear();
  if (kbdState.pads.size) { kbdState.pads.clear(); changed(); }
}

// First time: guess AZERTY or QWERTY from the Mac's keyboard (Chrome can tell which letter is on each key)
export async function guessLayout() {
  if (settings.kbdLayout || !navigator.keyboard || !navigator.keyboard.getLayoutMap) return null;
  try { const map = await navigator.keyboard.getLayoutMap(); return map.get('KeyQ') === 'a' ? 'azerty' : 'qwerty'; }
  catch { return null; }
}
