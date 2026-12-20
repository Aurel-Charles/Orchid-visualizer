// The tempo the Bliss texts follow: the Orchid's MIDI clock, or a manual BPM.
// Run: npm test
import { describe, it, expect } from 'vitest';
import { createTempo } from './tempo.js';

const TICK_120 = 60000 / 120 / 24; // ms between two clock ticks at 120 BPM (24 per beat)

// Send n clock ticks from time t0, 120 BPM; returns the time of the last one
function sendTicks(tempo, n, t0 = 1000, gap = TICK_120) {
  for (let i = 0; i < n; i++) tempo.tick(t0 + i * gap);
  return t0 + (n - 1) * gap;
}

describe('tempo, manual', () => {
  it('counts beats from the manual bpm', () => {
    const tempo = createTempo();
    tempo.advance(0.5, 0, { source: 'manual', manualBpm: 120 });
    expect(tempo.beats).toBeCloseTo(1);
    expect(tempo.bpm).toBe(120);
    expect(tempo.fromClock).toBe(false);
  });

  it('ignores the clock when the source is manual', () => {
    const tempo = createTempo();
    const t = sendTicks(tempo, 48);
    tempo.advance(0.5, t, { source: 'manual', manualBpm: 60 });
    expect(tempo.beats).toBeCloseTo(0.5);
    expect(tempo.fromClock).toBe(false);
  });
});

// Play `ms` of a 120 BPM clock (or none) with frames at `fps`, in time order, as the browser would.
// Returns the beat count after each frame.
function run(tempo, { ms, fps = 60, from = 0, clock = true, manualBpm = 60 }) {
  const frame = 1000 / fps,
    out = [];
  let nextTick = from;
  for (let t = from + frame; t <= from + ms + 1e-9; t += frame) {
    while (clock && nextTick <= t) {
      tempo.tick(nextTick);
      nextTick += TICK_120;
    }
    tempo.advance(frame / 1000, t, { source: 'orchid', manualBpm });
    out.push(tempo.beats);
  }
  return out;
}

describe('tempo, Orchid clock', () => {
  it('measures the bpm from the ticks', () => {
    const tempo = createTempo();
    run(tempo, { ms: 1000 });
    expect(tempo.bpm).toBeCloseTo(120, 0);
    expect(tempo.fromClock).toBe(true);
  });

  it('keeps in time with the ticks: 24 ticks = one beat', () => {
    const tempo = createTempo();
    run(tempo, { ms: 4000 });
    expect(tempo.beats).toBeCloseTo(8, 0); // 4 s at 120 BPM
    expect(Math.abs(tempo.beats - 8)).toBeLessThan(1 / 12);
  });

  it('moves smoothly at every frame, never in tick-sized jumps or backwards', () => {
    const tempo = createTempo();
    const beats = run(tempo, { ms: 3000 });
    const steps = beats.slice(31).map((b, i) => b - beats[30 + i]); // after the first half second
    const perFrame = 2 / 60; // 120 BPM at 60 fps
    for (const d of steps) {
      expect(d).toBeGreaterThan(perFrame * 0.5);
      expect(d).toBeLessThan(perFrame * 1.5);
    }
  });

  it('keeps the Orchid clock bpm when ticks stop', () => {
    const tempo = createTempo();
    const beats = run(tempo, { ms: 1000 });
    const b = beats.at(-1);
    tempo.advance(0.5, 1600, { source: 'orchid', manualBpm: 60 });
    expect(tempo.beats).toBeCloseTo(b + 1); // half a second at 120
    expect(tempo.fromClock).toBe(false);
    expect(tempo.from).toBe('orchid');
    expect(tempo.bpm).toBeCloseTo(120, 0);
  });

  it('falls back to manual bpm when no clock ever came', () => {
    const tempo = createTempo();
    tempo.advance(1, 5000, { source: 'orchid', manualBpm: 90 });
    expect(tempo.beats).toBeCloseTo(1.5);
    expect(tempo.fromClock).toBe(false);
  });

  it('picks up the clock from where the manual count was, without jumping', () => {
    const tempo = createTempo();
    tempo.advance(5, 100, { source: 'orchid', manualBpm: 120 }); // 10 beats with no clock
    const beats = run(tempo, { ms: 500, from: 200 });
    expect(beats[0]).toBeGreaterThanOrEqual(10);
    expect(beats.at(-1)).toBeLessThan(11.2);
  });

  it('does not count a pause in the clock in the bpm', () => {
    const tempo = createTempo();
    const t = sendTicks(tempo, 24);
    const t2 = sendTicks(tempo, 24, t + 5000);
    tempo.advance(1 / 60, t2, { source: 'orchid', manualBpm: 60 });
    expect(tempo.bpm).toBeCloseTo(120, 0);
  });

  it('goes back to beat 0 on start', () => {
    const tempo = createTempo();
    run(tempo, { ms: 1000 });
    tempo.start();
    expect(tempo.beats).toBe(0);
    const beats = run(tempo, { ms: 1000, from: 1000 });
    expect(beats.at(-1)).toBeCloseTo(2, 0);
  });
});

