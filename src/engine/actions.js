// What the menu's buttons do when a setting needs more than being saved
// (the screen must react straight away: go dark, change size, start the next clip…).
import { S } from './state.js';
import { settings, set, touch } from '../store/settings.js';
import { clipStore } from '../store/live.js';
import { hideScreen } from './notes.js';
import { nextClip, stopClip, addFiles, setCam, camOn } from './clips.js';
import { setRes, resize } from './screen/resolution.js';
import { MOTIFS } from './motifs/index.js';
import { addText, updateText, removeText } from './text/model.js';

export function setMode(m) {
  set('mode', m);
  clipStore.bump(); // the TV's channel number changes
  if (m !== 'bliss' && !S.lit) hideScreen();
  if (m !== 'bliss') stopClip();
  else if (S.lit) nextClip();
}

// Adding clips or turning the webcam on switches to Bliss, so you see them straight away
export function addClips(files) {
  if (addFiles(files) && settings.mode !== 'bliss') setMode('bliss');
}
export async function toggleCam() {
  if ((await setCam(!camOn())) && settings.mode !== 'bliss') setMode('bliss');
}

// Bliss, "When released": applies at once if the picture is still on screen
export function setRelease(v) {
  set('release', v);
  if (!S.lit && S.clipShown) {
    clearTimeout(S.holdTimer);
    if (v === 'off') hideScreen();
    else if (v === 'hold') S.holdTimer = setTimeout(hideScreen, settings.holdSec * 1000);
  }
}

export function setResolution(v) {
  set('res', v);
  setRes(v);
}
export function setShape(v) {
  set('shape', v);
  resize();
}

// Motifs: tick / untick one, or all at once
export function tickMotif(m, on) {
  const off = new Set(settings.motifOff || []);
  if (on) off.delete(m);
  else off.add(m);
  settings.motifOff = [...off];
  touch();
  if (!on && MOTIFS[S.genMode] === m) S.clipShown = false; // like a clip: unticked while on screen → it goes
  clipStore.bump();
}
export function tickAllMotifs(on) {
  settings.motifOff = on ? [] : [...MOTIFS];
  touch();
  if (!on && S.genMode >= 0) S.clipShown = false;
  clipStore.bump();
}

// ---- Bliss texts (saved in settings.texts). Changing the text on screen shows at once.

const textAt = id => settings.texts.findIndex(t => t.id === id);

// A new text; like adding clips, switches to Bliss so you see it. Returns false if the text is empty.
export function saveNewText(text, opts) {
  const next = addText(settings.texts, text, opts);
  if (next === settings.texts) return false;
  set('texts', next);
  clipStore.bump();
  if (settings.mode !== 'bliss') setMode('bliss');
  return true;
}

// Change a text's words or settings. Returns false if the new text is empty.
export function editText(id, patch) {
  const next = updateText(settings.texts, id, patch);
  if (next === settings.texts) return false;
  set('texts', next);
  clipStore.bump();
  return true;
}

// Unticked while on screen: it goes, like a clip
export function tickText(id, on) {
  if (!on && textAt(id) === S.textIndex) S.clipShown = false;
  set('texts', updateText(settings.texts, id, { on }));
  clipStore.bump();
}

// Removed: the screen goes dark if it was on screen, and the text playing stays the same one
export function deleteText(id) {
  const i = textAt(id);
  if (i < 0) return;
  if (i === S.textIndex) {
    S.textIndex = -1;
    S.clipShown = false;
  } else if (S.textIndex > i) S.textIndex--;
  set('texts', removeText(settings.texts, id));
  clipStore.bump();
}
