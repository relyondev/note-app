import { expect, type Page, test } from '@playwright/test';

import {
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
  await page2.getByText('Tugas bertanggal').click();
  await page2.keyboard.press('End');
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
  await page.getByText('Tugas bertanggal').click();
  await page.keyboard.press('End');
  await page.keyboard.type('X');
  await page.keyboard.press('Control+z');
  expect(await withDue(page)).toHaveLength(1);
  await page.keyboard.press('Home');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  expect((await withDue(page)).length).toBeGreaterThanOrEqual(1);
});

test('salin-tempel block', async ({ context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const page = await signIn(context);
  await setup(page);
  await page.getByText('Tugas bertanggal').click();
  await page.keyboard.press('Escape'); // pilih block
  await page.keyboard.press('Control+c');
  await page.waitForTimeout(500);
  await page.keyboard.press('Control+v');
  await page.waitForTimeout(1500);
  const copies = (await rawBlocks(page)).filter(
    b => b['prop:text'] === 'Tugas bertanggal'
  );
  expect(copies).toHaveLength(2);
  expect(await withDue(page)).toHaveLength(2);
});

test('duplikat dokumen', async ({ context }) => {
  const page = await signIn(context);
  const { id } = await setup(page);
  await page
    .getByTestId('header')
    .getByTestId('header-dropDownButton')
    .click();
  await page.getByTestId('editor-option-menu-duplicate').click();
  await page.waitForFunction(i => !location.pathname.includes(i), id);
  await page.waitForTimeout(2000);
  expect(await withDue(page)).toHaveLength(1);
});
