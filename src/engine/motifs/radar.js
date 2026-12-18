import { S } from '../state.js';
import { M, DT, ink } from './helpers.js';

// Radar: the beam sweeps round; each note held is a blip (direction = which note, distance = how high).
// Each chord sends a ping out from the centre.
// (v: the notes held, D: the colour picture to fill, e: how hard you play 0–1, k: 1 at each chord, then fading)
export default function radar(v, D, e, k) {
  const { GW, GH, t, srcX, kicks } = S; // what this motif uses from the shared state (engine/state.js)
  const c = srcX,
    u = GH / 192,
    cx = GW / 2,
    cy = GH / 2,
    R = GH * 0.41;
  const s = M.radar || (M.radar = { a: -Math.PI / 2 });
  const speed = 2.2 + 2.5 * e;
  s.a += DT * speed;
  const G = [70, 255, 120];
  c.save();
  c.fillStyle = ink([2, 10, 5], 0.02);
  c.fillRect(0, 0, GW, GH);
  let g = c.createRadialGradient(cx, cy, 0, cx, cy, R);
  g.addColorStop(0, ink([10, 50, 22], 0));
  g.addColorStop(1, ink([4, 20, 9], 0));
  c.fillStyle = g;
  c.beginPath();
  c.arc(cx, cy, R, 0, 6.2832);
  c.fill();
  c.strokeStyle = ink(G, 0.55, 0.45);
  c.lineWidth = u;
  for (let r = 1; r <= 4; r++) {
    c.beginPath();
    c.arc(cx, cy, (R * r) / 4, 0, 6.2832);
    c.stroke();
  }
  c.beginPath();
  c.moveTo(cx - R, cy);
  c.lineTo(cx + R, cy);
  c.moveTo(cx, cy - R);
  c.lineTo(cx, cy + R);
  c.stroke();
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * 6.2832,
      l = i % 6 ? 3 * u : 6 * u;
    c.beginPath();
    c.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
    c.lineTo(cx + Math.cos(a) * (R - l), cy + Math.sin(a) * (R - l));
    c.stroke();
  }
  // the sweep and its fading trail
  const tr = 1.2;
  g = c.createConicGradient(s.a - tr, cx, cy);
  g.addColorStop(0, ink(G, 0.7, 0));
  g.addColorStop(tr / 6.2832, ink(G, 0.7, 0.5));
  g.addColorStop(tr / 6.2832 + 0.002, ink(G, 0.6, 0));
  g.addColorStop(1, ink(G, 0.6, 0));
  c.fillStyle = g;
  c.beginPath();
  c.arc(cx, cy, R, 0, 6.2832);
  c.fill();
  c.strokeStyle = ink([190, 255, 200], 1);
  c.lineWidth = 1.6 * u;
  c.beginPath();
  c.moveTo(cx, cy);
  c.lineTo(cx + Math.cos(s.a) * R, cy + Math.sin(s.a) * R);
  c.stroke();
  // a ping going out at each chord
  for (const kt of kicks) {
    const a = t - kt;
    if (a < 0 || a > 1.2) continue;
    c.strokeStyle = ink(G, 0.8, (1 - a / 1.2) * 0.8);
    c.lineWidth = 2 * u;
    c.beginPath();
    c.arc(cx, cy, (R * a) / 1.2, 0, 6.2832);
    c.stroke();
  }
  // the blips: bright when the beam passes, then fading
  for (const p of v) {
    const an = ((p.note % 12) / 12) * 6.2832 - Math.PI / 2,
      rr = R * (0.15 + 0.8 * Math.min(1, Math.max(0, (p.note - 36) / 60)));
    const age = ((((s.a - an) % 6.2832) + 6.2832) % 6.2832) / speed,
      b = Math.exp(-age * 1.1);
    const bx = cx + Math.cos(an) * rr,
      by = cy + Math.sin(an) * rr;
    c.fillStyle = ink(G, 0.9, 0.25 * b);
    c.beginPath();
    c.arc(bx, by, (5 + 3 * p.vel) * u, 0, 6.2832);
    c.fill();
    c.fillStyle = ink([210, 255, 215], 0.35 + 0.65 * b);
    c.beginPath();
    c.arc(bx, by, (2.2 + 1.5 * p.vel) * u, 0, 6.2832);
    c.fill();
  }
  // the 12 notes around the edge (C at the top)
  c.fillStyle = ink(G, 0.6);
  c.font = `${Math.round(9 * u)}px ui-monospace, Menlo, monospace`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  const NM = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 6.2832 - Math.PI / 2,
      rr = R + 8.5 * u;
    c.fillText(NM[i], cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  c.restore();
  return false;
}
