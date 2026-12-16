import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

/** Upload a file from /samples and return the preview. */
async function upload(page, name) {
  await page.goto('/');
  await page.getByLabel('Resume PDF').setInputFiles(`../samples/${name}.pdf`);
  return page.frameLocator('iframe');
}

const isTooWide = (body) =>
  body.evaluate(({ ownerDocument: { documentElement: root } }) => root.scrollWidth > root.clientWidth);

test('turns a resume into a portfolio that works on desktop and mobile', async ({ page }) => {
  const portfolio = await upload(page, 'full');
  await expect(portfolio.getByRole('heading', { level: 1 })).toHaveText('Meera Iyer');
  await expect(portfolio.getByRole('heading', { level: 2 })).toHaveText([
    'Experience',
    'Projects',
    'Skills',
    'Education',
    'Certifications',
    'Achievements',
    'Activities',
    'Contact',
  ]);
  expect(await isTooWide(portfolio.locator('body'))).toBe(false);

  // A section link scrolls inside the preview.
  await portfolio.getByRole('link', { name: 'Contact', exact: true }).click();
  await expect(portfolio.getByRole('heading', { name: 'Contact' })).toBeInViewport();

  await page.getByRole('button', { name: 'Mobile' }).click();
  await expect(portfolio.getByRole('navigation')).toBeHidden();
  expect(await isTooWide(portfolio.locator('body'))).toBe(false);
});

test('downloads the portfolio as one HTML file', async ({ page }) => {
  await upload(page, 'full');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download HTML' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('meera-iyer-portfolio.html');
  expect(readFileSync(await file.path(), 'utf8')).toContain('Transit Pulse');
});

test('opens the portfolio in a new tab', async ({ page, context }) => {
  await upload(page, 'full');
  const opened = context.waitForEvent('page');
  await page.getByRole('button', { name: 'Open in new tab' }).click();
  const tab = await opened;
  await expect(tab.getByRole('heading', { name: 'Meera Iyer' })).toBeVisible();
});

test('leaves out sections the resume does not have', async ({ page }) => {
  const portfolio = await upload(page, 'sparse');
  await expect(portfolio.getByRole('heading', { level: 2 })).toHaveText([
    'Skills',
    'Education',
    'Contact',
  ]);
});

test('explains a bad file and lets the user recover', async ({ page }) => {
  await upload(page, 'invalid-scanned');
  await expect(page.getByRole('alert')).toContainText('scanned image');
  await page.getByRole('button', { name: 'Back' }).click();
  await page.getByRole('button', { name: 'Try a sample resume' }).click();
  await expect(page.frameLocator('iframe').getByRole('heading', { level: 1 })).toBeVisible();
});

test('the app fits a phone screen', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 });
  await page.goto('/');
  expect(await isTooWide(page.locator('body'))).toBe(false);
  await page.getByRole('button', { name: 'Try a sample resume' }).click();
  await expect(page.getByRole('button', { name: 'Download HTML' })).toBeVisible();
  expect(await isTooWide(page.locator('body').first())).toBe(false);
});
