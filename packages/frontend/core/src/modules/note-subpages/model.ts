// note: subhalaman (M6). Hubungan induk disimpan di docProperties `noteParent`.
// Model murni supaya bisa diuji; siklus dan rantai terlalu dalam dipotong.

export const MAX_DEPTH = 8;

/** Rantai induk dari yang terjauh ke yang terdekat, tanpa dokumen itu sendiri. */
export function ancestors(
  docId: string,
  parentOf: (id: string) => string | undefined
): string[] {
  const chain: string[] = [];
  const seen = new Set<string>([docId]);
  let current = parentOf(docId);
  while (current && !seen.has(current) && chain.length < MAX_DEPTH) {
    chain.unshift(current);
    seen.add(current);
    current = parentOf(current);
  }
  return chain;
}

/** Subhalaman langsung dari sebuah dokumen. */
export function childrenOf(
  docId: string,
  all: readonly { id: string; parent?: string }[]
): string[] {
  return all.filter(d => d.parent === docId).map(d => d.id);
}
