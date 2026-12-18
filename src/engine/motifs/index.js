// The built-in motifs of Bliss mode, and how one is drawn each frame.
//
// Each motif is a function in its own file: motif(v, D, e, k)
//   v: the notes held, D: a colour picture (GW × GH) to fill, e: how hard you play (0–1), k: 1 at each chord, fading.
// It either fills D and S.lum itself, pixel by pixel, and returns true (Earth, Moon…),
// or draws with the canvas tools on S.srcX and returns false (Radar, Orchid…).
//
// To add a motif: make a file here, import it below and add it to GEN. It appears in the menu by itself.
import { S } from '../state.js';
import { settings } from '../../store/settings.js';
import { readLum } from '../screen/picture.js';
import { M, sinceKick } from './helpers.js';
import blobs from './blobs.js';
import ripples from './ripples.js';
import plasma from './plasma.js';
import earth from './earth.js';
import moon from './moon.js';
import saturn from './saturn.js';
import hypercube from './hypercube.js';
import radar from './radar.js';
import life from './life.js';
import orchid from './orchid.js';

// The menu's order, and the names shown there
export const GEN = {
  Blobs: blobs,
  Ripples: ripples,
  Plasma: plasma,
  Earth: earth,
  Moon: moon,
  Saturn: saturn,
  Hypercube: hypercube,
  Radar: radar,
  Life: life,
  Orchid: orchid,
};
export const MOTIFS = Object.keys(GEN);

export const motifOn = m => !(settings.motifOff || []).includes(m);

// A new chord: motifs react to it (blink, pulse, phase change…)
export function kickNow() {
  S.kicks.push(S.t);
  if (S.kicks.length > 6) S.kicks.shift();
}

// The colour picture the motifs fill (new one, and motifs reset, when the Pixels size changes)
export function genBuf() {
  const key = S.GW + 'x' + S.GH;
  if (genBuf.key !== key) {
    genBuf.key = key;
    genBuf.img = new ImageData(S.GW, S.GH);
    for (const k in M) delete M[k];
  }
  return genBuf.img.data;
}

// Draw the current motif into the source picture
export function sampleGen() {
  const held = [...S.held.values()].map(x => ({ ...x }));
  if (held.length) S.lastVoices = held; // after release (Keep / Hold), the last notes stay
  const v = S.lastVoices,
    D = genBuf();
  const e = Math.min(1, v.reduce((a, x) => a + x.vel, 0) / 3); // how much is played, 0–1
  const k = Math.exp(-sinceKick() * 5); // 1 at each new chord, then fading
  const pixels = GEN[MOTIFS[S.genMode]](v, D, e, k);
  if (pixels) S.srcRGB = D;
  else readLum();
}

// The Moon and the Earth take a moment to prepare: do it quietly, before they first come up
export function warmMotifs() {
  genBuf();
  if (!M.moon) moon([], genBuf.img.data, 0, 0);
  if (!M.earth) earth([], genBuf.img.data, 0, 0);
}
