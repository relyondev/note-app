import { devices, expect, type Page, test } from '@playwright/test';

import { createCloudWorkspace, newDoc, signIn } from './helpers';

// M1: identitas Note. Hanya berlaku untuk image note-web, bukan frontend stok.
test.skip(
  process.env.BRAND !== 'note',
  'Jalankan dengan BRAND=note terhadap image note-web'
);

const ACCENT = { light: '#0e6b58', dark: '#62c9ae' } as const;

async function cssVar(page: Page, name: string) {
  return page.evaluate(
    n => getComputedStyle(document.documentElement).getPropertyValue(n).trim(),
    name
  );
}

// Teks yang terlihat tidak boleh menyebut AFFiNE, kecuali baris atribusi.
async function visibleBrandLeaks(page: Page) {
  const text = await page.evaluate(() => document.body.innerText);
  return text
    .split('\n')
    .filter(line => line.includes('AFFiNE') && !line.includes('Built on AFFiNE'));
}

test('aset dan HTML memakai nama Note', async ({ request }) => {
  const html = await (await request.get('/')).text();
  expect(html).toContain('<title>Note</title>');
  expect(html).not.toContain('maximum-scale');
  expect((await request.get('/favicon.svg')).status()).toBe(200);
  const manifest = await (await request.get('/manifest.json')).json();
  expect(manifest.name).toBe('Note');
  expect(manifest.short_name).toBe('Note');
});

for (const scheme of ['light', 'dark'] as const) {
  test(`tema ${scheme}: aksen, nama, dan logo`, async ({ browser }) => {
    const context = await browser.newContext({
      colorScheme: scheme,
      viewport: { width: 1440, height: 900 },
    });
    const page = await context.newPage();

    await page.goto('/sign-in');
    await expect(page.getByRole('img', { name: 'Note' }).first()).toBeVisible();
    await expect(page).toHaveTitle(/Note/);
    expect(await visibleBrandLeaks(page)).toEqual([]);
    await page.screenshot({ path: `out/m1-sign-in-${scheme}.png` });
    await page.close();

    const app = await signIn(context);
    await expect
      .poll(() => cssVar(app, '--affine-v2-button-primary'))
      .toBe(ACCENT[scheme]);
    await createCloudWorkspace(app, `m1-${scheme}-${Date.now()}`);
    await newDoc(app, 'Identitas Note');
    await app.keyboard.type('Paragraf contoh untuk tangkapan layar.');
    await expect(app).toHaveTitle(/· Note$/);
    expect(await visibleBrandLeaks(app)).toEqual([]);
    await app.screenshot({ path: `out/m1-doc-${scheme}.png` });
    await context.close();
  });
}

test('mobile: nama dan aksen Note', async ({ browser }) => {
  const { defaultBrowserType: _, ...options } = devices['iPhone 14'];
  const context = await browser.newContext(options);
  const page = await signIn(context);
  await expect(page.getByTestId('workspace-selector-trigger').first()).toBeVisible();
  expect(await cssVar(page, '--affine-v2-button-primary')).toBe(ACCENT.light);
  expect(await visibleBrandLeaks(page)).toEqual([]);
  await page.screenshot({ path: 'out/m1-mobile-home.png' });
  await context.close();
});

test('tautan menuju AFFiNE tampil tetapi tidak membuka apa pun', async ({
  context,
}) => {
  const page = await context.newPage();
  await page.goto('/sign-in');
  const before = page.url();
  for (const label of ['Official website', 'Blog', 'Contact us', 'Download app']) {
    await page.getByText(label, { exact: true }).first().click();
  }
  await page.waitForTimeout(1000);
  expect(context.pages()).toHaveLength(1);
  expect(page.url()).toBe(before);
  await page.close();

  const app = await signIn(context);
  const url = app.url();
  await app.getByTestId('sidebar-more-menu').click();
  await app.getByText('Learn more', { exact: true }).click();
  await app.getByText('Download App', { exact: true }).click();
  await app.waitForTimeout(1000);
  expect(context.pages()).toHaveLength(1);
  expect(app.url()).toBe(url);
});

test('tidak ada tautan aktif ke situs AFFiNE di halaman login dan aplikasi', async ({
  context,
}) => {
  const external =
    'a[href*="affine.pro"], a[href*="toeverything"], a[href*="discord.com"]';
  const page = await context.newPage();
  await page.goto('/sign-in');
  await page.waitForTimeout(1000);
  expect(await page.locator(external).count()).toBe(0);
  await page.close();

  const app = await signIn(context);
  await app.getByTestId('slider-bar-workspace-setting-button').click();
  await app.waitForTimeout(1000);
  expect(await app.locator(external).count()).toBe(0);
});
