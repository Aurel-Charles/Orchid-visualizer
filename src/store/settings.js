// All the settings of the menu, remembered in this browser (localStorage).
//
//   import { settings, set, useSettings } from '../store/settings.js';
//   settings.mode                 → read a setting (engine and components)
//   set('mode', 'bliss')          → change it: saved, and every component using useSettings() redraws
//   settings.cctv.wave = 50; touch()   → after changing a value inside cctv… call touch()
//   setFold('midi', false)        → fold a menu section
import { createStore } from './createStore.js';
import { CCTV_DEFAULT, migrateCctv } from './cctv.js';
import { DEFAULT_TEXTS, initialTexts } from '../engine/text/model.js';

// Same key as the single-file page (orchid-pixel-screen.html): opened from the same place, it finds your settings.
const KEY = 'orchid-pixel-screen';

export const settings = {
  mode: 'chord', // 'chord' (the chord name) or 'bliss' (clips and motifs)
  release: 'hold', // Bliss, when you let go: 'keep' | 'hold' | 'off'
  holdSec: 3,
  order: 'seq', // clips and motifs: 'seq' (in order) or 'shuffle'
  thr: 0, // Contrast of the clips (−30…30)
  mirror: true, // webcam seen like a mirror
  motifOff: [], // motifs you unticked
  texts: DEFAULT_TEXTS, // your Bliss texts: { id, text, on, display, speed, font, timing } (see engine/text/model.js)
  textTempo: 'orchid', // texts follow 'orchid' (its MIDI clock, else textBpm) or 'manual' (textBpm)
  textBpm: 120,
  defaultOff: [],
  defaultRemoved: [], // default clips you unticked / removed
  theme: 'Mono', // look: 'Mono' (shown as ORC-1), 'N20', 'Custom' (COLOR), 'Original'
  pixColor: '#9ec2ff', // COLOR look
  shape: 'square', // 'square' | 'tv' | 'computer'
  res: 'Fine', // Pixels: 'Off' | 'Fine' | 'Medium' | 'Coarse'
  noise: 40,
  bg: 'black', // background: 'black' | 'n20' | 'ti' | 'custom' | 'video' | 'photo'
  bgColor: '#1d3b2a',
  bgVig: 'off',
  bgVigAmt: 50,
  bgSrc: 'webcam',
  bgDim: 40,
  bgBlur: 0,
  photoZoom: 400,
  photoX: 0,
  photoY: 0,
  noBezel: 'off',
  cctvOn: 'on',
  cctvMute: {},
  cctv: { ...CCTV_DEFAULT },
  kbd: 'on', // computer keyboard plays notes, like a DAW
  kbdLayout: '', // 'qwerty' | 'azerty' ('' = guessed from your Mac the first time)
  folds: { midi: false }, // which menu sections are folded
};

// Load what was saved, converting old values so the picture looks the same as before
try {
  const saved = JSON.parse(localStorage.getItem(KEY) || '{}');
  if (typeof saved.cctv !== 'object') delete saved.cctv; // old single On/Off setting
  if (saved.cctv && !saved.cctvCurves) saved.cctv = migrateCctv(saved.cctv);
  Object.assign(settings, saved, { cctv: { ...CCTV_DEFAULT, ...(saved.cctv || {}) } });
  settings.texts = initialTexts(saved); // a broken or old saved list never breaks the page
  // Colour split goes twice as far now: a saved value moves down a bit so the picture stays the same
  if (saved.cctv && saved.cctv.split != null && !saved.splitX2)
    settings.cctv.split = Math.round(saved.cctv.split * Math.SQRT1_2 * 10) / 10;
} catch {
  /* nothing saved yet, or unreadable: keep the defaults */
}
if (!settings.noiseCurve) {
  // Noise slider is curved now: keep the same amount of noise
  settings.noise = Math.round(Math.sqrt((settings.noise ?? 40) / 100) * 1000) / 10;
  settings.noiseCurve = 1;
}
settings.cctvCurves = 1;
settings.splitX2 = 1;
save();

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    /* storage full or blocked (private window): the settings still work, they just aren't kept */
  }
}

const store = createStore(settings);
export function set(key, value) {
  settings[key] = value;
  save();
  store.bump();
}
export function touch() {
  save();
  store.bump();
}
// Fold or unfold a menu section (open: true / false). A new folds object, so components never change settings themselves.
export function setFold(key, open) {
  set('folds', { ...settings.folds, [key]: open });
}
export const useSettings = store.use;
