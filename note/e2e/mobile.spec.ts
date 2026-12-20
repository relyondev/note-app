import { devices, expect, test } from '@playwright/test';

import {
  createCloudWorkspace,
  newDoc,
  openDoc,
  rawBlocks,
  signIn,
  synced,
} from './helpers';

// Hanya berlaku untuk image note-web: backend stok tidak menyajikan versi mobile.
test('versi mobile: buka, edit, centang, kembali, dan sinkron ke desktop', async ({
  context,
  browser,
}) => {
  const page = await signIn(context);
  const ws = await createCloudWorkspace(page, `mob-${Date.now()}`);
  const id = await newDoc(page, 'Dari desktop');
  await page.keyboard.type('[] Tugas mobile');
  await synced(page);

  for (const device of ['Pixel 7', 'iPhone 14'] as const) {
    const { defaultBrowserType: _, ...options } = devices[device];
    const phone = await browser.newContext(options);
    const p = await signIn(phone);
    const errors: string[] = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.goto(`/workspace/${ws}/home`);
    await expect(p.getByTestId('workspace-selector-trigger').first()).toBeVisible();
    await p.screenshot({ path: `out/${device}-home.png` });
    await openDoc(p, ws, id);
    await expect(p.getByTestId('mobile-page-header')).toBeVisible();
    await p.getByText('Tugas mobile').tap();
    await p.waitForTimeout(500);
    await p.keyboard.press('End');
    await p.keyboard.type(` ${device.split(' ')[0]}`);
    await p.locator('.affine-list-block__todo-prefix').first().tap();
    await synced(p, id);
    await p.screenshot({ path: `out/${device}-doc.png` });
    await expect(page.getByText(device.split(' ')[0])).toBeVisible();
    // Tidak boleh ada geser horizontal.
    expect(
      await p.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      )
    ).toBeLessThanOrEqual(0);
    await p.getByTestId('page-header-back').tap();
    await expect(p.getByTestId('mobile-page-header')).toHaveCount(0);
    expect(errors).toEqual([]);
    await phone.close();
  }
  // Dicentang dua kali, sekali dari tiap ponsel.
  const todo = (await rawBlocks(page, id)).find(b => b['prop:type'] === 'todo');
  expect(todo?.['prop:checked']).toBe(false);
});
