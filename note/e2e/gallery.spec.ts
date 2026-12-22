import { expect, test } from '@playwright/test';

import { createCloudWorkspace, newDoc, signIn } from './helpers';

// M6: galeri = view Kanban dengan penanda `note:gallery`. Hanya untuk note-web.
test.skip(
  process.env.BRAND !== 'note',
  'Jalankan dengan BRAND=note terhadap image note-web'
);

test('view Kanban bisa dijadikan galeri kartu dan kembali ke papan', async ({
  context,
}) => {
  const page = await signIn(context);
  await createCloudWorkspace(page, `gallery-${Date.now()}`);
  await newDoc(page, 'Koleksi');
  await page.keyboard.type('/table view');
  await page.keyboard.press('Enter');
  await expect(page.locator('affine-database')).toBeVisible({ timeout: 30_000 });

  await page.getByTestId('database-add-view-button').click();
  await page.getByText('Kanban', { exact: false }).first().click();
  const groups = page.locator('[data-gallery]');
  await expect(groups).toHaveAttribute('data-gallery', 'false', {
    timeout: 30_000,
  });

  const openOptions = async () => {
    await page.locator('affine-database').hover();
    await page.locator('.more-action').first().click();
  };
  await openOptions();
  await page
    .locator('affine-menu-button, .affine-menu-button')
    .filter({ hasText: 'Gallery layout' })
    .locator('toggle-switch')
    .click();
  await expect(groups).toHaveAttribute('data-gallery', 'true');
  await expect(page.locator('.group-body').first()).toHaveCSS('display', 'grid');
  await page.keyboard.press('Escape');
  await page.screenshot({ path: 'out/m6-gallery.png' });

  // penanda tersimpan di data view, bukan hanya di tampilan
  await page.reload();
  await expect(page.locator('affine-database')).toBeVisible({ timeout: 45_000 });
  const tab = page.getByText('Kanban View').first();
  if (!(await page.locator('[data-gallery]').count())) await tab.click();
  await expect(page.locator('[data-gallery]')).toHaveAttribute(
    'data-gallery',
    'true',
    { timeout: 45_000 }
  );
});
