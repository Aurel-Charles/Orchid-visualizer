// How a Bliss text is shown: its display setting, made concrete for its font and the screen size.
//   stretchRatio (stretched font): how wide the letters end up compared with their height, once the whole text is
//     stretched over the screen (1 = natural shape, 0.2 = squashed to a fifth)
//   pixelScale (pixel font): the largest whole enlargement at which the whole text fits across the screen
//     (0: it doesn't fit even at 1)

// Below half their natural width, stretched letters can't be read at Fine (224 × 192)
export const AUTO_MIN_RATIO = 0.5;
// At scale 1, pixel letters are 7 screen pixels tall: Auto scrolls the text rather than show it that small
export const AUTO_MIN_PIXEL_SCALE = 2;

export function resolveDisplay(display, font, { stretchRatio = 1, pixelScale = 1 } = {}) {
  if (display === 'auto') {
    const fits = font === 'pixel' ? pixelScale >= AUTO_MIN_PIXEL_SCALE : stretchRatio >= AUTO_MIN_RATIO;
    return fits ? 'fixed' : 'scroll';
  }
  if (display === 'fixed' && font === 'pixel' && !pixelScale) return 'scroll';
  return display;
}
