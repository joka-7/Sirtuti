import { test as base, expect } from '@playwright/test';

/** Every test fails on an uncaught error in the page. */
export const test = base.extend({
  errors: [async ({ context }, use) => {
    const errors = []; context.on('weberror', (e) => errors.push(e.error().message)); await use(errors); expect(errors).toEqual([]);
  }, { auto: true }],
  app: async ({ page }, use) => { await start(page); await use(page); },
});
export { expect };

export async function start(page) {
  await page.addInitScript(() => localStorage.setItem('sirtuti.tour', '1'));
  await page.goto('/');
  await expect(page.locator('#board polygon[data-id]').first()).toBeVisible();
}
export const records = (page) => page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('sketcher.v1') || '{}').sketches || {}));
export const names = async (page) => (await records(page)).filter((r) => !r.deleted).map((r) => r.name).sort();
export async function rename(page, name) { await page.fill('#skname', name); await page.press('#skname', 'Tab'); }
export const shapes = (page) => page.locator('#board polygon[data-id]');
export async function menu(page, text) { await page.click('#moreBtn'); await page.locator('#modal [data-m]', { hasText: text }).click(); }
export async function importFile(page, data) {
  await menu(page, /ייבוא/);
  await page.setInputFiles('#bkFile', { name: 'a.json', mimeType: 'application/json', buffer: Buffer.from(typeof data === 'string' ? data : JSON.stringify(data)) });
}
