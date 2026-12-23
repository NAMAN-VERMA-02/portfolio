import { lazy } from 'react';

// A deploy removes the old files, so a tab opened before it gets a 404 for a page it has not loaded yet.
// Reload once to pick up the new version. If that does not help, show the page without its demo instead of a blank one.
export const fresh = (load) => lazy(() => load().catch(() => {
  try {
    const last = Number(sessionStorage.getItem('nv-fresh'));
    if (navigator.onLine && Date.now() - last > 30000) {
      sessionStorage.setItem('nv-fresh', Date.now());
      location.reload();
      return new Promise(() => {});
    }
  } catch { /* no storage, so no way to tell a second try from a first: don't risk a loop */ }
  return { default: () => null };
}));
