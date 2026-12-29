/**
 * Tells when an element comes in, past a line `margin` above the lower edge of the window, and when it has left
 * the window altogether, so that what it does on arrival can be made ready again out of sight.
 */
export const watch = (el: HTMLElement, margin: string, enter: () => void, leave: () => void, inside = false) => {
  const come = () => {
    if (inside) return;
    inside = true;
    enter();
  };
  const line = new IntersectionObserver(entries => {
    if (entries[entries.length - 1].isIntersecting) come();
  }, { rootMargin: `0px 0px ${margin} 0px` });
  const room = new IntersectionObserver(entries => {
    if (!inside || entries[entries.length - 1].isIntersecting) return;
    inside = false;
    leave();
  }, { rootMargin: '10% 0px' });
  // where the page comes to rest nothing in view stays hidden, even below the line
  const onRest = () => {
    if (inside) return;
    const { top, bottom, height } = el.getBoundingClientRect();
    if (height && bottom > 0 && top < window.innerHeight) come();
  };
  // a new width moves things into view without a scroll, once the page has laid itself out for it
  let timer = 0;
  const onResize = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(onRest, 150);
  };
  line.observe(el);
  room.observe(el);
  window.addEventListener('scrollend', onRest);
  window.addEventListener('resize', onResize);
  return () => {
    line.disconnect();
    room.disconnect();
    window.removeEventListener('scrollend', onRest);
    window.removeEventListener('resize', onResize);
    window.clearTimeout(timer);
  };
};

/**
 * Marks an element as waiting, and as arrived whenever it has scrolled into view. The stylesheet hides
 * only what is waiting, so nothing stays hidden when this never ran.
 */
export const arrive = (el: HTMLElement, margin: string, then?: () => void, gone?: () => void) => {
  const stop = watch(el, margin, () => {
    el.dataset.in = '';
    then?.();
  }, () => {
    delete el.dataset.in;
    delete el.dataset.done;
    gone?.();
  }, el.dataset.in === '');
  el.dataset.wait = '';
  return () => {
    stop();
    delete el.dataset.wait;
  };
};
