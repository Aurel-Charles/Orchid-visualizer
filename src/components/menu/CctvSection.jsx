// CCTV effect: the analog tube's sliders, each with a tick box to switch it off without losing its value.
// Double-click a number to type an exact slider position (0–100, decimals allowed).
import { useState } from 'react';
import { settings, useSettings, set } from '../../store/settings.js';
import { CCTV_ROWS, CCTV_DEFAULT, fmtCctv } from '../../store/cctv.js';
import { Section, Row, Switch, Range } from './controls.jsx';

// keep the value within the slider, one decimal
function setCctv(k, v, min, max) {
  set('cctv', { ...settings.cctv, [k]: Math.round(Math.min(max, Math.max(min, v)) * 10) / 10 });
}

// tick box: an effect switched off keeps its value
function muteCctv(k, muted) {
  const m = { ...settings.cctvMute };
  if (muted) m[k] = true;
  else delete m[k];
  set('cctvMute', m);
}

function CctvRow({ k, label, min, max, tip }) {
  const s = useSettings();
  const [typing, setTyping] = useState(null); // the text being typed, or null
  const muted = !!s.cctvMute[k];
  const done = ok => {
    if (ok && typing !== '' && typing !== null) setCctv(k, +typing, min, max);
    setTyping(null);
  };
  return (
    <div className={'crow' + (muted ? ' off' : '')} title={tip}>
      <input
        type="checkbox"
        checked={!muted}
        aria-label={label + ' on'}
        onChange={e => muteCctv(k, !e.target.checked)}
      />
      <span className="lb">{label}</span>
      <span className="val" title="Double-click to type a value" onDoubleClick={() => setTyping(String(s.cctv[k]))}>
        {typing === null ? (
          fmtCctv(k, s.cctv[k])
        ) : (
          <input
            type="number"
            step="0.1"
            autoFocus
            value={typing}
            onFocus={e => e.target.select()}
            onChange={e => setTyping(e.target.value)}
            onBlur={() => done(true)}
            onKeyDown={e => {
              e.stopPropagation();
              if (e.key === 'Enter') done(true);
              if (e.key === 'Escape') done(false);
            }}
          />
        )}
      </span>
      <Range label={label} value={s.cctv[k]} min={min} max={max} step={0.1} onChange={v => setCctv(k, v, min, max)} />
    </div>
  );
}

export default function CctvSection() {
  const s = useSettings();
  return (
    <Section title="CCTV effect" fold="cctv">
      <Row>
        <span>Effect</span>
        <Switch
          label="CCTV effect"
          on={s.cctvOn === 'on'}
          onClick={() => set('cctvOn', s.cctvOn === 'on' ? 'off' : 'on')}
        />
      </Row>
      <div
        className={s.cctvOn === 'on' ? '' : 'alloff'}
        id="cctvRows"
        style={{ display: 'flex', flexDirection: 'column', gap: 4 }}
      >
        {CCTV_ROWS.map(([k, label, min, max, tip]) =>
          label === null ? (
            <div key={k} className="groupt">
              {k}
            </div>
          ) : (
            <CctvRow key={k} k={k} label={label} min={min} max={max} tip={tip} />
          ),
        )}
      </div>
      <Row style={{ marginTop: 6 }}>
        {/* All off: untick all, values kept. Default reset: Aurel's tuning, all ticked */}
        <button
          className="pill"
          onClick={() => set('cctvMute', Object.fromEntries(Object.keys(settings.cctv).map(k => [k, true])))}
        >
          All off
        </button>
        <button
          className="pill"
          onClick={() => {
            set('cctv', { ...CCTV_DEFAULT });
            set('cctvMute', {});
          }}
        >
          Default reset
        </button>
      </Row>
    </Section>
  );
}
