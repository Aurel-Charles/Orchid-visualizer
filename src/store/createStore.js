// A tiny "store": a value shared by the screen engine (plain JavaScript) and the React components.
//
// The engine changes the value directly (it runs 60 times a second and must stay fast), then calls bump().
// bump() tells every React component that uses this store to draw itself again.
//
//   const counter = createStore({ n: 0 });
//   counter.value.n++; counter.bump();        // in the engine
//   const c = counter.use();                  // in a component: re-renders after each bump()
import { useSyncExternalStore } from 'react';

export function createStore(value) {
  const listeners = new Set();
  let version = 0;
  const subscribe = fn => {
    listeners.add(fn);
    return () => listeners.delete(fn);
  };
  const bump = () => {
    version++;
    listeners.forEach(fn => fn());
  };
  const use = () => {
    useSyncExternalStore(subscribe, () => version);
    return value;
  };
  return { value, bump, subscribe, use };
}
