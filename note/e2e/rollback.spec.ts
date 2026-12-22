import { existsSync, rmSync, writeFileSync } from 'node:fs';

import { expect, type Page, test } from '@playwright/test';

import {
  clickEnd,
  createCloudWorkspace,
  newDoc,
  openDoc,
  openStylePanel,
  rawBlocks,
  setBlockProps,
  signIn,
  synced,
} from './helpers';

// Dijalankan lewat rollback.sh, yang mengganti frontend staging saat diminta.
test.skip(!process.env.SWITCHER, 'jalankan lewat rollback.sh');

async function web(state: 'note' | 'stock' | 'down') {
  writeFileSync('out/switch.req', state);
  await expect
    .poll(() => existsSync('out/switch.req'), { timeout: 60_000 })
    .toBe(false);
}
const runtime = (page: Page) =>
  page.evaluate(
    () =>
      [...document.scripts].map(s => s.src).find(s => s.includes('/js/runtime'))
  );

test('rollback ke frontend stok lalu maju lagi tanpa kehilangan data', async ({
  context,
  browser,
}) => {
  test.setTimeout(400_000);
  rmSync('out/switch.req', { force: true });
  await web('note');
  const page = await signIn(context);
  const ws = await createCloudWorkspace(page, `roll-${Date.now()}`);
  const id = await newDoc(page, 'Rollback');
  await page.keyboard.type('[] Tugas rollback');
  await expect(page.getByText('Tugas rollback')).toBeVisible();
  await setBlockProps(page, 'Tugas rollback', { 'prop:note:due': '2026-12-31' });
  await openStylePanel(page);
  await page.getByRole('button', { name: 'Paper' }).click();
  await synced(page);
  const noteRuntime = await runtime(page);

  // Edit yang belum terkirim saat frontend diganti.
  await web('down');
  await clickEnd(page, 'Tugas rollback');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Belum terkirim');
  await page.waitForTimeout(3000);

  const check = async (p: Page) => {
    await openDoc(p, ws, id);
    await expect(p.getByText('Tugas rollback')).toBeVisible();
    await expect(p.getByText('Belum terkirim')).toBeVisible();
    const due = (await rawBlocks(p, id)).filter(
      b => b['prop:note:due'] === '2026-12-31'
    );
    expect(due).toHaveLength(1);
  };

  await web('stock');
  await page.reload();
  await check(page);
  const stockRuntime = await runtime(page);
  expect(stockRuntime).not.toBe(noteRuntime);
  await synced(page);
  const other = await browser.newContext();
  const page2 = await signIn(other);
  await check(page2);
  await clickEnd(page2, 'Belum terkirim');
  await page2.keyboard.press('Enter');
  await page2.keyboard.type('Ditulis di stok');
  await synced(page2);
  await other.close();

  await web('note');
  await page.reload();
  await check(page);
  expect(await runtime(page)).toBe(noteRuntime);
  await expect(page.getByText('Ditulis di stok')).toBeVisible();
  await openStylePanel(page);
  await expect(page.getByRole('button', { name: 'Paper' })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
});
