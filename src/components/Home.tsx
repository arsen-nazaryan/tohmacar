import { useEffect, useRef, useState } from 'react';
import { family } from '../lib/family';
import { useI18n } from '../lib/i18n';
import { BAND_IN, BAND_OUT, computeLayout, linkPath, MEDALLION_R, RING, wedgePath } from '../lib/layout';
import { href, navigate, prefersReducedMotion, useApp } from '../hooks/useApp';
import { PHONE_ARSEN, PHONE_SAMVEL, POSTER_PDF, POSTER_PNG, POSTER_THUMB } from '../config';
import { GenerationsChart, NamesChart } from './Charts';
import { IconArrow, IconDownload, IconList, IconPhone, IconTree } from './Icons';
import { SearchBox } from './Search';

const layout = computeLayout(family);

/** The real tree, drawn without labels, growing from the centre outwards. */
function HeroTree() {
  const i18n = useI18n();
  const { t } = i18n;
  const root = family.byId.get(family.rootId)!;
  return (
    <a className="hero-art" href={href.tree()} aria-label={t.openTree}>
      <svg viewBox="-420 -420 840 840" className="hero-tree" aria-hidden="true">
        {layout.branchSectors.map((s) => (
          <path key={s.id} d={wedgePath(BAND_IN, BAND_OUT, s.lo, s.hi)} fill={`var(--b${s.branch})`} className="ht-band" />
        ))}
        {layout.subSectors.map((s, i) => (
          <path key={s.id} d={wedgePath(RING[4] - 22, BAND_IN - 4, s.lo, s.hi)} fill={`color-mix(in oklab, var(--b${s.branch}) ${i % 2 ? 6 : 11}%, transparent)`} />
        ))}
        {family.people.filter((p) => p.parentId !== null).map((p) => {
          const parent = family.byId.get(p.parentId!)!;
          return (
            <path key={p.id} d={linkPath(family, layout, parent.id, p.id)} pathLength={1} className="ht-link"
              style={{ animationDelay: `${(p.gen - 2) * 0.22}s` }}
              stroke={parent.gen <= 2 ? 'var(--trunk)' : `var(--b${parent.branch})`} strokeWidth={parent.gen <= 3 ? 2 : 1.4} fill="none" />
          );
        })}
        {family.people.filter((p) => p.gen > 1).map((p) => {
          const n = layout.nodes.get(p.id)!;
          return <circle key={p.id} cx={n.x} cy={n.y} r={p.gen <= 3 ? 8 : p.gen === 4 ? 6 : 4.2} className="ht-dot"
            style={{ animationDelay: `${(p.gen - 1.6) * 0.22}s` }}
            fill={p.branch === null ? 'var(--trunk)' : `var(--b${p.branch})`} stroke="var(--bg)" strokeWidth={1.5} />;
        })}
        <circle r={MEDALLION_R + 6} fill="var(--trunk)" stroke="var(--gold)" strokeWidth={2.5} />
        <text textAnchor="middle" dominantBaseline="central" y={-4} fontSize="12.5" fontWeight="700" fill="var(--bg)" fontFamily="var(--font-sans)">{i18n.name(root)}</text>
        <text textAnchor="middle" dominantBaseline="central" y={11} fontSize="9" fill="var(--gold)" fontFamily="var(--font-sans)" letterSpacing="1.5">{root.year}</text>
      </svg>
    </a>
  );
}

function CountUp({ to }: { to: number }) {
  const [v, setV] = useState(prefersReducedMotion() ? to : 0);
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const el = ref.current!;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const step = (now: number) => {
        const k = Math.min(1, (now - start) / 1100);
        setV(Math.round(to * (1 - Math.pow(1 - k, 3))));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [to]);
  return <b ref={ref}>{v}</b>;
}

/**
 * A small round button: on phones it dials the number; on computers (which usually
 * have nothing to handle tel: links) it copies the number and says so.
 */
function CallButton({ phone, who }: { phone: string; who: string }) {
  const { t } = useI18n();
  const { toast } = useApp();
  const pretty = phone.replace(/^(\+374)(\d{2})(\d{3})(\d{3})$/, '$1 $2 $3 $4');
  const onClick = async (e: React.MouseEvent) => {
    if (matchMedia('(pointer: coarse)').matches) return; // let the phone dial
    e.preventDefault();
    try {
      await navigator.clipboard.writeText(phone);
      toast(`${t.numberCopied} ${pretty}`);
    } catch {
      toast(pretty);
    }
  };
  return (
    <a className="call-btn" href={`tel:${phone}`} onClick={onClick} aria-label={`${t.call}: ${who}, ${pretty}`} title={`${t.call} · ${pretty}`}>
      <IconPhone width={18} height={18} />
    </a>
  );
}

