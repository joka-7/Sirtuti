import { test, expect, start, records, names, rename, shapes, menu, importFile } from './helpers.js';

const later = Date.now() + 1e6;

test('markup in an imported file is shown as text and never runs', async ({ app: page }) => {
  const X = '"><img src=x onerror="window.__ran=1">';
  await importFile(page, { sketches: [
    { id: 'sx', name: X, updated: later, quote: { items: [{ id: X, name: X, basis: X }], cur: X, client: X }, shapes: [{ id: X, kind: 'rect', name: X, p: { w: 3, h: 2 }, x: 0, y: 0, color: X, ht: 2, op: [{ t: X, w: 1, h: 1, q: 1 }] }] },
    { id: 'px', kind: 'project', name: X, updated: later, shapes: [], meta: { client: X }, blocks: [{ t: 'h', v: X }, { t: 'p', v: X }, { t: 'sk', id: 'sx' }, { t: 'quote' }] }] });
  await page.click('[data-open="sx"]');
  await shapes(page).first().click({ position: { x: 25, y: 25 } });
  await page.click('#quoteBtn'); await expect(page.locator('#qSum')).toBeVisible(); await page.keyboard.press('Escape');
  await page.click('#listBtn'); await page.click('[data-tab=pj]'); await page.click('[data-openp="px"]');
  await expect(page.locator('.blk-quote')).toBeVisible();
  expect(await page.evaluate(() => window.__ran)).toBeUndefined();
});
test('the page refuses inline scripts and unknown hosts', async ({ app: page }) => {
  expect(await page.evaluate(async () => {
    const s = document.createElement('script'); s.textContent = 'window.__inline=1'; document.body.append(s);
    return [window.__inline, await fetch('https://example.com').then(() => 'sent', () => 'blocked')];
  })).toEqual([undefined, 'blocked']);
});
test('unreadable files leave the app working', async ({ app: page }) => {
  for (const f of ['nope', '[]', 'null', { sketches: [{ id: 'bad', shapes: [{ kind: 'zzz' }] }, 7, null] }]) { await importFile(page, f); await expect(page.locator('#toast')).toBeVisible(); await page.keyboard.press('Escape'); }
  await page.reload(); await page.click('#listBtn'); await expect(page.locator('.sk').first()).toBeVisible();
});
test('a full storage is reported, not shown as saved', async ({ app: page }) => {
  await page.evaluate(() => { let i = 0; for (const n of [262144, 200]) { const s = 'x'.repeat(n); try { for (;;) localStorage.setItem(`fill${i++}`, s); } catch (e) { /* full */ } } });
  await rename(page, 'שינוי'); await expect(page.locator('#status')).toContainText('אין מקום');
});
test('an edit made right before closing is kept', async ({ app: page }) => {
  await page.fill('#skname', 'מהיר'); await page.reload(); await expect(page.locator('#skname')).toHaveValue('מהיר');
});
test('Delete works on the board but not behind a dialog, and can be undone', async ({ app: page }) => {
  await shapes(page).first().click({ position: { x: 25, y: 25 } });
  await page.click('#listBtn'); await page.keyboard.press('Delete'); await page.keyboard.press('Escape'); await expect(shapes(page)).toHaveCount(2);
  await page.keyboard.press('Delete'); await expect(shapes(page)).toHaveCount(1);
  await page.keyboard.press('Control+z'); await expect(shapes(page)).toHaveCount(2);
});
test('shapes added one after another do not pile up', async ({ app: page }) => {
  await page.click('#listBtn'); await page.click('#newSk');
  for (const [i, k] of ['rect', 'circle', 'L'].entries()) { await page.click('#addBtn'); await page.click(`[data-kind=${k}]`); await expect(page.locator('#board [data-id]')).toHaveCount(i + 1); }
  await expect.poll(async () => (await records(page)).find((r) => r.shapes.length === 3)?.shapes.length).toBe(3);
  const s = (await records(page)).find((r) => r.shapes.length === 3).shapes.map((o) => ({ x: o.x, y: o.y, w: o.p.w ?? 2 * o.p.r, h: o.p.h ?? 2 * o.p.r }));
  s.forEach((a, i) => s.slice(i + 1).forEach((b) => expect(Math.abs(a.x - b.x) >= (a.w + b.w) / 2 - 0.01 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2 - 0.01).toBe(true)));
});
test('a deleted sketch can be brought back from the trash', async ({ app: page }) => {
  await rename(page, 'אחת'); await expect.poll(() => names(page)).toEqual(['אחת']);
  await page.click('#listBtn'); await page.locator('.sk', { hasText: 'אחת' }).locator('[data-del]').click();
  await expect.poll(() => names(page)).toEqual([]);
  await page.locator('#modal button', { hasText: 'פח' }).first().click(); await page.locator('[data-back]').click();
  await expect.poll(() => names(page)).toEqual(['אחת']);
});
test('a hidden feature stays hidden', async ({ app: page }) => {
  await menu(page, 'הגדרות'); await page.locator('#modal label', { hasText: 'הצעות מחיר' }).click(); await page.keyboard.press('Escape');
  await expect(page.locator('#quoteBtn')).toBeHidden(); await page.reload(); await expect(page.locator('#moreBtn')).toBeVisible(); await expect(page.locator('#quoteBtn')).toBeHidden();
});
test('two tabs editing the same sketch keep both versions', async ({ app: page, context }) => {
  await rename(page, 'בסיס'); await expect.poll(() => names(page)).toEqual(['בסיס']);
  const other = await context.newPage(); await start(other); await expect(other.locator('#skname')).toHaveValue('בסיס');
  await page.fill('#skname', 'לשונית א'); await other.fill('#skname', 'לשונית ב');
  await expect.poll(async () => (await names(page)).map((n) => n.slice(0, 8)), { timeout: 10000 }).toEqual(['לשונית א', 'לשונית ב']);
});
test.describe('phone', () => {
  test.use({ viewport: { width: 375, height: 740 }, isMobile: true, hasTouch: true });
  test('everything is reachable from the bottom bar', async ({ app: page }) => {
    await page.click('[data-go=quote]'); await expect(page.locator('#qSum')).toBeVisible(); await page.click('[data-close]');
    await page.click('[data-go=add]'); await page.click('[data-kind=L]'); await expect(page.locator('#sheet')).toBeVisible(); await page.click('[data-act=close]');
    await page.click('[data-go=more]'); await page.locator('[data-m]', { hasText: 'תלת' }).click(); await expect(page.locator('#v3tx')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
});
for (const locale of ['en-US', 'fr-FR']) test.describe(locale, () => {
  test.use({ locale });
  test('no Hebrew is left on the main screens', async ({ app: page }) => {
    for (const open of ['#quoteBtn', '#aiBtn', '#moreBtn', '#v3dBtn']) { await page.click(open); await page.waitForTimeout(150); expect(await page.evaluate(() => document.body.innerText)).not.toMatch(/[א-ת]/); if (open !== '#aiBtn') await page.keyboard.press('Escape'); }
  });
});
