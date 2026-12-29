import { readFile } from 'node:fs/promises';
import { test, expect, records, names, rename } from './helpers.js';

const file = async (page, act) => { const [d] = await Promise.all([page.waitForEvent('download', { timeout: 20000 }), act()]); return readFile(await d.path()); };

test('a quote is measured from the sketch, adds up and exports to PDF', async ({ app: page }) => {
  await page.click('#quoteBtn'); await page.fill('#qHt', '2.5'); await page.press('#qHt', 'Tab');
  await page.click('[data-b=walls]'); await page.locator('[data-q=rate]').nth(0).fill('10');
  await page.locator('[data-q=rate]').nth(0).press('Tab');
  await page.click('[data-b=floor]'); await page.locator('[data-q=rate]').nth(1).fill('20');
  await page.fill('[data-qn=disc]', '10'); await page.fill('[data-qn=vat]', '18'); await page.press('[data-qn=vat]', 'Tab');
  await expect(page.locator('#qSum .big')).toContainText('1,609.99');   // (89.5×10 + 31.05×20) − 10% + 18%
  expect((await file(page, () => page.click('#qPdf'))).subarray(0, 5).toString()).toBe('%PDF-');
});
test('a project document shows its quote and exports to Word and PDF', async ({ app: page }) => {
  await rename(page, 'דירה'); await expect.poll(() => names(page)).toEqual(['דירה']);
  await page.click('#listBtn'); await page.click('[data-tab=pj]'); await page.click('#newProj');
  await page.click('[data-add=sk]'); await page.locator('[data-pick]').first().click();
  await page.click('[data-add=quote]'); await page.click('[data-b=floor]'); await page.fill('[data-q=rate]', '100'); await page.press('[data-q=rate]', 'Tab'); await page.keyboard.press('Escape');
  await expect(page.locator('.blk-quote')).toContainText('3,105.00');
  const heads = [];
  for (const i of [0, 1]) { await page.click('#docWord'); heads.push((await file(page, () => page.click(`[data-exp="${i}"]`))).subarray(0, 2).toString()); }
  expect(heads.sort()).toEqual(['%P', 'PK']);
});
test('the 3D view draws the rooms, turns, and leaves the sketch alone', async ({ app: page }) => {
  await page.click('#v3dBtn'); await expect(page.locator('#v3tx')).toBeFocused();
  const pixels = () => page.evaluate(() => new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(() => { const c = document.createElement('canvas'); c.width = 80; c.height = 60; const x = c.getContext('2d'); x.drawImage(document.querySelector('#v3gl'), 0, 0, 80, 60); r([...x.getImageData(0, 0, 80, 60).data].filter((_, i) => i % 4 === 3).map((a) => (a > 128 ? 1 : 0)).join('')); })); }));
  const first = await pixels(); expect(first.split('1').length).toBeGreaterThan(200);
  await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); expect(await pixels()).not.toBe(first);
  await page.fill('#v3h', '4'); await page.press('#v3h', 'Tab');
  expect((await file(page, () => page.click('#v3save'))).subarray(1, 4).toString()).toBe('PNG');
  await page.keyboard.press('Escape'); await expect(page.locator('#v3gl')).toHaveCount(0);
  expect((await records(page)).flatMap((r) => r.shapes).some((s) => s.ht)).toBe(false);
});
test('the 3D view writes length, width and height, and can hide them', async ({ app: page }) => {
  await page.evaluate(() => { const f = CanvasRenderingContext2D.prototype.fillText, c = CanvasRenderingContext2D.prototype.clearRect; window.__said = []; CanvasRenderingContext2D.prototype.clearRect = function (...a) { if (this.canvas.id === 'v3tx') window.__said = []; return c.apply(this, a); }; CanvasRenderingContext2D.prototype.fillText = function (s, ...a) { if (this.canvas.id === 'v3tx') window.__said.push(s); return f.call(this, s, ...a); }; });
  const said = () => page.evaluate(() => window.__said);
  await page.click('#v3dBtn'); await expect.poll(said).toEqual(expect.arrayContaining(['4.50', '4.40', '7.50', '1.50', '↕ ≈2.70']));
  await page.fill('#v3h', '3'); await page.press('#v3h', 'Tab'); await expect.poll(said).toContain('↕ ≈3.00');
  await page.click('#v3top'); await expect.poll(said).toEqual(expect.arrayContaining(['4.50', '4.40', '7.50', '1.50']));
  await page.click('#v3dim'); await expect.poll(said).not.toContain('4.50'); expect((await said()).some((s) => s.includes('מ״ר'))).toBe(true);
});
