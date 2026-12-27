import { test, expect, records, shapes } from './helpers.js';

const middle = async (loc) => { const b = await loc.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width, h: b.height, left: b.x, top: b.y }; };
const drag = async (page, a, b) => { await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2); await page.mouse.move(b.x, b.y); await page.mouse.up(); };
const first = async (page) => (await records(page))[0]?.shapes || [];

test('a door is dragged to its place, flipped, undone and printed only once placed', async ({ app: page }) => {
  const room = await middle(shapes(page).first()); await page.mouse.click(room.left + 25, room.top + 25);
  await page.click('details.walls summary'); await page.click('[data-act=opdoor]');
  await expect(page.locator('.op[opacity]')).toHaveCount(1);
  const grip = page.locator('[data-opn="0,0"] circle'); await expect(grip).toBeVisible();
  const box = await middle(shapes(page).first()), from = await middle(grip);
  await drag(page, from, { x: box.left + 3, y: box.y });
  await expect(page.locator('.op[opacity]')).toHaveCount(0);
  await expect.poll(async () => (await first(page))[0]?.op?.[0].at?.[0]?.[0]).toBe(3);          // the left wall
  const [, at] = (await first(page))[0].op[0].at[0]; expect(Math.abs(at - 0.5)).toBeLessThan(0.03);
  const now = await middle(grip); await page.mouse.click(now.x, now.y);
  await expect.poll(async () => (await first(page))[0].op[0].at[0][2]).toBe(1);
  await page.keyboard.press('Escape'); await page.click('#undoBtn'); await page.click('#undoBtn');
  await expect(page.locator('.op[opacity]')).toHaveCount(1);
});
test('several shapes are selected with Shift, moved together, copied and deleted', async ({ app: page }) => {
  const a = await middle(shapes(page).nth(0)); await page.mouse.click(a.left + 20, a.top + a.h - 20); await expect(page.locator('#sheet')).toBeVisible();
  const b = await middle(shapes(page).nth(1)), q = { x: b.left + 40, y: b.top + 12 };   // measured now: the panel moved the board
  await page.keyboard.down('Shift'); await page.mouse.click(q.x, q.y); await page.keyboard.up('Shift');
  await expect(page.locator('.gn')).toContainText('2'); const start = await middle(shapes(page).nth(0));
  await page.click('#magBtn'); const other = await middle(shapes(page).nth(1));
  await drag(page, { x: start.left + 20, y: start.top + start.h - 20 }, { x: start.left + 60, y: start.top + start.h + 10 });
  const after = [await middle(shapes(page).nth(0)), await middle(shapes(page).nth(1))];
  expect(Math.round(after[0].left - start.left)).toBe(40); expect(Math.round(after[1].left - other.left)).toBe(40);
  await page.click('[data-g=dup]'); await expect(shapes(page)).toHaveCount(4); await expect(page.locator('.gn')).toContainText('2');
  await page.keyboard.press('Delete'); await expect(shapes(page)).toHaveCount(2);
  await page.keyboard.press('Control+a'); await expect(page.locator('.gn')).toContainText('3');
  await page.click('[data-g=lock]'); await expect.poll(async () => (await first(page)).filter((s) => s.lock).length).toBe(3);
});
test('dragging over the background selects what it touches', async ({ app: page }) => {
  await page.click('#pickBtn'); const b = await middle(page.locator('#board'));
  await drag(page, { x: b.left + 5, y: b.top + 5 }, { x: b.left + b.w - 5, y: b.top + b.h - 5 });
  await expect(page.locator('.gn')).toContainText('3');
  const s = await middle(shapes(page).first()); await page.mouse.click(s.left + 20, s.top + 20); await expect(page.locator('.gn')).toContainText('2');
  await page.click('[data-g=close]'); await expect(page.locator('#pickBtn')).not.toHaveClass(/ on/);
});
test('a door and a window are placed by typing the distance from the corner', async ({ app: page }) => {
  const room = await middle(shapes(page).first()); await page.mouse.click(room.left + 25, room.top + 25);
  await page.click('details.walls summary'); await page.click('[data-act=opdoor]'); await page.click('[data-act=opwin]');
  const left = page.getByLabel('משמאל').first(), right = page.getByLabel('מימין').first(), op = async () => (await first(page))[0]?.op;
  await expect(left).toHaveValue(''); await expect(left).not.toHaveAttribute('placeholder', '');   // not placed yet
  await left.fill('0.6'); await expect(right).toHaveValue(/^3\.1/); await expect(page.locator('.opd')).toHaveCount(2);
  await left.press('Tab'); await right.fill('0.25'); await right.press('Tab'); await expect(left).toHaveValue('3.45');
  await expect.poll(async () => { const [d] = await op() || []; return d?.at && Math.round((d.at[0][1] * 4.5 + 0.4) * 100) / 100; }).toBe(4.25);
  await left.fill('99'); await left.press('Tab'); await expect(left).toHaveValue('3.7');           // stops at the corner
  await page.getByLabel('גובה מהרצפה').fill('1.1'); await page.keyboard.press('Tab'); await expect.poll(async () => (await op())[1].sill).toBe(1.1);
  await page.fill('#op-q0', '2'); await page.press('#op-q0', 'Tab'); await expect(page.locator('.opp')).toHaveCount(4);
});
