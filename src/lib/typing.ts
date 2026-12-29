const CHARS_PER_SECOND = 150;
/** how many characters' worth of time the end of a line takes */
const LINE_BREAK = 5;
/** milliseconds between two strokes: more often costs a repaint nobody sees */
const STROKE = 45;

/**
 * Types out text that is already on the page. Every word keeps its place while it is still hidden,
 * so nothing moves. Returns `start`, and `stop`, which puts everything back as it was.
 */
export const typeOut = (lines: HTMLElement[]) => {
  const tokens = lines.flatMap(line => [...line.children].map((el, i, all) => ({ el: el as HTMLElement, text: el.textContent!, last: i === all.length - 1 })));
  const caret = Object.assign(document.createElement('span'), { className: 'caret' });
  let frame = 0, timer = 0, at = 0, moved = -1e4;
  // it waits while the page is moving: nobody reads it then, and it would cost the scroll its smoothness
  const onScroll = () => { moved = performance.now(); };
  window.addEventListener('scroll', onScroll, { passive: true });
  tokens.forEach(({ el }) => { el.style.visibility = 'hidden'; });
  const settle = ({ el, text }: typeof tokens[number]) => {
    el.textContent = text;
    el.style.removeProperty('visibility');
  };
  const stop = () => {
    cancelAnimationFrame(frame);
    window.clearTimeout(timer);
    window.removeEventListener('scroll', onScroll);
    caret.remove();
    tokens.slice(at).forEach(settle);
    at = tokens.length;
  };
  const start = (done: () => void) => {
    let last = performance.now(), budget = 0;
    const step = (now: number) => {
      frame = requestAnimationFrame(step);
      if (now - moved < 140) last = now;
      if (now - last < STROKE) return;
      budget += (Math.min(now - last, 90) / 1000) * CHARS_PER_SECOND;
      last = now;
      while (at < tokens.length) {
        const token = tokens[at], cost = token.text.length + (token.last ? LINE_BREAK : 0);
        if (budget < cost) break;
        budget -= cost;
        settle(token);
        token.el.append(caret);
        at++;
      }
      if (at === tokens.length) {
        cancelAnimationFrame(frame);
        window.removeEventListener('scroll', onScroll);
        done();
        timer = window.setTimeout(() => caret.remove(), 2600);
        return;
      }
      const { el, text } = tokens[at], rest = document.createElement('span');
      rest.style.visibility = 'hidden';
      rest.textContent = text.slice(budget);
      el.replaceChildren(text.slice(0, budget), caret, rest);
      el.style.removeProperty('visibility');
    };
    frame = requestAnimationFrame(step);
  };
  return { start, stop };
};
