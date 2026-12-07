import { useEffect, useMemo, useRef, useState } from 'react';
import { family, lineageIds, type Person } from '../lib/family';
import { lineageText, useI18n } from '../lib/i18n';
import { href, navigate, useApp } from '../hooks/useApp';
import { BranchChips, GenSelect } from './Explorer';
import { IconChevron } from './Icons';
import { PersonPanel } from './PersonPanel';
import { branchColor, SearchBox } from './Search';

const INDENT = 22;

export function ListPage({ id, branch: initialBranch }: { id: number | null; branch: number | null }) {
  const i18n = useI18n();
  const { t } = i18n;
  const { meId } = useApp();
  const [branch, setBranch] = useState<number | null>(initialBranch);
  const [gen, setGen] = useState<number | null>(null);
  const selected = id !== null && family.byId.has(id) ? id : null;
  const toolsRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  // The sticky panel sits just below the sticky toolbar, whose height depends on wrapping.
  useEffect(() => {
    const el = toolsRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => pageRef.current?.style.setProperty('--tools-h', `${el.offsetHeight}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const [open, setOpen] = useState<Set<number>>(() => new Set(family.people.filter((p) => p.gen <= 3).map((p) => p.id)));

  // Opening someone expands the path to them and scrolls them into view.
  useEffect(() => {
    if (selected === null) return;
    setOpen((o) => new Set([...o, ...lineageIds(family, selected)]));
    requestAnimationFrame(() => document.getElementById(`row-${selected}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
  }, [selected]);

  const select = (pid: number) => navigate(href.list(pid));
  const toggle = (pid: number) => setOpen((o) => { const n = new Set(o); if (n.has(pid)) n.delete(pid); else n.add(pid); return n; });

  const rows = useMemo(() => {
    const out: { p: Person; depth: number }[] = [];
    const walk = (pid: number, depth: number) => {
      const p = family.byId.get(pid)!;
      if (branch !== null && p.branch !== null && p.branch !== branch) return;
      out.push({ p, depth });
      if (open.has(pid)) p.children.forEach((c) => walk(c, depth + 1));
    };
    walk(family.rootId, 0);
    return out;
  }, [open, branch]);

  const byGen = useMemo(() => {
    if (gen === null) return null;
    const people = family.people.filter((p) => p.gen === gen && (branch === null || p.branch === null || p.branch === branch));
    const groups = new Map<number | null, Person[]>();
    for (const p of people) { const k = p.branch; if (!groups.has(k)) groups.set(k, []); groups.get(k)!.push(p); }
    return [...groups.entries()].sort((a, b) => (a[0] ?? -1) - (b[0] ?? -1));
  }, [gen, branch]);

  return (
    <div className="container list-page" ref={pageRef}>
      <div className="list-head">
        <div>
          <h1>{t.navList}</h1>
          <p>{t.listLede}</p>
        </div>
        {gen === null && (
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-ghost btn-sm" onClick={() => setOpen(new Set(family.people.map((p) => p.id)))}>{t.expandAll}</button>
            <button className="btn btn-ghost btn-sm" onClick={() => setOpen(new Set([family.rootId]))}>{t.collapseAll}</button>
          </div>
        )}
      </div>

      <div className="list-tools" ref={toolsRef}>
        <SearchBox variant="compact" placeholder={t.searchShort} onPick={select} />
        <div className="filter-row">
          <BranchChips value={branch} onChange={setBranch} />
          <GenSelect value={gen} onChange={setGen} />
        </div>
      </div>

      <div className={`list-layout ${selected !== null ? 'has-panel' : ''}`}>
        <div>
          {byGen ? (
            byGen.map(([b, people]) => (
              <section key={String(b)} className="gen-group">
                <h3>
                  <span className="dot" style={{ background: b === null ? 'var(--trunk)' : `var(--b${b})` }} />
                  {b === null ? t.trunkLabel : t.branchOf(i18n.lang === 'hy' ? family.byId.get(family.branches[b].headId)!.name : family.byId.get(family.branches[b].headId)!.latin)}
                  <span className="muted">· {people.length}</span>
                </h3>
                <div className="gen-grid">
                  {people.map((p) => (
                    <button key={p.id} className="person-card" style={{ ['--c' as string]: branchColor(p) }} onClick={() => select(p.id)}>
                      <b>{i18n.name(p)}{p.id === meId ? ' ★' : ''}</b>
                      <span>{lineageText(family, p, i18n)}</span>
                    </button>
                  ))}
                </div>
              </section>
            ))
          ) : (
            <div className="outline" role="tree" aria-label={t.navList}>
              {rows.map(({ p, depth }) => (
                <div
                  key={p.id}
                  id={`row-${p.id}`}
                  role="treeitem"
                  aria-level={depth + 1}
                  aria-expanded={p.children.length ? open.has(p.id) : undefined}
                  className={`o-row gen-${p.gen} ${selected === p.id ? 'sel' : ''}`}
                  style={{ paddingLeft: depth * INDENT, ['--c' as string]: branchColor(p) }}
                >
                  {Array.from({ length: depth }, (_, i) => <span key={i} className="o-guide" style={{ left: i * INDENT + 14 }} />)}
                  <button className="o-toggle" disabled={!p.children.length} aria-expanded={open.has(p.id)} aria-label={i18n.name(p)} onClick={() => toggle(p.id)}>
                    <IconChevron />
                  </button>
                  <span className="dot" style={{ background: branchColor(p) }} />
                  <button className="o-name" onClick={() => select(p.id)}>
                    <b>{i18n.name(p)}{p.year ? ` (${p.year})` : ''}</b>
                    {p.id === meId && <span className="o-me">★</span>}
                    <small>{i18n.alt(p)}</small>
                  </button>
                  {p.descendants > 0 && <span className="o-count" title={t.descendantsT}>+{p.descendants}</span>}
                </div>
              ))}
            </div>
          )}
        </div>
        {selected !== null && (
          <PersonPanel id={selected} onSelect={select} onClose={() => navigate(href.list())} showTreeLink />
        )}
      </div>
    </div>
  );
}
