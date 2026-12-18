// Visualizer: Chord or Bliss, and in Bliss what happens when you let go.
import { useSettings, set } from '../../store/settings.js';
import { setMode, setRelease } from '../../engine/actions.js';
import { Section, Row, Seg, RangeRow } from './controls.jsx';

export default function VisualizerSection() {
  const s = useSettings();
  const bliss = s.mode === 'bliss';
  return (
    <Section title="Visualizer">
      <Seg
        big
        options={[
          ['chord', 'Chord'],
          ['bliss', 'Bliss'],
        ]}
        value={s.mode}
        onChange={setMode}
      />
      <p className="note">
        Chord shows the chord name, dark as soon as you let go. Bliss plays your clips, a new one at each chord.
      </p>
      {bliss && (
        <>
          <Row>
            <span>When released</span>
            <Seg
              options={[
                ['keep', 'Keep'],
                ['hold', 'Hold'],
                ['off', 'Off'],
              ]}
              value={s.release}
              onChange={setRelease}
            />
          </Row>
          {s.release === 'hold' && (
            <RangeRow
              label="Hold time"
              shown={s.holdSec + ' s'}
              value={s.holdSec}
              min={0.5}
              max={10}
              step={0.5}
              onChange={v => set('holdSec', v)}
            />
          )}
          <p className="note">
            Keep: the clip stays until the next chord. Hold: it stays for the hold time, playing again keeps it going.
            Off: dark as soon as you let go.
          </p>
        </>
      )}
    </Section>
  );
}
