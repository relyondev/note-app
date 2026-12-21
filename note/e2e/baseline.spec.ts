import { expect, test } from '@playwright/test';

import {
  clickEnd,
  createCloudWorkspace,
  cuttableProxy,
  newDoc,
  openDoc,
  rawBlocks,
  signIn,
  synced,
  USER_A,
  USER_B,
} from './helpers';

test('dokumen tersimpan, bertahan setelah reload, dan terbuka di perangkat lain', async ({
  context,
  browser,
}) => {
  const page = await signIn(context);
  const ws = await createCloudWorkspace(page, `base-${Date.now()}`);
  const id = await newDoc(page, 'Dokumen uji');
  await page.keyboard.type('Paragraf pertama');
  await page.keyboard.press('Enter');
  await page.keyboard.type('[] Tugas satu');
  await synced(page);
  await page.reload();
  await expect(page.getByText('Paragraf pertama')).toBeVisible();

  const other = await browser.newContext();
  const page2 = await signIn(other);
  await openDoc(page2, ws, id);
  await expect(page2.getByText('Paragraf pertama')).toBeVisible();
  await expect(page2.getByText('Tugas satu')).toBeVisible();

  // Dua sesi mengedit paragraf yang sama.
  await clickEnd(page, 'Paragraf pertama');
  await page2.getByText('Paragraf pertama').click();
  await page2.keyboard.press('Home');
  await Promise.all([
    page.keyboard.type(' AKHIR', { delay: 40 }),
    page2.keyboard.type('AWAL ', { delay: 40 }),
  ]);
  for (const p of [page, page2]) {
    await expect(p.getByText('AWAL Paragraf pertama AKHIR')).toBeVisible();
  }
  await other.close();
});

test('edit offline tersinkron setelah online', async ({ context, browser }) => {
  test.setTimeout(240_000);
  const net = await cuttableProxy();
  const page = await signIn(context, USER_A, net.origin);
  const ws = await createCloudWorkspace(page, `off-${Date.now()}`);
  const id = await newDoc(page, 'Offline');
  await page.keyboard.type('Sebelum');
  await synced(page);

  const other = await browser.newContext();
  const page2 = await signIn(other);
  await openDoc(page2, ws, id);
  await expect(page2.getByText('Sebelum')).toBeVisible();

  net.cut();
  await page.keyboard.press('Enter');
  await page.keyboard.type('Ditulis offline');
  await page.waitForTimeout(10_000);
  // Bukti bahwa koneksi memang putus.
  await expect(page2.getByText('Ditulis offline')).toHaveCount(0);

  net.restore();
  const start = Date.now();
  // Jeda sambung ulang AFFiNE naik bertahap sampai 60 detik.
  await expect(page2.getByText('Ditulis offline')).toBeVisible({
    timeout: 90_000,
  });
  console.log(`tersinkron ${Date.now() - start} ms setelah online`);
  await other.close();
  net.close();
});

test('menu slash menyisipkan heading', async ({ context }) => {
  const page = await signIn(context);
  await createCloudWorkspace(page, `slash-${Date.now()}`);
  await newDoc(page, 'Slash');
  await page.keyboard.type('/');
  await expect(page.locator('.slash-menu')).toBeVisible();
  await page.keyboard.type('Heading 2', { delay: 30 });
  await page.keyboard.press('Enter');
  await page.keyboard.type('Judul dua');
  await expect
    .poll(async () =>
      (await rawBlocks(page)).some(
        b => b['prop:type'] === 'h2' && b['prop:text'] === 'Judul dua'
      )
    )
    .toBe(true);
});

test('halaman utama terbuka tanpa error', async ({ context }) => {
  const page = await signIn(context);
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  const ws = await createCloudWorkspace(page, `nav-${Date.now()}`);
  for (const path of ['all', 'journals', 'trash', 'collection', 'tag']) {
    await page.goto(`/workspace/${ws}/${path}`);
    await expect(page.getByTestId('app-sidebar')).toBeVisible();
    await page.waitForTimeout(800);
  }
  expect(errors).toEqual([]);
});

test('pengguna lain tidak bisa membuka workspace privat', async ({
  context,
  browser,
}) => {
  const page = await signIn(context);
  const ws = await createCloudWorkspace(page, `priv-${Date.now()}`);
  const id = await newDoc(page, 'Rahasia');
  await page.keyboard.type('Isi rahasia');
  await synced(page);
  const other = await browser.newContext();
  const page2 = await signIn(other, USER_B);
  await page2.goto(`/workspace/${ws}/${id}`);
  await page2.waitForTimeout(5000);
  await expect(page2.getByText('Isi rahasia')).toHaveCount(0);
  const res = await page2.request.get(`/api/workspaces/${ws}/docs/${id}`);
  expect([401, 403, 404]).toContain(res.status());
  await other.close();
});
