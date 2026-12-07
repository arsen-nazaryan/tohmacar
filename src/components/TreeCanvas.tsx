import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from 'react';
import { select } from 'd3-selection';
import 'd3-transition';
import { zoom, zoomIdentity, type ZoomBehavior } from 'd3-zoom';
import { family, lineageIds, ROMAN, type Person } from '../lib/family';
import { lineageText, useI18n } from '../lib/i18n';
import {
  BAND_IN, BAND_OUT, computeLayout, FONT, linkPath, MEDALLION_R, PILL_L, PILL_T, polar, RING, wedgePath,
} from '../lib/layout';
import { prefersReducedMotion } from '../hooks/useApp';

export interface TreeControls {
  zoomBy: (k: number) => void;
  fit: () => void;
  focus: (id: number) => void;
  focusBranch: (b: number) => void;
}

interface Insets { top: number; right: number; bottom: number; left: number }

interface Props {
  selectedId: number | null;
  meId: number | null;
  branch: number | null;
  gen: number | null;
  insets: Insets;
  onSelect: (id: number) => void;
  controlsRef: RefObject<TreeControls | null>;
}

const layout = computeLayout(family);
const EXTENT = BAND_OUT + 12;

const fillFor = (p: Person) => {
  const c = p.branch === null ? 'var(--trunk)' : `var(--b${p.branch})`;
  if (p.gen === 2) return p.id === family.trunkId ? { fill: 'var(--trunk)', stroke: 'var(--gold)', text: 'var(--bg)' } : { fill: 'var(--surface)', stroke: 'var(--trunk)', text: 'var(--trunk)' };
  if (p.gen <= 4) return { fill: c, stroke: c, text: `var(--on-b${p.branch})` };
  const mix = p.gen === 5 ? 30 : p.gen === 6 ? 19 : p.gen === 7 ? 10 : 0;
  return {
    fill: mix ? `color-mix(in oklab, ${c} ${mix}%, var(--surface))` : 'var(--surface)',
    stroke: c,
    text: `color-mix(in oklab, ${c} 55%, var(--ink))`,
  };
};

