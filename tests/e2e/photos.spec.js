import { readFile } from 'node:fs/promises';
import { test, expect, importFile } from './helpers.js';
import { newDocWithPhoto } from './photos-helper.js';

const file = async (page, act) => { const [d] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), act()]); return readFile(await d.path()); };

test('a photo is shrunk, captioned, kept after a reload, exported and backed up', async ({ app: page }) => {
  await newDocWithPhoto(page);
  expect(await page.locator('.bimg img').evaluate((i) => i.decode().then(() => [i.naturalWidth, i.naturalHeight]))).toEqual([1400, 1050]);
  await page.fill('.bcap', 'קיר צפוני'); await expect(page.locator('#docStatus')).toContainText('נשמר');
  await page.reload(); await expect(page.locator('.bimg img')).toHaveAttribute('src', /^data:image\/jpeg/); await expect(page.locator('.bcap')).toHaveValue('קיר צפוני');
  expect(await page.evaluate(() => localStorage.getItem('sketcher.v1').length)).toBeLessThan(20000);   // the picture itself is not in there
  await page.click('#docWord'); expect((await file(page, () => page.click('[data-exp="0"]'))).includes('.jpg')).toBe(true);
  await page.click('#docWord'); expect((await file(page, () => page.click('[data-exp="1"]'))).length).toBeGreaterThan(20000);
  await page.click('#docBack'); await page.click('#moreBtn'); const backup = await file(page, () => page.locator('[data-m]', { hasText: 'גיבוי' }).click());
  const data = JSON.parse(backup); expect(Object.keys(data.photos)).toHaveLength(1);
  await page.evaluate(async () => { localStorage.removeItem('sketcher.v1'); const { photoDb } = await import('/photos.js'); await photoDb.clear(); });
  await page.reload(); await importFile(page, data); await page.click('[data-tab=pj]'); await page.click('[data-openp]');
  await expect(page.locator('.bimg img')).toHaveAttribute('src', /^data:image\/jpeg/);
});
test('a file that is not a picture is refused and the document stays as it was', async ({ app: page }) => {
  await page.click('#listBtn'); await page.click('[data-tab=pj]'); await page.click('#newProj'); await page.click('[data-add=img]');
  await page.setInputFiles('#phFile', [{ name: 'a.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('nope') }]);
  await expect(page.locator('#toast')).toContainText('לא נוספו'); await expect(page.locator('.bimg')).toHaveCount(0);
});
