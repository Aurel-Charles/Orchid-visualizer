// The settings panel (opens from the right).
import { useSettings } from '../../store/settings.js';
import { midiStore } from '../../store/live.js';
import VisualizerSection from './VisualizerSection.jsx';
import BlissSection from './BlissSection.jsx';
import TextSection from './TextSection.jsx';
import LookSection from './LookSection.jsx';
import BackgroundSection from './BackgroundSection.jsx';
import CctvSection from './CctvSection.jsx';
import KeyboardSection from './KeyboardSection.jsx';
import MidiSection from './MidiSection.jsx';
import AboutSection from './AboutSection.jsx';
import MenuFooter from './MenuFooter.jsx';
import './menu.css';

export default function Menu({ onClose, aligning, setAligning }) {
  const s = useSettings();
  const midi = midiStore.use();
  return (
    <aside className="menu">
      <header className="mhead">
        <div className="row">
          <h1>Settings</h1>
          <button className="round" aria-label="Close settings" style={{ width: 32, height: 32 }} onClick={onClose}>
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
              <path d="M1 1l10 10M11 1L1 11" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </button>
        </div>
        <div className="status">
          <span className={'dot' + (midi.connected ? ' on' : '')} />
          <span>{midi.short}</span>
          <b>{s.mode === 'bliss' ? 'Bliss' : 'Chord'} mode</b>
        </div>
      </header>
      <VisualizerSection />
      <BlissSection />
      <TextSection />
      <LookSection />
      <BackgroundSection aligning={aligning} setAligning={setAligning} />
      <CctvSection />
      <KeyboardSection />
      <MidiSection />
      <AboutSection />
      <MenuFooter />
    </aside>
  );
}
