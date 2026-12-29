import { useEffect, useRef } from 'react';
import { useReducedMotion } from '@/lib/motion';

/**
 * The 3D scene behind the page. Loaded after first paint and only where it can run;
 * html[data-scene="on"] tells the stylesheet to drop the still versions.
 */
const Sculpture = () => {
  const ref = useRef<HTMLCanvasElement>(null);
  const calm = useReducedMotion();

  useEffect(() => {
    if (calm) {
      document.documentElement.dataset.scene = 'off';
      return;
    }
    const root = document.documentElement;
    let stop: (() => void) | null = null, cancelled = false;
    const off = () => { root.dataset.scene = 'off'; };
    const load = async () => {
      // the name in the last world is built from the page's own typeface
      const [{ startBlocks }] = await Promise.all([import('@/scene/blocks'), document.fonts.load('700 20px Geist')]);
      if (cancelled) return;
      const started = await startBlocks(ref.current!, off);
      if (cancelled) {
        started?.();
        return;
      }
      stop = started;
      root.dataset.scene = stop ? 'on' : 'off';
    };
    const timer = window.setTimeout(() => {
      load().catch(error => {
        off();
        console.error('3D scene unavailable, using the still background', error);
      });
    }, 60);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      stop?.();
      // not 'off', which says that there is no 3D: in development every effect runs twice, and the opening would take that for an answer
      delete root.dataset.scene;
    };
  }, [calm]);

  return <canvas key={String(calm)} ref={ref} className="scene" aria-hidden="true" />;
};

export default Sculpture;
