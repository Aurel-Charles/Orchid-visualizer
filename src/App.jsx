// The whole page: background, screen, corner buttons, settings menu.
// The classes on the root <div> switch the look (see styles/base.css and components/frames.css).
import { useEffect, useState } from 'react';
import { useSettings } from './store/settings.js';
import useShortcuts from './hooks/useShortcuts.js';
import { initMidi } from './engine/midi.js';
import { loadDefaultClips } from './engine/clips.js';
import Background, { pageColor } from './components/background/Background.jsx';
import Screen from './components/Screen.jsx';
import Corner from './components/Corner.jsx';
import Menu from './components/menu/Menu.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';

export default function App() {
  const s = useSettings();
  const [menuOpen, setMenuOpen] = useState(false);
  const [clean, setClean] = useState(false); // Space: hide everything but the screen
  const [dragging, setDragging] = useState(false); // files dragged over the page
  const [aligning, setAligning] = useState(false); // Background ▸ Photo ▸ See through to align

  useShortcuts({ setMenuOpen, setClean, setDragging });
  useEffect(() => {
    initMidi();
    loadDefaultClips();
  }, []); // once, when the page opens: look for Orchid, load the default clips

  const classes = [
    'app',
    s.theme === 'N20' && 'n20',
    s.shape === 'tv' && 'tv',
    s.shape === 'computer' && 'pc',
    s.bg === 'video' && 'bgvideo',
    s.bg === 'photo' && 'bgphoto',
    s.noBezel === 'on' && 'nobezel',
    aligning && s.bg === 'photo' && 'aligning',
    menuOpen && 'menu-open',
    clean && 'clean',
    dragging && 'dragging',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes} style={{ background: pageColor(s) }}>
      <ErrorBoundary silent>
        <Background />
      </ErrorBoundary>
      <ErrorBoundary name="The screen">
        <Screen />
      </ErrorBoundary>
      <ErrorBoundary silent>
        <Corner onOpenMenu={() => setMenuOpen(true)} />
      </ErrorBoundary>
      <ErrorBoundary name="The menu">
        <Menu onClose={() => setMenuOpen(false)} aligning={aligning} setAligning={setAligning} />
      </ErrorBoundary>
      <div className="drop">Drop videos or photos here</div>
    </div>
  );
}
