// Where a Bliss text is in its loop, from the tempo's beat count (tempo.js). Plain numbers, no screen.
//   beats: the tempo's count now; startBeat: its count when the text came up; speed: beats per step.
//   timing 'beat': the first word at once, then a change on each step of the beat grid (in time with the Orchid);
//   timing 'chord': a change every `speed` beats counted from when the text came up.

// A hair more than nothing, so 3.7 - 2.7 (= 0.99999…) still counts as one whole step
const EPS = 1e-9;

export const wordsOf = text => text.split(/\s+/).filter(Boolean);

export function stepAt({ beats, startBeat, speed, timing }) {
  const step =
    timing === 'beat'
      ? Math.floor(beats / speed + EPS) - Math.floor(startBeat / speed + EPS)
      : Math.floor((beats - startBeat) / speed + EPS);
  return Math.max(0, step);
}

// The same, with the fraction (for a smooth scroll)
export const progressAt = ({ beats, startBeat, speed }) => Math.max(0, (beats - startBeat) / speed);

export const pick = (list, step) => (list.length ? list[step % list.length] : '');
