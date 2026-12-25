import { test, expect } from './helpers.js';

test.use({ serviceWorkers: 'allow' });
test('after one visit the app opens without a connection, extras included', async ({ app: page, context }) => {
  await page.evaluate(() => navigator.serviceWorker.ready); await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true); await page.reload();
  await expect(page.locator('#board polygon[data-id]').first()).toBeVisible();
  await page.click('#v3dBtn'); await expect(page.locator('#v3tx')).toBeVisible();
  expect(await page.evaluate(() => Promise.all(['vendor/docx.js', 'vendor/anthropic.js', 'ai.js'].map((f) => import(new URL(f, location.href).href))).then((m) => m.length))).toBe(3);
});
