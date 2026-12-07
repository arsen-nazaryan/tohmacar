import { useEffect, useRef, useState } from 'react';
import { family } from '../lib/family';
import { useI18n } from '../lib/i18n';
import { href, navigate, useApp, useMediaQuery } from '../hooks/useApp';
import { IconFit, IconMinus, IconPlus, IconTarget } from './Icons';
import { PersonPanel } from './PersonPanel';
import { SearchBox } from './Search';
import { TreeCanvas, type TreeControls } from './TreeCanvas';

export function BranchChips({ value, onChange }: { value: number | null; onChange: (b: number | null) => void }) {
  const i18n = useI18n();
  return (
    <>
      <button className="chip" aria-pressed={value === null} onClick={() => onChange(null)}>{i18n.t.allBranches}</button>
      {family.branches.map((b) => {
        const head = family.byId.get(b.headId)!;
        return (
          <button key={b.index} className="chip" aria-pressed={value === b.index} onClick={() => onChange(value === b.index ? null : b.index)}>
            <span className="dot" style={{ background: `var(--b${b.index})` }} />{i18n.name(head)}
          </button>
        );
      })}
    </>
  );
}

export function GenSelect({ value, onChange }: { value: number | null; onChange: (g: number | null) => void }) {
  const { t } = useI18n();
  return (
    <select className="gen-select" aria-label={t.generation} value={value ?? ''} onChange={(e) => onChange(e.target.value ? +e.target.value : null)}>
      <option value="">{t.allGenerations}</option>
      {Array.from({ length: family.generations }, (_, i) => i + 1).map((g) => (
        <option key={g} value={g}>{t.inGeneration(g)} · {family.people.filter((p) => p.gen === g).length}</option>
      ))}
    </select>
  );
}

export function Explorer({ id, branch: initialBranch }: { id: number | null; branch: number | null }) {
  const i18n = useI18n();
  const { t } = i18n;
  const { meId } = useApp();
  const mobile = useMediaQuery('(max-width: 860px)');
  const controls = useRef<TreeControls | null>(null);
  const [branch, setBranch] = useState<number | null>(initialBranch);
  const [gen, setGen] = useState<number | null>(null);
  const [touched, setTouched] = useState(false);
  const selected = id !== null && family.byId.has(id) ? id : null;

  useEffect(() => { setBranch(initialBranch); }, [initialBranch]);
  useEffect(() => {
    const done = () => setTouched(true);
    window.addEventListener('wheel', done, { once: true });
    window.addEventListener('pointerdown', done, { once: true });
    return () => { window.removeEventListener('wheel', done); window.removeEventListener('pointerdown', done); };
  }, []);

  const select = (pid: number) => navigate(href.tree(pid));
  const changeBranch = (b: number | null) => {
    setBranch(b);
    if (b !== null) controls.current?.focusBranch(b);
    else controls.current?.fit();
  };

  const insets = mobile
    ? { top: 110, right: 0, bottom: selected !== null ? Math.round(window.innerHeight * 0.62) : 70, left: 0 }
    : { top: 100, right: selected !== null ? 410 : 0, bottom: 10, left: 0 };

  return (
    <div className={`explorer ${selected !== null ? 'has-panel' : ''}`}>
      <h1 className="sr-only">{t.navTree}</h1>
      <TreeCanvas selectedId={selected} meId={meId} branch={branch} gen={gen} insets={insets} onSelect={select} controlsRef={controls} />

      <div className="explorer-top">
        <SearchBox variant="compact" placeholder={t.searchShort} onPick={select} />
        <div className="filter-row" role="group" aria-label={t.branchesTitle}>
          <BranchChips value={branch} onChange={changeBranch} />
          <GenSelect value={gen} onChange={setGen} />
        </div>
      </div>

      <div className="zoom-controls">
        <button className="icon-btn" onClick={() => controls.current?.zoomBy(1.5)} aria-label={t.zoomIn} title={t.zoomIn}><IconPlus /></button>
        <button className="icon-btn" onClick={() => controls.current?.zoomBy(1 / 1.5)} aria-label={t.zoomOut} title={t.zoomOut}><IconMinus /></button>
        <button className="icon-btn" onClick={() => controls.current?.fit()} aria-label={t.resetView} title={t.resetView}><IconFit /></button>
        {meId !== null && (
          <button className="icon-btn" onClick={() => { if (selected === meId) controls.current?.focus(meId); else select(meId); }} aria-label={t.findMe} title={t.findMe} style={{ color: 'var(--gold)' }}><IconTarget /></button>
        )}
      </div>

      {!mobile && (
        <div className="tree-legend" aria-hidden="true">
          {family.branches.map((b) => (
            <span key={b.index}><i className="dot" style={{ background: `var(--b${b.index})` }} />{i18n.name(family.byId.get(b.headId)!)} · {b.size}</span>
          ))}
        </div>
      )}

      {!touched && selected === null && (
        <div className="tree-help">{mobile ? t.helpMobile : t.helpDesktop}</div>
      )}

      {selected !== null && (
        <PersonPanel id={selected} onSelect={select} onClose={() => navigate(href.tree(null, branch))} />
      )}
    </div>
  );
}
