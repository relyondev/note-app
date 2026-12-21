import { describe, expect, test } from 'vitest';

import { applyNoteBrand } from '../note-brand';

describe('applyNoteBrand', () => {
  test('mengganti nama produk', () => {
    expect(applyNoteBrand('Sign in to AFFiNE')).toBe('Sign in to Note');
    expect(applyNoteBrand('About AFFiNE')).toBe('About Note');
  });

  test('layanan sinkron menjadi Note Sync', () => {
    expect(applyNoteBrand('Enable AFFiNE Sync')).toBe('Enable Note Sync');
    expect(applyNoteBrand('your AFFiNE Cloud account')).toBe(
      'your Note Sync account'
    );
  });

  test('teks lain tidak berubah', () => {
    expect(applyNoteBrand('Go to affine.pro')).toBe('Go to affine.pro');
    expect(applyNoteBrand('AFFiNEs')).toBe('Notes');
    expect(applyNoteBrand('')).toBe('');
  });
});
