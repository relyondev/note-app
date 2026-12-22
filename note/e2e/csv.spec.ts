import { expect, test } from '@playwright/test';

import { createCloudWorkspace, newDoc, signIn } from './helpers';

// M6: ekspor CSV dari database. Hanya untuk note-web.
test.skip(
  process.env.BRAND !== 'note',
  'Jalankan dengan BRAND=note terhadap image note-web'
);

test('database dapat diekspor sebagai CSV', async ({ context }) => {
  const page = await signIn(context);
  await createCloudWorkspace(page, `csv-${Date.now()}`);
  await newDoc(page, 'Data');
  await page.keyboard.type('/table view');
  await page.keyboard.press('Enter');
  await expect(page.locator('affine-database')).toBeVisible({ timeout: 30_000 });
  await page.screenshot({ path: 'out/m6-csv-db.png' });

  await page.locator('affine-database').hover();
  await page.getByTestId('database-ops').click();
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByText('Export as CSV').click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/\.csv$/);
  const path = await download.path();
  const text = (await import('node:fs')).readFileSync(path!, 'utf8');
  expect(text.startsWith('\uFEFF')).toBe(true);
  expect(text).toContain('Title');
});
