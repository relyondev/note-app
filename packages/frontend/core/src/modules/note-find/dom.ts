// note: mencari di teks editor yang sedang ditampilkan lalu menyorotnya
// dengan CSS Custom Highlight API, tanpa mengubah isi dokumen.
import { findMatches, type FindOptions } from './match';

// Satu "blok teks". Pencocokan boleh melintasi potongan tebal/miring di
// dalamnya, tetapi tidak melintasi dua blok.
const TEXT_HOSTS = 'doc-title rich-text, rich-text';

function textNodes(host: Element) {
  const walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  return nodes;
}

function locate(nodes: Text[], offset: number, isEnd: boolean) {
  let passed = 0;
  for (const node of nodes) {
    const next = passed + node.length;
    if (offset < next || (isEnd && offset === next)) {
      return { node, offset: offset - passed };
    }
    passed = next;
  }
  return null;
}

/** `null` berarti pola regex tidak sah. */
export function findRanges(
  root: Element,
  query: string,
  options: FindOptions
): Range[] | null {
  const ranges: Range[] = [];
  for (const host of new Set(root.querySelectorAll(TEXT_HOSTS))) {
    const nodes = textNodes(host);
    const matches = findMatches(
      nodes.map(n => n.data).join(''),
      query,
      options
    );
    if (matches === null) return null;
    for (const [from, to] of matches) {
      const start = locate(nodes, from, false);
      const end = locate(nodes, to, true);
      if (!start || !end) continue;
      const range = document.createRange();
      range.setStart(start.node, start.offset);
      range.setEnd(end.node, end.offset);
      ranges.push(range);
    }
  }
  return ranges;
}

const ALL = 'note-find';
const CURRENT = 'note-find-current';

export function paint(ranges: Range[], current: number) {
  if (typeof Highlight === 'undefined' || !CSS.highlights) return;
  CSS.highlights.set(ALL, new Highlight(...ranges));
  const active = ranges[current];
  if (active) {
    const highlight = new Highlight(active);
    highlight.priority = 1;
    CSS.highlights.set(CURRENT, highlight);
  } else {
    CSS.highlights.delete(CURRENT);
  }
}

export function clearPaint() {
  CSS.highlights?.delete(ALL);
  CSS.highlights?.delete(CURRENT);
}
