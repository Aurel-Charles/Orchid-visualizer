// Computer keyboard: play like on Orchid V. Number keys 1–8 are Orchid's buttons, letters are the notes.
import { useSettings, set } from '../../store/settings.js';
import { kbdStore } from '../../store/live.js';
import { KEY_HELP, PADS, kbdAllUp } from '../../engine/keyboard.js';
import { Section, Row, Seg, Switch } from './controls.jsx';

export default function KeyboardSection() {
  const s = useSettings();
  const k = kbdStore.use();
  const on = s.kbd === 'on';
  return (
    <Section title="Computer keyboard" fold="kbd">
      <Row>
        <span>Play notes</span>
        <Switch
          label="Computer keyboard"
          on={on}
          onClick={() => {
            if (on) kbdAllUp();
            set('kbd', on ? 'off' : 'on');
          }}
        />
      </Row>
      {on && (
        <>
          <Row>
            <span>Layout</span>
            <Seg
              options={[
                ['qwerty', 'QWERTY'],
                ['azerty', 'AZERTY'],
              ]}
              value={s.kbdLayout || 'qwerty'}
              onChange={v => {
                kbdAllUp();
                set('kbdLayout', v);
              }}
            />
          </Row>
          <div className="pads" aria-label="Orchid buttons held">
            {PADS.map((p, i) => (
              <span key={p} className={k.pads.has(p) ? 'on' : ''}>
                <small>{i + 1}</small>
                {p}
              </span>
            ))}
          </div>
          <Row>
            <span>Octave</span>
            <b className="val">C{k.octave}</b>
          </Row>
          <Row>
            <span>Velocity</span>
            <b className="val">{k.velocity}</b>
          </Row>
          <p className="note">
            Hold 1–4 (Dim Min Maj Sus) and 5–8 (6 m7 M7 9), then play a note: you get Orchid's chord. Without them, one
            note.
          </p>
          <p className="note">{KEY_HELP[s.kbdLayout || 'qwerty']}. Same keys as Orchid V and Ableton. Middle C = C3.</p>
        </>
      )}
    </Section>
  );
}
