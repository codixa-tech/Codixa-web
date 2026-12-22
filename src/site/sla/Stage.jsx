import { useEffect, useRef, useState } from 'react';
import PriorityIcon from './PriorityIcon.jsx';

/** The live 3D scene. The still icon holds its place until the scene is ready, and stays if WebGL is missing. */
export default function Stage({ priority, onPriority }) {
  const canvas = useRef(null);
  const stage = useRef(null);
  const latest = useRef({ priority, onPriority });
  latest.current = { priority, onPriority };
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let gone = false;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = async () => {
      try {
        const { createStage } = await import('./stage3d.js');
        if (gone) return;
        stage.current = createStage(canvas.current, { priority: latest.current.priority, still, onPick: (p) => latest.current.onPriority(p) });
        setReady(true);
      } catch {
        /* no WebGL, or the file did not load: the still icon is enough */
      }
    };
    // Let the page paint and settle first.
    const id = window.requestIdleCallback ? requestIdleCallback(start, { timeout: 1500 }) : setTimeout(start, 300);
    return () => {
      gone = true;
      if (window.cancelIdleCallback) cancelIdleCallback(id);
      else clearTimeout(id);
      stage.current?.dispose();
      stage.current = null;
    };
  }, []);

  useEffect(() => {
    stage.current?.select(priority);
  }, [priority]);

  return (
    <div className={`stage is-${priority} ${ready ? 'is-ready' : ''}`} aria-hidden="true">
      <PriorityIcon priority={priority} className="stage__still" />
      <canvas ref={canvas} />
    </div>
  );
}
