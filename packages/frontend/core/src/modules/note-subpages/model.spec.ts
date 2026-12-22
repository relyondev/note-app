import { describe, expect, test } from 'vitest';

import { ancestors, childrenOf, MAX_DEPTH } from './model';

const parents: Record<string, string | undefined> = { c: 'b', b: 'a' };
const parentOf = (id: string) => parents[id];

describe('subhalaman', () => {
  test('rantai induk dari akar ke terdekat', () => {
    expect(ancestors('c', parentOf)).toEqual(['a', 'b']);
    expect(ancestors('a', parentOf)).toEqual([]);
  });
  test('siklus dipotong', () => {
    const loop: Record<string, string> = { a: 'b', b: 'a' };
    expect(ancestors('a', id => loop[id])).toEqual(['b']);
  });
  test('rantai terlalu dalam dibatasi', () => {
    const chain = (id: string) => `${id}x`;
    expect(ancestors('s', chain)).toHaveLength(MAX_DEPTH);
  });
  test('anak langsung', () => {
    expect(
      childrenOf('a', [
        { id: 'b', parent: 'a' },
        { id: 'c', parent: 'b' },
        { id: 'd' },
      ])
    ).toEqual(['b']);
  });
});
