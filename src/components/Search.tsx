import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { genitive } from '../lib/armenian';
import { ancestors, family, ROMAN, type Person } from '../lib/family';
import { branchLabel, useI18n } from '../lib/i18n';
import { search } from '../lib/search';
import { useApp } from '../hooks/useApp';
import { IconSearch, IconX } from './Icons';

export const branchColor = (p: Person) => (p.branch === null ? 'var(--trunk)' : `var(--b${p.branch})`);

const EXAMPLES = { hy: ['Արսեն Սամվելի', 'Հարություն', 'Գագիկ Արամայիսի', 'Hovhannes'], en: ['Arsen Samvel', 'Harutyun', 'Gagik Aramayis', 'Հովհաննես'] };

interface Props {
  variant?: 'hero' | 'compact';
  autoFocus?: boolean;
  /** Results always visible under the field (used in the search dialog). */
  inline?: boolean;
  placeholder?: string;
  onPick: (id: number) => void;
  onEscape?: () => void;
}

export function SearchBox({ variant = 'hero', autoFocus, inline, placeholder, onPick, onEscape }: Props) {
  const i18n = useI18n();
  const { t, lang } = i18n;
  const { meId } = useApp();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  const hits = useMemo(() => search(family, q), [q]);
  useEffect(() => setActive(0), [q]);
  useEffect(() => { if (autoFocus) inputRef.current?.focus(); }, [autoFocus]);
  useEffect(() => {
    if (inline) return;
    const close = (e: PointerEvent) => { if (!boxRef.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [inline]);

  const show = inline || (open && q.trim().length > 0);
  const pick = (id: number) => { onPick(id); setOpen(false); setQ(''); inputRef.current?.blur(); };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((a) => Math.min(a + 1, hits.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === 'Enter' && hits[active]) { e.preventDefault(); pick(hits[active].person.id); }
    else if (e.key === 'Escape') { if (q) setQ(''); else { setOpen(false); onEscape?.(); } }
  };
  useEffect(() => {
    document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [active, listId]);

  return (
    <div className={`search search-${variant}`} ref={boxRef}>
      <div className="search-field">
        <IconSearch />
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-label={t.searchShort}
          aria-expanded={show}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={show && hits[active] ? `${listId}-${active}` : undefined}
          placeholder={placeholder ?? t.searchPlaceholder}
          value={q}
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="search"
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKey}
        />
        {q && (
          <button className="icon-btn search-clear" aria-label={t.close} onClick={() => { setQ(''); inputRef.current?.focus(); }}>
            <IconX />
          </button>
        )}
      </div>
      {show && (
        <div className={`search-results ${inline ? 'inline' : ''}`}>
          {q.trim() === '' ? (
            <div className="search-empty">
              <span className="muted">{t.searchHint}</span>
              <div className="examples">
                {EXAMPLES[lang].map((ex) => (
                  <button key={ex} className="chip" onClick={() => { setQ(ex); inputRef.current?.focus(); }}>{ex}</button>
                ))}
              </div>
            </div>
          ) : hits.length === 0 ? (
            <div className="search-empty">
              {t.searchEmpty}
              <div className="examples">
                <span className="muted">{t.searchTry}</span>
                {EXAMPLES[lang].slice(0, 3).map((ex) => (
                  <button key={ex} className="chip" onClick={() => setQ(ex)}>{ex}</button>
                ))}
              </div>
            </div>
          ) : (
            <>
              <div className="search-meta" aria-live="polite">{hits.length} {t.results}</div>
              <div role="listbox" id={listId} aria-label={t.searchShort}>
                {hits.map((h, i) => (
                  <div
                    key={h.person.id}
                    id={`${listId}-${i}`}
                    role="option"
                    aria-selected={i === active}
                    className={`result ${h.person.id === meId ? 'is-me' : ''}`}
                    onPointerDown={(e) => e.preventDefault()}
                    onClick={() => pick(h.person.id)}
                    onPointerEnter={() => setActive(i)}
                  >
                    <span className="dot" style={{ background: branchColor(h.person) }} />
                    <span className="r-name">
                      {i18n.name(h.person)}
                      {h.person.year ? ` (${h.person.year})` : ''}
                      <small>{i18n.alt(h.person)}</small>
                    </span>
                    <span className="r-gen">{ROMAN[h.person.gen]}</span>
                    <span className="r-line"><Lineage person={h.person} bold={h.matchedAncestors} /></span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/** "Սամվելի որդի, Արշամի թոռ · Նազարի ճյուղ", with the ancestors the query matched in bold. */
export function Lineage({ person, bold = [] }: { person: Person; bold?: number[] }) {
  const i18n = useI18n();
  const { t, lang } = i18n;
  const chain = ancestors(family, person.id);
  const nm = (p: Person) => (lang === 'hy' ? genitive(p.name) : p.latin);
  const B = ({ p, children }: { p: Person; children: ReactNode }) => (bold.includes(p.id) ? <b>{children}</b> : <>{children}</>);
  const parts: ReactNode[] = [];
  if (chain[0]) parts.push(<B key="f" p={chain[0]}>{t.sonOf(nm(chain[0]))}</B>);
  if (chain[1]) parts.push(<B key="g" p={chain[1]}>{t.grandsonOf(nm(chain[1]))}</B>);
  const deeper = bold.map((id) => chain.findIndex((a) => a.id === id)).filter((i) => i > 1);
  if (deeper.length) parts.push(<b key="d">… {chain[deeper[0]][lang === 'hy' ? 'display' : 'latin']}</b>);
  if (!chain.length) parts.push(<span key="r">{t.root}</span>);
  return (
    <>
      {parts.reduce<ReactNode[]>((acc, p, i) => (i ? [...acc, ', ', p] : [p]), [])}
      {person.gen > 2 && <> · {branchLabel(family, person, i18n)}</>}
    </>
  );
}