export function TreeCanvas({ selectedId, meId, branch, gen, insets, onSelect, controlsRef }: Props) {
  const i18n = useI18n();
  const svgRef = useRef<SVGSVGElement>(null);
  const gRef = useRef<SVGGElement>(null);
  const zoomRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const insetsRef = useRef(insets);
  insetsRef.current = insets;
  const fittedRef = useRef(false);

  // ---------- zoom behaviour (a layout effect, so it exists before the first fit below) ----------
  useLayoutEffect(() => {
    const svg = select(svgRef.current!);
    const z = zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.2, 12])
      .clickDistance(6)
      .tapDistance(12)
      .on('zoom', (e) => gRef.current?.setAttribute('transform', e.transform.toString()));
    zoomRef.current = z;
    svg.call(z).on('dblclick.zoom', null);
    return () => { svg.on('.zoom', null); };
  }, []);

  const view = () => {
    const el = svgRef.current!;
    const { width, height } = el.getBoundingClientRect();
    const i = insetsRef.current;
    const w = Math.max(80, width - i.left - i.right);
    const h = Math.max(80, height - i.top - i.bottom);
    return { cx: i.left + w / 2, cy: i.top + h / 2, w, h };
  };

  const apply = useCallback((t: ReturnType<typeof zoomIdentity.translate>, animate = true) => {
    const svg = select(svgRef.current!);
    if (animate && !prefersReducedMotion()) svg.transition().duration(700).call(zoomRef.current!.transform, t);
    else svg.call(zoomRef.current!.transform, t);
  }, []);

  const fitBox = useCallback((x0: number, y0: number, x1: number, y1: number, animate = true, maxK = 6) => {
    const v = view();
    const k = Math.min(maxK, v.w / (x1 - x0), v.h / (y1 - y0));
    apply(zoomIdentity.translate(v.cx - k * (x0 + x1) / 2, v.cy - k * (y0 + y1) / 2).scale(k), animate);
  }, [apply]);

  const fit = useCallback((animate = true) => fitBox(-EXTENT, -EXTENT, EXTENT, EXTENT, animate), [fitBox]);

  const focus = useCallback((id: number, animate = true) => {
    const n = layout.nodes.get(id);
    if (!n) return;
    const v = view();
    const cur = select(svgRef.current!).property('__zoom') as { k: number } | undefined;
    const base = Math.min(v.w, v.h) / (2 * EXTENT);
    const k = Math.max(cur?.k ?? 1, base * 2.6, 1.1);
    apply(zoomIdentity.translate(v.cx - k * n.x, v.cy - k * n.y).scale(Math.min(k, 6)), animate);
  }, [apply]);

  const focusBranch = useCallback((b: number) => {
    const ids = family.people.filter((p) => p.branch === b).map((p) => layout.nodes.get(p.id)!);
    const sector = layout.branchSectors[b];
    const pts = [...ids.map((n) => [n.x, n.y]), ...[sector.lo, (sector.lo + sector.hi) / 2, sector.hi].map((a) => { const q = polar(BAND_OUT, a); return [q.x, q.y]; })];
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    fitBox(Math.min(...xs) - 20, Math.min(...ys) - 20, Math.max(...xs) + 20, Math.max(...ys) + 20);
  }, [fitBox]);

  useEffect(() => {
    controlsRef.current = {
      zoomBy: (k) => select(svgRef.current!).transition().duration(prefersReducedMotion() ? 0 : 250).call(zoomRef.current!.scaleBy, k),
      fit: () => fit(true),
      focus: (id) => focus(id, true),
      focusBranch,
    };
  }, [controlsRef, fit, focus, focusBranch]);

  // First fit (and focus the selected person if the page opened with one).
  useLayoutEffect(() => {
    if (fittedRef.current) return;
    fittedRef.current = true;
    fit(false);
    if (selectedId !== null) setTimeout(() => focus(selectedId, true), 250);
    else if (branch !== null) setTimeout(() => focusBranch(branch), 250);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Selecting someone (search, panel links) brings them into view.
  const prevSel = useRef(selectedId);
  useEffect(() => {
    if (selectedId !== null && selectedId !== prevSel.current) focus(selectedId);
    prevSel.current = selectedId;
  }, [selectedId, focus]);

  // Refit when the window size changes, unless someone is selected.
  useEffect(() => {
    const ro = new ResizeObserver(() => { if (prevSel.current === null) fit(false); });
    ro.observe(svgRef.current!);
    return () => ro.disconnect();
  }, [fit]);

  // ---------- highlighting ----------
  const on = useMemo(() => {
    if (selectedId === null) return null;
    const s = lineageIds(family, selectedId);
    family.byId.get(selectedId)!.children.forEach((c) => s.add(c));
    return s;
  }, [selectedId]);
  const mine = useMemo(() => (meId === null ? null : lineageIds(family, meId)), [meId]);
  const isOff = (p: Person) => (branch !== null && p.branch !== null && p.branch !== branch) || (gen !== null && p.gen !== gen && p.gen > 1);

  // Shrink a label only if it would overflow its pill (long Latin names).
  useLayoutEffect(() => {
    gRef.current?.querySelectorAll<SVGTextElement>('text[data-w]').forEach((t) => {
      t.removeAttribute('textLength');
      const max = +t.dataset.w!;
      if (t.getComputedTextLength() > max) { t.setAttribute('textLength', String(max)); t.setAttribute('lengthAdjust', 'spacingAndGlyphs'); }
    });
  }, [i18n.lang]);

  const root = family.byId.get(family.rootId)!;
  const roman = (g: number) => ROMAN[g];

  return (
    <svg ref={svgRef} className="tree-svg" role="img" aria-label={i18n.t.navTree}>
      <g ref={gRef}>
        <g className={selectedId !== null ? 'is-dim' : ''}>
          {/* sub-branch wedges */}
          {layout.subSectors.map((s, i) => (
            <path
              key={s.id}
              className={`t-wedge ${branch !== null && s.branch !== branch ? 'off' : ''}`}
              d={wedgePath(RING[4] - PILL_L[4] / 2 - 3, BAND_IN - 2, s.lo, s.hi)}
              fill={`color-mix(in oklab, var(--b${s.branch}) ${i % 2 ? 6 : 10}%, var(--bg))`}
            />
          ))}
          {/* branch band with names */}
          {layout.branchSectors.map((s) => {
            const head = family.byId.get(s.id)!;
            const rm = (BAND_IN + BAND_OUT) / 2;
            const mid = (s.lo + s.hi) / 2;
            const bottom = mid > 90 && mid < 270;
            const span = Math.min(70, s.hi - s.lo);
            const rr = bottom ? rm + 2.3 : rm - 2.3;
            const a = polar(rr, bottom ? mid + span / 2 : mid - span / 2);
            const b = polar(rr, bottom ? mid - span / 2 : mid + span / 2);
            const label = i18n.lang === 'hy' ? i18n.t.branchOf(head.name).toLocaleUpperCase('hy') : head.latin.toUpperCase();
            const arcLen = (rm * (s.hi - s.lo) * Math.PI) / 180;
            return (
              <g key={s.id} className={`t-wedge ${branch !== null && s.branch !== branch ? 'off' : ''}`}>
                <path d={wedgePath(BAND_IN, BAND_OUT, s.lo, s.hi)} fill={`var(--b${s.branch})`} />
                <path id={`band-${s.id}`} d={`M${a.x} ${a.y} A${rr} ${rr} 0 0 ${bottom ? 0 : 1} ${b.x} ${b.y}`} fill="none" />
                <text fontSize="6.4" fontWeight="600" letterSpacing="1.6" fill={`var(--on-b${s.branch})`}>
                  <textPath href={`#band-${s.id}`} startOffset="50%" textAnchor="middle">
                    {arcLen > label.length * 5.2 + 20 ? label : (i18n.lang === 'hy' ? head.name : head.latin.toUpperCase())}
                  </textPath>
                </text>
              </g>
            );
          })}
          {/* generation labels in the empty top wedge */}
          {[3, 4, 5, 6, 7, 8].map((g) => (
            <g key={g} className="gen-ring-label" textAnchor="middle">
              <text y={-RING[g] - 0.6} fontSize="6" fontWeight="300">{roman(g)}</text>
              <text y={-RING[g] + 4.6} fontSize="3.1" letterSpacing="0.4">{i18n.t.genShort.toLocaleUpperCase(i18n.lang === 'hy' ? 'hy' : 'en')}</text>
            </g>
          ))}
          {/* links */}
          {family.people.filter((p) => p.parentId !== null).map((p) => {
            const parent = family.byId.get(p.parentId!)!;
            const color = parent.gen <= 2 ? 'var(--trunk)' : `var(--b${parent.branch})`;
            const w = parent.gen <= 2 ? 1.1 : parent.gen === 3 ? 0.9 : parent.gen === 4 ? 0.7 : 0.55;
            const cls = ['t-link', on?.has(p.id) && on.has(parent.id) ? 'on' : '', mine?.has(p.id) ? 'me-path' : '', isOff(p) ? 'off' : ''].join(' ');
            return <path key={p.id} className={cls} d={linkPath(family, layout, parent.id, p.id)} stroke={color} strokeWidth={w} strokeOpacity={0.85} />;
          })}
          {/* the root */}
          <g className={`t-node ${on?.has(root.id) ? 'on' : ''} ${selectedId === root.id ? 'sel' : ''}`} onClick={() => onSelect(root.id)} role="button" aria-label={i18n.name(root)}>
            <title>{`${i18n.name(root)} (${root.year})`}</title>
            <circle r={MEDALLION_R} fill="var(--trunk)" stroke="var(--gold)" strokeWidth={1.6} />
            <circle r={MEDALLION_R - 3} fill="none" stroke="var(--gold)" strokeWidth={0.4} />
            <text y={-3} textAnchor="middle" dominantBaseline="central" fontSize="7" fontWeight="700" fill="var(--bg)" letterSpacing="0.4">{i18n.name(root)}</text>
            <text y={6} textAnchor="middle" dominantBaseline="central" fontSize="5" fontWeight="300" fill="var(--gold)" letterSpacing="1">{root.year}</text>
          </g>
          {/* people */}
          {family.people.filter((p) => p.gen > 1).map((p) => {
            const n = layout.nodes.get(p.id)!;
            const L = PILL_L[p.gen];
            const T = PILL_T[p.gen];
            const c = fillFor(p);
            const cls = ['t-node', on?.has(p.id) ? 'on' : '', selectedId === p.id ? 'sel' : '', meId === p.id ? 'me' : '', isOff(p) ? 'off' : ''].join(' ');
            const label = i18n.name(p);
            return (
              <g key={p.id} className={cls} transform={`translate(${n.x.toFixed(2)} ${n.y.toFixed(2)}) rotate(${n.rot.toFixed(2)})`}
                onClick={() => onSelect(p.id)} role="button" aria-label={`${label}, ${lineageText(family, p, i18n)}`}>
                <title>{`${label}${p.year ? ` (${p.year})` : ''} — ${lineageText(family, p, i18n)}`}</title>
                <rect x={-L / 2} y={-T / 2} width={L} height={T} rx={T / 2} fill={c.fill} stroke={c.stroke} strokeWidth={p.gen <= 4 ? 0.6 : 0.45} />
                {p.year ? (
                  <>
                    <text y={-1.9} textAnchor="middle" dominantBaseline="central" fontSize={FONT[p.gen]} fontWeight="700" fill={c.text} data-w={L - 5}>{label}</text>
                    <text y={3.4} textAnchor="middle" dominantBaseline="central" fontSize="3.3" fill={c.text} fillOpacity={0.85} letterSpacing="0.6">{p.year}</text>
                  </>
                ) : (
                  <text textAnchor="middle" dominantBaseline="central" fontSize={FONT[p.gen]} fontWeight={p.gen <= 4 ? 700 : 600} fill={c.text} data-w={L - 4.5}>{label}</text>
                )}
                {meId === p.id && <circle cx={L / 2 - 0.5} cy={-T / 2 + 0.5} r={2.6} fill="var(--gold)" stroke="var(--surface)" strokeWidth={0.6} />}
              </g>
            );
          })}
        </g>
      </g>
    </svg>
  );
}
