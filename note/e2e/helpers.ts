import { type BrowserContext, expect, type Page } from '@playwright/test';

export const USER_A = process.env.E2E_A!;
export const USER_B = process.env.E2E_B!;
const PASSWORD = process.env.E2E_PASSWORD!;

export async function signIn(context: BrowserContext, email = USER_A) {
  await context.addInitScript(() => {
    localStorage.setItem('app_config', '{"onBoarding":false}');
    localStorage.setItem('dismissAiOnboarding', 'true');
    localStorage.setItem('dismissAiOnboardingEdgeless', 'true');
    localStorage.setItem('dismissAiOnboardingLocal', 'true');
  });
  const page = await context.newPage();
  await page.goto('/sign-in');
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
  return page.evaluate(() => (window as any).currentWorkspace.id as string);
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

/** Tunggu sampai perubahan dokumen terkirim ke server. */
export async function synced(page: Page, id = docId(page)) {
  await page.waitForTimeout(500);
  await page.evaluate(async id => {
    const w = (window as any).currentWorkspace;
    const abort = AbortSignal.timeout(60_000);
    await w.engine.doc.waitForSynced(w.id, abort);
    await w.engine.doc.waitForSynced(id, abort);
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
