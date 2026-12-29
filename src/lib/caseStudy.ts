import { useSyncExternalStore } from 'react';
import { featuredProjects } from '@/data/projects';

/**
 * Which case study is open lives in the address, #case-<project>, so the browser's Back
 * button closes it and a link can point straight at one.
 */
const PREFIX = '#case-';
let opener: HTMLElement | null = null;
const listeners = new Set<() => void>();
const changed = () => listeners.forEach(run => run());

const current = () => {
  const id = window.location.hash.startsWith(PREFIX) ? window.location.hash.slice(PREFIX.length) : null;
  return featuredProjects.some(p => p.id === id) ? id : null;
};

export const openCase = (id: string, from: HTMLElement | null) => {
  if (current() === id) return;
  opener = from;
  // moving from one case to the next replaces the entry, so Back always leads out
  if (current()) window.history.replaceState(window.history.state, '', PREFIX + id);
  else window.history.pushState({ case: true }, '', PREFIX + id);
  changed();
};

export const closeCase = () => {
  if (window.history.state?.case) window.history.back();
  else {
    // opened from a link: there is no earlier page of ours to go back to
    window.history.replaceState(null, '', '#projects');
    changed();
  }
};

/** the button that opened it, or the project's own button when it was opened from a link */
export const caseOpener = (id: string) => (opener?.isConnected ? opener : document.querySelector<HTMLElement>(`#project-${id} .case-open`));

const subscribe = (run: () => void) => {
  listeners.add(run);
  window.addEventListener('popstate', run);
  window.addEventListener('hashchange', run);
  return () => {
    listeners.delete(run);
    window.removeEventListener('popstate', run);
    window.removeEventListener('hashchange', run);
  };
};
export const useOpenCase = () => useSyncExternalStore(subscribe, current);
