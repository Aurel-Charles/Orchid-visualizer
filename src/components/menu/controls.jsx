// The menu's building blocks, used by every section.
import { useSettings, setFold } from '../../store/settings.js';

const Chevron = ({ size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 12 12" aria-hidden="true">
    <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.5" fill="none" />
  </svg>
);

// A block of the menu with its title. With `fold`, a click on the title folds it (remembered in settings.folds).
export function Section({ title, fold, children }) {
  const s = useSettings();
  if (!fold)
    return (
      <section className="sec">
        <div className="sech" style={{ cursor: 'default' }}>
          <span>{title}</span>
        </div>
        <div className="body">{children}</div>
      </section>
    );
  const open = s.folds[fold] !== false;
  const toggle = () => setFold(fold, !open);
  return (
    <section className={'sec fold' + (open ? '' : ' closed')}>
      <button className="sech" aria-expanded={open} onClick={toggle}>
        <span>{title}</span>
        <Chevron />
      </button>
      <div className="body">{children}</div>
    </section>
  );
}
export { Chevron };

// A line: label on the left, control on the right
export const Row = ({ children, style, className = '' }) => (
  <div className={'row ' + className} style={style}>
    {children}
  </div>
);

// Pills to choose one value. options: [[value, label], …]
export function Seg({ options, value, onChange, big }) {
  return (
    <div className={'seg' + (big ? ' big' : '')}>
      {options.map(([v, label]) => (
        <button key={v} className={v === value ? 'on' : ''} onClick={() => onChange(v)}>
          {label}
        </button>
      ))}
    </div>
  );
}

// On / off switch
export const Switch = ({ on, onClick, label }) => (
  <button className={'switch' + (on ? ' on' : '')} aria-label={label} aria-pressed={on} onClick={onClick} />
);

// Big square buttons with a colour swatch (Look, Background). options: [[value, label, swatch CSS background], …]
export function Swatches({ options, value, onChange }) {
  return (
    <div className="themes">
      {options.map(([v, label, swatch]) => (
        <button key={v} className={v === value ? 'on' : ''} onClick={() => onChange(v)}>
          <i style={{ background: swatch }} />
          {label}
        </button>
      ))}
    </div>
  );
}

// A slider, with fine control:
//  - Shift (or Alt) + drag: 10× finer
//  - arrow keys: small steps; Shift + arrow keys: 10× bigger steps
export function Range({ value, min, max, step = 1, onChange, label }) {
  const clamp = v => Math.min(max, Math.max(min, v));
  const onPointerDown = e => {
    if (!(e.shiftKey || e.altKey)) return;
    e.preventDefault();
    const r = e.currentTarget,
      w = r.getBoundingClientRect().width,
      x0 = e.clientX,
      v0 = +value;
    r.setPointerCapture(e.pointerId);
    const move = ev => onChange(clamp(v0 + ((ev.clientX - x0) / w) * (max - min) * 0.1));
    const up = () => {
      r.removeEventListener('pointermove', move);
      r.removeEventListener('pointerup', up);
    };
    r.addEventListener('pointermove', move);
    r.addEventListener('pointerup', up);
  };
  const onKeyDown = e => {
    if (!e.shiftKey || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
    e.preventDefault();
    e.stopPropagation();
    const dir = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 1;
    onChange(clamp(+value + dir * step * 10));
  };
  return (
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      aria-label={label}
      onChange={e => onChange(+e.target.value)}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
    />
  );
}

// "Label value ……… [slider]"
export function RangeRow({ label, shown, ...range }) {
  return (
    <Row>
      <label>
        {label}
        <span className="val">{shown ?? range.value}</span>
      </label>
      <Range label={label} {...range} />
    </Row>
  );
}

// "Label #HEX ……… [colour]"
export function ColorRow({ label, value, onChange }) {
  return (
    <Row>
      <label>
        {label}
        <span className="val">{value.toUpperCase()}</span>
      </label>
      <input type="color" value={value} onChange={e => onChange(e.target.value)} />
    </Row>
  );
}

// A pill that opens the file picker
export function FileButton({ label, accept, multiple, onFiles, className = 'pill', style }) {
  return (
    <label className={className} style={{ cursor: 'pointer', ...style }}>
      {label}
      <input
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={e => {
          if (e.target.files.length) onFiles(e.target.files);
          e.target.value = '';
        }}
      />
    </label>
  );
}

export const fmt1 = v => (Number.isInteger(+v) ? String(+v) : (+v).toFixed(1));
