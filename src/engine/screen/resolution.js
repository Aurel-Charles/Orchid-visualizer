// Pixels (Off / Fine / Medium / Coarse) and the size of the screen on the page.
import { S } from '../state.js';
import { bgStore } from '../../store/live.js';
import { warmMotifs } from '../motifs/index.js';

// pixels across × down. Off: a classic smooth picture, worked out at a higher resolution, with no pixel grid
export const RES = { Off: [560, 480], Fine: [224, 192], Medium: [160, 136], Coarse: [112, 96] };

let warmTimer = null;

export function setRes(name) {
  S.resName = RES[name] ? name : 'Fine';
  [S.GW, S.GH] = RES[S.resName];
  for (const c of [S.lowC, S.srcC]) {
    c.width = S.GW;
    c.height = S.GH;
  }
  S.img = new ImageData(S.GW, S.GH);
  S.lum = new Float32Array(S.GW * S.GH);
  resize();
  // the Moon and the Earth take a moment to prepare: do it now, quietly, rather than when they first come up
  clearTimeout(warmTimer);
  warmTimer = setTimeout(() => {
    try {
      warmMotifs();
    } catch (e) {
      console.error(e);
    }
  }, 600);
}

// corner radius of the tube's opening (TV / Computer), in CSS px: one value for the frame and the picture
export function tubeRadius() {
  return Math.round(((S.GH * S.CELL) / (devicePixelRatio || 1)) * 0.07);
}

// Fit the screen in the window. Same size and place in every mode: TV / Computer frames are drawn around it.
export function resize() {
  const screen = S.screen;
  if (!screen) return;
  const dpr = devicePixelRatio || 1;
  if (S.resName === 'Off') {
    // classic picture: same screen size as Fine, the high-res picture is simply smoothed onto it (no pixel grid)
    const cf = Math.max(2, Math.floor(Math.min((innerWidth * 0.82) / 224, (innerHeight * 0.78) / 192) * dpr));
    screen.width = 224 * cf;
    screen.height = 192 * cf;
    S.CELL = screen.width / S.GW;
  } else {
    S.CELL = Math.max(2, Math.floor(Math.min((innerWidth * 0.82) / S.GW, (innerHeight * 0.78) / S.GH) * dpr));
    screen.width = S.GW * S.CELL;
    screen.height = S.GH * S.CELL;
  }
  screen.style.width = screen.width / dpr + 'px';
  screen.style.height = screen.height / dpr + 'px';
  document.documentElement.style.setProperty('--tubeR', tubeRadius() + 'px');
  bgStore.value.layout++;
  bgStore.bump(); // the background photo follows the screen
}
