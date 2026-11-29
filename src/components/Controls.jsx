import { PALETTES } from '../lib/palettes.js';

function Slider({ label, value, min, max, step = 1, display, onChange }) {
  return (
    <label className="control-row">
      <span className="control-label">
        <span>{label}</span>
        <span className="control-value">{display ?? value}</span>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  );
}

export default function Controls({ options, onChange, count, onReset, open, onClose }) {
  function update(key, value) {
    onChange({ ...options, [key]: value });
  }

  return (
    <>
      {open && <button className="sheet-backdrop" aria-label="Close controls" onClick={onClose} />}
      <aside className={`controls-panel ${open ? 'is-open' : ''}`} aria-label="Portrait controls">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">Make it yours</span>
            <h2>Portrait settings</h2>
          </div>
          <button className="icon-button mobile-close" onClick={onClose} aria-label="Close controls">×</button>
        </div>
        <div className="panel-content">
          <Slider label="Pixel size" value={options.pixelSize} min={0.65} max={2.8} step={0.05} display={`${options.pixelSize.toFixed(2)}×`} onChange={(value) => update('pixelSize', value)} />
          <Slider label="Density" value={options.density} min={4000} max={120000} step={1000} display={`${Math.round(options.density / 1000)}k`} onChange={(value) => update('density', value)} />
          <Slider label="Interaction strength" value={options.strength} min={10} max={150} display={`${options.strength}`} onChange={(value) => update('strength', value)} />
          <Slider label="Interaction radius" value={options.radius} min={50} max={320} display={`${options.radius}px`} onChange={(value) => update('radius', value)} />
          <Slider label="Floating motion" value={options.floating} min={0} max={12} step={0.1} display={`${options.floating.toFixed(1)}`} onChange={(value) => update('floating', value)} />
          <label className="select-row">
            <span className="control-label"><span>Palette</span><span className="control-value">Color treatment</span></span>
            <select value={options.palette} onChange={(event) => update('palette', event.target.value)}>
              {PALETTES.map((palette) => <option key={palette.value} value={palette.value}>{palette.label}</option>)}
            </select>
          </label>
          <label className="toggle-row">
            <span><span className="toggle-title">Idle ghost cursor</span><span className="toggle-subtitle">A quiet demo when you step away</span></span>
            <input type="checkbox" checked={options.ghost} onChange={(event) => update('ghost', event.target.checked)} />
          </label>
        </div>
        <div className="panel-footer">
          <span><i className="live-dot" /> {count.toLocaleString()} pixels</span>
          <button className="reset-button" onClick={onReset}>Reset settings</button>
        </div>
      </aside>
    </>
  );
}
