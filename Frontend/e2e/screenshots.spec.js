import { test } from '@playwright/test';

// Creates the README images. Run: npm run screenshots
const save = (target, name, options) =>
  target.screenshot({ path: `../docs/screenshots/${name}.png`, ...options });

test('README images @screenshots', async ({ page, context }) => {
  await page.goto('/');
  await page.waitForTimeout(500);
  await save(page, 'upload');

  // Hold the request, so the processing state stays visible.
  await page.route('**/api/portfolios', async (route) => {
    await page.waitForTimeout(1500);
    await route.continue();
  });
  await page.getByLabel('Resume PDF').setInputFiles('../samples/full.pdf');
  await page.waitForTimeout(700);
  await save(page, 'processing');
  await page.locator('iframe').waitFor();
  await page.waitForTimeout(1500);
  await save(page, 'result-desktop');
  await page.getByRole('button', { name: 'Mobile' }).click();
  await page.waitForTimeout(600);
  await save(page, 'result-mobile');

  const opened = context.waitForEvent('page');
  await page.getByRole('button', { name: 'Open in new tab' }).click();
  const tab = await opened;
  await tab.setViewportSize({ width: 1280, height: 900 });
  await tab.waitForTimeout(1000);
  await save(tab, 'portfolio-desktop', { fullPage: true });
  await tab.setViewportSize({ width: 390, height: 844 });
  await save(tab, 'portfolio-mobile', { fullPage: true });

  await page.getByRole('button', { name: 'Start over' }).click();
  await page.getByLabel('Resume PDF').setInputFiles('../samples/invalid-scanned.pdf');
  await page.getByRole('alert').waitFor();
  await page.waitForTimeout(400);
  await save(page, 'error');

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Back' }).click();
  await page.waitForTimeout(400);
  await save(page, 'upload-mobile', { fullPage: true });
});
