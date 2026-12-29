/**
 * An animation tied to the scroll costs time on every frame, wherever it is on the page. This marks the
 * parts that are on the screen or about to be; the stylesheet lets the others rest.
 */
export const markNear = () => {
  const root = document.documentElement;
  const near = new IntersectionObserver(entries => entries.forEach(e => e.target.toggleAttribute('data-near', e.isIntersecting)), { rootMargin: '45% 0px' });
  document.querySelectorAll('.opener, .about-more, .contact-grid').forEach(el => near.observe(el));
  root.dataset.resting = '';
  return () => {
    near.disconnect();
    delete root.dataset.resting;
  };
};
