// note: pencocokan teks untuk "cari di dalam dokumen".
export interface FindOptions {
  matchCase: boolean;
  regex: boolean;
}

export type Match = [start: number, end: number];

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** `null` berarti pola regex tidak sah. */
export function findMatches(
  text: string,
  query: string,
  { matchCase, regex }: FindOptions
): Match[] | null {
  if (!query) return [];
  let pattern: RegExp;
  try {
    pattern = new RegExp(
      regex ? query : escapeRegExp(query),
      matchCase ? 'gu' : 'giu'
    );
  } catch {
    return null;
  }
  const matches: Match[] = [];
  for (const m of text.matchAll(pattern)) {
    // Pola seperti `a*` bisa cocok dengan teks kosong; itu tidak disorot.
    if (m[0].length > 0) matches.push([m.index, m.index + m[0].length]);
  }
  return matches;
}
