import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { scrollTo } from './lib/motion.js';
import { sweep } from './lib/theme.js';

// A tiny router: history API plus the same rotating sweep the theme switch uses.
const RouterContext = createContext(null);
const normalize = (p) => p.replace(/\/index\.html$/, '').replace(/\/+$/, '') || '/';

export function RouterProvider({ children }) {
  const [path, setPath] = useState(() => normalize(location.pathname));

  const go = useCallback((to, x, y) => {
    const [pathname, hash] = to.split('#');
    const next = pathname ? normalize(pathname) : normalize(location.pathname);
    const land = () => (hash ? document.getElementById(hash) : 0);
    if (next === normalize(location.pathname)) {
      scrollTo(land() ?? 0);
      return;
    }
    sweep(() => {
      history.pushState({}, '', to);
      flushSync(() => setPath(next));
      scrollTo(land() ?? 0, true);
    }, x, y).then(() => document.querySelector('main')?.focus({ preventScroll: true }));
  }, []);

  useEffect(() => {
    const onPop = () => {
      flushSync(() => setPath(normalize(location.pathname)));
      scrollTo(0, true);
    };
    addEventListener('popstate', onPop);
    return () => removeEventListener('popstate', onPop);
  }, []);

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
