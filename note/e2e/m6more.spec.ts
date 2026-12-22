import { expect, test } from '@playwright/test';

import { createCloudWorkspace, newDoc, signIn } from './helpers';

// M6: rumus tabel dan subhalaman. Hanya untuk note-web.
test.skip(
  process.env.BRAND !== 'note',
  'Jalankan dengan BRAND=note terhadap image note-web'
);

test('rumus tabel dihitung, mengikuti perubahan, dan ditandai bila siklus', async ({
  context,
}) => {
  const page = await signIn(context);
  await createCloudWorkspace(page, `formula-${Date.now()}`);
  await newDoc(page, 'Anggaran');
  await page.keyboard.type('/table');
  await page.keyboard.press('Enter');
  const table = page.locator('affine-table');
  await expect(table).toBeVisible({ timeout: 30_000 });
  const cell = (row: number, col: number) =>
    table.locator('tr').nth(row).locator('td').nth(col);

  await cell(0, 0).click();
  await page.keyboard.type('12');
  await cell(1, 0).click();
  await page.keyboard.type('8');
  await cell(2, 0).click();
  await page.keyboard.type('=SUM(A1:A2)');
  await cell(0, 1).click(); // keluar dari sel rumus
  await expect(cell(2, 0).getByTestId('table-formula-result')).toHaveText('20');

  await cell(1, 0).click();
  await page.keyboard.press('Control+a');
  await page.keyboard.type('10');
  await cell(0, 1).click();
  await expect(cell(2, 0).getByTestId('table-formula-result')).toHaveText('22');
  await page.screenshot({ path: 'out/m6-formula.png' });

  // rumus tetap teks mentah saat sel diedit lagi
  await cell(2, 0).click();
  await expect(cell(2, 0)).toContainText('=SUM(A1:A2)');

  // siklus: A3 merujuk dirinya lewat B1
  await cell(0, 1).click();
  await page.keyboard.type('=A3');
  await cell(2, 0).click();
  await page.keyboard.press('Control+a');
  await page.keyboard.type('=B1');
  await cell(1, 1).click();
  await expect(cell(2, 0).getByTestId('table-formula-result')).toHaveText(
    '#CYCLE'
  );
});

test('subhalaman: menu membuat dokumen anak dengan breadcrumb ke induk', async ({
  context,
}) => {
  const page = await signIn(context);
  await createCloudWorkspace(page, `sub-${Date.now()}`);
  await newDoc(page, 'Induk');
  await page
    .getByTestId('header')
    .getByTestId('header-dropDownButton')
    .click();
  await page.getByTestId('editor-option-menu-new-subpage').click();
  const crumb = page.getByTestId('subpage-crumb');
  await expect(crumb).toHaveText('Induk', { timeout: 30_000 });
  await page.screenshot({ path: 'out/m6-subpage.png' });
  await crumb.click();
  await expect(page.getByTestId('subpage-breadcrumb')).toHaveCount(0);
  await expect(page.locator('affine-reference').first()).toBeVisible({
    timeout: 30_000,
  });
});
