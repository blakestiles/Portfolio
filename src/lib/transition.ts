import { flushSync } from 'react-dom';

type WithTransition = Document & { startViewTransition?: (update: () => void) => { ready: Promise<void>; finished: Promise<void> } };

/** Cross-fades a layout change where the browser supports it. */
export const withTransition = (update: () => void) => {
  const doc = document as WithTransition;
  if (!doc.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) update();
  else {
    // a plain fade; the iris in the stylesheet belongs to the way from one page to another
    const root = document.documentElement, id = String(performance.now());
    root.dataset.fade = id;
    const fade = doc.startViewTransition(() => flushSync(update));
    fade.finished.finally(() => { if (root.dataset.fade === id) delete root.dataset.fade; });
    fade.ready.catch((error: DOMException) => {
      // a newer click cuts the running fade short; the update itself still happens
      if (error.name !== 'AbortError') throw error;
    });
  }
};
