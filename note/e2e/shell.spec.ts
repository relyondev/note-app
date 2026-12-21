import { devices, expect, test } from '@playwright/test';

import { createCloudWorkspace, newDoc, signIn } from './helpers';

// M2: shell Note. Hanya berlaku untuk image note-web.
test.skip(
  process.env.BRAND !== 'note',
  'Jalankan dengan BRAND=note terhadap image note-web'
);

test('sidebar pendek, utilitas di bawah, dan semuanya tetap bisa dipakai', async ({
  context,
}) => {
  const page = await signIn(context);
  await createCloudWorkspace(page, `shell-${Date.now()}`);
  const sidebar = page.getByTestId('app-sidebar');
  await newDoc(page, 'Shell Note');

  for (const id of [
    'slider-bar-quick-search-button',
    'sidebar-new-page-button',
    'sidebar-template-doc-entrance',
    'all-pages',
    'unsorted-docs',
    'trash-page',
    'slider-bar-workspace-setting-button',
    'sidebar-more-menu',
  ]) {
    await expect(sidebar.getByTestId(id)).toBeVisible();
  }
  await expect(sidebar.getByTestId('slider-bar-import-button')).toHaveCount(0);
  await page.screenshot({ path: 'out/m2-desktop.png' });

  await sidebar.getByTestId('sidebar-template-doc-entrance').click();
  await expect(page.getByRole('menu')).toBeVisible();
  await page.keyboard.press('Escape');

  await sidebar.getByTestId('sidebar-more-menu').click();
  await expect(page.getByTestId('slider-bar-invite-members-button')).toBeVisible();
  await page.screenshot({ path: 'out/m2-more-menu.png' });
  await page.getByTestId('slider-bar-import-button').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();

  await sidebar.getByTestId('slider-bar-workspace-setting-button').click();
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('navigasi bawah mobile punya pencarian', async ({ browser }) => {
  const { defaultBrowserType: _, ...options } = devices['iPhone 14'];
  const context = await browser.newContext(options);
  const page = await signIn(context);
  const tabs = page.locator('#app-tabs [role="tab"]');
  await expect(tabs).toHaveCount(5);
  await page.screenshot({ path: 'out/m2-mobile.png' });
  await page.locator('#app-tabs [role="tab"][aria-label="search"]').click();
  await expect(page).toHaveURL(/\/search/);
  await context.close();
});