describe('tempo, the bpm the Orchid sends (CC112)', () => {
  it('follows it when there is no clock', () => {
    const tempo = createTempo();
    tempo.setOrchidBpm(95);
    tempo.advance(1, 5000, { source: 'orchid', manualBpm: 60 });
    expect(tempo.beats).toBeCloseTo(95 / 60);
    expect(tempo.bpm).toBe(95);
    expect(tempo.from).toBe('orchid');
  });

  it('a new value replaces the bpm remembered from the clock', () => {
    const tempo = createTempo();
    run(tempo, { ms: 1000 });
    tempo.setOrchidBpm(90);
    tempo.advance(1 / 60, 1600, { source: 'orchid', manualBpm: 60 });
    expect(tempo.bpm).toBe(90);
  });

  it('the running clock wins over it', () => {
    const tempo = createTempo();
    tempo.setOrchidBpm(90);
    run(tempo, { ms: 1000 });
    expect(tempo.from).toBe('clock');
    expect(tempo.bpm).toBeCloseTo(120, 0);
  });

  it('is ignored when the source is manual', () => {
    const tempo = createTempo();
    tempo.setOrchidBpm(95);
    tempo.advance(1, 5000, { source: 'manual', manualBpm: 60 });
    expect(tempo.bpm).toBe(60);
    expect(tempo.from).toBe('manual');
  });

  // CC values stop at 127, the Orchid goes to 200: it sends 127 for anything from 127 up
  it('takes 127 when nothing better is known', () => {
    const tempo = createTempo();
    tempo.setOrchidBpm(127);
    tempo.advance(1 / 60, 5000, { source: 'orchid', manualBpm: 60 });
    expect(tempo.bpm).toBe(127);
  });

  it('keeps a known bpm above 127 when the knob sends 127', () => {
    const tempo = createTempo();
    run(tempo, { ms: 1000 }); // a 120 BPM clock…
    tempo.setOrchidBpm(180); // …stands in for a measure above 127
    tempo.setOrchidBpm(127);
    tempo.advance(1 / 60, 1600, { source: 'orchid', manualBpm: 60 });
    expect(tempo.bpm).toBe(180);
  });

  it('takes 127 when the known bpm was below it', () => {
    const tempo = createTempo();
    tempo.setOrchidBpm(110);
    tempo.setOrchidBpm(127);
    tempo.advance(1 / 60, 5000, { source: 'orchid', manualBpm: 60 });
    expect(tempo.bpm).toBe(127);
  });

  it('goes back to exact values below 127', () => {
    const tempo = createTempo();
    tempo.setOrchidBpm(180);
    tempo.setOrchidBpm(126);
    tempo.advance(1 / 60, 5000, { source: 'orchid', manualBpm: 60 });
    expect(tempo.bpm).toBe(126);
  });

  it('ignores 0, which would stop the texts', () => {
    const tempo = createTempo();
    tempo.setOrchidBpm(0);
    tempo.advance(1, 5000, { source: 'orchid', manualBpm: 60 });
    expect(tempo.bpm).toBe(60);
    expect(tempo.from).toBe('manual');
  });
});
