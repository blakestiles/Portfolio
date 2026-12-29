import { profile } from '@/data/profile';
import { passTo } from '@/lib/curtain';
import { glideTo } from '@/lib/motion';

export const placeOf = (target: Element) => target.getBoundingClientRect().top + window.scrollY - 70;

/** carries the keyboard along, so Tab continues from the place the link led to */
export const focusSection = (target: HTMLElement) => {
  target.tabIndex = -1;
  target.focus({ preventScroll: true });
  target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
};

/** Takes the reader to a place on the page by its id, and puts it in the address. */
export const goTo = (id: string) => {
  const target = document.getElementById(id);
  if (!target) return;
  const away = Math.abs(placeOf(target) - window.scrollY) / window.innerHeight, chapter = target.id === 'hero' ? target : target.closest('section');
  // a step is a glide; a leap to another chapter goes through its curtain
  if (away < 1.6 || chapter !== target || window.matchMedia('(prefers-reduced-motion: reduce)').matches) glideTo(() => placeOf(target));
  else {
    const name = target.id === 'hero' ? profile.name : target.id[0].toUpperCase() + target.id.slice(1);
    passTo(name, getComputedStyle(target).getPropertyValue('--accent'), () => window.scrollTo({ top: placeOf(target), behavior: 'instant' }));
  }
  window.history.pushState(null, '', `#${id}`);
  focusSection(target);
};
