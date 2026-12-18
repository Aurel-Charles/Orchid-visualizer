// Demo: plays G, Am, Bdim, F in a loop, to try the page without Orchid.
import { noteOn, noteOff, allOff } from './notes.js';

let timer = null;
const PROG = [
  [55, 59, 62],
  [57, 60, 64],
  [59, 62, 65],
  [53, 57, 60],
];

export function startDemo() {
  let i = 0;
  const step = () => {
    const chord = PROG[i++ % PROG.length];
    chord.forEach(n => noteOn(3, n, 100));
    setTimeout(() => chord.forEach(n => noteOff(3, n)), 1300);
  };
  step();
  timer = setInterval(step, 1800);
}

export function stopDemo() {
  clearInterval(timer);
  timer = null;
  allOff();
}
