
/** Carries an element from one place on screen to another, as if it were the same object in both. */
const TIMING: KeyframeAnimationOptions = { duration: 950, easing: 'cubic-bezier(0.6, 0, 0.15, 1)', fill: 'backwards' };

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const onScreen = (r: DOMRect) => r.width > 0 && r.bottom > 0 && r.top < window.innerHeight;

const flight = (from: DOMRect, to: DOMRect, scale: number): Keyframe[] => [
  { transformOrigin: '0 0', transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${scale})` },
  { transformOrigin: '0 0', transform: 'none' },
];
const typeSize = (el: Element) => parseFloat(getComputedStyle(el).fontSize);

/** ends the flight home that is under way, if there is one */
let land = () => {};

/** `to` starts out exactly where `from` stands and travels home. Returns whether there was anything to see. */
export const morphIn = (from: Element | null | undefined, to: HTMLElement, by: 'type' | 'box' = 'type') => {
  land();
  if (!from || calm()) return false;
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
  if (!onScreen(a) || !b.width) return false;
  to.animate(flight(a, b, by === 'type' ? typeSize(from) / typeSize(to) : a.width / b.width), TIMING);
  return true;
};

/** A copy flies home over the page, from where the element was last seen, while the page comes back around it. */
export const morphHome = (seen: { rect: DOMRect; size: number } | null, to: HTMLElement | null | undefined) => {
  land();
  if (!seen || !to || calm()) return;
  const b = to.getBoundingClientRect();
  if (!onScreen(seen.rect) || !onScreen(b)) return;
  const copy = to.cloneNode(true) as HTMLElement, style = getComputedStyle(to);
  copy.setAttribute('aria-hidden', 'true');
  copy.classList.add('in-flight');
  Object.assign(copy.style, { top: `${b.top}px`, left: `${b.left}px`, width: `${b.width + 2}px`, font: style.font, letterSpacing: style.letterSpacing });
  document.body.append(copy);
  // the closing dialog still lies above the page; a popover lies above that
  if ('popover' in copy) {
    copy.popover = 'manual';
    copy.showPopover();
  }
  to.style.visibility = 'hidden';
  // the page may be scrolled meanwhile, so land where the original is by then
  const flying = copy.animate(flight(seen.rect, b, seen.size / typeSize(to)), TIMING);
  let frame = 0;
  const follow = () => {
    const now = to.getBoundingClientRect();
    copy.style.translate = `${now.left - b.left}px ${now.top - b.top}px`;
    frame = requestAnimationFrame(follow);
  };
  follow();
  land = () => {
    land = () => {};
    flying.onfinish = null;
    cancelAnimationFrame(frame);
    copy.remove();
    to.style.removeProperty('visibility');
  };
  flying.onfinish = land;
};

/** where an element is and how large its type looks, even halfway through a flight */
export const lastSeen = (el: HTMLElement) => {
  const rect = el.getBoundingClientRect();
  return { rect, size: typeSize(el) * (rect.width / el.offsetWidth) };
};
