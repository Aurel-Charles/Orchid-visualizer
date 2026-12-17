// The screen: the canvas the engine draws on, in its box, with the TV and Computer frames around it.
// When the canvas appears, the engine starts its animation loop (engine/screen/render.js).
import { useEffect, useRef } from 'react';
import { startScreen, stopScreen } from '../engine/screen/render.js';
import { TvFrame, PcFrame } from './Frames.jsx';

export default function Screen() {
  const canvas = useRef(null);
  useEffect(() => {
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
