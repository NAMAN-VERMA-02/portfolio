import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { scrollTo } from './lib/motion.js';
import { sweep } from './lib/theme.js';

// Far-off sections skip their layout until you get near, and only guess their height. Jumping to one needs the real heights.
const whole = () => document.documentElement.classList.add('is-whole');

// A tiny router: history API plus the same rotating sweep the theme switch uses.
const RouterContext = createContext(null);
const normalize = (p) => p.replace(/\/index\.html$/, '').replace(/\/+$/, '') || '/';
const slugOf = (p) => p.match(/^\/work\/([\w-]+)$/)?.[1];

// A project's name and demo exist on both sides of a page change. Giving both the same transition name
// makes the browser move them to their new place while everything around them is swept away.
function carry(slug) {
  if (!slug) return [];
  return ['title', 'demo'].map((part) => {
    const el = [...document.querySelectorAll(`[data-carry="${slug}-${part}"]`)].find((e) => {
      const r = e.getBoundingClientRect();
      return r.height && r.bottom > 0 && r.top < innerHeight;
    });
    if (el) el.style.viewTransitionName = `carry-${part}`;
    return el;
  }).filter(Boolean);
}

export function RouterProvider({ children }) {
  const [path, setPath] = useState(() => normalize(location.pathname));
  const shown = useRef(path);

  const show = useCallback((next, land, x, y, before) => {
    whole(); // so Back can land exactly
    const slug = slugOf(next) || slugOf(shown.current);
    let moved = carry(slug);
    return sweep(() => {
      before?.();
      flushSync(() => setPath(next));
      shown.current = next;
      scrollTo(land(), true);
      moved = carry(slug);
    }, x, y).then(() => {
      moved.forEach((el) => { el.style.viewTransitionName = ''; });
      document.querySelector('main')?.focus({ preventScroll: true });
    });
  }, []);

  const go = useCallback((to, x, y) => {
    const [pathname, hash] = to.split('#');
    const next = pathname ? normalize(pathname) : shown.current;
    const land = () => (hash && document.getElementById(hash)) || 0;
    if (next === shown.current) {
      if (hash) whole();
      scrollTo(land());
      return;
    }
    show(next, land, x, y, () => {
      history.scrollRestoration = 'manual'; // Back returns to the same spot, see below
      history.replaceState({ y: scrollY }, '');
      history.pushState({}, '', to);
    });
  }, [show]);

  // a link straight to a section: the browser looked for it before the page existed
  useEffect(() => {
    const id = location.hash.slice(1);
    if (!id) return;
    whole();
    const land = () => document.getElementById(id)?.scrollIntoView({ behavior: 'instant' });
    land();
    document.fonts.ready.then(land); // the real font can move things a little
  }, []);

  useEffect(() => {
    const onPop = (e) => {
      const next = normalize(location.pathname);
      if (next !== shown.current) show(next, () => e.state?.y || 0);
    };
    // a reload is the browser's own business
    const onHide = () => { history.scrollRestoration = 'auto'; };
    addEventListener('popstate', onPop);
    addEventListener('pagehide', onHide);
    return () => {
      removeEventListener('popstate', onPop);
      removeEventListener('pagehide', onHide);
    };
  }, [show]);

  return <RouterContext.Provider value={{ path, go }}>{children}</RouterContext.Provider>;
}

export const useRouter = () => useContext(RouterContext);

export function Link({ to, children, onClick, ...rest }) {
  const { go } = useRouter();
  if (/^(https?:|mailto:)/.test(to) || rest.download !== undefined)
    return <a href={to} target={to.startsWith('http') ? '_blank' : undefined} rel="noreferrer" {...rest}>{children}</a>;
  return (
    <a
      href={to}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        onClick?.(e);
        go(to, e.clientX || innerWidth / 2, e.clientY || innerHeight / 2);
      }}
      {...rest}
    >
      {children}
    </a>
  );
}
