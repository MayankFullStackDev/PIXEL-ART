import { useEffect, useRef } from 'react';
import { ParticleEngine } from '../lib/ParticleEngine.js';

export default function ParticleCanvas({ image, options, onCount, onInteraction, onError }) {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);
  const latestRef = useRef({ options, onCount, onInteraction, onError });
  latestRef.current = { options, onCount, onInteraction, onError };

  useEffect(() => {
    try {
      const engine = new ParticleEngine(canvasRef.current, image, options, {
        onCount: (count) => latestRef.current.onCount(count),
        onInteraction: () => latestRef.current.onInteraction(),
      });
      engineRef.current = engine;
      return () => {
        engine.dispose();
        engineRef.current = null;
      };
    } catch (error) {
      latestRef.current.onError(error.message);
    }
  }, []);

  useEffect(() => {
    engineRef.current?.setImage(image);
  }, [image]);

  useEffect(() => {
    engineRef.current?.setOptions(options);
  }, [options]);

  return <canvas ref={canvasRef} className="particle-canvas" aria-label="Interactive pixel portrait" />;
}
