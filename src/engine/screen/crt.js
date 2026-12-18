// The CCTV effect: draws the pixel screen (S.lowC) big on the page's canvas through the tube shader
// (crt.frag.glsl), with WebGL 2. Everything bends, shifts and glows at full display resolution, not in
// whole pixels, so curves and offsets are smooth like on a real CRT.
// Without WebGL 2, the pixels are simply drawn big, with no effect.
import { S } from '../state.js';
import { settings } from '../../store/settings.js';
import { CCTV_CURVES, curveOf } from '../../store/cctv.js';
import { log } from '../log.js';
import { curTheme } from './theme.js';
import { RES, tubeRadius } from './resolution.js';
import VERT from './crt.vert.glsl?raw';
import FRAG from './crt.frag.glsl?raw';

let gl = null,
  crt = null,
  ctx2d = null;
let phase = 0,
  wavePhase = 0; // where the sweeping band and the screen wave are

// The CCTV sliders sent straight to the shader: [uniform, setting]
const SLIDER_UNIFORMS = [
  ['uTear', 'tear'],
  ['uSpeed', 'speed'],
  ['uWidth', 'width'],
  ['uBright', 'bright'],
  ['uBend', 'bend'],
  ['uBendFreq', 'bendFreq'],
  ['uBendShape', 'bendShape'],
  ['uRagged', 'ragged'],
  ['uRagSize', 'ragSize'],
  ['uRagDensity', 'ragDensity'],
  ['uRagSpeed', 'ragSpeed'],
  ['uRagDir', 'ragDir'],
  ['uSteps', 'steps'],
  ['uWave', 'wave'],
  ['uSkew', 'skew'],
  ['uScan', 'scan'],
  ['uGrain', 'grain'],
  ['uVig', 'vignette'],
  ['uCurve', 'curve'],
  ['uGlow', 'glow'],
  ['uSplit', 'split'],
];
// …and the others, worked out in present()
const UNIFORMS = [
  'uPix',
  'uSoft',
  'uGrid',
  'uFx',
  'uOut',
  'uTime',
  'uCell',
  'uGapFrac',
  'uFlick',
  'uGapTint',
  'uGapMix',
  'uGlitch',
  'uShape',
  'uRoll',
  'uRad',
  'uCurveX',
  'uCurveY',
  'uOverscan',
  'uWaveCount',
  'uWavePhase',
  ...SLIDER_UNIFORMS.map(([u]) => u),
];

function initCRT(canvas) {
  gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false });
  if (!gl) {
    ctx2d = canvas.getContext('2d');
    log('! WebGL 2 not available: CCTV effect off');
    return;
  }
  const shader = (type, src) => {
    const x = gl.createShader(type);
    gl.shaderSource(x, src);
    gl.compileShader(x);
    if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x));
    return x;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  gl.useProgram(prog);
  // one rectangle covering the whole canvas
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  // the pixel screen, twice: sharp (the pixels) and smoothed (for the glow)
  const tex = (filter, unit) => {
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };
  crt = { pix: tex(gl.NEAREST, 0), soft: tex(gl.LINEAR, 1), u: {} };
  for (const n of UNIFORMS) crt.u[n] = gl.getUniformLocation(prog, n);
  gl.uniform1i(crt.u.uPix, 0);
  gl.uniform1i(crt.u.uSoft, 1);
}

export function present() {
  const screen = S.screen;
  if (!gl && !ctx2d) {
    try {
      initCRT(screen);
    } catch (e) {
      gl = null;
      crt = null;
      console.error(e);
    }
    if (!gl && !ctx2d) ctx2d = screen.getContext('2d');
  }
  if (!crt) {
    // fallback: plain pixels, no tube
    ctx2d.imageSmoothingEnabled = false;
    ctx2d.drawImage(S.lowC, 0, 0, screen.width, screen.height);
    return;
  }
  const C = settings.cctv,
    live = k => settings.cctvOn === 'on' && !settings.cctvMute[k];
  // slider → amount through its curve; an effect switched off gives 0 (a speed gives its slowest value)
  const q = k =>
    live(k) ? curveOf(k, (C[k] ?? 0) / 100) : CCTV_CURVES[k] && CCTV_CURVES[k].exp ? CCTV_CURVES[k].exp[0] : 0;
  const U = crt.u;
  // the band's position moves by speed × time, so changing Speed never makes it jump
  const span = 1 + q('width') * 0.6;
  phase = (phase + q('speed') * S.dt) % (1 + span);
  gl.uniform1f(U.uRoll, phase - span / 2);
  wavePhase = (wavePhase + q('waveSpeed') * 6.2832 * S.dt) % 6.2832;
  gl.uniform1f(U.uWavePhase, wavePhase);
  gl.uniform1f(U.uWaveCount, q('waveCount'));
  gl.uniform1f(U.uCurveX, q('curveX'));
  gl.uniform1f(U.uCurveY, q('curveY'));
  gl.uniform1f(U.uOverscan, q('overscan'));
  // send the pixel screen to the graphics card
  for (const [unit, t] of [
    [0, crt.pix],
    [1, crt.soft],
  ]) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, S.lowC);
  }
  const smooth = S.resName === 'Off'; // Pixels Off: smooth picture instead of hard square pixels
  if (crt.smooth !== smooth) {
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, crt.pix);
    const f = smooth ? gl.LINEAR : gl.NEAREST;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
    crt.smooth = smooth;
  }
  gl.viewport(0, 0, screen.width, screen.height);
  gl.uniform2f(U.uGrid, S.GW, S.GH);
  gl.uniform2f(U.uOut, screen.width, screen.height);
  if (S.resName === 'Off') gl.uniform2f(U.uFx, ...RES.Fine);
  else gl.uniform2f(U.uFx, S.GW, S.GH);
  gl.uniform1f(U.uTime, S.t);
  gl.uniform1f(U.uCell, S.CELL);
  gl.uniform1f(U.uGapFrac, S.resName !== 'Off' && S.CELL >= 3 ? Math.max(1, Math.round(S.CELL / 4)) / S.CELL : 0); // no grid when Pixels is Off
  const n20 = settings.theme === 'N20',
    custom = settings.theme === 'Custom';
  const gapTint = custom
    ? curTheme().off.map(v => (v * 0.5) / 255)
    : n20
      ? [15 / 255, 8 / 255, 28 / 255]
      : [8 / 255, 8 / 255, 8 / 255];
  gl.uniform3f(U.uGapTint, ...gapTint);
  gl.uniform1f(U.uGapMix, n20 ? 0.6 : 0.75);
  gl.uniform1f(U.uShape, settings.shape === 'tv' || settings.shape === 'computer' ? 1 : 0); // both have a rounded tube
  gl.uniform1f(U.uRad, tubeRadius() * (devicePixelRatio || 1));
  gl.uniform1f(U.uFlick, 1 - q('flicker') * 0.3 * Math.random());
  for (const [u, k] of SLIDER_UNIFORMS) gl.uniform1f(U[u], q(k));
  // random glitch: now and then a few lines jump sideways (as often per second at any refresh rate)
  if (Math.random() < q('glitch') * 0.3 * S.dt * 60)
    gl.uniform3f(
      U.uGlitch,
      Math.random(),
      (1 + Math.random() * 3) / S.GH,
      ((Math.random() - 0.5) * 2 * C.glitchPx) / 224,
    );
  else gl.uniform3f(U.uGlitch, -1, 0, 0);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
