// Where a Bliss text is in its loop, from the tempo's beat count (tempo.js). Plain numbers, no screen.
//   beats: the tempo's count now; startBeat: its count when the text came up; speed: beats per step.
//   timing 'beat': the first word at once, then a change on each step of the beat grid (in time with the Orchid);
//   timing 'chord': a change every `speed` beats counted from when the text came up.

// A hair more than nothing, so 3.7 - 2.7 (= 0.99999…) still counts as one whole step
const EPS = 1e-9;

export const wordsOf = text => text.split(/\s+/).filter(Boolean);

// Each character (an emoji counts as one); the space between two words stays, as a dark step
export const lettersOf = text => [...text];

export function stepAt({ beats, startBeat, speed, timing }) {
  const step =
    timing === 'beat'
      ? Math.floor(beats / speed + EPS) - Math.floor(startBeat / speed + EPS)
      : Math.floor((beats - startBeat) / speed + EPS);
  return Math.max(0, step);
}

// The same, with the fraction (for a smooth scroll)
export const progressAt = ({ beats, startBeat, speed }) => Math.max(0, (beats - startBeat) / speed);

// The word for a step, looping; reversed: from the last word to the first
export function pick(list, step, reverse = false) {
  if (!list.length) return '';
  const i = step % list.length;
  return list[reverse ? list.length - 1 - i : i];
}

// Where a scrolling text's left edge is: it comes in from the right and moves left by `step` px per step, looping
// once it is a screen past the left edge. Reversed: it comes in from the left and moves right.
export function scrollX({ progress, step, width, screen, reverse = false }) {
  const travelled = (progress * step) % (width + screen);
  return reverse ? travelled - width : screen - travelled;
}
