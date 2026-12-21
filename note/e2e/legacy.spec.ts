import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';

import { expect, test } from '@playwright/test';

import { openDoc, rawBlocks, signIn } from './helpers';

// Dokumen asli hasil restore backup. Hanya hash dan jumlah yang dicatat, bukan
// isi. Perlu LEGACY_WS (ID workspace, dipisah koma) dan LABEL.
const workspaces = (process.env.LEGACY_WS ?? '').split(',').filter(Boolean);
test.use({ screenshot: 'off' });

test('dokumen lama terbuka utuh', async ({ context }) => {
  test.skip(!workspaces.length, 'LEGACY_WS tidak diisi');
  test.setTimeout(300_000);
  const hash = (v: unknown) =>
    createHash('sha256').update(JSON.stringify(v)).digest('hex').slice(0, 16);
  const page = await signIn(context);
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  const result: Record<string, unknown> = {};
  for (const ws of workspaces) {
    await page.goto(`/workspace/${ws}/all`);
    await expect(page.getByTestId('app-sidebar')).toBeVisible();
    await page.waitForFunction(
      id => (window as any).currentWorkspace?.id === id,
      ws
    );
    await page.waitForTimeout(5000);
    const ids: string[] = await page.evaluate(() =>
      (window as any).currentWorkspace.docCollection.meta.docMetas.map(
        (m: any) => m.id
      )
    );
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) {
      await openDoc(page, ws, id);
      await page.waitForTimeout(4000);
      const blocks = (await rawBlocks(page, id)).sort((a, b) =>
        a['sys:id'].localeCompare(b['sys:id'])
      );
      expect(blocks.length).toBeGreaterThan(0);
      const text = blocks.map(b => b['prop:text'] ?? b['prop:title'] ?? '');
      result[`${ws}/${id}`] = {
        blocks: blocks.length,
        flavours: hash(blocks.map(b => b['sys:flavour'])),
        text: hash(text),
      };
    }
  }
  expect(errors).toEqual([]);
  mkdirSync('out', { recursive: true });
  writeFileSync(
    `out/legacy-${process.env.LABEL ?? 'x'}.json`,
    JSON.stringify(result, null, 2)
  );
  console.log(`${Object.keys(result).length} dokumen`);
});
