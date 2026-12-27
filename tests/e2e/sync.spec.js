import { test, expect, start, names, rename } from './helpers.js';
import { newDocWithPhoto, picture } from './photos-helper.js';

/** Google Drive's hidden app folder, in memory, shared by the "devices" of one test. */
function fakeDrive() {
  const files = new Map(); let seq = 0; const drive = { files, status: 0 };
  const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
  drive.route = async (r) => {
    const q = r.request(), u = new URL(q.url()), json = (o, status = 200) => r.fulfill({ status, headers, contentType: 'application/json', body: JSON.stringify(o) });
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers });
    if (u.host === 'accounts.google.com') return r.abort();
    if (drive.status) return json({}, drive.status);
    const id = (u.pathname.match(/files\/(.+)$/) || [])[1];
    if (u.pathname.startsWith('/upload')) {
      let body = q.postData(), key = id;
      if (q.method() === 'POST') { const parts = body.split('\r\n'); key = `f${++seq}`; body = parts[7]; files.set(key, { id: key, name: JSON.parse(parts[3]).name }); }
      Object.assign(files.get(key), { body, modifiedTime: String(++seq) }); return json({ id: key });
    }
    if (q.method() === 'DELETE') { files.delete(id); return r.fulfill({ status: 204, headers }); }
    if (id) return r.fulfill({ headers, contentType: 'application/json', body: files.get(id).body });
    const exact = u.searchParams.get('q').match(/^name = '(.*)'$/);
    return json({ files: [...files.values()].filter((f) => !exact || f.name === exact[1]).map(({ id: i, name, modifiedTime }) => ({ id: i, name, modifiedTime })) });
  };
  return drive;
}
async function device(browser, drive) {
  const context = await browser.newContext({ locale: 'he-IL', serviceWorkers: 'block', baseURL: 'http://localhost:8010', viewport: { width: 1280, height: 800 } });
  await context.route(/googleapis\.com|accounts\.google\.com/, drive.route);
  const page = await context.newPage();
  await page.addInitScript(() => { if (!localStorage.getItem('test.ready')) { localStorage.setItem('test.ready', '1'); localStorage.setItem('sirtuti.drive.session', JSON.stringify({ accessToken: 't', expiresAt: Date.now() + 3e6, user: { uid: 'u1', email: 'a@example.com', displayName: 'A' } })); } });
  await start(page); return page;
}
const uploaded = (page) => expect.poll(() => page.evaluate(() => localStorage.getItem('sirtuti.pending')), { timeout: 10000 }).toBeNull();
async function edit(page, name) { await rename(page, name); await expect.poll(() => names(page)).toContain(name); await uploaded(page); }
async function sync(page) { await page.click('#acctBtn'); await page.click('#syncNow'); await expect(page.locator('#toast')).toContainText('הכול מסונכרן', { timeout: 10000 }); await uploaded(page); await page.keyboard.press('Escape'); await page.waitForTimeout(100); }

test('an edit reaches the other device without extra copies', async ({ browser }) => {
  const drive = fakeDrive(), a = await device(browser, drive); await edit(a, 'סלון');
  const b = await device(browser, drive); await expect(b.locator('#skname')).toHaveValue('סלון');
  await edit(b, 'סלון ב'); await sync(a); await expect(a.locator('#skname')).toHaveValue('סלון ב');
  await edit(a, 'סלון ג'); await sync(b); expect(await names(b)).toEqual(['סלון ג']); expect(await names(a)).toEqual(['סלון ג']);
});
test('two devices that did not see each other\'s edit keep both', async ({ browser }) => {
  const drive = fakeDrive(), a = await device(browser, drive); await edit(a, 'בסיס');
  const b = await device(browser, drive); await expect(b.locator('#skname')).toHaveValue('בסיס');
  await edit(a, 'מ-A'); await edit(b, 'מ-B'); await sync(a); await sync(b); await sync(a);
  const got = await names(a); expect(got).toHaveLength(2); expect(got.some((n) => n.startsWith('מ-A'))).toBe(true); expect(got).toContain('מ-B'); expect(await names(b)).toEqual(got);
});
test('an expired Google session keeps the work on the device and says so', async ({ browser }) => {
  const drive = fakeDrive(), a = await device(browser, drive); await edit(a, 'לפני');
  drive.status = 401; await rename(a, 'אחרי'); await expect(a.locator('#acctBtn')).toHaveClass(/warn/, { timeout: 10000 }); expect(await names(a)).toEqual(['אחרי']);
});
test('a photo reaches the other device, and leaves Drive when its document is gone for good', async ({ browser }) => {
  const drive = fakeDrive(), a = await device(browser, drive), inDrive = () => [...drive.files.values()].filter((f) => f.name.startsWith('sirtuti-photo-')).length;
  await newDocWithPhoto(a); await expect(a.locator('#docStatus')).toContainText('נשמר'); await a.click('#docBack'); await sync(a); expect(inDrive()).toBe(1);
  const b = await device(browser, drive); await uploaded(b); await b.click('#listBtn'); await b.click('[data-tab=pj]'); await b.click('[data-openp]');
  await expect(b.locator('.bimg img')).toHaveAttribute('src', /^data:image\/jpeg/, { timeout: 10000 });
  await a.click('#listBtn'); await a.click('[data-tab=pj]'); await a.click('[data-del]'); await a.click('[data-tab=tr]');
  await a.click('[data-gone]'); await a.click('[data-gone]'); await expect(a.locator('[data-gone]')).toHaveCount(0); await a.keyboard.press('Escape');
  await sync(a); expect(inDrive()).toBe(0);
});
test('an edit made by an older version leaves the price quote in place', async ({ browser }) => {
  const drive = fakeDrive(), a = await device(browser, drive); await edit(a, 'סלון'); await a.context().close();
  const [file] = drive.files.values(), doc = JSON.parse(file.body), [id] = Object.keys(doc.records), { item, at } = doc.records[id];
  item.quote = { items: [{ name: 'צביעה', basis: 'floor', rate: 40 }] }; file.body = JSON.stringify(doc); file.modifiedTime = '900';
  const { quote, fmt, base, ...old } = item; expect(fmt).toBe(3);
  drive.files.set('old', { id: 'old', name: 'sirtuti-old.json', modifiedTime: '901', body: JSON.stringify({ version: doc.version, device: 'old', records: { [id]: { item: { ...old, name: 'סלון ישן', updated: item.updated + 5000 }, at: at + 5000 } } }) });
  const b = await device(browser, drive); await expect(b.locator('#skname')).toHaveValue('סלון ישן');
  expect(await b.evaluate(() => Object.values(JSON.parse(localStorage.getItem('sketcher.v1')).sketches)[0].quote.items[0].name)).toBe('צביעה');
});
test('a plan under a sketch reaches the other device', async ({ browser }) => {
  const drive = fakeDrive(), a = await device(browser, drive), buffer = await picture(a, 400, 300);
  await a.click('#addBtn'); await a.click('#planBtn'); await a.setInputFiles('#bgFile', { name: 'p.png', mimeType: 'image/png', buffer });
  await a.fill('#bgLen', '5'); await a.click('[data-bg=ok]'); await a.click('[data-bg=done]'); await rename(a, 'תוכנית'); await expect.poll(() => names(a)).toContain('תוכנית'); await sync(a);
  const b = await device(browser, drive); await expect(b.locator('#skname')).toHaveValue('תוכנית'); await expect(b.locator('#bgimg')).toBeVisible({ timeout: 10000 });
});
