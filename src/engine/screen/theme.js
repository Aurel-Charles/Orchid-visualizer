// The looks (Look ▸ ORC-1, N20, COLOR, ORIGINAL): the colour of a lit pixel and of an unlit one.
import { settings } from '../../store/settings.js';

const THEMES = {
  Mono: { on: [232, 231, 228], off: [22, 22, 22] },     // shown as ORC-1
  N20:  { on: [232, 224, 247], off: [36, 16, 64] },
};

export const hexRGB = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

// COLOR: lit pixels in the colour you pick, unlit pixels a very dark tint of it.
// ORIGINAL: the clip's own colours (see render.js); these two are used for the chord name and when dark.
export function curTheme() {
  if (settings.theme === 'Original') return { on: [240, 240, 240], off: [12, 12, 12] };
  if (settings.theme !== 'Custom') return THEMES[settings.theme] || THEMES.Mono;
  return customColors(settings.pixColor || '#9ec2ff');
}

export function customColors(hex) {
  const on = hexRGB(hex);
  return { on, off: on.map(v => Math.round(v * 0.08 + 8)) };
}
