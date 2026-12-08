import type { Family, Person } from './family';

/** Radial layout: the root in the centre, one ring per generation. Units are abstract (≈ mm on the A0 poster). */
/** Index = generation. Keep in step with tools/poster.cs. */
export const RING = [0, 0, 58, 112, 162, 206, 246, 286, 324, 362];
export const PILL_L = [0, 0, 36, 46, 36, 30, 30, 30, 30, 30];
export const PILL_T = [0, 0, 12, 13, 8.2, 6.9, 6.9, 6.9, 6.9, 6.9];
export const FONT = [0, 0, 4.6, 5.2, 4.4, 3.95, 3.95, 3.95, 3.95, 3.95];
export const MEDALLION_R = 30;
export const BAND_IN = 384;
export const BAND_OUT = 404;

export interface NodePos { id: number; angle: number; r: number; x: number; y: number; rot: number }
export interface Sector { id: number; branch: number; lo: number; hi: number }
export interface Layout {
  nodes: Map<number, NodePos>;
  slot: number;
  /** Background wedges for each sub-branch (children of the five sons). */
  subSectors: Sector[];
  /** Outer band for each of the five branches. */
  branchSectors: Sector[];
}

export const polar = (r: number, angleDeg: number) => {
  const t = (angleDeg * Math.PI) / 180;
  return { x: r * Math.sin(t), y: -r * Math.cos(t) };
};

export function computeLayout(f: Family): Layout {
  const trioHalf = 25;
  const start = trioHalf + 1.5;
  const end = 360 - trioHalf - 1.5;
  const angle = new Map<number, number>();

  // 1. Every leaf gets a slot; sub-branches and branches are separated by small gaps.
  const slots: [number, number][] = [];
  let cur = 0;
  let lastBranch = -1;
  let lastSub = -1;
  const leaves = (p: Person) => {
    if (p.gen === 4) {
      if (lastSub !== -1) cur += p.branch !== lastBranch ? 1.9 : 0.7;
      lastSub = p.id;
      lastBranch = p.branch!;
    }
    if (p.children.length === 0) { slots.push([p.id, cur]); cur += 1; return; }
    p.children.forEach((c) => leaves(f.byId.get(c)!));
  };
  for (const b of f.branches) {
    const head = f.byId.get(b.headId)!;
    if (head.children.length === 0) { slots.push([head.id, cur]); cur += 1; }
    else head.children.forEach((c) => leaves(f.byId.get(c)!));
  }
  const slot = (end - start) / (cur - 1);
  for (const [id, s] of slots) angle.set(id, start + s * slot);

  // 2. Parents sit in the middle of their children.
  const place = (p: Person): number => {
    if (p.children.length) {
      const a = p.children.map((c) => place(f.byId.get(c)!));
      angle.set(p.id, (Math.min(...a) + Math.max(...a)) / 2);
    }
    return angle.get(p.id)!;
  };
  f.branches.forEach((b) => place(f.byId.get(b.headId)!));

  // 3. The trunk: root in the centre, ՇԱՀԻՆ at the bottom, the other three at the top (like the original).
  const root = f.byId.get(f.rootId)!;
  angle.set(root.id, 0);
  const others = root.children.filter((c) => c !== f.trunkId);
  angle.set(f.trunkId, 180);
  const spread = [-19, 0, 19];
  others.forEach((id, i) => angle.set(id, others.length === 3 ? spread[i] : (i - (others.length - 1) / 2) * 19));

  const nodes = new Map<number, NodePos>();
  for (const p of f.people) {
    const a = angle.get(p.id)!;
    const r = p.gen === 1 ? 0 : RING[p.gen];
    const { x, y } = polar(r, a);
    const n = ((a % 360) + 360) % 360;
    const rot = n <= 180 || n > 335 ? n - 90 : n + 90;
    nodes.set(p.id, { id: p.id, angle: a, r, x, y, rot });
  }

  const leafRange = (id: number): [number, number] => {
    const ids: number[] = [];
    const walk = (i: number) => { const p = f.byId.get(i)!; if (!p.children.length) ids.push(i); p.children.forEach(walk); };
    walk(id);
    const as = ids.map((i) => angle.get(i)!);
    return [Math.min(...as) - slot * 0.8, Math.max(...as) + slot * 0.8];
  };
  const subSectors: Sector[] = [];
  const branchSectors: Sector[] = [];
  for (const b of f.branches) {
    const head = f.byId.get(b.headId)!;
    const [lo, hi] = leafRange(head.id);
    branchSectors.push({ id: head.id, branch: b.index, lo, hi });
    for (const c of head.children.length ? head.children : [head.id]) {
      const [l, h] = leafRange(c);
      subSectors.push({ id: c, branch: b.index, lo: l, hi: h });
    }
  }
  return { nodes, slot, subSectors, branchSectors };
}

/** SVG path for an annular wedge between radii r0..r1 and angles a0..a1 (degrees, clockwise from top). */
export function wedgePath(r0: number, r1: number, a0: number, a1: number): string {
  const large = a1 - a0 > 180 ? 1 : 0;
  const p = (r: number, a: number) => { const q = polar(r, a); return `${q.x.toFixed(2)} ${q.y.toFixed(2)}`; };
  return `M${p(r0, a0)} L${p(r1, a0)} A${r1} ${r1} 0 ${large} 1 ${p(r1, a1)} L${p(r0, a1)} A${r0} ${r0} 0 ${large} 0 ${p(r0, a0)} Z`;
}

/** Elbow link: radial out from the parent, along an arc, radial in to the child. */
export function linkPath(f: Family, l: Layout, parentId: number, childId: number): string {
  const parent = f.byId.get(parentId)!;
  const child = f.byId.get(childId)!;
  const pa = l.nodes.get(parentId)!.angle;
  const ca = l.nodes.get(childId)!.angle;
  const rOut = parent.gen === 1 ? MEDALLION_R : RING[parent.gen] + PILL_L[parent.gen] / 2;
  const rIn = RING[child.gen] - PILL_L[child.gen] / 2;
  const fmt = (r: number, a: number) => { const q = polar(r, a); return `${q.x.toFixed(2)} ${q.y.toFixed(2)}`; };
  if (parent.gen === 1) return `M${fmt(rOut, ca)} L${fmt(rIn, ca)}`;
  const rm = (rOut + rIn) / 2;
  const sweep = ca > pa ? 1 : 0;
  const arc = Math.abs(ca - pa) < 0.01 ? '' : ` A${rm} ${rm} 0 ${Math.abs(ca - pa) > 180 ? 1 : 0} ${sweep} ${fmt(rm, ca)}`;
  return `M${fmt(rOut, pa)} L${fmt(rm, pa)}${arc} L${fmt(rIn, ca)}`;
}
