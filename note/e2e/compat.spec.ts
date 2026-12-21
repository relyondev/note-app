import { expect, type Page, test } from '@playwright/test';

import {
  clickEnd,
  createCloudWorkspace,
  newDoc,
  openDoc,
  rawBlocks,
  setBlockProps,
  signIn,
  synced,
} from './helpers';

// Gerbang data: apakah properti di luar skema selamat di klien?
const DUE = { 'prop:note:due': '2026-12-31', 'prop:note:scheduled': '2026-12-24' };
const withDue = async (page: Page, id?: string) =>
  (await rawBlocks(page, id)).filter(b => b['prop:note:due'] === '2026-12-31');

async function setup(page: Page) {
  const ws = await createCloudWorkspace(page, `compat-${Date.now()}`);
  const id = await newDoc(page, 'Kompatibilitas');
  await page.keyboard.type('[] Tugas bertanggal');
  await expect(page.getByText('Tugas bertanggal')).toBeVisible();
  await setBlockProps(page, 'Tugas bertanggal', DUE);
  await synced(page);
  return { ws, id };
}

test('selamat dari sinkron, edit teks, centang, dan reload', async ({
  context,
  browser,
}) => {
  const page = await signIn(context);
  const { ws, id } = await setup(page);

  const other = await browser.newContext();
  const page2 = await signIn(other);
  await openDoc(page2, ws, id);
  await clickEnd(page2, 'Tugas bertanggal');
  await page2.keyboard.type(' diedit');
  await page2.locator('.affine-list-block__todo-prefix').first().click();
  await synced(page2);
  await page2.reload();
  await expect(page2.getByText('Tugas bertanggal diedit')).toBeVisible();
  const [b] = await withDue(page2, id);
  expect(b).toMatchObject({ ...DUE, 'prop:checked': true });
  await other.close();
});

test('selamat dari indent dan undo', async ({ context }) => {
  const page = await signIn(context);
  await setup(page);
  await clickEnd(page, 'Tugas bertanggal');
  await page.keyboard.type('X');
  await page.keyboard.press('Control+z');
  expect(await withDue(page)).toHaveLength(1);
  await page.keyboard.press('Home');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  expect((await withDue(page)).length).toBeGreaterThanOrEqual(1);
});

async function copyPaste(page: Page) {
  const selected = page.locator('affine-block-selection').first();
  await clickEnd(page, 'Tugas bertanggal');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Ganti');
  await clickEnd(page, 'Tugas bertanggal');
  await page.keyboard.press('Escape'); // pilih block
  await expect(selected).toBeAttached();
  await page.keyboard.press('Control+c');
  await page.waitForTimeout(500);
  // Tempel di atas block terpilih. Menempel di posisi kursor hanya
  // menggabungkan teksnya ke block tujuan, bukan menyalin block.
  await clickEnd(page, 'Ganti');
  await page.keyboard.press('Escape');
  await expect(selected).toBeAttached();
  await page.keyboard.press('Control+v');
  await expect(page.getByText('Tugas bertanggal')).toHaveCount(2);
}

async function duplicate(page: Page, id: string) {
  await page
    .getByTestId('header')
    .getByTestId('header-dropDownButton')
    .click();
  await page.getByTestId('editor-option-menu-duplicate').click();
  await page.waitForFunction(i => !location.pathname.includes(i), id);
  await expect(page.getByText('Tugas bertanggal')).toBeVisible();
}

// BlockSuite membekukan daftar properti (`model.keys`) saat model block dibuat.
// Properti yang baru ditambahkan ikut disalin hanya setelah dokumen dimuat ulang.
// Uji tanpa reload mencatat keterbatasan ini; kalau gagal, perilakunya berubah.
for (const reload of [true, false]) {
  const when = reload ? 'setelah reload' : 'tanpa reload';

  test(`salin-tempel block ${when}`, async ({ context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const page = await signIn(context);
    await setup(page);
    if (reload) await page.reload();
    await copyPaste(page);
    expect(await withDue(page)).toHaveLength(reload ? 2 : 1);
  });

  test(`duplikat dokumen ${when}`, async ({ context }) => {
    const page = await signIn(context);
    const { id } = await setup(page);
    if (reload) await page.reload();
    await duplicate(page, id);
    expect(await withDue(page)).toHaveLength(reload ? 1 : 0);
  });
}
