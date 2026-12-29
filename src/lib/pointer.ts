/** A press on a button sends a ring out from where it happened. */
export const answerPress = () => {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const onDown = (e: PointerEvent) => {
    const el = (e.target as Element).closest?.<HTMLElement>('.btn:not(:disabled)');
    if (!el || calm.matches) return;
    const box = el.getBoundingClientRect(), at = `translate(${e.clientX - box.left}px, ${e.clientY - box.top}px)`;
    el.animate([{ opacity: 0.55, transform: `${at} scale(0)` }, { opacity: 0, transform: `${at} scale(1)` }], { duration: 700, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', pseudoElement: '::after' });
  };
  window.addEventListener('pointerdown', onDown, { passive: true });
  return () => window.removeEventListener('pointerdown', onDown);
};
