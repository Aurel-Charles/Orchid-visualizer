#version 300 es
// The tube shader's vertex part: one rectangle covering the canvas; vUv goes from (0,0) top-left to (1,1) bottom-right.
in vec2 p; out vec2 vUv;
void main() { vUv = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }
