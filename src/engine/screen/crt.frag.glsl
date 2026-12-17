#version 300 es
// The CCTV effect: an analog tube in front of the pixel screen.
// For every pixel of the canvas on the page, it works out which point of the pixel screen (uPix) lands there,
// after the glass bulge, the sweeping band, the waves and glitches, then adds the pixel grid, scanlines,
// glow, colour split, grain, flicker and dark corners. All amounts (u…) come from the CCTV sliders (crt.js).
precision highp float;
uniform sampler2D uPix, uSoft;          // same image: sharp pixels / smoothed (for glow)
uniform vec2 uGrid, uOut;               // screen pixels (GW,GH) / canvas size in device px
uniform vec2 uFx;                       // the grid the effects are sized on: (GW,GH), or Fine's when Pixels is Off
uniform float uTime, uCell, uGapFrac, uFlick, uRoll, uRad, uCurveX, uCurveY, uOverscan, uWaveCount, uWavePhase;
uniform vec3 uGapTint; uniform float uGapMix;
uniform float uTear, uSpeed, uWidth, uBright, uBend, uBendFreq, uBendShape, uRagged, uRagSize, uRagDensity, uRagSpeed, uRagDir, uSteps, uWave, uSkew;
uniform float uScan, uGrain, uVig, uCurve, uGlow, uSplit, uShape;
uniform vec3 uGlitch;                   // y start, height, shift (all 0..1 of the screen)
in vec2 vUv; out vec4 o;

float hash(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }

// how much of a display pixel (width w, centred on x) falls on the dark grid line [0, g) of each cell:
// an exact box filter, so the bent grid stays clean instead of making moiré
float gF(float x, float g) { return floor(x) * g + min(fract(x), g); }
float gapCov(float x, float w, float g) { return (gF(x + .5 * w, g) - gF(x - .5 * w, g)) / w; }

// colour of the screen at q (black outside)
vec3 tex(vec2 q) { return (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) ? vec3(0.) : texture(uPix, q).rgb; }

