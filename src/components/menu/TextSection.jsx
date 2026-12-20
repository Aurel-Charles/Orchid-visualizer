// Bliss texts: your own texts, saved with their settings. The ticked ones take turns with the clips and motifs,
// shown fixed, scrolling, word by word or letter by letter, in time with the Orchid (its clock or its tempo knob) or a BPM of your own.
import { useEffect, useState } from 'react';
import { useSettings, set } from '../../store/settings.js';
import { clipStore } from '../../store/live.js';
import { S } from '../../engine/state.js';
import { tempo } from '../../engine/tempo.js';
import { MAX_TEXT, TEXT_DEFAULTS, editPatch } from '../../engine/text/model.js';
import { saveNewText, editText, tickText, deleteText } from '../../engine/actions.js';
import { Section, Row, Seg, RangeRow, fmt1 } from './controls.jsx';

const DISPLAYS = [
  ['auto', 'Auto'],
  ['fixed', 'Fixed'],
  ['scroll', 'Scroll'],
  ['words', 'Word by word'],
  ['letters', 'Letter by letter'],
];
const SPEEDS = [
  [0.25, '¼'],
  [0.5, '½'],
  [1, '1'],
  [2, '2'],
  [4, '4'],
];
const TIMINGS = [
  ['beat', 'On the beat'],
  ['chord', 'From the chord'],
];
const DIRECTIONS = [
  [false, 'Normal'],
  [true, 'Reverse'],
];
const FONTS = [
  ['stretched', 'Stretched'],
  ['pixel', 'Pixel'],
];

const labelOf = (list, v) => list.find(([x]) => x === v)?.[1];
const moves = display => ['scroll', 'words', 'letters'].includes(display); // these follow the tempo

// "Word by word · 1 beat · Pixel"
function summary(t) {
  const parts = [labelOf(DISPLAYS, t.display)];
  if (moves(t.display)) parts.push(`${labelOf(SPEEDS, t.speed)} beat${t.speed > 1 ? 's' : ''}`);
  if (moves(t.display) && t.reverse) parts.push('Reverse');
  if (t.font === 'pixel') parts.push('Pixel');
  return parts.join(' · ');
}

// The tempo as the menu shows it, read once a second (not at every frame)
function useTempo() {
  const read = () => ({ bpm: tempo.bpm, from: tempo.from });
  const [now, setNow] = useState(read);
  useEffect(() => {
    const id = setInterval(() => setNow(read()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

// Writing a new text, or changing one (start.id set)
function Editor({ start, onDone }) {
  const [draft, setDraft] = useState(start);
  const change = patch => setDraft(d => ({ ...d, ...patch }));
  const empty = !draft.text.trim();
  const save = () => {
    if (empty) return;
    const ok = draft.id ? editText(draft.id, editPatch(draft)) : saveNewText(draft.text, draft);
    if (ok) onDone();
  };
  return (
    <div className="texted">
      <input
        type="text"
        className="textin"
        aria-label="Text"
        placeholder="Your text"
        maxLength={MAX_TEXT}
        autoFocus
        value={draft.text}
        onChange={e => change({ text: e.target.value })}
        onKeyDown={e => {
          if (e.key === 'Enter') save();
          else if (e.key === 'Escape') onDone();
        }}
      />
      <div className="opt">
        Display
        <Seg options={DISPLAYS} value={draft.display} onChange={v => change({ display: v })} />
      </div>
      {moves(draft.display) && (
        <>
          <div className="opt">
            Speed (beats per step)
            <Seg options={SPEEDS} value={draft.speed} onChange={v => change({ speed: v })} />
          </div>
          <div className="opt">
            Timing
            <Seg options={TIMINGS} value={draft.timing} onChange={v => change({ timing: v })} />
          </div>
          <div className="opt">
            Direction
            <Seg options={DIRECTIONS} value={draft.reverse} onChange={v => change({ reverse: v })} />
          </div>
        </>
      )}
      <div className="opt">
        Font
        <Seg options={FONTS} value={draft.font} onChange={v => change({ font: v })} />
      </div>
      <div className="acts">
        <button className="pill" onClick={onDone}>
          Cancel
        </button>
        <button className="pill solid" disabled={empty} onClick={save}>
          Save
        </button>
      </div>
    </div>
  );
}

export default function TextSection() {
  const s = useSettings();
  clipStore.use();
  const t = useTempo();
  const [editing, setEditing] = useState(null); // null, or the text being written / changed
  const status =
    s.textTempo === 'manual'
      ? `Manual: ${s.textBpm} BPM`
      : t.from === 'clock'
        ? `Orchid clock: ${fmt1(t.bpm)} BPM`
        : t.from === 'orchid'
          ? `Orchid tempo: ${fmt1(t.bpm)} BPM`
          : `Nothing from the Orchid yet: using ${s.textBpm} BPM`;
  return (
    <Section title="Bliss texts" fold="texts">
      <div className="clips">
        <div className="head">
          <span>Texts</span>
          <b>
            {s.texts.filter(x => x.on).length} / {s.texts.length} on
          </b>
        </div>
        {s.texts.length === 0 && !editing && <div className="empty">No texts yet: write one below.</div>}
        {s.texts.map((x, i) => (
          <div key={x.id} className={'cliprow' + (x.on ? '' : ' off') + (i === S.textIndex ? ' playing' : '')}>
            <input
              type="checkbox"
              checked={x.on}
              aria-label={'Play ' + x.text}
              onChange={e => tickText(x.id, e.target.checked)}
            />
            <span className="txt">
              <span className="nm" title={x.text}>
                {x.text}
              </span>
              <span className="sum" title={summary(x)}>
                {summary(x)}
              </span>
            </span>
            {i === S.textIndex && <span className="now">NOW</span>}
            <button className="edit" aria-label={'Edit ' + x.text} onClick={() => setEditing({ ...x })}>
              ✎
            </button>
            <button className="del" aria-label={'Remove ' + x.text} onClick={() => deleteText(x.id)}>
              ×
            </button>
          </div>
        ))}
        {editing && <Editor key={editing.id ?? 'new'} start={editing} onDone={() => setEditing(null)} />}
      </div>
      {!editing && (
        <button className="pill solid tall" onClick={() => setEditing({ text: '', ...TEXT_DEFAULTS })}>
          + New text
        </button>
      )}
      <Row>
        <span>Tempo</span>
        <Seg
          options={[
            ['orchid', 'Orchid'],
            ['manual', 'Manual'],
          ]}
          value={s.textTempo}
          onChange={v => set('textTempo', v)}
        />
      </Row>
      <RangeRow
        label="BPM"
        value={s.textBpm}
        min={40}
        max={240}
        step={1}
        onChange={v => set('textBpm', Math.round(v))}
      />
      <p className="note">{status}</p>
    </Section>
  );
}
