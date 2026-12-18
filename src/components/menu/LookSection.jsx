// Look: the pixels' colours, the screen's frame, the pixel size, the noise.
import { useSettings, set } from '../../store/settings.js';
import { setShape, setResolution } from '../../engine/actions.js';
import { customColors } from '../../engine/screen/theme.js';
import { Section, Row, Seg, Swatches, RangeRow, ColorRow, fmt1 } from './controls.jsx';

export default function LookSection() {
  const s = useSettings();
  const c = s.pixColor || '#9ec2ff';
  const themes = [
    ['Mono', 'ORC-1', 'linear-gradient(135deg,#e8e7e4 50%,#161616 50%)'],
    ['N20', 'N20', 'linear-gradient(135deg,#e8e0f7 50%,#241040 50%)'],
    ['Custom', 'COLOR', `linear-gradient(135deg, ${c} 50%, rgb(${customColors(c).off.join(',')}) 50%)`],
    ['Original', 'ORIGINAL', 'conic-gradient(#e8432e,#f7c21a,#37fa16,#2a6cff,#b04cff,#e8432e)'],
  ];
  return (
    <Section title="Look" fold="look">
      <Swatches options={themes} value={s.theme} onChange={v => set('theme', v)} />
      {s.theme === 'Original' && (
        <p className="note">
          Original keeps the colours of your clips, webcam and motifs, made of big pixels. The chord name stays white on
          black.
        </p>
      )}
      {s.theme === 'Custom' && <ColorRow label="Pixel color" value={c} onChange={v => set('pixColor', v)} />}
      <Row>
        <span>Screen</span>
        <Seg
          options={[
            ['square', 'Square'],
            ['tv', 'TV'],
            ['computer', 'Computer'],
          ]}
          value={s.shape}
          onChange={setShape}
        />
      </Row>
      <Row>
        <span>Pixels</span>
        <Seg
          options={[
            ['Off', 'Off'],
            ['Fine', 'Fine'],
            ['Medium', 'Medium'],
            ['Coarse', 'Coarse'],
          ]}
          value={s.res}
          onChange={setResolution}
        />
      </Row>
      <RangeRow
        label="Noise"
        shown={fmt1(s.noise)}
        value={s.noise}
        min={0}
        max={100}
        step={0.1}
        onChange={v => set('noise', Math.round(v * 10) / 10)}
      />
    </Section>
  );
}
