import { connect, createServer, type Socket } from 'node:net';

import { type BrowserContext, expect, type Page } from '@playwright/test';

function env(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} belum diisi`);
  return value;
}

export const USER_A = env('E2E_A');
export const USER_B = env('E2E_B');
const PASSWORD = env('E2E_PASSWORD');

export async function signIn(
  context: BrowserContext,
  email = USER_A,
  origin = ''
) {
  await context.addInitScript(() => {
    localStorage.setItem('app_config', '{"onBoarding":false}');
    localStorage.setItem('dismissAiOnboarding', 'true');
    localStorage.setItem('dismissAiOnboardingEdgeless', 'true');
    localStorage.setItem('dismissAiOnboardingLocal', 'true');
  });
  const page = await context.newPage();
  await page.goto(`${origin}/sign-in`);
  await page.getByPlaceholder(/email/i).first().fill(email);
  await page.getByTestId('continue-login-button').click();
  await page.getByTestId('password-input').fill(PASSWORD);
  await page.getByTestId('sign-in-button').click();
  await page.waitForURL(/\/workspace\//);
  await page.waitForFunction(() => !!(window as any).currentWorkspace);
  return page;
}

export async function createCloudWorkspace(page: Page, name: string) {
  const before = page.url().split('/')[4];
  await page.getByTestId('app-sidebar').getByTestId('workspace-name').click();
  await page.getByTestId('new-workspace').click();
  await page.getByTestId('create-workspace-input').fill(name);
  await page.getByTestId('server-selector-trigger').click();
  await page
    .getByTestId('server-selector-list')
    .locator('[data-testid]:not([data-testid="local"])')
    .first()
    .click();
  await page.getByTestId('create-workspace-create-button').click();
  await page.waitForFunction(
    id => {
      const w = (window as any).currentWorkspace;
      return w && w.id !== id && w.flavour !== 'local';
    },
    before,
    { timeout: 60_000 }
  );
  const id = await page.evaluate(
    () => (window as any).currentWorkspace.id as string
  );
  // Server AFFiNE bisa menolak tulisan (DOC_ACTION_DENIED) selama ada blob yang
  // baru diunggah, dan klien lalu berhenti menyinkronkan dokumen itu sampai
  // dimuat ulang. Workspace baru mengunggah 19 blob templat, jadi tunggu sampai
  // jumlahnya di server tetap selama 5 detik, lalu pulihkan dengan reload bila
  // tetap kena.
  let blobs = -1;
  let since = Date.now();
  const limit = Date.now() + 90_000;
  while (blobs <= 0 || Date.now() - since < 5000) {
    if (Date.now() > limit) throw new Error(`unggahan belum selesai: ${blobs}`);
    await page.waitForTimeout(1000);
    const now = await blobCount(page, id);
    if (now !== blobs) since = Date.now();
    blobs = now;
  }
  try {
    await synced(page, id);
  } catch (e) {
    if (!String(e).includes('DOC_ACTION_DENIED')) throw e;
    console.log('DOC_ACTION_DENIED pada workspace baru, dipulihkan: reload');
    await page.reload();
    await page.waitForFunction(() => !!(window as any).currentWorkspace);
    await synced(page, id);
  }
  return id;
}

async function blobCount(page: Page, workspaceId: string) {
  const res = await page.request.post('/graphql', {
    data: {
      query: 'query ($id: String!) { workspace(id: $id) { blobs { key } } }',
      variables: { id: workspaceId },
    },
  });
  const { data, errors } = await res.json();
  if (errors) throw new Error(JSON.stringify(errors));
  return data.workspace.blobs.length as number;
}

/** Klik di ujung kanan teks, sehingga kursor berada di akhir block. */
export async function clickEnd(page: Page, text: string) {
  const target = page.getByText(text);
  const box = await target.boundingBox();
  if (!box) throw new Error(`"${text}" tidak terlihat`);
  await target.click({ position: { x: box.width - 1, y: box.height / 2 } });
  await page.waitForTimeout(300);
}

export async function newDoc(page: Page, title: string) {
  const before = page.url();
  await page.getByTestId('sidebar-new-page-button').click();
  await page.waitForFunction(u => location.href !== u, before);
  const input = page.locator('doc-title .inline-editor').first();
  await input.fill(title);
  await page.keyboard.press('Enter');
  return docId(page);
}

export const docId = (page: Page) =>
  new URL(page.url()).pathname.split('/')[3];

/**
 * Tunggu sampai perubahan dokumen terkirim ke server.
 * `waitForSynced` bawaan tidak dipakai: ia juga selesai saat dokumen belum
 * tersambung ke server (lihat `docState$` di nbstore/src/sync/doc/peer.ts).
 */
export async function synced(page: Page, id = docId(page)) {
  await page.waitForTimeout(500);
  await page.evaluate(async id => {
    const w = (window as any).currentWorkspace;
    const ready = (docId: string) =>
      new Promise<void>((resolve, reject) => {
        let last: any;
        const timer = setTimeout(() => {
          sub.unsubscribe();
          reject(new Error(`belum sinkron: ${JSON.stringify(last)}`));
        }, 60_000);
        const sub = w.engine.doc.docState$(docId).subscribe((s: any) => {
          last = s;
          if (s.syncErrorMessage?.includes('DOC_ACTION_DENIED')) {
            clearTimeout(timer);
            setTimeout(() => sub.unsubscribe());
            reject(new Error(s.syncErrorMessage.split('\n')[0]));
          }
          // `updating`: masih ada edit yang belum tersimpan di perangkat.
          if (s.updating || !s.synced || s.syncing) return;
          clearTimeout(timer);
          setTimeout(() => sub.unsubscribe());
          resolve();
        });
      });
    await ready(w.id);
    await ready(id);
  }, id);
}

export async function openDoc(page: Page, workspaceId: string, id: string) {
  await page.goto(`/workspace/${workspaceId}/${id}`);
  await expect(page.locator('affine-page-root')).toBeVisible();
}

/** Baca block mentah dari Yjs, termasuk properti yang tidak dikenal skema. */
export async function rawBlocks(page: Page, id = docId(page)) {
  return page.evaluate(id => {
    const doc = (window as any).currentWorkspace.docCollection.docs.get(id);
    const blocks = doc.spaceDoc.getMap('blocks').toJSON();
    return Object.values(blocks) as Record<string, any>[];
  }, id);
}

export async function setBlockProps(
  page: Page,
  text: string,
  props: Record<string, unknown>,
  id = docId(page)
) {
  await page.evaluate(
    ({ id, text, props }) => {
      const doc = (window as any).currentWorkspace.docCollection.docs.get(id);
      const blocks = doc.spaceDoc.getMap('blocks');
      for (const block of blocks.values()) {
        if (block.get('prop:text')?.toString() !== text) continue;
        doc.spaceDoc.transact(() => {
          for (const [k, v] of Object.entries(props)) block.set(k, v);
        });
        return;
      }
      throw new Error(`block "${text}" tidak ditemukan`);
    },
    { id, text, props }
  );
}

export const textOf = (blocks: Record<string, any>[]) =>
  blocks.map(b => b['prop:text']).filter(Boolean);

/**
 * Proxy TCP yang bisa diputus. `context.setOffline` tidak cukup karena
 * sinkronisasi AFFiNE berjalan di SharedWorker, di luar jangkauan halaman.
 */
export async function cuttableProxy() {
  const target = new URL(env('BASE'));
  const sockets = new Set<Socket>();
  let online = true;
  const server = createServer(client => {
    if (!online) return void client.destroy();
    const upstream = connect(Number(target.port), target.hostname);
    for (const [a, b] of [
      [client, upstream],
      [upstream, client],
    ]) {
      sockets.add(a);
      a.pipe(b);
      a.on('error', () => b.destroy());
      a.on('close', () => {
        sockets.delete(a);
        b.destroy();
      });
    }
  });
  await new Promise<void>(r => server.listen(0, '127.0.0.1', r));
  return {
    origin: `http://localhost:${(server.address() as { port: number }).port}`,
    cut() {
      online = false;
      for (const s of sockets) s.destroy();
    },
    restore() {
      online = true;
    },
    close() {
      this.cut();
      server.close();
    },
  };
}

export async function openStylePanel(page: Page) {
  const panel = page.getByTestId('note-style-panel');
  if (!(await panel.isVisible())) {
    const tab = page.getByTestId('sidebar-tab-note-style');
    if (!(await tab.isVisible())) {
      await page.getByTestId('right-sidebar-toggle').click();
    }
    await tab.click();
  }
  await panel.waitFor();
}
