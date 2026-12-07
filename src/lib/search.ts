import { armenianKey, editDistance, isArmenian, latinKey, suffixVariants } from './armenian';
import { ancestors, type Family, type Person } from './family';

export interface SearchHit {
  person: Person;
  score: number;
  /** Ancestors matched by the extra words of the query (e.g. the father in "Արսեն Սամվելի"). */
  matchedAncestors: number[];
}

interface Token { armenian: boolean; variants: string[]; surname: boolean }

/** Words that read as a family name (Նազարյան, Nazaryan, Nazarian). */
const SURNAME = /(յանց|յան|եան|yants|yanc|yan|ian)$/;

function tokenize(query: string): Token[] {
  return query
    .split(/[\s,.;:/\\-]+/)
    .filter(Boolean)
    .map((t) => {
      const armenian = isArmenian(t);
      const key = armenian ? armenianKey(t) : latinKey(t);
      return { armenian, variants: suffixVariants(key).filter(Boolean), surname: SURNAME.test(t.toLocaleLowerCase('hy')) };
    })
    .filter((t) => t.variants.length > 0);
}

/** How well a token matches a person's name: 0 = no match. */
function matchName(p: Person, token: Token): number {
  const key = token.armenian ? p.hyKey : p.latKey;
  let best = 0;
  for (const v of token.variants) {
    if (key === v) best = Math.max(best, 100);
    else if (key.startsWith(v)) best = Math.max(best, 60 + Math.round((v.length / key.length) * 30));
    else if (v.length >= 4) {
      const d = editDistance(key, v, v.length >= 7 ? 2 : 1);
      if (d <= (v.length >= 7 ? 2 : 1)) best = Math.max(best, 45 - d * 10);
    }
  }
  return best;
}

/**
 * Finds people by name. Extra words are matched against ancestors, so
 * "Արսեն Սամվելի", "Արսեն Նազարյան" or "arsen samvel" narrow the results down.
 */
export function search(f: Family, query: string, limit = 40): SearchHit[] {
  const tokens = tokenize(query);
  if (tokens.length === 0) return [];
  // Official Armenian order puts the surname first ("Նազարյան Արսեն Սամվելի"):
  // also read it with the surname moved to the end, where the oldest ancestor belongs.
  const orders = [tokens];
  if (tokens.length > 1 && tokens[0].surname) orders.push([...tokens.slice(1), tokens[0]]);
  const best = new Map<number, SearchHit>();
  for (const order of orders) {
    for (const h of searchInOrder(f, order)) {
      const prev = best.get(h.person.id);
      if (!prev || h.score > prev.score) best.set(h.person.id, h);
    }
  }
  const hits = [...best.values()];
  hits.sort((a, b) => b.score - a.score || b.person.gen - a.person.gen || a.person.display.localeCompare(b.person.display, 'hy'));
  return hits.slice(0, limit);
}

function searchInOrder(f: Family, tokens: Token[]): SearchHit[] {
  const [first, ...rest] = tokens;
  const hits: SearchHit[] = [];
  for (const p of f.people) {
    const own = matchName(p, first);
    if (!own) continue;
    let score = own;
    const matchedAncestors: number[] = [];
    if (rest.length) {
      const chain = ancestors(f, p.id);
      let from = 0;
      let ok = true;
      for (const t of rest) {
        let found = -1;
        let s = 0;
        for (let i = from; i < chain.length; i++) {
          s = matchName(chain[i], t);
          if (s) { found = i; break; }
        }
        if (found < 0) { ok = false; break; }
        // The father counts most, then the grandfather, then any older ancestor.
        score += Math.round(s * (found === from ? 0.6 : 0.3)) + (found === 0 ? 20 : 0);
        matchedAncestors.push(chain[found].id);
        from = found + 1;
      }
      if (!ok) continue;
    }
    hits.push({ person: p, score, matchedAncestors });
  }
  return hits;
}

/** Example queries offered under the search field; each must find someone (see lib.test.ts). */
export const SEARCH_EXAMPLES = {
  hy: ['Արսեն Սամվելի', 'Հարություն', 'Գագիկ Արամայիսի', 'Hovhannes'],
  en: ['Arsen Samvel', 'Harutyun', 'Gagik Aramayis', 'Հովհաննես'],
};
