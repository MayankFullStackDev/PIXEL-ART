import { useCallback, useEffect, useRef, useState } from 'react';
import ParticleCanvas from './components/ParticleCanvas.jsx';
import Controls from './components/Controls.jsx';
import { createPlaceholderImage, loadImage, loadImageFile } from './lib/imageLoader.js';

const PORTRAIT_URL = import.meta.env.BASE_URL + 'portrait.jpg';

const createDefaultOptions = () => ({
  pixelSize: 1,
  density: window.innerWidth < 700 ? 14000 : 24000,
  strength: 72,
  radius: 155,
  floating: 2.2,
  palette: 'original',
  ghost: true,
});

export default function App() {
  const [image, setImage] = useState(null);
  const [options, setOptions] = useState(createDefaultOptions);
  const [count, setCount] = useState(0);
  const [interacted, setInteracted] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(window.innerWidth >= 760);
  const [notice, setNotice] = useState('Demo image — upload a portrait to make it yours.');
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    let active = true;
    loadImage(PORTRAIT_URL)
      .then((loadedImage) => {
        if (active) setImage(loadedImage);
      })
      .catch(async () => {
        try {
          const placeholder = await createPlaceholderImage();
          if (active) {
            setImage(placeholder);
            setNotice('portrait.jpg was not found, so a generated demo image is shown. Upload a portrait to begin.');
          }
        } catch {
          if (active) setError('Could not create the demo portrait. Try uploading an image instead.');
        }
      });
    return () => { active = false; };
  }, []);

  const openFilePicker = useCallback(() => fileInputRef.current?.click(), []);

  const handleFile = useCallback(async (file) => {
    setError('');
    try {
      const loadedImage = await loadImageFile(file);
      setImage(loadedImage);
      setInteracted(false);
      setNotice('');
    } catch (loadError) {
      setError(loadError.message || 'This image could not be opened.');
    }
  }, []);

  function handleDrop(event) {
    event.preventDefault();
    setDragging(false);
    if (event.dataTransfer.files?.length) handleFile(event.dataTransfer.files[0]);
  }

  function reset() {
    setOptions(createDefaultOptions());
    setInteracted(false);
  }

  return (
    <main
      className={`app-shell ${dragging ? 'is-dragging' : ''}`}
      onDragEnter={(event) => { event.preventDefault(); setDragging(true); }}
      onDragOver={(event) => event.preventDefault()}
      onDragLeave={(event) => {
        if (event.currentTarget === event.target) setDragging(false);
      }}
      onDrop={handleDrop}
    >
      <header className="topbar">
        <a className="brand" href="/" aria-label="Pixel Portrait home">
          <span className="brand-mark" aria-hidden="true"><i /><i /><i /><i /></span>
          <span className="brand-copy">
            <span className="brand-title">Pixel Portrait</span>
            <span className="brand-tagline">A portrait, in motion</span>
          </span>
        </a>
        <div className="top-actions">
          <button className="text-button controls-trigger" onClick={() => setControlsOpen((open) => !open)}>
            <span className="sliders-icon" aria-hidden="true">☷</span> Controls
          </button>
          <button className="upload-button" onClick={openFilePicker}>
            <span aria-hidden="true">↑</span> Upload
          </button>
          <input
            ref={fileInputRef}
            className="file-input"
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) handleFile(file);
              event.target.value = '';
            }}
          />
        </div>
      </header>

      <section className="stage" aria-label="Interactive portrait">
        <ParticleCanvas
          image={image}
          options={options}
          onCount={setCount}
          onInteraction={() => setInteracted(true)}
          onError={setError}
        />
        <div className="stage-caption" aria-hidden="true">
          <span className="caption-line" />
          <span>Every point has a pulse</span>
        </div>
        <div className={`gesture-hint ${interacted ? 'is-hidden' : ''}`}>
          <span className="hint-orbit" aria-hidden="true"><i /></span>
          Move your cursor across the portrait
        </div>
      </section>

      <div className={`status-message ${notice ? 'is-visible' : ''}`} role="status">
        {notice}
        {notice && <button aria-label="Dismiss notice" onClick={() => setNotice('')}>×</button>}
      </div>
      {error && <div className="error-message" role="alert">{error}<button aria-label="Dismiss error" onClick={() => setError('')}>×</button></div>}
      {dragging && <div className="drop-overlay"><span className="drop-icon">＋</span><strong>Drop your portrait</strong><small>JPG, PNG, or WebP</small></div>}

      <Controls
        options={options}
        onChange={setOptions}
        count={count}
        onReset={reset}
        open={controlsOpen}
        onClose={() => setControlsOpen(false)}
      />
    </main>
  );
}
