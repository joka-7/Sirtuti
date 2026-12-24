import { test, expect, start, names, rename } from './helpers.js';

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
