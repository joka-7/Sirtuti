import { test, expect, records, rename } from './helpers.js';
import { picture } from './photos-helper.js';

const saved = async (page) => (await records(page)).find((r) => r.bg)?.bg;
const img = (page) => page.locator('#bgimg');
async function add(page) { const buffer = await picture(page, 1000, 800); await page.click('#addBtn'); await page.click('#planBtn'); await page.setInputFiles('#bgFile', { name: 'p.png', mimeType: 'image/png', buffer }); await expect(img(page)).toBeVisible(); }

test('a plan is scaled by one known length, traced, undone and kept after a reload', async ({ app: page }) => {
  await add(page); await expect(page.locator('#board polygon[data-id]')).toHaveCount(0);           // the example is left alone
  await page.click('[data-bg=ok]'); await expect(page.locator('#bgLen')).toBeVisible();             // no length yet
  const box = await img(page).boundingBox(), end = page.locator('.trh').first(), at = await end.boundingBox(), x = at.x + at.width / 2, y = at.y + at.height / 2;
  await page.mouse.move(x + 20, y); await page.mouse.down(); await page.mouse.move(x + 20 - box.width / 4, y, { steps: 4 }); await page.mouse.up();   // held from the side, moved to the left edge
  await page.fill('#bgLen', '7.5'); await page.press('#bgLen', 'Enter');
  await expect.poll(async () => { const b = await saved(page); return b && Math.round(b.k * b.w * 10) / 10; }).toBe(10);                               // three quarters are 7.5 m
  const before = await saved(page), now = await img(page).boundingBox(), c = [now.x + now.width / 2, now.y + now.height / 2];
  await page.mouse.move(...c); await page.mouse.down(); await page.mouse.move(c[0] + 60, c[1], { steps: 3 }); await page.mouse.up();
  await expect.poll(async () => (await saved(page)).x > before.x + 0.3).toBe(true);
  await page.locator('#bgOp').fill('30'); await page.click('[data-bg=done]'); await expect(page.locator('#bgbar')).toBeHidden(); await expect(page.locator('#addBtn')).toBeVisible();
  await rename(page, 'מעל תוכנית'); await expect.poll(async () => (await saved(page)).op).toBe(0.3);
  await page.reload(); await expect(img(page)).toBeVisible(); await expect(img(page)).toHaveCSS('opacity', '0.3');
  await page.click('#addBtn'); await page.click('#planBtn'); await page.click('[data-bg=del]'); await expect(img(page)).toBeHidden();
  await page.click('#undoBtn'); await expect(img(page)).toBeVisible();
  await page.click('#addBtn'); await page.click('[data-kind=rect]'); await expect(page.locator('#board polygon[data-id]')).toHaveCount(1); await expect(page.locator('#bgbar')).toBeHidden();
});
test('leaving before the scale is set takes the plan away', async ({ app: page }) => {
  await add(page); await page.click('[data-bg=cancel]'); await expect(img(page)).toBeHidden(); await expect(page.locator('#bgbar')).toBeHidden(); expect(await saved(page)).toBeUndefined();
});
