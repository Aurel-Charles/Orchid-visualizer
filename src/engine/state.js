// S: everything the screen engine shares between its files. One object, so that every file sees the
// same values (a file can't change another file's `let` variable, but it can change S.something).
//
// The picture is made in two steps (see screen/render.js):
//   1. a SOURCE picture, small (GW × GH): the chord name, a clip or a motif, drawn in srcC;
//      its brightness goes into `lum` (one number 0–1 per pixel)
//   2. the PIXEL screen (lowC, same size): each pixel on or off in the look's colours;
//      then the tube shader (crt.js) draws it big on the page's canvas.
export const S = {
  // the page's canvas, given by <Screen> when it appears
  screen: null,

  // size of the pixel screen (Pixels: Fine 224×192 …) and of one pixel on the page (CELL, in device px)
  resName: 'Fine',
  GW: 224,
  GH: 192,
  CELL: 4,

  // the source picture (srcX: where chord names, clips and drawn motifs are painted)
  srcC: document.createElement('canvas'),
  srcX: null,
  lum: null, // brightness of each pixel of the source, 0–1
  srcRGB: null, // its real colours (for the ORIGINAL look)
  // the pixel screen before the tube effect
  lowC: document.createElement('canvas'),
  lx: null,
  img: null,

  // time, in seconds, and the time since the previous frame (dt: 1/60 at 60 Hz, 1/120 on a 120 Hz screen),
  // and the times of the last chords (motifs react to them)
  t: 0,
  dt: 1 / 60,
  kicks: [-99],

  // notes held, by "channel:note" → { ch, note, vel 0–1 }
  held: new Map(),
  chordText: '', // the name on screen, e.g. "D[♭]m[7]" ([ ] = small and raised)
  lit: false, // some notes are held
  clipShown: false, // the picture stays after release (Bliss: Keep / Hold)
  offTimer: null,
  holdTimer: null,
  lastTrigger: 0,

  // Bliss: your clips, which one is playing (-1: none), which text (settings.texts) is playing (-1: none)
  // and since which beat (see tempo.js), which motif is playing (-1: none). At most one of the three is >= 0.
  clips: [],
  clipIndex: -1,
  textIndex: -1,
  textStart: 0,
  genMode: -1,
  lastVoices: [], // the last notes played (motifs keep using them after release)
  lastSampled: null, // the last clip drawn (to avoid a black flash when a video loops)
};
S.srcX = S.srcC.getContext('2d', { willReadFrequently: true });
S.lx = S.lowC.getContext('2d');
