import { genitive } from './armenian';
import { ancestors, type Family, type Person } from './family';

export interface Kinship {
  /** Generations from "me" up to the common ancestor. */
  up: number;
  /** Generations from the common ancestor down to the other person. */
  down: number;
  common: Person;
  hy: string;
  en: string;
}

const ORD_EN = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh'];
const TIMES_EN = ['', 'once', 'twice', 'three times', 'four times', 'five times', 'six times'];

function englishTerm(up: number, down: number): string {
  if (up === 0 && down === 0) return 'you';
  if (down === 0) return up === 1 ? 'your father' : up === 2 ? 'your grandfather' : `your ${'great-'.repeat(up - 2)}grandfather`;
  if (up === 0) return down === 1 ? 'your son' : down === 2 ? 'your grandson' : `your ${'great-'.repeat(down - 2)}grandson`;
  if (up === 1 && down === 1) return 'your brother';
  if (down === 1) return up === 2 ? 'your uncle' : `your ${'great-'.repeat(up - 2)}uncle`;
  if (up === 1) return down === 2 ? 'your nephew' : `your ${'great-'.repeat(down - 3)}grandnephew`;
  const degree = Math.min(up, down) - 1;
  const removed = Math.abs(up - down);
  return `your ${ORD_EN[degree] ?? `${degree}th`} cousin${removed ? ` ${TIMES_EN[removed] ?? `${removed} times`} removed` : ''}`;
}

function armenianTerm(up: number, down: number): string | null {
  const key = `${up}:${down}`;
  const table: Record<string, string> = {
    '0:0': 'Դուք եք',
    '1:0': 'Ձեր հայրը',
    '2:0': 'Ձեր պապը',
    '3:0': 'Ձեր պապի հայրը',
    '0:1': 'Ձեր որդին',
    '0:2': 'Ձեր թոռը',
    '0:3': 'Ձեր ծոռը',
    '1:1': 'Ձեր եղբայրը',
    '2:1': 'Ձեր հորեղբայրը',
    '3:1': 'Ձեր պապի եղբայրը',
    '1:2': 'Ձեր եղբորորդին',
    '1:3': 'Ձեր եղբոր թոռը',
    '2:2': 'Ձեր հորեղբորորդին',
    '2:3': 'Ձեր հորեղբորորդու որդին',
    '3:2': 'Ձեր հոր հորեղբորորդին',
  };
  if (table[key]) return table[key];
  if (down === 0) return `Ձեր նախնին՝ ${up} սերունդ վերև`;
  if (up === 0) return `Ձեր ժառանգը՝ ${down} սերունդ ներքև`;
  return null;
}

export function kinship(f: Family, meId: number, otherId: number): Kinship {
  const mine = [f.byId.get(meId)!, ...ancestors(f, meId)];
  const theirs = [f.byId.get(otherId)!, ...ancestors(f, otherId)];
  const theirIndex = new Map(theirs.map((p, i) => [p.id, i]));
  let up = 0;
  while (!theirIndex.has(mine[up].id)) up++;
  const common = mine[up];
  const down = theirIndex.get(common.id)!;
  const hy = armenianTerm(up, down) ?? `Ձեր ազգականը՝ ${genitive(common.name)} շառավիղից`;
  return { up, down, common, hy, en: englishTerm(up, down) };
}
