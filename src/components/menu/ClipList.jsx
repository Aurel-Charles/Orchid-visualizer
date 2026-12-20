// The list of what plays in Bliss: your clips, then the built-in motifs (a sub-section that folds).
// Tick to include in the rotation; NOW marks what is playing.
import { useSettings, setFold } from '../../store/settings.js';
import { clipStore } from '../../store/live.js';
import { S } from '../../engine/state.js';
import { tickClip, removeClip } from '../../engine/clips.js';
import { MOTIFS, motifOn } from '../../engine/motifs/index.js';
import { tickMotif, tickAllMotifs } from '../../engine/actions.js';
import { Chevron } from './controls.jsx';

export default function ClipList() {
  const s = useSettings();
  clipStore.use();
  // with your texts (their own section, below), which take turns too
  const ticked = S.clips.filter(c => c.on).length + s.texts.filter(t => t.on).length + MOTIFS.filter(motifOn).length;
  const motifsOpen = s.folds.motifs !== false;
  return (
    <div className="clips">
      <div className="head">
        <span>Clips</span>
        <b>
          {ticked} / {S.clips.length + s.texts.length + MOTIFS.length} on
        </b>
      </div>

      {S.clips.length === 0 && <div className="empty">No clips yet: add videos, photos or the webcam.</div>}
      {S.clips.map((c, i) => (
        <div key={c.id} className={'cliprow' + (c.on ? '' : ' off') + (i === S.clipIndex ? ' playing' : '')}>
          <input
            type="checkbox"
            checked={c.on}
            aria-label={'Play ' + c.name}
            onChange={e => tickClip(i, e.target.checked)}
          />
          <span className="nm" title={c.name}>
            {c.kind === 'cam' ? '● ' : ''}
            {c.name}
            {c.builtin && <small className="tag">default</small>}
          </span>
          {i === S.clipIndex && <span className="now">NOW</span>}
          <button className="del" aria-label={'Remove ' + c.name} onClick={() => removeClip(i)}>
            ×
          </button>
        </div>
      ))}

      <div className="subh">
        <button className="subfold" aria-expanded={motifsOpen} onClick={() => setFold('motifs', !motifsOpen)}>
          Motifs
          <Chevron size={10} />
        </button>
        <b>
          {MOTIFS.filter(motifOn).length} / {MOTIFS.length}
        </b>
        <span className="allnone">
          <button onClick={() => tickAllMotifs(true)}>All</button>
          <button onClick={() => tickAllMotifs(false)}>None</button>
        </span>
      </div>
      {motifsOpen && (
        <div className="mgrid">
          {MOTIFS.map((m, i) => (
            <label key={m} className={'cliprow' + (motifOn(m) ? '' : ' off') + (i === S.genMode ? ' playing' : '')}>
              <input type="checkbox" checked={motifOn(m)} onChange={e => tickMotif(m, e.target.checked)} />
              <span className="nm">{m}</span>
              {i === S.genMode && <span className="now">NOW</span>}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
