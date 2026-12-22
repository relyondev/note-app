import { expect, test } from '@playwright/test';

import {
  createCloudWorkspace,
  newDoc,
  openStylePanel,
  signIn,
  synced,
} from './helpers';

// M4: style dokumen, statistik, dan menu slash. Hanya untuk image note-web.
test.skip(
  process.env.BRAND !== 'note',
  'Jalankan dengan BRAND=note terhadap image note-web'
);

test('style dokumen dan statistik, bertahan setelah reload', async ({
  context,
}) => {
  const page = await signIn(context);
  await createCloudWorkspace(page, `style-${Date.now()}`);
  await newDoc(page, 'Gaya');
  await page.keyboard.type('satu dua tiga');
  await openStylePanel(page);

  // judul "Gaya" + tiga kata
  await expect(page.getByTestId('note-stats-words')).toHaveText('4');
  const viewport = page.locator('.affine-page-viewport');
  const plain = await viewport.evaluate(
    el => getComputedStyle(el).backgroundColor
  );

  await page.getByRole('button', { name: 'Paper' }).click();
  await page.getByRole('button', { name: 'Serif' }).click();
  await page.getByRole('button', { name: 'Forest' }).click();
  await expect
    .poll(() => viewport.evaluate(el => getComputedStyle(el).backgroundColor))
    .toBe('rgb(250, 246, 236)');
  expect(plain).not.toBe('rgb(250, 246, 236)');
  await expect(page.getByTestId('note-cover')).toBeVisible();
  await expect
    .poll(() =>
      page
        .getByText('satu dua tiga')
        .evaluate(el => getComputedStyle(el).fontFamily)
    )
    .toMatch(/serif|Source/i);

  await synced(page);
  await page.reload();
  await expect(page.getByTestId('note-cover')).toBeVisible();
  await expect(viewport).toHaveCSS('background-color', 'rgb(250, 246, 236)');
  await openStylePanel(page);
  await page.screenshot({ path: 'out/m4-style.png' });
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(viewport).toHaveCSS('background-color', 'rgb(31, 28, 21)');
  // tunggu transisi warna selesai sebelum tangkapan layar
  await page.waitForTimeout(2000);
  await page.screenshot({ path: 'out/m4-style-dark.png' });
});

test('tanggal ada di submenu slash dan tetap bisa dicari', async ({
  context,
}) => {
  const page = await signIn(context);
  await createCloudWorkspace(page, `slash-${Date.now()}`);
  await newDoc(page, 'Slash');
  await page.keyboard.type('/');
  const menu = page.locator('affine-slash-menu');
  await expect(menu.getByText('Date & time')).toBeVisible();
  await expect(menu.getByText('Tomorrow')).toHaveCount(0);
  await page.screenshot({ path: 'out/m4-slash.png' });
  await page.keyboard.type('tomorrow');
  // ilustrasi tooltip juga memuat kata "Tomorrow" dan tersembunyi
  await expect(
    menu.getByText('Tomorrow', { exact: true }).locator('visible=true')
  ).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.getByText(/\d{4}-\d{2}-\d{2}/)).toBeVisible();
});