void main() {
  // tube curvature: the glass bulges, the picture bends towards the corners
  vec2 c = vUv * 2. - 1.;
  if (uShape > .5) {
    // TV / Computer: the same curve as before (flat in the middle, lines bending towards the edges), scaled so the
    // corners land exactly on the frame's corners: the picture always fills the opening, nothing is stretched.
    // Like the overscan of a real tube, a sliver of the picture's edge is hidden behind the frame.
    // Curve sides bends the vertical lines, Curve top/bottom the horizontal ones.
    // Overscan 1: corners on the frame's corners (picture fills the opening); 0: the whole picture shows, corners empty.
    vec2 k = uCurve * .2 * vec2(uCurveX, uCurveY);
    c = c * (1. + (c.yx * c.yx) * k) / (1. + k * uOverscan);
  } else {
    c += c * (c.yx * c.yx) * (uCurve * .12 * vec2(uCurveX, uCurveY));   // Square: the picture's outline curves too
  }
  vec2 uv = c * .5 + .5;
  float tv = 1.;
  if (uShape > .5) {
    // TV / Computer: the picture is cut by the frame's opening, a rounded rectangle whose corner radius (uRad, in
    // device px) is the very same as the frame's, so the two corners coincide. The picture fills the opening:
    // where the curvature would leave the corners empty, the picture's edge simply carries on.
    vec2 p = vUv * uOut, h = uOut * .5, d = abs(p - h) - (h - uRad);
    float sd = length(max(d, 0.)) + min(max(d.x, d.y), 0.) - uRad;
    tv = 1. - smoothstep(-1., 1., sd);
    if (tv <= 0.) { o = vec4(0.); return; }
    if (uv.x < -.001 || uv.x > 1.001 || uv.y < -.001 || uv.y > 1.001) { o = vec4(0.); return; }   // empty corner: the glass shows
    uv = clamp(uv, 0., 1.);
  } else if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) { o = vec4(0., 0., 0., 1.); return; }
  float row = floor(uv.y * uOut.y);                       // one display line

  // the sweep: a band rolling down; inside it the picture is pushed sideways
  float roll = uRoll;                                     // band position, moved by JS (smooth when Speed changes)
  float halfW = .02 + uWidth * .3;
  float d = abs(uv.y - roll), soft = 1.5 / uOut.y;
  float band = 1. - smoothstep(halfW - soft, halfW + soft, d);
  float u = (uv.y - roll + halfW) / (2. * halfW);
  float sh = band * uTear * .134;                         // Shift
  // Bend: the band twists in waves. Waves = how many across the band; Shape = from sine (0) to parabola (1)
  float ph = uBendFreq * u + uTime * .48;                  // uBendFreq = waves across the band
  float sine = -cos(ph * 6.2832);                         // -1 at the ends of each wave, +1 in the middle
  float x = fract(ph), para = 1. - 8. * (x - .5) * (x - .5);   // same ends and middle, but parabolic arcs
  sh += band * mix(sine, para, uBendShape) * uBend * .054;
  if (uSteps > 0.) {                                      // Steps: blocks of lines, own offsets
    float blk = floor((uv.y - roll + halfW) * uFx.y / (2. + uSteps * 6.));
    sh += band * (hash(vec2(blk, floor(uTime * 6.))) - .5) * uSteps * .107;
  }
  // Ragged edges: lines fray at the band's borders.
  // Size = how far from the edge (1–20 screen px), Density = share of lines that fray,
  // Speed = how often the pattern changes (1–60 per s), Direction = both ways (0) → all to the right (1)
  float edgeZone = (1. + uRagSize * 19.) / uFx.y, ed = abs(d - halfW);
  float rStep = floor(uTime * uRagSpeed);                  // uRagSpeed = changes per second
  if (uRagged > 0. && ed < edgeZone && hash(vec2(row, rStep)) < uRagDensity) {
    float r = hash(vec2(row * .37, rStep + 7.));
    float off = mix(mix(-1., 0., uRagDir), mix(1., 1.3, uRagDir), r);
    sh += off * (1. - .5 * ed / edgeZone) * uRagged * .089;   // a little weaker away from the edge
  }
  float wv = sin(uv.y * 6.2832 * uWaveCount + uWavePhase) * uWave * .027;   // Screen wave: the whole picture sways
  if (uv.y > .92) {                                       // Bottom skew (VCR head switching)
    float v = (uv.y - .92) / .08;
    sh += (v * v * 30. + hash(vec2(row, uTime)) * 4. * v) * uSkew / 224.;
  }
  if (uv.y >= uGlitch.x && uv.y < uGlitch.x + uGlitch.y) sh += uGlitch.z;   // random glitch rows
  vec2 q = vec2(uv.x - sh, uv.y);
  // Screen wave: like on a real tube, the picture is a little bigger than the glass (just as much as the wave
  // swings), so the swaying picture spills out over the edges instead of showing black behind it.
  q = .5 + (q - .5) * (1. - 2. * uWave * .027);
  q.x -= wv;

  // colour split: red and blue land slightly beside green, like a tired tube.
  // Only the picture moves: the pixel grid (the tube's mask) stays put, as on a real CRT.
  float cs = uSplit * 3.2 / uFx.x;                       // up to 3.2 pixels (it was 1.6)
  vec3 col = vec3(tex(q + vec2(cs, 0.)).r, tex(q).g, tex(q - vec2(cs, 0.)).b);
  vec2 cell = q * uGrid, f = fract(cell);
  vec2 w = max(fwidth(cell), vec2(1e-4));                 // one display px, in pixels of the screen
  float m = (1. - gapCov(cell.x, w.x, uGapFrac)) * (1. - gapCov(cell.y, w.y, uGapFrac));
  col = mix(mix(col, uGapTint, uGapMix), col, m);          // the fine dark grid
  // scanlines: the beam is brightest in the middle of each pixel row (follows the rows, no moiré)
  col *= 1. - uScan * .45 * (1. - sin(3.1416 * clamp((f.y - uGapFrac) / (1. - uGapFrac), 0., 1.)));

  // glow: bright pixels bleed light around them
  if (uGlow > 0.) {
    vec2 t = 1. / uFx; vec3 g = vec3(0.);
    for (int i = 0; i < 8; i++) {
      float a = float(i) * .7854;
      g += texture(uSoft, q + vec2(cos(a), sin(a)) * t * 1.6).rgb;
      g += texture(uSoft, q + vec2(cos(a + .39), sin(a + .39)) * t * 3.2).rgb * .6;
    }
    col += g / 12.8 * uGlow * .9;
  }

  col *= 1. + band * uBright * .5;                        // brighter band
  col *= uFlick;                                          // whole-frame flicker
  col += (hash(gl_FragCoord.xy + fract(uTime) * 917.) - .5) * uGrain * .24;   // fine grain
  vec2 v = vUv - .5;
  col *= 1. - uVig * 1.6 * dot(v, v);                     // dark corners
  float e = smoothstep(0., .012, min(min(uv.x, 1. - uv.x), min(uv.y, 1. - uv.y)));
  if (uShape > .5) {                                      // TV glass: darker rim and a faint reflection
    e = smoothstep(0., .02, min(min(uv.x, 1. - uv.x), min(uv.y, 1. - uv.y)));   // just a soft rim, not a black band
    col += (1. - smoothstep(0., .55, length((vUv - vec2(.28, .22)) * vec2(1., 1.4)))) * .04;
  }
  vec3 outc = clamp(col, 0., 1.) * mix(uShape > .5 ? .6 : .35, 1., e) * tv;  // soft fall-off at the tube's edge
  o = vec4(outc, tv);
}
