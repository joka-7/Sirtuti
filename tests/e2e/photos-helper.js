import { expect } from './helpers.js';

/** A real photo-sized PNG, drawn in the page. */
export const picture = async (page, w = 2000, h = 1500) => Buffer.from(await page.evaluate(([W, H]) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#27c'; x.fillRect(0, 0, W, H); x.fillStyle = '#fc0'; x.fillRect(W / 4, H / 4, W / 2, H / 2); return c.toDataURL('image/png').split(',')[1]; }, [w, h]), 'base64');
export async function newDocWithPhoto(page) {
  await page.click('#listBtn'); await page.click('[data-tab=pj]'); await page.click('#newProj');
  const buffer = await picture(page); await page.click('[data-add=img]');
  await page.setInputFiles('#phFile', [{ name: 'a.png', mimeType: 'image/png', buffer }]);
  await expect(page.locator('.bimg img')).toHaveAttribute('src', /^data:image\/jpeg/);
}
