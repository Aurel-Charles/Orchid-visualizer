import { S } from '../state.js';
import { M, DT, ink, isOrig, lastKick, newChord } from './helpers.js';

// Orchid: phalaenopsis flowers on an arching stem. They sway, open a little more when you play harder,
// let out pollen at each chord, and switch between white-with-pink-speckles and magenta-with-stripes.
// (v: the notes held, D: the colour picture to fill, e: how hard you play 0–1, k: 1 at each chord, then fading)
export default function orchid(v, D, e, k) {
  const { GW, GH, t, srcX } = S; // what this motif uses from the shared state (engine/state.js)
  const c = srcX,
    u = GH / 192;
  const s =
    M.orchid ||
    (M.orchid = {
      lastK: lastKick(),
      var: 0,
      pol: [],
      spots: null,
      bok: Array.from({ length: 9 }, () => [
        Math.random(),
        Math.random(),
        0.05 + Math.random() * 0.1,
        Math.random() * 6,
      ]),
    });
  if (!s.spots) {
    let sd = 11;
    const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    s.spots = Array.from({ length: 70 }, () => {
      const a = r(),
        b = r();
      return [(b - 0.5) * 2, Math.pow(a, 0.7), 0.6 + r() * 0.9];
    });
  }
  const FL = [
    [0.63, 0.42, 1, -0.12],
    [0.3, 0.7, 0.84, 0.15],
    [0.26, 0.27, 0.68, -0.25],
  ]; // the flowers: x, y, size, tilt
  if (newChord(s)) {
    s.var ^= 1;
    for (const [fx, fy, fs] of FL)
      for (let i = 0; i < 10; i++) {
        const a = Math.random() * 6.2832,
          sp = (15 + Math.random() * 40) * u * fs;
        s.pol.push({ x: fx * GW, y: fy * GH, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 8 * u, life: 1 });
      }
  }
  const striped = s.var === 1;
  c.save();
  c.fillStyle = ink([8, 14, 8], 0);
  c.fillRect(0, 0, GW, GH);
  for (const [bx, by, br, bp] of s.bok) {
    // blurred leaves and lights behind (colour look only)
    const g = c.createRadialGradient(bx * GW, by * GH, 0, bx * GW, by * GH, br * GH * 2.2);
    g.addColorStop(0, ink(bp > 3 ? [60, 110, 50] : [150, 120, 90], 0, 0.35 + 0.1 * Math.sin(t * 0.5 + bp)));
    g.addColorStop(1, ink([60, 110, 50], 0, 0));
    c.fillStyle = g;
    c.fillRect(0, 0, GW, GH);
  }
  // the stem: dark, arching from the upper right down to the buds at the lower left
  const sw = 3 * u * Math.sin(t * 0.6);
  c.lineCap = 'round';
  c.strokeStyle = ink([90, 60, 50], 0.3);
  c.lineWidth = 3.2 * u;
  c.beginPath();
  c.moveTo(GW * 1.02, GH * 0.3);
  c.bezierCurveTo(GW * 0.7, GH * 0.32 + sw, GW * 0.45, GH * 0.55 + sw, GW * 0.12, GH * 0.88 + sw);
  c.stroke();
  for (const [bx, by, r] of [
    [0.17, 0.83, 6.5],
    [0.09, 0.9, 5],
    [0.22, 0.9, 4.5],
  ]) {
    c.fillStyle = ink([190, 200, 110], 0.55);
    c.beginPath();
    c.ellipse(bx * GW, by * GH + sw, r * u, r * 1.25 * u, -0.5, 0, 6.2832);
    c.fill();
  }
  const op = 1 + 0.05 * e + 0.09 * k + 0.02 * Math.sin(t * 1.3);
  const mono = !isOrig();
  const petal = (ang, len, wid, sepal) => {
    c.save();
    c.rotate(ang + Math.PI / 2);
    const shape = () => {
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(wid * 0.9, -len * 0.05, wid * 0.85, -len * 1.02, 0, -len);
      c.bezierCurveTo(-wid * 0.85, -len * 1.02, -wid * 0.9, -len * 0.05, 0, 0);
    };
    shape();
    const g = c.createRadialGradient(0, 0, 2, 0, 0, len);
    const hi = sepal ? 0.5 : 0.97,
      lo = sepal ? 0.4 : 0.8; // without colour: sepals grey, petals bright
    if (striped) {
      g.addColorStop(0, ink([250, 230, 245], hi));
      g.addColorStop(0.35, ink([235, 90, 185], lo));
      g.addColorStop(1, ink([245, 140, 210], hi));
    } else {
      g.addColorStop(0, ink([250, 215, 240], lo));
      g.addColorStop(1, ink([255, 250, 253], hi));
    }
    c.fillStyle = g;
    c.fill();
    c.save();
    c.clip();
    if (striped) {
      // dark stripes fanning out
      c.strokeStyle = ink([165, 15, 105], 0, 0.85);
      c.lineWidth = mono ? 1.6 : 2.2;
      for (let i = -5; i <= 5; i++) {
        c.beginPath();
        c.moveTo(i * 1.5, -len * 0.18);
        c.quadraticCurveTo(i * wid * 0.1, -len * 0.55, i * wid * 0.16, -len * 1.05);
        c.stroke();
      }
    } else {
      // pink speckles, thicker near the centre
      c.fillStyle = ink([205, 30, 140], 0);
      for (const [sx, sy, sr] of s.spots) {
        const y = -len * (0.1 + 0.85 * sy),
          x = sx * wid * 0.8 * (1 - 0.4 * sy);
        c.beginPath();
        c.arc(x, y, sr * (1.4 - sy * 0.7), 0, 6.2832);
        c.fill();
      }
    }
    c.restore();
    c.strokeStyle = mono
      ? ink([0, 0, 0], 0)
      : striped
        ? ink([150, 20, 100], 0.12, 0.9)
        : ink([220, 150, 200], 0.3, 0.9);
    c.lineWidth = mono ? 3.4 : 1.8;
    shape();
    c.stroke(); // without colour: a black gap between petals   // its edge, so each petal reads
    c.restore();
  };
  for (const [fx, fy, fs, tilt] of FL) {
    c.save();
    c.translate(fx * GW, fy * GH + sw * fy);
    c.rotate(tilt + 0.04 * Math.sin(t * 0.7 + fx * 5));
    const S = u * fs * op * 0.78;
    c.scale(S, S);
    petal(-Math.PI / 2, 60, 32, 1);
    petal(Math.PI * 0.73, 60, 28, 1);
    petal(Math.PI * 0.27, 60, 28, 1); // the three sepals
    petal(Math.PI * 1.04, 48, 50);
    petal(-Math.PI * 0.04, 48, 50); // the two big round petals
    // the lip: yellow side lobes with red dots, a red centre, the white column
    for (const sd of [-1, 1]) {
      c.fillStyle = ink([250, 200, 40], 0.55);
      c.beginPath();
      c.ellipse(sd * 10, 10, 7, 11, sd * 0.5, 0, 6.2832);
      c.fill();
      if (mono) {
        c.strokeStyle = ink([0, 0, 0], 0);
        c.lineWidth = 2;
        c.stroke();
      }
      c.fillStyle = ink([200, 30, 50], 0.2);
      for (let i = 0; i < 5; i++) {
        c.beginPath();
        c.arc(sd * (7 + (i % 2) * 4), 6 + i * 3, 1.3, 0, 6.2832);
        c.fill();
      }
    }
    c.fillStyle = ink([205, 30, 70], 0);
    c.beginPath();
    c.moveTo(-7, 12);
    c.bezierCurveTo(-9, 26, -4, 34, 0, 36);
    c.bezierCurveTo(4, 34, 9, 26, 7, 12);
    c.closePath();
    c.fill();
    c.fillStyle = ink([255, 225, 90], 0.85);
    c.beginPath();
    c.ellipse(0, 14, 3.5, 3, 0, 0, 6.2832);
    c.fill();
    c.fillStyle = ink([255, 255, 255], 1);
    c.beginPath();
    c.ellipse(0, 0, 5, 7, 0, 0, 6.2832);
    c.fill();
    if (mono) {
      c.strokeStyle = ink([0, 0, 0], 0);
      c.lineWidth = 2;
      c.stroke();
    }
    c.restore();
  }
  c.restore();
  c.save(); // pollen
  s.pol = s.pol.filter(p => (p.life -= DT * 0.6) > 0);
  for (const p of s.pol) {
    p.vy += 18 * u * DT;
    p.vx *= Math.pow(0.985, DT * 60);
    p.x += p.vx * DT;
    p.y += p.vy * DT;
    c.fillStyle = ink([255, 230, 120], 0.9, p.life);
    c.beginPath();
    c.arc(p.x, p.y, 1.3 * u, 0, 6.2832);
    c.fill();
  }
  c.restore();
  return false;
}
