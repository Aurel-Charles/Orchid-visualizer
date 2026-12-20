// Notes in → chord name, screen on / off, and "new chord" events (which change the clip or motif).
import { S } from './state.js';
import { settings } from '../store/settings.js';
import { nameOrchid } from './chords.js';
import { log } from './log.js';
import { nextClip, stopClip, playing, playingOn } from './clips.js';
import { MOTIFS, kickNow } from './motifs/index.js';

// A "new chord" = the first chord note after a short gap. Every note of one chord arrives
// within a few ms, so they count once. Chord notes come on channel 3; perform notes
// (channel 1, arp/strum) only count when no chord note is held. Bass (ch 2) never counts.
export function noteOn(ch, note, vel) {
  const hasChord = [...S.held.values()].some(v => v.ch === 3);
  S.held.set(ch + ':' + note, { ch, note, vel: vel / 127 });
  const now = performance.now();
  clearTimeout(S.holdTimer);
  if (ch !== 2 && (ch === 3 || !hasChord) && now - S.lastTrigger > 80) {
    S.lastTrigger = now;
    // Hold: while a clip is still on screen, playing again keeps it looping (the hold timer
    // restarts at the next release). A new clip only starts once the screen has gone dark.
    const keepCurrent = releaseMode() === 'hold' && S.clipShown && playingOn();
    if (settings.mode === 'bliss' && !keepCurrent) nextClip();
    kickNow();
    log('→ NEW CHORD' + (settings.mode === 'bliss' ? ' → ' + describePlaying(keepCurrent) : ''));
    S.clipShown = true;
  }
  updateChord(true);
}

// For the log: what Bliss shows after a new chord
function describePlaying(same) {
  const p = playing();
  if (!p) return 'nothing ticked';
  if (same) return `same ${p.kind} continues`;
  if (p.kind === 'clip') return `clip ${p.index + 1}/${S.clips.length}: ${S.clips[p.index].name}`;
  if (p.kind === 'text') return `text ${p.index + 1}/${settings.texts.length}: "${settings.texts[p.index].text}"`;
  return `motif ${MOTIFS[p.index]}`;
}

export function noteOff(ch, note) {
  S.held.delete(ch + ':' + note);
  updateChord();
}
export function allOff() {
  S.held.clear();
  updateChord();
}

function updateChord(fromNoteOn = false) {
  const all = [...S.held.values()];
  let src = all.filter(v => v.ch === 3); // Orchid sends chord notes on channel 3
  if (!src.length) src = all.filter(v => v.ch !== 2); // otherwise anything but the bass
  if (!src.length) src = all;
  const bass = all
    .filter(v => v.ch === 2)
    .map(v => v.note)
    .sort((a, b) => a - b)[0];
  const name = nameOrchid(
    src.map(v => v.note),
    bass,
  );
  if (name) {
    clearTimeout(S.offTimer);
    if (fromNoteOn || !S.lit) S.chordText = name; // releasing notes one by one must not rename the chord
    S.lit = true;
  } else if (S.lit) {
    clearTimeout(S.offTimer); // short grace so legato chord changes don't blink
    S.offTimer = setTimeout(() => {
      if (S.held.size) return;
      S.lit = false;
      log('→ all notes released');
      if (releaseMode() === 'off') hideScreen();
      else if (releaseMode() === 'hold') S.holdTimer = setTimeout(hideScreen, settings.holdSec * 1000);
      // 'keep': the image stays until the next chord
    }, 60);
  }
}

// When released: only Bliss uses the setting; Chord mode always goes dark at once, like Orchid V
export function releaseMode() {
  return settings.mode === 'bliss' ? settings.release : 'off';
}

export function hideScreen() {
  if (S.clipShown) log('→ screen off');
  clearTimeout(S.holdTimer);
  stopClip();
  S.clipShown = false;
  S.chordText = '';
}
