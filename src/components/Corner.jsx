// Top right of the page: the MIDI light, the mode, and the button that opens the settings.
import { useSettings } from '../store/settings.js';
import { midiStore } from '../store/live.js';

export default function Corner({ onOpenMenu }) {
  const s = useSettings();
  const midi = midiStore.use();
  return (
    <div className="corner">
      <span className={'dot' + (midi.connected ? ' on' : '')} title="MIDI" />
      <span>{s.mode === 'bliss' ? 'Bliss' : 'Chord'}</span>
      <button className="round" aria-label="Settings" onClick={onOpenMenu}>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="5" cy="4" r="1.6" fill="#000" stroke="currentColor" />
          <circle cx="11" cy="8" r="1.6" fill="#000" stroke="currentColor" />
          <circle cx="7" cy="12" r="1.6" fill="#000" stroke="currentColor" />
        </svg>
      </button>
    </div>
  );
}
