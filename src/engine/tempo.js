// The tempo the Bliss texts follow, as a running count of beats.
//
// Source 'orchid': the MIDI clock the Orchid sends (24 ticks per beat). While ticks arrive, beats come from them,
// so words change in time with the Orchid. If no tick came in the last 0.5 s (the Orchid is stopped), the count goes
// on at the Orchid's last known BPM: the one its tempo knob sends (CC112 on channel 1, sent when it turns), or else
// the last one measured from the clock. With neither, the manual BPM. A text never freezes.
// Source 'manual': always the manual BPM.
// Start (0xFA) puts the count back to 0, so the beat grid lines up with the Orchid's start.
// Ticks come in whole 24ths of a beat, unevenly between frames: the count runs smoothly at the clock's BPM and is
// gently pulled toward the ticks, so a scrolling text glides instead of jumping a tick at a time.
// No screen and no DOM here: times are given by the caller (performance.now()), so it can be tested.

const TICKS_PER_BEAT = 24;
const ALIVE_MS = 500;
const CC_MAX = 127; // the largest value a MIDI CC can carry

export function createTempo() {
  let beats = 0, // the smooth count the texts follow
    tickBeats = 0, // the exact count from the ticks
    bpm = 120,
    from = 'manual', // where the bpm comes from: 'clock', 'orchid' (last known Orchid bpm) or 'manual'
    orchidBpm = null; // the Orchid's last known bpm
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
      return from === 'clock';
    },
    get from() {
      return from;
    },

    // CC112 on channel 1: the Orchid's tempo knob, the value is the BPM. 0 is ignored (it would stop the texts).
    // A CC stops at 127 while the Orchid goes to 200, so 127 means "127 or more": a bpm already known to be above it
    // (measured from the clock) is kept, as the best guess.
    setOrchidBpm(value) {
      if (value <= 0 || (value >= CC_MAX && orchidBpm > CC_MAX)) return;
      orchidBpm = value;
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
      tickBeats = 0;
      pending = 0;
    },
    // 0xFC: stop. The ticks stop too, so after 0.5 s the count goes on at the Orchid's last known BPM.
    stop() {
      prevTick = null;
    },

    // Once per frame, with the frame's duration in seconds
    advance(dtSec, nowMs, { source, manualBpm }) {
      const clock = source === 'orchid' && nowMs - lastTick <= ALIVE_MS && gaps.length > 0;
      if (clock) {
        if (from !== 'clock') tickBeats = beats; // the clock (re)starts: it counts on from here, no jump
        tickBeats += pending / TICKS_PER_BEAT;
        const avg = gaps.reduce((a, g) => a + g, 0) / gaps.length;
        bpm = orchidBpm = Math.round(600000 / (avg * TICKS_PER_BEAT)) / 10;
        const ahead = beats + (dtSec * bpm) / 60;
        // pulled a tenth of the way to the ticks each 60 Hz frame; never backwards
        beats = Math.max(beats, ahead + (tickBeats - ahead) * (1 - Math.pow(0.9, dtSec * 60)));
      } else {
        const orchid = source === 'orchid' && orchidBpm !== null;
        bpm = orchid ? orchidBpm : manualBpm;
        beats += (dtSec * bpm) / 60;
      }
      from = clock ? 'clock' : source === 'orchid' && orchidBpm !== null ? 'orchid' : 'manual';
      pending = 0;
    },
  };
}

// The app's tempo
export const tempo = createTempo();
