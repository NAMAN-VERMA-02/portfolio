import { useSyncExternalStore } from 'react';
import { reduced } from './motion.js';

// A polariscope has two settings a quarter turn apart: dark field and light field. So does the site.
const root = document.documentElement;
const subs = new Set();
export const isLight = () => root.dataset.theme === 'light';

export function sweep(change, x = innerWidth / 2, y = innerHeight / 2) {
  if (reduced || !document.startViewTransition || document.hidden) {
    change();
    return Promise.resolve();
  }
  root.style.setProperty('--vx', `${x}px`);
  root.style.setProperty('--vy', `${y}px`);
  const t = document.startViewTransition(change);
  t.ready.catch(() => {}); // skipped transitions still apply the change
  return t.finished.catch(() => {});
}

export function toggleTheme(x, y) {
  sweep(() => {
    const next = isLight() ? 'dark' : 'light';
    root.dataset.theme = next;
    document.querySelector('meta[name="theme-color"]').content = next === 'light' ? '#efeef2' : '#0a0910';
    try {
      localStorage.setItem('nv-theme', next);
    } catch {
      /* private mode: the choice lasts for this visit */
    }
    subs.forEach((f) => f());
  }, x, y);
}

export const useLight = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), isLight);
