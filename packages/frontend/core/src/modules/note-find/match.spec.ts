import { describe, expect, test } from 'vitest';

import { findMatches } from './match';

const plain = { matchCase: false, regex: false };

describe('findMatches', () => {
  test('tidak peka huruf besar secara bawaan', () => {
    expect(findMatches('Note note', 'note', plain)).toEqual([
      [0, 4],
      [5, 9],
    ]);
    expect(
      findMatches('Note note', 'note', { ...plain, matchCase: true })
    ).toEqual([[5, 9]]);
  });

  test('karakter khusus dicari apa adanya tanpa mode regex', () => {
    expect(findMatches('a.b axb', 'a.b', plain)).toEqual([[0, 3]]);
  });

  test('mode regex, pola salah, dan cocok kosong', () => {
    const regex = { matchCase: false, regex: true };
    expect(findMatches('a.b axb', 'a.b', regex)).toHaveLength(2);
    expect(findMatches('abc', '(', regex)).toBeNull();
    expect(findMatches('abc', 'z*', regex)).toEqual([]);
    expect(findMatches('abc', '', plain)).toEqual([]);
  });
});
