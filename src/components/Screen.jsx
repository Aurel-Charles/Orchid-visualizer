// The screen: the canvas the engine draws on, in its box, with the TV and Computer frames around it.
// When the canvas appears, the engine sizes it and starts its animation loop (engine/screen/render.js).
// A layout effect, so this happens before the first paint: the screen shows up at its real size, with no jump.
import { useLayoutEffect, useRef } from 'react';
import { startScreen, stopScreen } from '../engine/screen/render.js';
import { TvFrame, PcFrame } from './Frames.jsx';

export default function Screen() {
  const canvas = useRef(null);
  useLayoutEffect(() => {
    startScreen(canvas.current);
    return stopScreen;
  }, []);
  return (
    <div className="stage">
      <div className="bezel">
        {/* TV and Computer frames sit around the screen; they never move or resize it */}
        <TvFrame />
        <PcFrame />
        <canvas id="screen" ref={canvas} />
      </div>
    </div>
  );
}
