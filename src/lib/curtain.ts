import { TAKEOVER } from '@/lib/motion';

const BLADES = 9, STEP = 34, SHUT = 460, OPEN = 620, HOLD = 260;
const EASE = 'cubic-bezier(0.7, 0, 0.15, 1)';

/** sends the curtain that is up to another chapter */
let redirect: ((name: string, color: string, arrive: () => void) => void) | null = null;

/**
 * The way to another chapter: blades in its colour close over the page, its name stands there for a
 * moment, and they open again on the new place. Any scroll, touch or key before that calls it off.
 * Links pressed in quick succession share one curtain, which stays shut until the last: opened for each, the page would flash.
 */
export const passTo = (name: string, color: string, arrive: () => void) => {
  if (redirect) {
    redirect(name, color, arrive);
    return;
  }
  const curtain = document.createElement('div'), title = document.createElement('b');
  curtain.className = 'curtain';
  curtain.setAttribute('aria-hidden', 'true');
  // they come from above and below by turns, and pass through to the other side
  const blades = Array.from({ length: BLADES }, (_, i) => Object.assign(document.createElement('i'), { style: `transform-origin: 50% ${i % 2 ? 0 : 100}%` }));
  curtain.append(...blades, title);
  document.body.append(curtain);

  let letters: HTMLElement[] = [], timer = 0, opening: Animation[] = [];
  const shutAt = performance.now() + SHUT + STEP * (BLADES - 1);
  const write = () => {
    curtain.style.setProperty('--accent', color);
    letters = [...name].map(letter => Object.assign(document.createElement('span'), { textContent: letter }));
    title.replaceChildren(...letters);
  };
  const remove = () => {
    redirect = null;
    TAKEOVER.forEach(type => window.removeEventListener(type, cancel));
    curtain.remove();
  };
  const open = () => {
    opening = blades.map((blade, i) => {
      blade.style.transformOrigin = i % 2 ? '50% 100%' : '50% 0';
      return blade.animate({ transform: [getComputedStyle(blade).transform, 'scaleY(0)'] }, { duration: OPEN, delay: i * STEP, easing: EASE, fill: 'both' });
    });
    opening.push(...letters.map((letter, i) => letter.animate({ transform: 'translateY(-115%)' }, { duration: 340, delay: i * 14, easing: 'cubic-bezier(0.6, 0, 0.9, 0.4)', fill: 'forwards' })));
    opening[BLADES - 1].onfinish = remove;
  };
  const pass = (wait: number) => {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      arrive();
      timer = window.setTimeout(open, HOLD);
    }, wait);
  };
  // before the arrival this calls the journey off; after it, it only gets the curtain out of the way
  const cancel = (e: Event) => {
    if ((e.target as Element).closest?.('a[href^="#"]')) return;
    window.clearTimeout(timer);
    if (!opening.length) open();
    opening.forEach(animation => { animation.playbackRate = 4; });
  };
  redirect = (...next) => {
    [name, color, arrive] = next;
    if (opening.length) {
      const seen = blades.map(blade => getComputedStyle(blade).transform);
      opening[BLADES - 1].onfinish = null;
      opening = [];
      blades.forEach((blade, i) => blade.animate({ transform: [seen[i], 'none'] }, { duration: SHUT, easing: EASE, fill: 'both' }));
    }
    write();
    pass(Math.max(shutAt - performance.now(), SHUT));
  };
  write();
  blades.forEach((blade, i) => blade.animate({ transform: ['scaleY(0)', 'none'] }, { duration: SHUT, delay: i * STEP, easing: EASE, fill: 'both' }));
  // the name rolls up letter by letter, and on upwards when the curtain opens
  letters.forEach((letter, i) => letter.animate({ transform: ['translateY(115%) rotate(12deg)', 'none'] }, { duration: 520, delay: 330 + i * 22, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', fill: 'both' }));
  // the press that asked for this is still being handled; listen from the next one on
  window.setTimeout(() => { if (curtain.isConnected) TAKEOVER.forEach(type => window.addEventListener(type, cancel, { passive: true })); });
  pass(shutAt - performance.now());
};
