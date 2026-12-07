import { describe, expect, it } from 'vitest';
import { genitive, latinKey, titleCase, toLatin } from './armenian';
import { ancestors, family } from './family';
import { kinship } from './kinship';
import { computeLayout } from './layout';
import { search, SEARCH_EXAMPLES } from './search';

const f = family;
const named = (name: string) => f.people.filter((p) => p.name === name);
// Արսեն, son of Սամվել, son of Արշամ (Նազար's branch)
const arsen = named('ԱՐՍԵՆ').find((p) => f.byId.get(p.parentId!)!.name === 'ՍԱՄՎԵԼ' && f.byId.get(f.byId.get(p.parentId!)!.parentId!)!.name === 'ԱՐՇԱՄ')!;

describe('Armenian text', () => {
  it('title-cases names', () => {
    expect(titleCase('ՀԱՐՈՒԹՅՈՒՆ')).toBe('Հարություն');
    expect(titleCase('ԵՂՈ')).toBe('Եղո');
  });
  it('transliterates to Latin', () => {
    expect(toLatin('ՀԱՐՈՒԹՅՈՒՆ')).toBe('Harutyun');
    expect(toLatin('ԵՂՈ')).toBe('Yegho');
    expect(toLatin('ՀՈՎՀԱՆՆԵՍ')).toBe('Hovhannes');
    expect(toLatin('ԽԱՉԱՏՈՒՐ')).toBe('Khachatur');
    expect(toLatin('ՂԱԶԱՐ')).toBe('Ghazar');
    expect(toLatin('ԺՈՐԱ')).toBe('Zhora');
    expect(toLatin('ՕՀԱՆ')).toBe('Ohan');
    expect(toLatin('ՇԱՀԲԱԶ')).toBe('Shahbaz');
  });
  it('builds forgiving Latin keys', () => {
    expect(latinKey('Haroutioun')).toBe(latinKey('Harutyun'));
    expect(latinKey('Ovanes')).toBe(latinKey('Hovhannes'));
    expect(latinKey('Xachatur')).toBe(latinKey('Khachatur'));
  });
  it('forms the genitive', () => {
    expect(genitive('ՍԱՄՎԵԼ')).toBe('Սամվելի');
    expect(genitive('ԵՂՈ')).toBe('Եղոյի');
    expect(genitive('ԺՈՐԱ')).toBe('Ժորայի');
  });
});

describe('family data', () => {
  it('matches the corrected source', () => {
    expect(f.people.length).toBe(267);
    expect(f.generations).toBe(8);
    expect(f.byId.get(f.rootId)!.name).toBe('ՇԱՀԲԱԶ');
    expect(f.byId.get(f.trunkId)!.name).toBe('ՇԱՀԻՆ');
    expect(f.branches.map((b) => f.byId.get(b.headId)!.name)).toEqual(['ՄՈՒՍԱԽԱՆ', 'ԳՐԻԳՈՐ', 'ՂԱԶԱՐ', 'ՆԱԶԱՐ', 'ՀԱՐՈՒԹՅՈՒՆ']);
    expect(f.branches.map((b) => b.size)).toEqual([7, 19, 44, 94, 98]);
  });
  it('applies the confirmed corrections', () => {
    const names = new Set(f.people.map((p) => p.name));
    for (const wrong of ['ԳԻՐՇԱ', 'ԳԻՐԳՈՐ', 'ԳԻՐԳ']) expect(names.has(wrong)).toBe(false);
    const vanush = named('ՎԱՆՈՒՇ')[0];
    expect(vanush.children.filter((c) => f.byId.get(c)!.name === 'ՌԱՖԻԿ').length).toBe(1);
  });
  it('knows the compiler’s line', () => {
    expect(arsen).toBeDefined();
    expect(ancestors(f, arsen.id).map((a) => a.name)).toEqual(['ՍԱՄՎԵԼ', 'ԱՐՇԱՄ', 'ԳԵՎՈՐԳ', 'ՆԱԶԱՐ', 'ՇԱՀԻՆ', 'ՇԱՀԲԱԶ']);
  });
});

describe('search', () => {
  it('narrows by father and by surname', () => {
    expect(search(f, 'Արսեն Սամվելի')[0].person.id).toBe(arsen.id);
    expect(search(f, 'arsen samvel')[0].person.id).toBe(arsen.id);
    expect(search(f, 'Արսեն Նազարյան').map((h) => h.person.id)).toContain(arsen.id);
  });
  it('finds someone for every example query shown to visitors', () => {
    for (const q of [...SEARCH_EXAMPLES.hy, ...SEARCH_EXAMPLES.en]) expect(search(f, q).length, q).toBeGreaterThan(0);
    expect(search(f, 'Gagik Aramayis')[0].matchedAncestors.length).toBe(1);
  });
  it('accepts the surname first, as in official documents', () => {
    expect(search(f, 'Նազարյան Արսեն Սամվելի')[0].person.id).toBe(arsen.id);
    expect(search(f, 'Nazaryan Arsen').map((h) => h.person.id)).toContain(arsen.id);
    expect(search(f, 'Նազարյան')[0].person.name).toBe('ՆԱԶԱՐ');
  });
  it('tolerates spelling variants', () => {
    expect(search(f, 'haroutioun')[0].person.name).toBe('ՀԱՐՈՒԹՅՈՒՆ');
    expect(search(f, 'ovanes')[0].person.name).toBe('ՀՈՎՀԱՆՆԵՍ');
    expect(search(f, 'ղազ')[0].person.name).toBe('ՂԱԶԱՐ');
  });
});

describe('kinship', () => {
  const samvel = f.byId.get(arsen.parentId!)!;
  const arsham = f.byId.get(samvel.parentId!)!;
  it('names direct and collateral relatives', () => {
    expect(kinship(f, arsen.id, samvel.id).hy).toBe('Ձեր հայրը');
    expect(kinship(f, arsen.id, arsham.id).hy).toBe('Ձեր պապը');
    const brother = samvel.children.find((c) => c !== arsen.id)!;
    expect(kinship(f, arsen.id, brother).en).toBe('your brother');
    const uncle = arsham.children.find((c) => c !== samvel.id)!;
    expect(kinship(f, arsen.id, uncle).hy).toBe('Ձեր հորեղբայրը');
    expect(kinship(f, arsen.id, f.rootId).up).toBe(6);
  });
});

describe('layout', () => {
  it('places everyone without overlaps on a ring', () => {
    const l = computeLayout(f);
    expect(l.nodes.size).toBe(267);
    for (let g = 3; g <= 8; g++) {
      const a = f.people.filter((p) => p.gen === g).map((p) => l.nodes.get(p.id)!.angle).sort((x, y) => x - y);
      for (let i = 1; i < a.length; i++) expect(a[i] - a[i - 1]).toBeGreaterThan(l.slot * 0.99);
    }
  });
});
