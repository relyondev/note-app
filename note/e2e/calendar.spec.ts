import { expect, test } from '@playwright/test';

import { createCloudWorkspace, newDoc, signIn } from './helpers';

// M6: kalender agenda. Hanya untuk note-web.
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

test('kalender menampilkan task terjadwal, pindah bulan, dan membuat jurnal', async ({
  context,
}) => {
  const page = await signIn(context);
  await createCloudWorkspace(page, `cal-${Date.now()}`);
  await newDoc(page, 'Catatan');

  await page.keyboard.press('Control+j');
  await page.getByTestId('quick-task-text').fill('Rapat vendor');
  await page.getByTestId('quick-task-schedule').fill(iso(0));
  await page.getByTestId('quick-task-submit').click();

  await page.getByTestId('calendar-link').click();
  await expect(page.getByTestId('calendar-title')).toBeVisible();
  const today = page.getByTestId(`calendar-day-${iso(0)}`);
  await expect(today).toContainText('Rapat vendor', { timeout: 45_000 });
  await today.click();
  await expect(page.getByTestId('calendar-task')).toContainText('Rapat vendor');
  await page.screenshot({ path: 'out/m6-calendar.png' });

  // pindah bulan: 42 sel tetap, lalu kembali dengan "Today"
  const label = await page.getByTestId('calendar-month').innerText();
  await page.getByTestId('calendar-next').click();
  await expect(page.getByTestId('calendar-month')).not.toHaveText(label);
  await page.getByTestId('calendar-today').click();
  await expect(page.getByTestId('calendar-month')).toHaveText(label);

  // hari tanpa task kosong; jurnal dibuat dari kalender dan muncul sebagai titik
  const tomorrow = page.getByTestId(`calendar-day-${iso(1)}`);
  await tomorrow.click();
  await expect(page.getByTestId('calendar-empty')).toBeVisible();
  await page.getByTestId('calendar-open-journal').click();
  await expect(page.getByTestId('calendar-title')).toHaveCount(0);
});
