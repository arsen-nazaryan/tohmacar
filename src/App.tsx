import { useCallback, useEffect, useMemo, useState } from 'react';
import { family } from './lib/family';
import { I18nContext, makeI18n, useI18n, type Lang } from './lib/i18n';
import { AppContext, href, navigate, useApp, useHashRoute, useMediaQuery, useStored, type Route } from './hooks/useApp';
import { FACEBOOK_URL, INSTAGRAM_URL } from './config';
import { Explorer } from './components/Explorer';
import { Home } from './components/Home';
import { IconFacebook, IconHome, IconInstagram, IconList, IconMoon, IconSearch, IconStar, IconSun, IconTree, LogoMark } from './components/Icons';
import { ListPage } from './components/ListPage';
import { SearchBox } from './components/Search';

function SearchDialog({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; prev?.focus?.(); };
  }, []);
  const pick = (id: number) => {
    onClose();
    const r = location.hash.startsWith('#/list') ? href.list(id) : href.tree(id);
    navigate(r);
  };
  return (
    <>
      <div className="palette-backdrop" onClick={onClose} />
      <div className="palette" role="dialog" aria-modal="true" aria-label={t.searchShort}>
        <SearchBox inline autoFocus onPick={pick} onEscape={onClose} />
        <button className="palette-close" onClick={onClose}><kbd>Esc</kbd>{t.close}</button>
      </div>
    </>
  );
}

function Header({ route, theme, setTheme, lang, setLang }: {
  route: Route; theme: 'light' | 'dark'; setTheme: (t: 'light' | 'dark') => void; lang: Lang; setLang: (l: Lang) => void;
}) {
  const i18n = useI18n();
  const { t } = i18n;
  const { meId, openSearch } = useApp();
  const me = meId !== null ? family.byId.get(meId) : undefined;
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
  const nav = [
    { to: href.home(), label: t.navHome, page: 'home', icon: IconHome },
    { to: href.tree(), label: t.navTree, page: 'tree', icon: IconTree },
    { to: href.list(), label: t.navList, page: 'list', icon: IconList },
  ] as const;
  return (
    <>
      <header className="header">
        <div className="container header-inner" style={route.page === 'home' || route.page === 'list' ? undefined : { width: 'calc(100% - 32px)' }}>
          <a className="brand" href={href.home()}><LogoMark className="brand-mark" />{t.siteTitle}</a>
          <nav className="nav" aria-label="Main">
            {nav.map((n) => <a key={n.page} href={n.to} aria-current={route.page === n.page ? 'page' : undefined}>{n.label}</a>)}
          </nav>
          <div className="header-actions">
            <button className="search-trigger" onClick={openSearch} aria-label={t.searchShort}>
              <IconSearch /><span>{t.searchShort}</span><kbd>{isMac ? '⌘' : 'Ctrl'} K</kbd>
            </button>
            {me && (
              <button className="me-pill" onClick={() => navigate(href.tree(me.id))} title={t.findMe}>
                <IconStar /><span>{i18n.name(me)}</span>
              </button>
            )}
            <button className="icon-btn lang-btn" onClick={() => setLang(lang === 'hy' ? 'en' : 'hy')} aria-label={t.lang} title={t.lang}>
              {lang === 'hy' ? 'EN' : 'ՀԱՅ'}
            </button>
            <button className="icon-btn" onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={t.theme} title={t.theme} aria-pressed={theme === 'dark'}>
              {theme === 'dark' ? <IconSun /> : <IconMoon />}
            </button>
          </div>
        </div>
      </header>
      <nav className="mobile-nav" aria-label="Main">
        {nav.map((n) => {
          const Icon = n.icon;
          return <a key={n.page} href={n.to} aria-current={route.page === n.page ? 'page' : undefined}><Icon />{n.label}</a>;
        })}
      </nav>
    </>
  );
}

function Footer() {
  const i18n = useI18n();
  const { t } = i18n;
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <span>© 2026 <b>{i18n.lang === 'hy' ? 'Արսեն Նազարյան' : 'Arsen Nazaryan'}</b> · {t.footerMade}</span>
        <span className="footer-right">
          {t.updated} {family.updated.split('-').reverse().join('.')}
          <span className="socials">
            <a href={FACEBOOK_URL} target="_blank" rel="noreferrer" aria-label="Facebook" title="Facebook"><IconFacebook width={18} height={18} /></a>
            <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" aria-label="Instagram" title="Instagram"><IconInstagram width={18} height={18} /></a>
          </span>
        </span>
      </div>
    </footer>
  );
}

export default function App() {
  const route = useHashRoute();
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)');
  const [themeChoice, setThemeChoice] = useStored<'light' | 'dark' | null>('tohm.theme', null);
  const theme = themeChoice ?? (systemDark ? 'dark' : 'light');
  const [lang, setLang] = useStored<Lang>('tohm.lang', 'hy');
  const [storedMe, setMe] = useStored<number | null>('tohm.me', null);
  const meId = storedMe !== null && family.byId.has(storedMe) ? storedMe : null;
  const [searchOpen, setSearchOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const i18n = useMemo(() => makeI18n(lang), [lang]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const bar = theme === 'dark' ? '#14110d' : '#fbf8f3';
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', bar));
  }, [theme]);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useEffect(() => {
    const p = route.page !== 'home' && route.id !== null ? family.byId.get(route.id) : undefined;
    document.title = p ? `${i18n.name(p)} — ${i18n.t.siteTitle}` : `${i18n.t.siteTitle} — ${i18n.t.tagline}`;
  }, [route, i18n]);
  useEffect(() => { if (route.page === 'home') window.scrollTo(0, 0); }, [route.page]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName);
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) { e.preventDefault(); setSearchOpen(true); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((m) => (m === msg ? null : m)), 2600);
  }, []);
  const app = useMemo(() => ({ meId, setMe, openSearch: () => setSearchOpen(true), toast, theme }), [meId, setMe, toast, theme]);

  return (
    <I18nContext.Provider value={i18n}>
      <AppContext.Provider value={app}>
        <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>{i18n.t.skip}</a>
        <Header route={route} theme={theme} setTheme={setThemeChoice} lang={lang} setLang={setLang} />
        <main id="main" tabIndex={-1} style={{ outline: 'none' }}>
          {route.page === 'home' && <Home />}
          {route.page === 'tree' && <Explorer id={route.id} branch={route.branch} />}
          {route.page === 'list' && <ListPage id={route.id} branch={route.branch} />}
        </main>
        {route.page !== 'tree' && <Footer />}
        {searchOpen && <SearchDialog onClose={() => setSearchOpen(false)} />}
        {toastMsg && <div className="toast" role="status">{toastMsg}</div>}
      </AppContext.Provider>
    </I18nContext.Provider>
  );
}
