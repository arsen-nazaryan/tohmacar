// Converts data/people.tsv (extracted from the original AutoCAD PDF and corrected by hand)
// into src/data/family.json used by the site.
//
// people.tsv columns: id, gen_row_top, name, year, parent_id, x
//  - `x` is the horizontal position in the original drawing; it keeps siblings in the original order.
//  - In the original drawing ՊԵՏՐՈՍ is drawn above ՇԱՀԲԱԶ and ԹՈՎՄԱՍ / ԱԶԻԶ beside him.
//    They are shown linked to ՇԱՀԲԱԶ, exactly as in the original.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const rows = readFileSync(resolve(root, 'data/people.tsv'), 'utf8')
  .split(/\r?\n/)
  .slice(1)
  .filter(Boolean)
  .map((line) => {
    const [id, , name, year, parent, x] = line.split('\t');
    return { id: +id, name: name.trim(), year: year ? +year : undefined, parent: +parent, x: +x.replace(',', '.') };
  });

const byName = (name) => {
  const found = rows.filter((r) => r.name === name && r.year);
  if (found.length !== 1) throw new Error(`Expected exactly one dated ${name}`);
  return found[0];
};
const shahbaz = byName('ՇԱՀԲԱԶ');
shahbaz.parent = -1;
for (const n of ['ԹՈՎՄԱՍ', 'ՊԵՏՐՈՍ', 'ԱԶԻԶ']) byName(n).parent = shahbaz.id;

const ids = new Set(rows.map((r) => r.id));
for (const r of rows) {
  if (r.parent !== -1 && !ids.has(r.parent)) throw new Error(`Broken parent for ${r.id} ${r.name}`);
}
// Siblings keep the left-to-right order of the original drawing.
// Shahbaz's children: Shahin first, then Tovmas, Petros, Aziz (by year).
const order = new Map();
const groups = new Map();
for (const r of rows) {
  if (!groups.has(r.parent)) groups.set(r.parent, []);
  groups.get(r.parent).push(r);
}
for (const [parent, kids] of groups) {
  if (parent === shahbaz.id) kids.sort((a, b) => (a.name === 'ՇԱՀԻՆ' ? -1 : b.name === 'ՇԱՀԻՆ' ? 1 : a.year - b.year));
  else kids.sort((a, b) => a.x - b.x);
  kids.forEach((k, i) => order.set(k.id, i));
}

const people = rows
  .map((r) => ({ id: r.id, name: r.name, ...(r.year ? { year: r.year } : {}), parent: r.parent === -1 ? null : r.parent, order: order.get(r.id) }))
  .sort((a, b) => a.id - b.id);

writeFileSync(resolve(root, 'src/data/family.json'), JSON.stringify({ updated: '2026-12-08', people }, null, 1) + '\n');
console.log(`family.json: ${people.length} people`);
