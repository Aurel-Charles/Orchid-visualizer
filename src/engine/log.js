// The MIDI log shown in the menu: what came in, and what the page did with it.
import { logStore } from '../store/live.js';

let t0 = performance.now();

export function log(text) {
  const lines = logStore.value.lines;
  lines.push(((performance.now() - t0) / 1000).toFixed(2).padStart(6) + '  ' + text);
  if (lines.length > 60) lines.shift();
  logStore.bump();
}

export function clearLog() {
  logStore.value.lines.length = 0;
  t0 = performance.now();
  logStore.bump();
}
