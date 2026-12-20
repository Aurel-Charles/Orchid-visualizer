// The Bliss rotation as plain numbers (no screen, no DOM), so it can be tested.
// One position per item: your clips (0 … n-1), then your texts (n … n+T-1), then the motifs (n+T …).

// The positions that are ticked, in rotation order
export function onPositions(clipsOn, textsOn, motifsOn) {
  return [...clipsOn, ...textsOn, ...motifsOn].map((on, i) => (on ? i : -1)).filter(i => i >= 0);
}

// The next position to play after cur (-1 if nothing is ticked). In order: the next one, wrapping around.
// Shuffle: any ticked one but the current, unless it is the only one.
export function nextPos(on, cur, shuffle, rand = Math.random) {
  if (!on.length) return -1;
  if (shuffle && on.length > 1) {
    let next;
    do next = on[Math.floor(rand() * on.length)];
    while (next === cur);
    return next;
  }
  return on.find(i => i > cur) ?? on[0];
}

// Position → { kind: 'clip' | 'text' | 'motif', index within its group }, or null for -1
export function posToItem(pos, nClips, nTexts) {
  if (pos < 0) return null;
  if (pos < nClips) return { kind: 'clip', index: pos };
  if (pos < nClips + nTexts) return { kind: 'text', index: pos - nClips };
  return { kind: 'motif', index: pos - nClips - nTexts };
}

// The other way round: an item → its position (-1 for null)
export function itemToPos(item, nClips, nTexts) {
  if (!item) return -1;
  if (item.kind === 'clip') return item.index;
  if (item.kind === 'text') return nClips + item.index;
  return nClips + nTexts + item.index;
}
