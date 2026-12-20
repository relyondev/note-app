import { defineConfig } from '@playwright/test';

// Jalankan hanya terhadap staging. BASE wajib diisi supaya tidak pernah menebak.
const baseURL = process.env.BASE;
if (!baseURL || !/^http:\/\/(localhost|127\.0\.0\.1):/.test(baseURL)) {
  throw new Error('BASE harus alamat staging lokal, misalnya http://localhost:3111');
}

export default defineConfig({
  testDir: '.',
  outputDir: 'test-results',
  timeout: 180_000,
  expect: { timeout: 20_000 },
  workers: 1,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL,
    viewport: { width: 1440, height: 900 },
    screenshot: 'only-on-failure',
  },
});
