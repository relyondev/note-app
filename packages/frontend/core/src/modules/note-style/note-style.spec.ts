import { describe, expect, test } from 'vitest';

import { STYLE_PRESETS, styleCss } from './presets';
import { textStats } from './stats';

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe('style dokumen', () => {
  test('judul dan teks tetap kontras di setiap preset', () => {
    for (const { light, dark } of STYLE_PRESETS) {
      if (light) {
        expect(contrast(light.title, light.paper)).toBeGreaterThan(4.5);
        expect(contrast('#141414', light.paper)).toBeGreaterThan(4.5);
      }
      if (dark) {
        expect(contrast(dark.title, dark.paper)).toBeGreaterThan(4.5);
        expect(contrast('#e6e6e6', dark.paper)).toBeGreaterThan(4.5);
      }
    }
  });

  test('preset polos dan nilai tak dikenal tidak menghasilkan CSS', () => {
    expect(styleCss('d', 'plain', 'default')).toBe('');
    expect(styleCss('d', 'x}{', 'y')).toBe('');
    expect(styleCss('d', 'paper', 'serif')).toContain('#faf6ec');
  });
});

describe('statistik dokumen', () => {
  test('menghitung kata, karakter, dan waktu baca', () => {
    expect(textStats(['Halo dunia, apa kabar?', ''])).toEqual({
      words: 4,
      characters: 22,
      readingMinutes: 1,
    });
    expect(textStats([]).readingMinutes).toBe(0);
  });
});
