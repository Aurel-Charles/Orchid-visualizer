// The fake 80s TV and computer monitor (original designs, no brand). Only shown in their mode
// (CSS: .app.tv .tvframe, .app.pc .pcframe). The TV's channel display shows the number of the clip or
// motif playing in Bliss (its place in the list), or AV.
import { useSettings } from '../store/settings.js';
import { clipStore } from '../store/live.js';
import { playPos } from '../engine/clips.js';
import './frames.css';

export function TvFrame() {
  const s = useSettings();
  clipStore.use();
  const pos = playPos();
  const ch = s.mode === 'bliss' && pos >= 0 ? String(pos + 1).padStart(2, '0') : 'AV';
  return (
    <div className="frame tvframe" aria-hidden="true">
      <div className="tvface" />
      <div className="tvpanel">
        <div className="tvch">
          <span>CH</span>
          <b>{ch}</b>
        </div>
        <div className="grille" />
        <div className="knob">
          <i />
        </div>
        <div className="knob small">
          <i />
        </div>
        <div className="tvbtns">
          <i />
          <i />
          <i />
          <i />
        </div>
        <div className="power">
          <span className="led" />
          <span>POWER</span>
        </div>
      </div>
    </div>
  );
}

export function PcFrame() {
  return (
    <div className="frame pcframe" aria-hidden="true">
      <div className="pcchin">
        <span className="pclabel">MONITOR&nbsp;12</span>
        <span className="pcvents" />
        <span className="pcwheels">
          <i />
          <i />
        </span>
        <span className="pcpower">
          <span className="pcled" />
          <span className="pcswitch" />
        </span>
      </div>
    </div>
  );
}
