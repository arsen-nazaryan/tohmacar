// Armenian text helpers: casing, genitive case, transliteration and search keys.

const ARMENIAN = /[Ա-և]/;
export const isArmenian = (s: string) => ARMENIAN.test(s);

/**
 * "ՀԱՐՈՒԹՅՈՒՆ" -> "Հարություն", "ԳԵՎՈՐԳ" -> "Գևորգ".
 * Upper case has no "և", so the source writes ԵՎ; inside a word it becomes "և" again.
 */
export function titleCase(name: string): string {
  const lower = name.toLocaleLowerCase('hy').replace(/(?<=[ա-ֆ])եվ/g, 'և');
  return lower.charAt(0).toLocaleUpperCase('hy') + lower.slice(1);
}

/** Upper case that keeps "և" as ԵՎ (the default casing gives ԵՒ). */
export const upperHy = (s: string) => s.replace(/և/g, 'եվ').toLocaleUpperCase('hy');

/** Genitive (սեռական հոլով) of a first name: Սամվել -> Սամվելի, Եղո -> Եղոյի, Ժորա -> Ժորայի. */
export function genitive(name: string): string {
  const t = titleCase(name);
  if (/(ու)$/.test(t)) return t + 'յի';
  if (/[աոօ]$/.test(t)) return t + 'յի';
  return t + 'ի';
}

// Eastern Armenian -> Latin (common passport-style spelling).
const MAP: Record<string, string> = {
  ա: 'a', բ: 'b', գ: 'g', դ: 'd', ե: 'e', զ: 'z', է: 'e', ը: 'y', թ: 't', ժ: 'zh', ի: 'i', լ: 'l',
  խ: 'kh', ծ: 'ts', կ: 'k', հ: 'h', ձ: 'dz', ղ: 'gh', ճ: 'ch', մ: 'm', յ: 'y', ն: 'n', շ: 'sh',
  ո: 'o', չ: 'ch', պ: 'p', ջ: 'j', ռ: 'r', ս: 's', վ: 'v', տ: 't', ր: 'r', ց: 'ts', ւ: 'v', փ: 'p',
  ք: 'k', օ: 'o', ֆ: 'f', և: 'ev',
};

/** "ՀԱՐՈՒԹՅՈՒՆ" -> "Harutyun", "ԵՂՈ" -> "Yegho", "ՈՍԿԱՆ" -> "Voskan" */
export function toLatin(name: string): string {
  const s = name.toLocaleLowerCase('hy');
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    const atWordStart = i === 0 || !isArmenian(s[i - 1]);
    if (c === 'ո' && s[i + 1] === 'ւ') { out += 'u'; i++; continue; }
    if (c === 'ե' && atWordStart) { out += 'ye'; continue; }
    if (c === 'ո' && atWordStart) { out += 'vo'; continue; }
    out += MAP[c] ?? c;
  }
  return out.charAt(0).toUpperCase() + out.slice(1);
}

/**
 * A forgiving phonetic key for Latin spellings, so that "Harutyun", "Haroutioun", "Arutyun",
 * "Hovhannes" / "Ovanes", "Ghazar" / "Gazar", "Khachatur" / "Xachatur" all meet.
 */
export function latinKey(input: string): string {
  let s = input.toLowerCase().replace(/[^a-z@]/g, '');
  s = s
    .replace(/ou/g, 'u')
    .replace(/tch/g, 'C')
    .replace(/kh/g, 'x')
    .replace(/gh/g, 'g')
    .replace(/zh/g, 'Z')
    .replace(/sh/g, 'S')
    .replace(/ch/g, 'C')
    .replace(/(ts|tz|dz)/g, 'c')
    .replace(/ph/g, 'p')
    .replace(/th/g, 't')
    .replace(/q/g, 'k')
    .replace(/w/g, 'v')
    .replace(/@/g, 'y')
    .replace(/(yu|iu)/g, 'u')
    .replace(/(yo|io)/g, 'o')
    .replace(/(ye|ie)/g, 'e')
    .replace(/^vo/, 'o')
    .replace(/h/g, '')
    .replace(/(.)\1+/g, '$1');
  return s;
}

/** Normalised Armenian for matching: lower case, և -> եվ, no punctuation. */
export function armenianKey(input: string): string {
  return input
    .toLocaleLowerCase('hy')
    .replace(/և/g, 'եվ')
    .replace(/[^ա-և]/g, '');
}

/** Suffixes people add when they type a patronymic or a surname: Սամվելի, Նազարյան, Nazaryan. */
const HY_SUFFIXES = ['յանց', 'ենց', 'յան', 'եան', 'յի', 'ի'];
const LATIN_SUFFIXES = ['yants', 'yanc', 'ian', 'yan', 'ovich', 'evich', 'ov', 'ev', 'i'];

export function suffixVariants(token: string): string[] {
  const out = new Set([token]);
  const list = isArmenian(token) ? HY_SUFFIXES : LATIN_SUFFIXES;
  for (const suf of list) {
    if (token.length - suf.length >= 3 && token.endsWith(suf)) out.add(token.slice(0, -suf.length));
  }
  return [...out];
}

/** Levenshtein distance with an early exit once it exceeds `max`. */
export function editDistance(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      best = Math.min(best, cur[j]);
    }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}
