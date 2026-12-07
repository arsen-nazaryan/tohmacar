import { useEffect, useRef, useState } from 'react';
import { ancestors, family, ROMAN, siblings } from '../lib/family';
import { branchLabel, useI18n } from '../lib/i18n';
import { kinship } from '../lib/kinship';
import { href, useApp } from '../hooks/useApp';
import { IconShare, IconStar, IconTree, IconX } from './Icons';
import { branchColor } from './Search';

interface Props {
  id: number;
  onSelect: (id: number) => void;
  onClose: () => void;
  /** Shown in the list view: a link that opens this person in the tree. */
  showTreeLink?: boolean;
}

export function PersonPanel({ id, onSelect, onClose, showTreeLink }: Props) {
  const i18n = useI18n();
  const { t, lang } = i18n;
  const { meId, setMe, toast } = useApp();
  const p = family.byId.get(id)!;
  const chain = ancestors(family, id);
  const bros = siblings(family, id);
  const kids = p.children.map((c) => family.byId.get(c)!);
  const kin = meId !== null && meId !== id ? kinship(family, meId, id) : null;
  const scrollRef = useRef<HTMLDivElement>(null);
  const [mini, setMini] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    setMini(false);
    scrollRef.current?.scrollTo({ top: 0 });
    headingRef.current?.focus({ preventScroll: true });
  }, [id]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('.palette')) onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const relLabel = (i: number) => (i === 0 ? t.father : i === 1 ? t.grandfather : t.ancestor(i + 1));

  const share = async () => {
    const url = `${location.origin}${location.pathname}${href.tree(id)}`;
    const title = `${i18n.name(p)} — ${t.siteTitle}`;
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) { await navigator.share({ title, url }); return; }
      await navigator.clipboard.writeText(url);
      toast(t.copied);
    } catch { /* cancelled */ }
  };

  const toggleMe = () => {
    if (meId === id) setMe(null);
    else { setMe(id); toast(t.meSaved); }
  };

  return (
    <aside className={`panel ${mini ? 'mini' : ''}`} style={{ ['--c' as string]: branchColor(p) }} aria-labelledby="panel-title">
      <div className="panel-head">
        <button className="sheet-handle" onClick={() => setMini((m) => !m)} aria-label={t.sheetToggle} aria-expanded={!mini} />
        <button className="icon-btn panel-close" onClick={onClose} aria-label={t.close}><IconX /></button>
        <div className="panel-kicker">
          <span className="tag"><span className="dot" style={{ background: branchColor(p) }} />{branchLabel(family, p, i18n)}</span>
          <span className="tag">{t.inGeneration(p.gen)}</span>
        </div>
        <h2 id="panel-title" ref={headingRef} tabIndex={-1}>
          {i18n.name(p)}
          {p.year && <span className="year">{p.year}</span>}
        </h2>
        <div className="alt">{i18n.alt(p)}</div>
        <div className="panel-actions">
          <button className="btn btn-ghost btn-me" aria-pressed={meId === id} onClick={toggleMe}>
            <IconStar width={16} height={16} />{meId === id ? t.notMe : t.thisIsMe}
          </button>
          <button className="btn btn-ghost" onClick={share}><IconShare width={16} height={16} />{t.share}</button>
          {showTreeLink && <a className="btn btn-ghost" href={href.tree(id)}><IconTree width={16} height={16} />{t.showInTree}</a>}
        </div>
      </div>

      <div className="panel-scroll" ref={scrollRef}>
        {meId === id && <div className="kin"><b>★ {t.isYou}</b></div>}
        {kin && (
          <div className="kin">
            <b>{lang === 'hy' ? kin.hy : kin.en.charAt(0).toUpperCase() + kin.en.slice(1)}</b>
            {kin.up > 0 && kin.down > 0 && (
              <small>
                {t.commonAncestor}{lang === 'hy' ? '՝' : ':'} <button onClick={() => onSelect(kin.common.id)}>{i18n.name(kin.common)}</button>
                {' '}· {ROMAN[kin.common.gen]}
              </small>
            )}
          </div>
        )}

        <div className="panel-stats">
          <div><b>{ROMAN[p.gen]}</b><span>{t.genShort}</span></div>
          <div><b>{kids.length}</b><span>{t.sons}</span></div>
          <div><b>{p.descendants}</b><span>{t.descendantsT}</span></div>
        </div>

        {chain.length > 0 && (
          <section className="panel-section">
            <h3>{t.roots}</h3>
            <ol className="lineage">
              <li>
                <button onClick={() => onSelect(p.id)} aria-current="true">
                  <span className="l-dot" />
                  <span className="l-name">{i18n.name(p)}</span>
                  <span className="l-rel">{ROMAN[p.gen]}</span>
                </button>
              </li>
              {chain.map((a, i) => (
                <li key={a.id} style={{ ['--c' as string]: branchColor(a) }}>
                  <button onClick={() => onSelect(a.id)}>
                    <span className="l-dot" />
                    <span className="l-name">{i18n.name(a)}{a.year ? ` (${a.year})` : ''}</span>
                    <span className="l-rel">{relLabel(i)}</span>
                  </button>
                </li>
              ))}
            </ol>
          </section>
        )}

        <section className="panel-section">
          <h3>{t.childrenT} <span>{kids.length || ''}</span></h3>
          {kids.length ? (
            <div className="chips">
              {kids.map((k) => (
                <button key={k.id} className="chip" onClick={() => onSelect(k.id)}>
                  <span className="dot" style={{ background: branchColor(k) }} />{i18n.name(k)}
                  {k.descendants > 0 && <span className="muted">+{k.descendants}</span>}
                </button>
              ))}
            </div>
          ) : <p className="muted">{t.noChildren}</p>}
        </section>

        {bros.length > 0 && (
          <section className="panel-section">
            <h3>{t.brothersT} <span>{bros.length}</span></h3>
            <div className="chips">
              {bros.map((b) => (
                <button key={b.id} className="chip" onClick={() => onSelect(b.id)}>{i18n.name(b)}</button>
              ))}
            </div>
          </section>
        )}
      </div>
    </aside>
  );
}
