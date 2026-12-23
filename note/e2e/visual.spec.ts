import { expect, test } from '@playwright/test';

import { createCloudWorkspace, signIn } from './helpers';

// M7: regresi visual. Baseline dibuat dengan `--update-snapshots` terhadap
// image note-web yang sama (Chromium di image Playwright) dan waktu dibekukan.
test.skip(
  process.env.BRAND !== 'note',
  'Jalankan dengan BRAND=note terhadap image note-web'
);

const FIXED = new Date('2027-03-15T10:00:00');
const main = { x: 250, y: 0, width: 1190, height: 900 };

test('login Note: terang dan gelap', async ({ browser }) => {
  for (const theme of ['light', 'dark'] as const) {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      colorScheme: theme,
    });
    await context.addInitScript(t => localStorage.setItem('theme', t), theme);
    const page = await context.newPage();
    await page.goto('/sign-in');
    await page.getByPlaceholder(/email/i).first().waitFor();
    await expect(page).toHaveScreenshot(`login-${theme}.png`, {
      maxDiffPixelRatio: 0.01,
      animations: 'disabled',
    });
    await context.close();
  }
});

test('Tasks, Calendar, dan Quick Task kosong', async ({ context }) => {
  await context.clock.setFixedTime(FIXED);
  const page = await signIn(context);
  await page.setViewportSize({ width: 1440, height: 900 });
  await createCloudWorkspace(page, `visual-${Date.now()}`);

  await page.getByTestId('tasks-link').click();
  await page.getByTestId('tasks-tab-today').click();
  await expect(page.getByTestId('tasks-empty')).toBeVisible({ timeout: 30_000 });
  await expect(page).toHaveScreenshot('tasks-empty.png', {
    clip: main,
    maxDiffPixelRatio: 0.01,
    animations: 'disabled',
  });

  await page.getByTestId('calendar-link').click();
  await expect(page.getByTestId('calendar-month')).toContainText('March 2027');
  await expect(page).toHaveScreenshot('calendar-march-2027.png', {
    clip: main,
    maxDiffPixelRatio: 0.01,
    animations: 'disabled',
  });

  await page.keyboard.press('Control+j');
  const dialog = page.getByTestId('quick-task');
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveScreenshot('quick-task.png', {
    maxDiffPixelRatio: 0.01,
    animations: 'disabled',
  });
});
