import { createContext, useCallback, useContext, useEffect, useState } from 'react';

// ---------- Routing (hash based, works on GitHub Pages without server config) ----------
export type Route =
  | { page: 'home' }
  | { page: 'tree'; id: number | null; branch: number | null }
  | { page: 'list'; id: number | null; branch: number | null };

export function parseHash(hash: string): Route {
  const clean = hash.replace(/^#\/?/, '');
  const [path, query = ''] = clean.split('?');
  const [page, idPart] = path.split('/');
  const params = new URLSearchParams(query);
  const id = idPart !== undefined && idPart !== '' && !Number.isNaN(+idPart) ? +idPart : null;
  const b = params.get('b');
  const branch = b !== null && !Number.isNaN(+b) ? +b : null;
  if (page === 'tree') return { page: 'tree', id, branch };
  if (page === 'list') return { page: 'list', id, branch };
  return { page: 'home' };
}

export const href = {
  home: () => '#/',
  tree: (id?: number | null, branch?: number | null) => `#/tree${id != null ? `/${id}` : ''}${branch != null ? `?b=${branch}` : ''}`,
  list: (id?: number | null) => `#/list${id != null ? `/${id}` : ''}`,
};

export function useHashRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));
  useEffect(() => {
    const on = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

export function navigate(to: string, replace = false) {
  if (replace) {
    history.replaceState(null, '', to);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else window.location.hash = to.replace(/^#/, '');
}

// ---------- Persistent state ----------
export function useStored<T>(key: string, initial: T): [T, (v: T) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? initial : (JSON.parse(raw) as T);
    } catch { return initial; }
  });
  const set = useCallback((v: T) => {
    setValue(v);
    try {
      if (v === null || v === undefined) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(v));
    } catch { /* private mode */ }
  }, [key]);
  return [value, set];
}

export function useMediaQuery(q: string): boolean {
  const [m, setM] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setM(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [q]);
  return m;
}

// ---------- App-wide context ----------
export interface AppState {
  meId: number | null;
  setMe: (id: number | null) => void;
  openSearch: () => void;
  toast: (msg: string) => void;
  theme: 'light' | 'dark';
}
export const AppContext = createContext<AppState>({
  meId: null, setMe: () => {}, openSearch: () => {}, toast: () => {}, theme: 'light',
});
export const useApp = () => useContext(AppContext);

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
