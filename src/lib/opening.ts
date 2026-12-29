import { flight } from '@/scene/orbit';

/** if the 3D has not started by then, the name is shown without the flight */
const PATIENCE = 9000;
/** so far the wheel has to turn before it is meant, and not the last of a swipe on a trackpad */
const TURN = 60;
/** keys that would also move the page */
const SCROLLS = [' ', 'PageDown', 'ArrowDown', 'End'];

/**
 * The page opens with a flight through the city that lands before the name. It plays on every load and every
 * refresh, wherever the page was, but not with reduced motion. A key, click, tap or turn of the wheel skips it.
 */
export const playOpening = () => {
  const root = document.documentElement;
  const [visit] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  // coming back from another site is no opening, if the address says where the reader was
  if (visit?.type === 'back_forward' && window.location.hash) return;
  // a link to a case opens that case
  if (visit?.type !== 'reload' && window.location.hash.startsWith('#case-')) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('WebGL2RenderingContext' in window)) return;
  // it lands on the name, so the address no longer names a section
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
  flight.done = 0;
  root.dataset.opening = '';
  const hint = document.createElement('p');
  hint.className = 'opening-hint';
  hint.setAttribute('aria-hidden', 'true');
  hint.textContent = 'Click, scroll or press any key to skip';
  document.body.append(hint);
  const listening = new AbortController();
  const show = () => {
    delete root.dataset.opening;
    hint.remove();
    window.clearTimeout(timer);
    started.disconnect();
    flight.land = () => {};
    listening.abort();
  };
  // what is left of the way is covered in half a second
  const skip = () => {
    flight.seconds = Math.min(flight.seconds, 0.5 / Math.max(1 - flight.done, 0.1));
    show();
  };
  const giveUp = () => {
    flight.done = 1;
    show();
  };
  const timer = window.setTimeout(giveUp, PATIENCE);
  const started = new MutationObserver(() => {
    if (root.dataset.scene === 'on') window.clearTimeout(timer);
    else if (root.dataset.scene === 'off') giveUp();
  });
  started.observe(root, { attributeFilter: ['data-scene'] });
  flight.land = () => {
    show();
    // a brush of the trackpad on the way does not move the landing
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  const { signal } = listening;
  window.addEventListener('pointerdown', skip, { passive: true, signal });
  window.addEventListener('keydown', e => {
    // the keys of the refresh itself may still be down
    if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !['Control', 'Shift', 'Alt', 'Meta', 'F5'].includes(e.key)) {
      if (SCROLLS.includes(e.key)) e.preventDefault();
      skip();
    }
  }, { signal });
  let turned = 0;
  // until it has landed the wheel skips and does not scroll, or the page would land below the name
  const onWheel = (e: WheelEvent) => {
    if (flight.done === 1) window.removeEventListener('wheel', onWheel);
    else if (!e.ctrlKey) {
      e.preventDefault();
      turned += Math.abs(e.deltaY);
      if (turned > TURN && !signal.aborted) skip();
    }
  };
  window.addEventListener('wheel', onWheel, { passive: false });
};
