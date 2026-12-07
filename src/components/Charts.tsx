import { useMemo, useState } from 'react';
import { family } from '../lib/family';
import { useI18n } from '../lib/i18n';
import { ROMAN } from '../lib/family';

const seriesColor = (b: number | null) => (b === null ? 'var(--trunk)' : `var(--b${b})`);
const SERIES: (number | null)[] = [null, ...family.branches.map((b) => b.index)];

/** Stacked columns: how many people each generation holds, split by branch. */
export function GenerationsChart() {
  const i18n = useI18n();
  const { t } = i18n;
  const [hover, setHover] = useState<number | null>(null);
  const data = useMemo(() => Array.from({ length: family.generations }, (_, i) => {
    const g = i + 1;
    const people = family.people.filter((p) => p.gen === g);
    return { g, total: people.length, parts: SERIES.map((b) => ({ b, n: people.filter((p) => p.branch === b).length })) };
  }), []);
  const W = 640, H = 300, padL = 34, padB = 30, padT = 24;
  const max = Math.ceil(Math.max(...data.map((d) => d.total)) / 20) * 20;
  const colW = (W - padL) / data.length;
  const barW = Math.min(46, colW * 0.62);
  const y = (v: number) => H - padB - (v / max) * (H - padB - padT);
  const label = (b: number | null) => (b === null ? t.trunk : i18n.name(family.byId.get(family.branches[b].headId)!));
  const active = hover !== null ? data[hover] : null;

  return (
    <div className="chart-card">
      <h3>{t.gensTitle}</h3>
      <p>{t.gensLede}</p>
      <div className="legend">
        {SERIES.map((b) => <span key={String(b)}><i style={{ background: seriesColor(b) }} />{label(b)}</span>)}
      </div>
      <div style={{ position: 'relative' }}>
        <svg className={`chart-svg ${hover !== null ? 'hovering' : ''}`} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t.gensTitle} onPointerLeave={() => setHover(null)}>
          {[0, max / 4, max / 2, (3 * max) / 4, max].map((v) => (
            <g key={v}>
              <line className="grid" x1={padL} x2={W} y1={y(v)} y2={y(v)} />
              <text className="axis-label" x={padL - 8} y={y(v)} textAnchor="end" dominantBaseline="central">{v}</text>
            </g>
          ))}
          {data.map((d, i) => {
            const x = padL + colW * i + (colW - barW) / 2;
            let acc = 0;
            const segs = d.parts.filter((s) => s.n > 0);
            return (
              <g key={d.g} className={hover === i ? 'active' : ''}>
                {segs.map((s, si) => {
                  const y0 = y(acc);
                  acc += s.n;
                  const y1 = y(acc);
                  const top = si === segs.length - 1;
                  const h = Math.max(0, y0 - y1 - (top ? 0 : 2));
                  const yy = y1 + (top ? 0 : 2);
                  const r = top ? Math.min(4, h) : 0;
                  const path = `M${x} ${yy + h} V${yy + r} Q${x} ${yy} ${x + r} ${yy} H${x + barW - r} Q${x + barW} ${yy} ${x + barW} ${yy + r} V${yy + h} Z`;
                  return <path key={String(s.b)} className="seg" d={path} fill={seriesColor(s.b)} />;
                })}
                <text x={x + barW / 2} y={y(d.total) - 8} textAnchor="middle" style={{ fill: 'var(--ink)', fontWeight: 600 }}>{d.total}</text>
                <text className="axis-label" x={x + barW / 2} y={H - padB + 18} textAnchor="middle">{ROMAN[d.g]}</text>
                <rect className="hit" x={padL + colW * i} y={padT - 20} width={colW} height={H - padB - padT + 20} onPointerEnter={() => setHover(i)} onPointerDown={() => setHover(i)} />
              </g>
            );
          })}
        </svg>
        {active && (
          <div className="tooltip" style={{ left: `${((padL + colW * (hover! + 0.5)) / W) * 100}%`, top: `${(y(active.total) / H) * 100}%` }}>
            <b>{t.inGeneration(active.g)} · {active.total}</b>
            {active.parts.filter((s) => s.n).map((s) => (
              <div className="row" key={String(s.b)}><span><i style={{ background: seriesColor(s.b) }} />{label(s.b)}</span>{s.n}</div>
            ))}
          </div>
        )}
      </div>
      <details className="data-table">
        <summary>{t.showTable}</summary>
        <table>
          <thead><tr><th>{t.generation}</th>{SERIES.map((b) => <th key={String(b)}>{label(b)}</th>)}<th>{t.total}</th></tr></thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.g}><td>{ROMAN[d.g]}</td>{d.parts.map((s) => <td key={String(s.b)}>{s.n || '—'}</td>)}<td><b>{d.total}</b></td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

/** The names that repeat most often. */
export function NamesChart() {
  const i18n = useI18n();
  const { t } = i18n;
  const [hover, setHover] = useState<string | null>(null);
  const top = useMemo(() => {
    const m = new Map<string, number[]>();
    for (const p of family.people) { if (!m.has(p.name)) m.set(p.name, []); m.get(p.name)!.push(p.id); }
    return [...m.entries()].map(([name, ids]) => ({ name, ids })).filter((x) => x.ids.length > 1)
      .sort((a, b) => b.ids.length - a.ids.length || a.name.localeCompare(b.name, 'hy')).slice(0, 10);
  }, []);
  const max = top[0]?.ids.length ?? 1;
  return (
    <div className="chart-card">
      <h3>{t.namesTitle}</h3>
      <p>{t.namesLede}</p>
      <div className="names-list" onPointerLeave={() => setHover(null)}>
        {top.map(({ name, ids }) => {
          const p = family.byId.get(ids[0])!;
          const branches = new Set(ids.map((id) => family.byId.get(id)!.branch).filter((b) => b !== null));
          return (
            <div key={name} className="name-row" style={{ position: 'relative' }} onPointerEnter={() => setHover(name)} onPointerDown={() => setHover(name)}>
              <span style={{ fontWeight: 600 }}>{i18n.name(p)}</span>
              <span className="bar" style={{ width: `${(ids.length / max) * 100}%` }} />
              <span className="n">{ids.length}</span>
              {hover === name && (
                <div className="tooltip" style={{ left: '50%', top: 0 }}>
                  <b>{i18n.name(p)} · {ids.length} {t.times}</b>
                  {[...branches].map((b) => (
                    <div className="row" key={b}><span><i style={{ background: `var(--b${b})` }} />{i18n.name(family.byId.get(family.branches[b!].headId)!)}</span>{ids.filter((id) => family.byId.get(id)!.branch === b).length}</div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
