// Background: a colour, a video (webcam or yours), or your photo of Orchid lined up with the screen.
import { useSettings, set } from '../../store/settings.js';
import { bgStore } from '../../store/live.js';
import { log } from '../../engine/log.js';
import { showPhoto, BG_COLORS } from '../background/Background.jsx';
import { savePhoto } from '../background/photoDb.js';
import { Section, Row, Seg, Switch, Swatches, RangeRow, ColorRow, FileButton } from './controls.jsx';

export default function BackgroundSection({ aligning, setAligning }) {
  const s = useSettings();
  const bg = bgStore.use();
  const choices = [
    ['black', 'BLACK', BG_COLORS.black],
    ['n20', 'N20', BG_COLORS.n20],
    ['ti', 'TI BLUE', BG_COLORS.ti],
    ['custom', 'CUSTOM', s.bgColor],
    ['video', 'VIDEO', 'linear-gradient(135deg,#444,#111)'],
    ['photo', 'PHOTO', bg.photoUrl ? `center / cover url(${bg.photoUrl})` : '#e8dcc3'],
  ];
  const choose = v => {
    set('bg', v);
    if (v !== 'photo') setAligning(false);
  };
  const onPhoto = files => {
    const f = files[0];
    showPhoto(f, f.name);
    savePhoto(f).catch(e => log('! photo not saved: ' + e.message));
    if (s.bg !== 'photo') set('bg', 'photo');
  };
  const onVideo = files => {
    const f = files[0];
    if (bg.fileUrl) URL.revokeObjectURL(bg.fileUrl);
    Object.assign(bg, { fileUrl: URL.createObjectURL(f), fileName: f.name });
    bgStore.bump();
  };
  return (
    <Section title="Background" fold="bg">
      <Swatches options={choices} value={s.bg} onChange={choose} />

      {s.bg === 'photo' && (
        <>
          <Row>
            <span className="note" style={bg.photoError ? { color: '#ff6b5a' } : undefined}>
              {bg.photoError ? "Chrome can't open this photo. Export it as JPEG." : bg.photoName}
            </span>
            <FileButton label="Choose photo" accept="image/*" onFiles={onPhoto} />
          </Row>
          <Row>
            <span>See through to align</span>
            <Switch label="See through to align" on={aligning} onClick={() => setAligning(!aligning)} />
          </Row>
          <RangeRow
            label="Zoom"
            shown={(s.photoZoom / 100).toFixed(2) + '×'}
            value={s.photoZoom}
            min={100}
            max={1200}
            onChange={v => set('photoZoom', v)}
          />
          <RangeRow label="Left / right" value={s.photoX} min={-400} max={400} onChange={v => set('photoX', v)} />
          <RangeRow label="Up / down" value={s.photoY} min={-400} max={400} onChange={v => set('photoY', v)} />
          <Row>
            <span>Hide screen frame</span>
            <Switch
              label="Hide screen frame"
              on={s.noBezel === 'on'}
              onClick={() => set('noBezel', s.noBezel === 'on' ? 'off' : 'on')}
            />
          </Row>
          <p className="note">
            Line the pixel screen up with Orchid's screen in your photo: turn on See through, then move Zoom and
            position. It stays lined up at any window size.
          </p>
        </>
      )}

      {s.bg === 'video' && (
        <>
          <Row>
            <span>Source</span>
            <Seg
              options={[
                ['webcam', 'Webcam'],
                ['file', 'My video'],
              ]}
              value={s.bgSrc}
              onChange={v => set('bgSrc', v)}
            />
          </Row>
          {s.bgSrc === 'file' && (
            <Row>
              <span className="note">{bg.fileName}</span>
              <FileButton label="Choose video" accept="video/*" onFiles={onVideo} />
            </Row>
          )}
          <RangeRow label="Dim" value={s.bgDim} min={0} max={100} onChange={v => set('bgDim', v)} />
          <RangeRow label="Blur" value={s.bgBlur} min={0} max={30} onChange={v => set('bgBlur', v)} />
        </>
      )}

      <Row>
        <span>Vignette</span>
        <Switch label="Vignette" on={s.bgVig === 'on'} onClick={() => set('bgVig', s.bgVig === 'on' ? 'off' : 'on')} />
      </Row>
      {s.bgVig === 'on' && (
        <RangeRow label="Intensity" value={s.bgVigAmt} min={0} max={100} onChange={v => set('bgVigAmt', v)} />
      )}
      {s.bg === 'custom' && <ColorRow label="Custom color" value={s.bgColor} onChange={v => set('bgColor', v)} />}
    </Section>
  );
}
