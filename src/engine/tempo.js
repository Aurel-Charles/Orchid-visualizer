// The tempo the Bliss texts follow, as a running count of beats.
//
// Source 'orchid': the MIDI clock the Orchid sends (24 ticks per beat). While ticks arrive, beats come from them,
// so words change in time with the Orchid. If no tick came in the last 0.5 s (no clock, or it stopped),
// the count goes on at the manual BPM: a text never freezes. Source 'manual': always the manual BPM.
// Start (0xFA) puts the count back to 0, so the beat grid lines up with the Orchid's start.
// No screen and no DOM here: times are given by the caller (performance.now()), so it can be tested.

const TICKS_PER_BEAT = 24;
const ALIVE_MS = 500;

export function createTempo() {
  let beats = 0,
    bpm = 120,
    fromClock = false;
  let pending = 0, // ticks received since the last frame
    lastTick = -Infinity,
    prevTick = null;
  const gaps = []; // the last 24 times between two ticks, in ms

  return {
    get beats() {
      return beats;
    },
    get bpm() {
      return bpm;
    },
    get fromClock() {
      return fromClock;
    },

    // 0xF8: one clock tick
    tick(nowMs) {
      pending++;
      // a pause in the clock (stopped, then started again) is not a tempo
      if (prevTick !== null && nowMs - prevTick <= ALIVE_MS) {
        gaps.push(nowMs - prevTick);
        if (gaps.length > TICKS_PER_BEAT) gaps.shift();
      }
      prevTick = lastTick = nowMs;
    },
    // 0xFA: start, back to beat 0
    start() {
      beats = 0;
      pending = 0;
    },
    // 0xFC: stop. The ticks stop too, so the count goes on at the manual BPM after 0.5 s.
    stop() {
      prevTick = null;
    },

    // Once per frame, with the frame's duration in seconds
    advance(dtSec, nowMs, { source, manualBpm }) {
      const clock = source === 'orchid' && nowMs - lastTick <= ALIVE_MS && gaps.length > 0;
      if (clock) {
        beats += pending / TICKS_PER_BEAT;
        const avg = gaps.reduce((a, g) => a + g, 0) / gaps.length;
        bpm = Math.round(60000 / (avg * TICKS_PER_BEAT) / 0.1) * 0.1;
      } else {
        beats += (dtSec * manualBpm) / 60;
        bpm = manualBpm;
      }
      fromClock = clock;
      pending = 0;
    },
  };
}

// The app's tempo
export const tempo = createTempo();
