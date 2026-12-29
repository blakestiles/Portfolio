import { useCallback, useSyncExternalStore } from 'react';

const CALM = '(prefers-reduced-motion: reduce)';

export const useMedia = (query: string) => {
  const subscribe = useCallback((run: () => void) => {
    const media = window.matchMedia(query);
    media.addEventListener('change', run);
    return () => media.removeEventListener('change', run);
  }, [query]);
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches);
};

export const useReducedMotion = () => useMedia(CALM);

export const TAKEOVER = ['wheel', 'touchstart', 'pointerdown', 'keydown', 'popstate'];

let halt = () => {};

/**
 * Glides the page to a place someone asked for, slowly enough to fly through the worlds between.
 * Any scroll, touch, key or step through the history hands control straight back. `place` is read on every frame, so it may move.
 */
export const glideTo = (place: () => number) => {
  halt();
  const from = window.scrollY, screens = Math.abs(place() - from) / window.innerHeight;
  if (window.matchMedia(CALM).matches || screens < 0.02) {
    window.scrollTo({ top: place(), behavior: 'instant' });
    return;
  }
  const seconds = Math.min(2.6, 0.7 + Math.sqrt(screens) * 0.42);
  let frame = 0, start = 0;
  const step = (now: number) => {
    start ||= now;
    const t = Math.min(1, (now - start) / 1000 / seconds), eased = t < 0.5 ? 8 * t ** 4 : 1 - (2 - 2 * t) ** 4 / 2;
    window.scrollTo({ top: from + (place() - from) * eased, behavior: 'instant' });
    if (t < 1) frame = requestAnimationFrame(step);
    else halt();
  };
  halt = () => {
    cancelAnimationFrame(frame);
    TAKEOVER.forEach(type => window.removeEventListener(type, halt));
    halt = () => {};
  };
  // the click that asked for this is still being handled; listen from the next one on
  TAKEOVER.forEach(type => window.addEventListener(type, halt, { passive: true }));
  frame = requestAnimationFrame(step);
};
