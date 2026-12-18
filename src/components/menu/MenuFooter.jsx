// Bottom of the menu: Demo (plays chords without Orchid), Fullscreen, and the keyboard shortcuts.
import { useState } from 'react';
import { startDemo, stopDemo } from '../../engine/demo.js';
import { toggleFullscreen } from '../../hooks/useShortcuts.js';

export default function MenuFooter() {
  const [demo, setDemo] = useState(false);
  const toggleDemo = () => {
    if (demo) stopDemo();
    else startDemo();
    setDemo(!demo);
  };
  return (
    <footer className="mfoot">
      <div className="two">
        <button className="pill tall" onClick={toggleDemo}>
          {demo ? 'Stop demo' : 'Demo'}
        </button>
        <button className="pill solid tall" onClick={toggleFullscreen}>
          Fullscreen
        </button>
      </div>
      <p className="keys">
        Esc close · Enter fullscreen · Space hide all · Tab chord / bliss
        <br />
        No Orchid: play with the computer keyboard (see Computer keyboard)
      </p>
    </footer>
  );
}
