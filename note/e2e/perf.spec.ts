import { writeFileSync } from 'node:fs';

import { expect, test } from '@playwright/test';

import { createCloudWorkspace, newDoc, signIn } from './helpers';

// M7: anggaran performa dasar. Hanya untuk note-web; angka dicatat di out/perf.json.
test.skip(
  process.env.BRAND !== 'note',
  'Jalankan dengan BRAND=note terhadap image note-web'
);

const result: Record<string, number> = {};
test.afterAll(() => {
  writeFileSync('out/perf.json', JSON.stringify(result, null, 2));
  console.log('PERF', JSON.stringify(result));
});

test('muat awal: ukuran JS dan waktu sampai workspace siap', async ({
  context,
}) => {
  const page = await signIn(context);
  await createCloudWorkspace(page, `perf-${Date.now()}`);
  await newDoc(page, 'Perf');
  const url = page.url();

  const t0 = Date.now();
  await page.goto('about:blank');
  await page.goto(url);
  await page.waitForFunction(() => !!(window as any).currentWorkspace, null, {
    timeout: 60_000,
  });
  result.reloadToWorkspaceMs = Date.now() - t0;
  await expect(page.locator('affine-paragraph').first()).toBeVisible({
    timeout: 60_000,
  });
  result.reloadToEditorMs = Date.now() - t0;
  Object.assign(
    result,
    await page.evaluate(() => {
      const fcp = performance.getEntriesByName('first-contentful-paint')[0];
      return { fcpMs: Math.round(fcp?.startTime ?? -1) };
    })
  );

  const res = await page.evaluate(() => {
    const entries = performance.getEntriesByType(
      'resource'
    ) as PerformanceResourceTiming[];
    const js = entries.filter(e => e.name.endsWith('.js'));
    return {
      jsFiles: js.length,
      jsTransferKB: Math.round(js.reduce((n, e) => n + e.transferSize, 0) / 1024),
      jsDecodedKB: Math.round(js.reduce((n, e) => n + e.decodedBodySize, 0) / 1024),
    };
  });
  Object.assign(result, res);
  expect(result.reloadToEditorMs).toBeLessThan(45_000);
});

test('Tasks dengan 300 task tetap responsif', async ({ context }) => {
  test.setTimeout(300_000);
  const page = await signIn(context);
  await createCloudWorkspace(page, `perf-tasks-${Date.now()}`);
  await newDoc(page, 'Banyak task');
  await page.keyboard.type('[] t0');
  for (let i = 1; i < 300; i++) {
    await page.keyboard.press('Enter');
    await page.keyboard.type(`t${i}`);
  }
  await expect(page.getByText('t299', { exact: true })).toBeVisible();

  const t0 = Date.now();
  await page.getByTestId('tasks-link').click();
  await page.getByTestId('tasks-tab-all').click();
  await expect(page.getByTestId('task-row').first()).toBeVisible({
    timeout: 120_000,
  });
  await expect
    .poll(() => page.getByTestId('task-row').count(), { timeout: 120_000 })
    .toBeGreaterThanOrEqual(300);
  result.tasks300ToRenderMs = Date.now() - t0;

  const t1 = Date.now();
  await page.getByTestId('tasks-tab-inbox').click();
  await page.getByTestId('tasks-tab-all').click();
  await expect(page.getByTestId('task-row').nth(299)).toBeVisible();
  result.tasks300TabSwitchMs = Date.now() - t1;
  expect(result.tasks300TabSwitchMs).toBeLessThan(3_000);
});