export function Home() {
  const i18n = useI18n();
  const { t } = i18n;
  const samvel = i18n.lang === 'hy' ? 'Սամվել Նազարյան' : 'Samvel Nazaryan';
  const arsen = i18n.lang === 'hy' ? 'Արսեն Նազարյան' : 'Arsen Nazaryan';
  const total = family.people.length;
  const open = (id: number) => navigate(href.tree(id));

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="eyebrow">
              {family.byId.get(family.rootId)!.year} · {family.generations} {t.statGenerations} · {family.branches.length} {t.statBranches}
            </span>
            <h1>{t.heroTitle1} <em>{t.heroTitle2}</em></h1>
            <p className="lede">{t.heroLede}</p>
            <SearchBox variant="hero" onPick={open} />
            <p className="hero-hint">{t.searchHint}</p>
            <div className="hero-actions">
              <a className="btn btn-primary" href={href.tree()}><IconTree width={18} height={18} />{t.openTree}</a>
              <a className="btn btn-ghost" href={href.list()}><IconList width={18} height={18} />{t.openList}</a>
            </div>
          </div>
          <HeroTree />
        </div>
        <div className="container">
          <div className="stats">
            <div className="stat"><CountUp to={total} /><span>{t.statPeople}</span></div>
            <div className="stat"><CountUp to={family.generations} /><span>{t.statGenerations}</span></div>
            <div className="stat"><CountUp to={family.branches.length} /><span>{t.statBranches}</span></div>
            <div className="stat"><b>{family.byId.get(family.rootId)!.year}</b><span>{t.statSince}</span></div>
          </div>
        </div>
      </section>

      <section className="section container" aria-labelledby="how">
        <div className="section-head"><h2 id="how">{t.howTitle}</h2></div>
        <div className="steps">
          {[[t.how1t, t.how1d], [t.how2t, t.how2d], [t.how3t, t.how3d], [t.how4t, t.how4d]].map(([title, text], i) => (
            <div className="step" key={title}>
              <div className="step-num">{i + 1}</div>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section container" aria-labelledby="branches">
        <div className="section-head">
          <div>
            <h2 id="branches">{t.branchesTitle}</h2>
            <p>{t.branchesLede}</p>
          </div>
        </div>
        <div className="branches">
          {family.branches.map((b) => {
            const head = family.byId.get(b.headId)!;
            const sons = head.children.map((c) => i18n.name(family.byId.get(c)!));
            return (
              <button key={b.index} className="branch-card" style={{ ['--c' as string]: `var(--b${b.index})` }} onClick={() => navigate(href.tree(null, b.index))}>
                <span className="meta">{head.year} · {head.children.length} {t.sons}</span>
                <h3>{i18n.name(head)}</h3>
                <span className="count">{b.size}<small>{t.statPeople}</small></span>
                <span className="share-bar" aria-hidden="true"><i style={{ width: `${(b.size / Math.max(...family.branches.map((x) => x.size))) * 100}%` }} /></span>
                <span className="sons">{sons.join(', ')}</span>
                <span className="go">{t.viewBranch}<IconArrow /></span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="section container chart-grid" aria-label={t.gensTitle}>
        <GenerationsChart />
        <NamesChart />
      </section>

      <section className="section container" aria-labelledby="story">
        <div className="story">
          <div>
            <h2 id="story">{t.storyTitle}</h2>
            <p>{t.story1}</p>
            <p>{t.story2}</p>
          </div>
          <div>
            <blockquote>{t.storyQuote}</blockquote>
            <div className="credits">
              <div className="credit">
                <span className="avatar">{i18n.lang === 'hy' ? 'Ս' : 'S'}</span>
                <div><small>{t.editorRole}</small><b>{samvel}</b><span>{t.editorWhat}</span></div>
                <CallButton phone={PHONE_SAMVEL} who={samvel} />
              </div>
              <div className="credit">
                <span className="avatar gold">{i18n.lang === 'hy' ? 'Ա' : 'A'}</span>
                <div><small>{t.compilerRole}</small><b>{arsen}</b><span>{t.compilerWhat}</span></div>
                <CallButton phone={PHONE_ARSEN} who={arsen} />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section container cta-row single">
        <div className="cta">
          <img className="thumb" src={POSTER_THUMB} alt="" loading="lazy" width={140} height={99} />
          <div>
            <h3>{t.posterTitle}</h3>
            <p>{t.posterLede}</p>
            <div className="actions">
              <a className="btn btn-primary btn-sm" href={POSTER_PDF} download><IconDownload width={16} height={16} />{t.downloadPdf}</a>
              <a className="btn btn-ghost btn-sm" href={POSTER_PNG} download><IconDownload width={16} height={16} />{t.downloadPng}</a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
