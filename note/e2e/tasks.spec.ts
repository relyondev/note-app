import { expect, type Page, test } from '@playwright/test';

import {
  createCloudWorkspace,
  docId,
  newDoc,
  rawBlocks,
  signIn,
  synced,
} from './helpers';

// M5: jadwal, deadline, halaman Tasks, dan task cepat. Hanya untuk note-web.
test.skip(
  process.env.BRAND !== 'note',
  'Jalankan dengan BRAND=note terhadap image note-web'
);

const pad = (n: number) => String(n).padStart(2, '0');
const iso = (offsetDays: number) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

async function openTasks(page: Page, tab: string) {
  await page.getByTestId('tasks-link').click();
  await page.getByTestId(`tasks-tab-${tab}`).click();
}

test('jadwal dan deadline tampil di Today dan bisa dicentang dari Tasks', async ({
  context,
}) => {
  const page = await signIn(context);
  await createCloudWorkspace(page, `tasks-${Date.now()}`);
  const id = await newDoc(page, 'Rencana');
  await page.keyboard.type('[] Kirim brief');
  await expect(page.getByText('Kirim brief')).toBeVisible();

  await page.getByText('Kirim brief').hover();
  await page.getByTestId('todo-dates-button').click();
  await page.getByTestId('todo-schedule-input').fill(iso(0));
  await page.getByTestId('todo-deadline-input').fill(iso(-1));
  await expect(page.getByTestId('todo-schedule-chip')).toBeVisible();
  await expect(page.getByTestId('todo-deadline-chip')).toHaveClass(/overdue/);
  await page.screenshot({ path: 'out/m5-todo-dates.png' });

  // properti tersimpan di block, bukan hanya di tampilan
  const [block] = (await rawBlocks(page, id)).filter(
    b => b['prop:note:schedule'] === iso(0)
  );
  expect(block['prop:note:deadline']).toBe(iso(-1));

  await synced(page, id);
  await openTasks(page, 'today');
  const row = page.getByTestId('task-row').filter({ hasText: 'Kirim brief' });
  await expect(row).toBeVisible({ timeout: 45_000 });
  await page.screenshot({ path: 'out/m5-tasks-today.png' });

  await row.getByTestId('task-checkbox').click();
  // selesai: hilang dari Today, ada di All saat "Show completed" menyala
  await expect(row).toHaveCount(0, { timeout: 45_000 });
  await page.getByTestId('tasks-tab-all').click();
  await page.getByTestId('tasks-show-completed').check();
  await expect(row).toBeVisible({ timeout: 45_000 });

  const checked = (await rawBlocks(page, id)).find(
    b => b['prop:note:schedule'] === iso(0)
  );
  expect(checked?.['prop:checked']).toBe(true);
});

test('⌘J menambah task ke Inbox dan task terjadwal besok masuk Upcoming', async ({
  context,
}) => {
  const page = await signIn(context);
  await createCloudWorkspace(page, `quick-${Date.now()}`);
  await newDoc(page, 'Catatan');

  await page.keyboard.press('Control+j');
  const dialog = page.getByTestId('quick-task');
  await expect(dialog).toBeVisible();
  await page.getByTestId('quick-task-text').fill('Telepon vendor');
  await page.getByTestId('quick-task-schedule').fill(iso(1));
  await page.screenshot({ path: 'out/m5-quick-task.png' });
  await page.getByTestId('quick-task-submit').click();
  await expect(dialog).toHaveCount(0);

  await openTasks(page, 'inbox');
  const row = page.getByTestId('task-row').filter({ hasText: 'Telepon vendor' });
  await expect(row).toBeVisible({ timeout: 45_000 });

  await page.getByTestId('tasks-tab-upcoming').click();
  await expect(row).toBeVisible();
  await page.getByTestId('tasks-tab-today').click();
  await expect(row).toHaveCount(0);

  // Inbox adalah dokumen biasa
  await page.reload();
  await expect(page.getByTestId('tasks-link')).toBeVisible();
  expect(docId(page)).toBeDefined();
});
