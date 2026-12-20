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

describe('tempo, Orchid clock', () => {
  it('counts 24 ticks as one beat and measures the bpm', () => {
    const tempo = createTempo();
    const t = sendTicks(tempo, 48);
    tempo.advance(1 / 60, t, { source: 'orchid', manualBpm: 60 });
    expect(tempo.beats).toBeCloseTo(2);
    expect(tempo.bpm).toBeCloseTo(120, 0);
    expect(tempo.fromClock).toBe(true);
  });

  it('continues at manual bpm when ticks stop', () => {
    const tempo = createTempo();
    const t = sendTicks(tempo, 48);
    tempo.advance(1 / 60, t, { source: 'orchid', manualBpm: 60 });
    tempo.advance(0.5, t + 600, { source: 'orchid', manualBpm: 60 });
    expect(tempo.beats).toBeCloseTo(2.5);
    expect(tempo.fromClock).toBe(false);
    expect(tempo.bpm).toBe(60);
  });

  it('falls back to manual bpm when no clock ever came', () => {
    const tempo = createTempo();
    tempo.advance(1, 5000, { source: 'orchid', manualBpm: 90 });
    expect(tempo.beats).toBeCloseTo(1.5);
    expect(tempo.fromClock).toBe(false);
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
    const t = sendTicks(tempo, 48);
    tempo.advance(1 / 60, t, { source: 'orchid', manualBpm: 60 });
    tempo.start();
    expect(tempo.beats).toBe(0);
  });
});
