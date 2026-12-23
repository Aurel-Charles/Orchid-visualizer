import { describe, it, expect } from 'vitest';
import { BOOT, bootPhase, drawLogo, midiHint, hintLayout, drawLines } from './boot.js';
import { RES } from './sizes.js';

const lit = buf => buf.reduce((n, v) => n + (v > 0 ? 1 : 0), 0);
function bbox(buf, GW) {
  let x0 = Infinity,
    x1 = -1,
    y0 = Infinity,
    y1 = -1;
  buf.forEach((v, i) => {
    if (v > 0) {
      const x = i % GW,
        y = (i / GW) | 0;
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
  });
  return { x0, x1, y0, y1 };
}

describe('bootPhase', () => {
  it('starts dark', () => expect(bootPhase(0.1).phase).toBe('dark'));
  it('forms the logo after the dark start, progress 0 → 1', () => {
    expect(bootPhase(BOOT.dark).phase).toBe('form');
    expect(bootPhase(BOOT.dark + BOOT.form / 2).p).toBeCloseTo(0.5);
  });
  it('holds the logo, then is done', () => {
    expect(bootPhase(BOOT.dark + BOOT.form + 0.1)).toEqual({ phase: 'hold', p: 1 });
    expect(bootPhase(BOOT.dark + BOOT.form + BOOT.hold + 0.01).phase).toBe('done');
  });
});

describe('drawLogo', () => {
  const [GW, GH] = RES.Fine;
  it('draws the finished logo upright in the middle of the screen', () => {
    const buf = new Float32Array(GW * GH);
    drawLogo(buf, GW, GH, 1);
    const b = bbox(buf, GW);
    expect(Math.abs((b.x0 + b.x1) / 2 - GW / 2)).toBeLessThanOrEqual(1.5);
    expect(Math.abs((b.y0 + b.y1) / 2 - GH / 2)).toBeLessThanOrEqual(1.5);
    expect(b.y1 - b.y0).toBeGreaterThan(GH * 0.3); // a clear logo, not a dot
  });
  it('has dark gaps between the keys of the finished logo', () => {
    const buf = new Float32Array(GW * GH);
    drawLogo(buf, GW, GH, 1);
    const b = bbox(buf, GW),
      y = Math.round(b.y1 - (b.y1 - b.y0) * 0.25), // a row low down (below the black key) crosses three keys
      row = [...buf.slice(y * GW + b.x0, y * GW + b.x1 + 1)].map(v => (v > 0 ? 1 : 0)).join('');
    expect(row.replace(/1+/g, '1').replace(/0+/g, '0')).toBe('10101');
  });
  it('has the black key at the top of the first gap only', () => {
    const buf = new Float32Array(GW * GH);
    drawLogo(buf, GW, GH, 1);
    const b = bbox(buf, GW),
      w = b.x1 - b.x0 + 1,
      dark = (y, x0, x1) => [...buf.slice(y * GW + b.x0 + x0, y * GW + b.x0 + x1)].filter(v => v === 0).length,
      top = b.y0 + Math.round((b.y1 - b.y0) * 0.2),
      key = [Math.round(w * 0.22), Math.round(w * 0.42)],
      right = [Math.round(w * 0.5), Math.round(w * 0.95)];
    expect(dark(top, ...key)).toBeGreaterThan(w * 0.08); // a wide dark key over the first gap
    expect(dark(top, ...right)).toBeLessThanOrEqual(3); // only the thin second gap on the right
  });
  it('shows nothing at the very start: the strips are still off the screen on the left', () => {
    const buf = new Float32Array(GW * GH);
    drawLogo(buf, GW, GH, 0);
    expect(lit(buf)).toBe(0);
  });
  it('slides the bottom strips in before the top ones', () => {
    const buf = new Float32Array(GW * GH);
    drawLogo(buf, GW, GH, 0.4);
    const b = bbox(buf, GW),
      meanX = y => {
        let n = 0,
          sum = 0;
        for (let x = 0; x < GW; x++) if (buf[y * GW + x]) (n++, (sum += x));
        return sum / n;
      };
    expect(meanX(b.y1 - 2)).toBeGreaterThan(meanX(b.y0 + 2) + GW * 0.1);
  });
  it('starts as a smaller shape low on the left, then grows', () => {
    const early = new Float32Array(GW * GH),
      done = new Float32Array(GW * GH);
    drawLogo(early, GW, GH, 0.05);
    drawLogo(done, GW, GH, 1);
    const b = bbox(early, GW);
    expect(b.x0).toBeLessThan(GW * 0.3);
    expect(b.y1).toBeGreaterThan(GH * 0.6);
    expect(lit(early)).toBeLessThan(lit(done));
  });
  it('never writes outside the screen, on every size and every step', () => {
    for (const [w, h] of Object.values(RES))
      for (let p = 0; p <= 1; p += 0.05) {
        const buf = new Float32Array(w * h);
        expect(() => drawLogo(buf, w, h, p)).not.toThrow();
        expect(buf.length).toBe(w * h);
        expect(buf.every(v => v === 0 || v === 1)).toBe(true);
      }
  });
});

describe('midiHint', () => {
  it('says nothing once the Orchid is listened to', () => expect(midiHint('listening')).toBeNull());
  it('asks to allow MIDI while the browser waits', () => expect(midiHint('pending')[0]).toBe('ALLOW MIDI'));
  it('explains a refusal', () => expect(midiHint('refused')[0]).toBe('MIDI BLOCKED'));
  it('sends Safari and Firefox to Chrome', () => expect(midiHint('unsupported')).toContain('OPEN IN CHROME'));
  it('points to the settings when no device is found', () => {
    expect(midiHint('none')[0]).toBe('NO MIDI DEVICE');
    expect(midiHint('none')).toContain('SETTINGS / MIDI');
  });
  it('keeps every line short enough for the Coarse screen', () => {
    for (const s of ['pending', 'refused', 'unsupported', 'none'])
      for (const line of midiHint(s)) expect(line.length).toBeLessThanOrEqual(18);
  });
});

describe('hintLayout and drawLines', () => {
  it('fits every hint on every screen size', () => {
    for (const [w, h] of Object.values(RES))
      for (const s of ['pending', 'refused', 'unsupported', 'none']) {
        const { scale, lines } = hintLayout(midiHint(s), w, h);
        expect(scale).toBeGreaterThanOrEqual(1);
        for (const l of lines) {
          expect(l.x).toBeGreaterThanOrEqual(0);
          expect(l.x + l.w).toBeLessThanOrEqual(w);
          expect(l.y).toBeGreaterThanOrEqual(0);
          expect(l.y + 7 * scale).toBeLessThanOrEqual(h);
        }
      }
  });
  it('draws the lines centred, in pixels', () => {
    const [GW, GH] = RES.Coarse,
      buf = new Float32Array(GW * GH);
    drawLines(buf, GW, GH, ['NO MIDI DEVICE', 'PLUG THE ORCHID']);
    const b = bbox(buf, GW);
    expect(lit(buf)).toBeGreaterThan(50);
    expect(Math.abs((b.x0 + b.x1) / 2 - GW / 2)).toBeLessThanOrEqual(1.5);
  });
});
