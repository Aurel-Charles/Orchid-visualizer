// MIDI: which input is listened to, its status, and the log of what comes in.
import { useEffect, useRef } from 'react';
import { midiStore, logStore } from '../../store/live.js';
import { listen } from '../../engine/midi.js';
import { clearLog } from '../../engine/log.js';
import { Section, Row } from './controls.jsx';

export default function MidiSection() {
  const midi = midiStore.use();
  const log = logStore.use();
  const box = useRef(null);
  useEffect(() => {
    if (box.current) box.current.scrollTop = 1e9;
  }); // always show the latest line
  return (
    <Section title="MIDI" fold="midi">
      <Row>
        <label>Input</label>
        <select value={midi.portId} onChange={e => listen(e.target.value)}>
          {midi.ports.length ? (
            midi.ports.map(p => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))
          ) : (
            <option value="">No MIDI input</option>
          )}
        </select>
      </Row>
      <p className="note">{midi.status}</p>
      <Row>
        <span>MIDI log</span>
        <button className="pill" style={{ height: 26, fontSize: 10 }} onClick={clearLog}>
          Clear
        </button>
      </Row>
      <pre className="log" ref={box}>
        {log.lines.join('\n')}
      </pre>
    </Section>
  );
}
