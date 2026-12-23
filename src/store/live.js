// Things that change while the page runs and that the menu shows, but that are not saved.
// The engine changes them and calls bump(); components read them with .use().
import { createStore } from './createStore.js';

// The clip list and what is playing. The data itself lives in the engine (S.clips, S.clipIndex, S.genMode):
// this store only says "it changed, draw the list again".
export const clipStore = createStore({});

// MIDI: connection status, the inputs found, the one listened to
export const midiStore = createStore({
  status: 'Looking for MIDI…',
  short: 'Looking for MIDI',
  connected: false,
  state: 'pending', // 'pending' (the browser asks) | 'refused' | 'unsupported' | 'none' (no input) | 'listening'
  ports: [],
  portId: '',
});

// The MIDI log in the menu (last 60 lines)
export const logStore = createStore({ lines: [] });

// Background: your photo (kept in the browser) and your video (not kept), and a counter that goes up
// when the screen moves or changes size, so the photo can follow it.
export const bgStore = createStore({
  photoUrl: null,
  photoName: 'No photo chosen',
  photoError: false,
  fileUrl: null,
  fileName: 'No video chosen',
  layout: 0,
});

// Computer keyboard as an Orchid: its octave (3: the first key plays C3 = middle C), velocity (1–127),
// and Orchid's buttons held on the number keys (Dim, Min, Maj, Sus, 6, m7, M7, 9)
export const kbdStore = createStore({ octave: 3, velocity: 100, pads: new Set() });
