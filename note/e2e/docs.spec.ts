import { expect, test } from '@playwright/test';

import { createCloudWorkspace, newDoc, signIn, synced } from './helpers';

// M3: daftar "Unsorted" dan cari di dalam dokumen. Hanya untuk image note-web.
test.skip(
  process.env.BRAND !== 'note',
  'Jalankan dengan BRAND=note terhadap image note-web'
);

test('Unsorted hanya berisi dokumen yang belum masuk folder', async ({
  context,
}) => {
  const page = await signIn(context);
  await createCloudWorkspace(page, `unsorted-${Date.now()}`);
  await newDoc(page, 'Dokumen lepas');
  await newDoc(page, 'Dokumen berfolder');

  const sidebar = page.getByTestId('app-sidebar');
  await sidebar.getByTestId('unsorted-docs').click();
  const list = page.locator('[data-testid="doc-list-item"]');
  await expect(list.filter({ hasText: 'Dokumen lepas' })).toHaveCount(1);
  await expect(list.filter({ hasText: 'Dokumen berfolder' })).toHaveCount(1);

  const folder = sidebar
    .locator('[data-testid^="navigation-panel-folder-"]')
    .first();
  await folder.hover();
  await folder
    .getByTestId('navigation-panel-tree-node-operation-button')
    .first()
    .click();
  await page.getByRole('menuitem', { name: /add docs/i }).click();
  const selector = page.getByTestId('doc-selector-layout');
  await selector.getByText('Dokumen berfolder').click();
  await page.getByTestId('doc-selector-confirm-button').click();

  await expect(list.filter({ hasText: 'Dokumen berfolder' })).toHaveCount(0);
  await expect(list.filter({ hasText: 'Dokumen lepas' })).toHaveCount(1);
  await expect(selector).toBeHidden();
  await expect(page.getByText('Never Updated')).toHaveCount(0);
  // tunggu animasi tutup dialog selesai sebelum tangkapan layar
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'out/m3-unsorted.png' });
});

test('cari di dalam dokumen: jumlah, pindah, opsi, dan Esc', async ({
  context,
}) => {
  const page = await signIn(context);
  await createCloudWorkspace(page, `find-${Date.now()}`);
  await newDoc(page, 'Cari');
  await page.keyboard.type('zebra satu **zebra** dua');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Zebra tiga');
  await synced(page);

  await page.keyboard.press('Control+f');
  const bar = page.getByTestId('note-find-bar');
  const count = bar.getByTestId('note-find-count');
  const input = bar.getByLabel('Find in document');
  await input.fill('zebra');
  await expect(count).toHaveText('1/3');
  await input.press('Enter');
  await expect(count).toHaveText('2/3');
  expect(
    await page.evaluate(() => CSS.highlights.get('note-find')?.size)
  ).toBe(3);
  await page.screenshot({ path: 'out/m3-find.png' });

  await bar.getByLabel('Match case').click();
  await expect(count).toHaveText('1/2');
  await bar.getByLabel('Match case').click();

  // melintasi potongan tebal (pintasan markdown memakan spasi setelah **)
  await input.fill('satu zebradua');
  await expect(count).toHaveText('1/1');

  await bar.getByLabel('Regular expression').click();
  await input.fill('z.bra (satu|tiga)');
  await expect(count).toHaveText('1/2');
  await input.fill('(');
  await expect(count).toHaveText('Invalid');

  await input.press('Escape');
  await expect(bar).toBeHidden();
  expect(await page.evaluate(() => CSS.highlights.has('note-find'))).toBe(false);
});
