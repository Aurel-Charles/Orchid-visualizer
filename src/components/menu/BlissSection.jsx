// Bliss clips: add videos and photos, the webcam, the list (clips + motifs), order and contrast.
import { useSettings, set } from '../../store/settings.js';
import { clipStore } from '../../store/live.js';
import { camOn, removeAllClips, restoreDefaultClips } from '../../engine/clips.js';
import { addClips, toggleCam } from '../../engine/actions.js';
import { hideScreen } from '../../engine/notes.js';
import { Section, Row, Seg, Switch, RangeRow, FileButton, fmt1 } from './controls.jsx';
import ClipList from './ClipList.jsx';

export default function BlissSection() {
  const s = useSettings();
  clipStore.use();
  return (
    <Section title="Bliss clips" fold="bliss">
      <FileButton
        className="pill solid tall"
        label="+ Add videos / photos"
        accept="video/*,image/*"
        multiple
        onFiles={addClips}
      />
      <Row>
        <span>Webcam</span>
        <Switch label="Webcam" on={camOn()} onClick={toggleCam} />
      </Row>
      <Row>
        <label>Mirror webcam</label>
        <input type="checkbox" checked={s.mirror} onChange={e => set('mirror', e.target.checked)} />
      </Row>
      <ClipList />
      <p className="note" style={{ marginTop: -4 }}>
        Everything ticked takes turns, your clips, texts and the built-in motifs: a new one at each chord.
      </p>
      <Row>
        <span>Order</span>
        <Seg
          options={[
            ['seq', 'In order'],
            ['shuffle', 'Shuffle'],
          ]}
          value={s.order}
          onChange={v => set('order', v)}
        />
      </Row>
      <RangeRow
        label="Contrast"
        shown={fmt1(s.thr)}
        value={s.thr}
        min={-30}
        max={30}
        step={0.1}
        onChange={v => set('thr', Math.round(v * 10) / 10)}
      />
      <Row>
        <span className="note">
          You can also drop files on the page. Your clips are not kept after a reload (the default ones are).
        </span>
        <button
          className="pill"
          onClick={() => {
            hideScreen();
            removeAllClips();
          }}
        >
          Remove all
        </button>
      </Row>
      {(s.defaultRemoved || []).length > 0 && location.protocol !== 'file:' && (
        <Row>
          <span className="note">Default clips removed: {s.defaultRemoved.join(', ')}</span>
          <button className="pill" onClick={restoreDefaultClips}>
            Restore
          </button>
        </Row>
      )}
    </Section>
  );
}
