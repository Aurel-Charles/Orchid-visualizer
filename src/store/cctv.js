// The CCTV effect's sliders: their names, their response curves and Aurel's default tuning.
// Used by the menu (CctvSection) and by the tube shader (engine/screen/crt.js).

// Slider response curves. A slider position p (0–1) becomes the effect's amount:
//  - pow: amount = p^n → more room at the start, where small changes are most visible (shifts, bulge…)
//  - exp: amount goes from min to max by equal RATIOS (like a log scale) → speeds and counts
//  - none: straight line
export const CCTV_CURVES = {
  tear: { pow: 2 },
  bend: { pow: 2 },
  ragged: { pow: 2 },
  steps: { pow: 2 },
  wave: { pow: 2 },
  skew: { pow: 2 },
  split: { pow: 2 },
  curve: { pow: 1.6 },
  glow: { pow: 1.4 },
  grain: { pow: 1.5 },
  flicker: { pow: 1.5 },
  scan: { pow: 1.3 },
  vignette: { pow: 1.3 },
  bright: { pow: 1.3 },
  speed: { exp: [0.01, 0.6] }, // screens per second: one pass every 100 s … 1.7 s
  ragSpeed: { exp: [1, 60] }, // frayed-line changes per second
  bendFreq: { exp: [0.25, 6] }, // waves across the band
  waveCount: { exp: [0.25, 8] }, // Screen wave: waves over the screen's height
  waveSpeed: { exp: [0.02, 3] }, // Screen wave: waves per second
};

export function curveOf(k, p) {
  // p: slider 0–1 → amount
  const c = CCTV_CURVES[k];
  if (!c) return p;
  if (c.pow) return Math.pow(p, c.pow);
  return c.exp[0] * Math.pow(c.exp[1] / c.exp[0], p);
}

// Values saved before the curves existed (straight sliders): convert them so the picture stays the same
const OLD_PHYS = { speed: v => 0.02 + v * 0.4, ragSpeed: v => 1 + v * 59, bendFreq: v => 0.25 + v * 5.75 };
function toCurved(k, v) {
  // old slider value (0–100) → new slider value giving the same effect
  const c = CCTV_CURVES[k];
  if (!c) return v;
  const p = v / 100;
  const n = c.pow ? Math.pow(p, 1 / c.pow) : Math.log(OLD_PHYS[k](p) / c.exp[0]) / Math.log(c.exp[1] / c.exp[0]);
  return Math.round(Math.min(1, Math.max(0, n)) * 1000) / 10;
}
export const migrateCctv = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, toCurved(k, v)]));

// Aurel's tuning (2026-12-13, + tube, bend and ragged 2026-12-17), written in the old straight units
export const CCTV_DEFAULT = migrateCctv({
  tear: 6,
  speed: 24,
  width: 38,
  bend: 0,
  ragged: 8,
  steps: 0,
  bright: 30,
  skew: 0,
  glitch: 15,
  glitchPx: 6,
  scan: 10,
  grain: 30,
  flicker: 12,
  vignette: 26,
  curve: 25,
  glow: 30,
  split: 15,
  bendFreq: 13,
  bendShape: 0,
  ragSize: 16,
  ragDensity: 60,
  ragSpeed: 49,
  ragDir: 70,
});
// added 2026-12-17, already in slider units: same look as before (1.5 waves, 0.27 per second; full curve, filled frame)
Object.assign(CCTV_DEFAULT, { curveX: 100, curveY: 100, overscan: 100, waveCount: 51.7, waveSpeed: 51.9 });
CCTV_DEFAULT.split = Math.round(CCTV_DEFAULT.split * Math.SQRT1_2 * 10) / 10; // Colour split range doubled (2026-12-17)
CCTV_DEFAULT.wave = 7.5; // Screen wave, in slider units: a gentle sway (2026-12-23; was 28.3)

// The menu: [key, label, min, max, tooltip], or [group title, null]
export const CCTV_ROWS = [
  ['Sweep', null],
  ['tear', 'Shift', 0, 100, 'how far the sweeping band is pushed sideways'],
  ['speed', 'Speed', 0, 100, 'how fast the band moves down'],
  ['width', 'Width', 0, 100, 'height of the band'],
  ['bright', 'Brightness', 0, 100, 'how much lighter the band is'],
  ['bend', 'Bend', 0, 100, 'the band twists in waves, like bad VHS tracking'],
  ['bendFreq', 'Bend waves', 0, 100, 'how many waves across the band: 0 = a quarter, 13 ≈ one, 100 = six'],
  ['bendShape', 'Bend shape', 0, 100, '0 = sine wave, 100 = parabola (pointed joins between the arcs)'],
  ['ragged', 'Ragged edges', 0, 100, 'the band edges fray: random lines smear out sideways'],
  ['ragSize', 'Ragged size', 0, 100, 'how far from the band edge the lines fray'],
  ['ragDensity', 'Ragged density', 0, 100, 'how many of those lines fray'],
  ['ragSpeed', 'Ragged speed', 0, 100, 'how often the frayed lines change'],
  ['ragDir', 'Ragged direction', 0, 100, '0 = both ways, 100 = all to the right'],
  ['steps', 'Steps', 0, 100, 'the band breaks into blocks of lines, each shifted differently'],
  ['Analog faults', null],
  ['wave', 'Screen wave', 0, 100, 'the whole picture sways slowly, like a bad video cable'],
  ['waveCount', 'Wave count', 0, 100, 'how many waves over the screen height'],
  ['waveSpeed', 'Wave speed', 0, 100, 'how fast the waves travel'],
  ['skew', 'Bottom skew', 0, 100, 'the bottom lines bend sideways and fizz, like a VCR'],
  ['Glitches', null],
  ['glitch', 'How often', 0, 100, 'random rows that jump sideways'],
  ['glitchPx', 'Jump size', 0, 40, 'how far they jump'],
  ['Tube', null],
  ['curve', 'Curvature', 0, 100, 'the glass bulges: lines and the pixel grid bend towards the corners'],
  ['curveX', 'Curve sides', 0, 100, 'how much the left and right sides bend (vertical lines)'],
  ['curveY', 'Curve top/bottom', 0, 100, 'how much the top and bottom bend (horizontal lines)'],
  [
    'overscan',
    'Overscan',
    0,
    100,
    'TV / Computer: 100 = picture fills the frame (edges hidden), 0 = whole picture, empty corners',
  ],
  ['glow', 'Glow', 0, 100, 'bright pixels bleed light around them'],
  ['split', 'Colour split', 0, 100, 'red and blue land slightly beside green, like a tired tube'],
  ['Picture', null],
  ['scan', 'Scanlines', 0, 100, 'one row in two darker'],
  ['grain', 'Grain', 0, 100, 'random speckle on every pixel'],
  ['flicker', 'Flicker', 0, 100, 'the whole image pulses'],
  ['vignette', 'Dark corners', 0, 100, ''],
];

// What the number next to a slider shows: speeds in real units, the rest as the slider position
export function fmtCctv(k, v) {
  const p = v / 100;
  if (k === 'speed') return (1 / curveOf(k, p)).toFixed(1) + ' s'; // seconds per pass of the band
  if (k === 'ragSpeed') return curveOf(k, p).toFixed(curveOf(k, p) < 10 ? 1 : 0) + '/s';
  if (k === 'bendFreq') return curveOf(k, p).toFixed(2); // waves
  if (k === 'waveCount') return curveOf(k, p).toFixed(2); // waves on screen
  if (k === 'waveSpeed') return curveOf(k, p).toFixed(2) + '/s';
  return Number.isInteger(v) ? String(v) : v.toFixed(1);
}
