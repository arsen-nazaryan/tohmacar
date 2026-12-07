import raw from '../data/family.json';
import { armenianKey, latinKey, titleCase, toLatin } from './armenian';

export interface RawPerson { id: number; name: string; year?: number; parent: number | null; order: number }

export interface Person {
  id: number;
  /** Original spelling, upper case, exactly as in the source document. */
  name: string;
  /** "Հարություն" */
  display: string;
  /** "Harutyun" */
  latin: string;
  year?: number;
  parentId: number | null;
  children: number[];
  /** 1 = ՇԱՀԲԱԶ, 2 = ՇԱՀԻՆ ..., 8 = youngest generation */
  gen: number;
  /** Index of the branch (one of the five sons of ՇԱՀԻՆ), or null for the trunk. */
  branch: number | null;
  descendants: number;
  hyKey: string;
  latKey: string;
}

export interface Branch { index: number; headId: number; size: number }

export interface Family {
  people: Person[];
  byId: Map<number, Person>;
  rootId: number;
  trunkId: number; // ՇԱՀԻՆ
  branches: Branch[];
  generations: number;
  updated: string;
}

export function buildFamily(list: RawPerson[], updated = ''): Family {
  const byId = new Map<number, Person>();
  for (const r of list) {
    byId.set(r.id, {
      id: r.id, name: r.name, display: titleCase(r.name), latin: toLatin(r.name), year: r.year,
      parentId: r.parent, children: [], gen: 0, branch: null, descendants: 0,
      hyKey: armenianKey(r.name), latKey: latinKey(toLatin(r.name)),
    });
  }
  const orderOf = new Map(list.map((r) => [r.id, r.order]));
  for (const p of byId.values()) if (p.parentId !== null) byId.get(p.parentId)!.children.push(p.id);
  for (const p of byId.values()) p.children.sort((a, b) => orderOf.get(a)! - orderOf.get(b)!);

  const root = [...byId.values()].find((p) => p.parentId === null)!;
  const walk = (id: number, gen: number, branch: number | null): number => {
    const p = byId.get(id)!;
    p.gen = gen;
    p.branch = branch;
    p.descendants = p.children.reduce((sum, c) => sum + walk(c, gen + 1, branch) + 1, 0);
    return p.descendants;
  };
  // The trunk (ՇԱՀԻՆ) is the child of the root that has descendants.
  const trunk = root.children.map((c) => byId.get(c)!).find((c) => c.children.length > 0)!;
  root.gen = 1;
  for (const c of root.children) walk(c, 2, null);
  trunk.children.forEach((sonId, i) => walk(sonId, 3, i));
  root.descendants = byId.size - 1;

  const people = [...byId.values()];
  return {
    people,
    byId,
    rootId: root.id,
    trunkId: trunk.id,
    branches: trunk.children.map((headId, index) => ({ index, headId, size: byId.get(headId)!.descendants + 1 })),
    generations: Math.max(...people.map((p) => p.gen)),
    updated,
  };
}

export const family: Family = buildFamily(raw.people as RawPerson[], raw.updated);

/** Ancestors from the father up to the root. */
export function ancestors(f: Family, id: number): Person[] {
  const out: Person[] = [];
  let cur = f.byId.get(id)!;
  while (cur.parentId !== null) {
    cur = f.byId.get(cur.parentId)!;
    out.push(cur);
  }
  return out;
}

export function siblings(f: Family, id: number): Person[] {
  const p = f.byId.get(id)!;
  if (p.parentId === null) return [];
  return f.byId.get(p.parentId)!.children.filter((c) => c !== id).map((c) => f.byId.get(c)!);
}

/** All ids on the path root -> id (inclusive). */
export function lineageIds(f: Family, id: number): Set<number> {
  return new Set([id, ...ancestors(f, id).map((a) => a.id)]);
}

export const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
