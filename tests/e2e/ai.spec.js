import { test, expect, records, shapes } from './helpers.js';
import { picture } from './photos-helper.js';

const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
const GEMINI = 'https://generativelanguage.googleapis.com/**', CLAUDE = 'https://api.anthropic.com/**';
const KEY = 'k'.repeat(39), CLAUDE_KEY = 'sk-ant-' + 'x'.repeat(20);
/** Answers as Gemini does: a string is text, an object is a tool call, a number is an HTTP error. */
const gemini = (parts) => ({ candidates: [{ finishReason: 'STOP', content: { role: 'model', parts: parts.map((p) => typeof p === 'string' ? { text: p } : { functionCall: { name: p.name, args: p.input } }) } }] });

/** Serve prepared replies for one provider and collect what was asked of it. */
async function serve(page, url, replies) {
  const sent = [];
  await page.route(url, (r) => {
    const q = r.request(); if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers });
    if (q.method() === 'GET') return r.fulfill({ headers, json: q.url().includes('google') ? { models: [{ name: 'models/gemini-9-flash', supportedGenerationMethods: ['generateContent'] }] } : { data: [] } });
    sent.push(q.postDataJSON()); const next = replies.shift();
    return typeof next === 'number' ? r.fulfill({ status: next, headers, json: { error: { message: next === 400 ? 'API key not valid' : 'quota exceeded' } } }) : r.fulfill({ headers, json: next });
  });
  return sent;
}
const say = async (page, t) => { await page.fill('#aiText', t); await page.click('[data-a=send]'); };
const addKey = async (page, service, key) => { await page.selectOption('#aiSvc', service); await page.fill('#aiKey', key); await page.click('[data-a=savekey]'); };

test('the assistant draws, prices, can be undone and recovers from errors', async ({ app: page }) => {
  const sent = await serve(page, GEMINI, [
    gemini([{ name: 'add_shapes', input: { shapes: [{ kind: 'rect', name: 'מטבח', params: { w: 3, h: 3 }, x: 0, y: 7, ht: 2.7 }] } }]),
    gemini([{ name: 'set_quote', input: { items: [{ name: 'צביעה', basis: 'walls', rate: 40 }] } }]), gemini(['מוכן <img src=x onerror="window.__ran=1">']), 400, gemini(['היי'])]);
  await page.click('#aiBtn'); await addKey(page, 'gemini', KEY);
  await say(page, 'מטבח'); await expect(shapes(page)).toHaveCount(3); await expect(page.locator('[data-a=undo]')).toBeVisible();
  await expect.poll(async () => (await records(page))[0]?.quote?.items[0]?.name).toBe('צביעה');
  expect(await page.evaluate(() => window.__ran)).toBeUndefined();
  await page.click('[data-a=undo]'); await expect(shapes(page)).toHaveCount(2);
  await say(page, 'שוב'); await expect(page.locator('.msg.bad')).toContainText('המפתח לא התקבל');
  await say(page, 'היי'); await expect(page.locator('.msg.bot').last()).toContainText('היי');
  expect(sent.at(-1).contents.map((m) => m.role).filter((r, i, l) => r === l[i - 1])).toEqual([]);   // roles still alternate after the failure
  expect(await page.evaluate(() => localStorage.getItem('sketcher.v1'))).not.toContain(KEY);
});

test('a second service takes over, and services can be reordered and removed', async ({ app: page }) => {
  await serve(page, GEMINI, [429, 429]);
  const claude = await serve(page, CLAUDE, [{ content: [{ type: 'text', text: 'מהגיבוי' }], stop_reason: 'end_turn' }]);
  await page.click('#aiBtn'); await addKey(page, 'gemini', KEY); await page.click('[data-a=setup]');
  await expect(page.locator('select[data-m=gemini]')).toContainText('gemini-9-flash');
  await addKey(page, 'anthropic', CLAUDE_KEY); await expect(page.locator('.svc')).toHaveCount(2);
  await page.click('[data-a=back]'); await say(page, 'היי'); await expect(page.locator('.msg.bot')).toContainText('מהגיבוי'); expect(claude).toHaveLength(1);
  await page.click('[data-a=setup]'); await page.click('[data-a=first]'); await expect(page.locator('.svc').first()).toContainText('Claude');
  await page.click('.svc >> nth=1 >> [data-a=delkey]'); await expect(page.locator('.svc')).toHaveCount(1);
  await page.click('[data-a=delkey]'); await expect(page.locator('.svc')).toHaveCount(0);
  expect(await page.evaluate(() => [localStorage.getItem('sirtuti.ai'), sessionStorage.getItem('sirtuti.ai')])).toEqual([null, null]);
});

test('a photographed sketch is read first and then drawn', async ({ app: page }) => {
  const sent = await serve(page, GEMINI, [gemini(['סלון 4 על 5']), gemini([{ name: 'add_shapes', input: { shapes: [{ kind: 'rect', params: { w: 5, h: 4 }, x: 0, y: 9 }] } }]), gemini(['ציירתי'])]);
  await page.click('#aiBtn'); await addKey(page, 'gemini', KEY);
  const png = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 40; c.height = 30; return c.toDataURL().split(',')[1]; });
  await page.setInputFiles('#aiFile', { name: 'a.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
  await expect(page.locator('.aithumb')).toBeVisible(); await page.click('[data-a=send]');
  await expect(shapes(page)).toHaveCount(3); await expect(page.locator('.msg.bot')).toContainText('ציירתי');
  expect(sent[0].contents[0].parts[0].inlineData.mimeType).toBe('image/jpeg'); expect(sent[1].contents[0].parts[0].text).toContain('<photo>סלון 4 על 5</photo>');
});

test('photos go to the next service when the first one says nothing', async ({ app: page }) => {
  const first = await serve(page, GEMINI, [{ candidates: [{ finishReason: 'SAFETY' }] }, gemini(['ציירתי'])]);
  const claude = await serve(page, CLAUDE, [{ content: [{ type: 'text', text: 'חדר 4 על 5' }], stop_reason: 'end_turn' }]);
  await page.click('#aiBtn'); await addKey(page, 'gemini', KEY); await page.click('[data-a=setup]'); await addKey(page, 'anthropic', CLAUDE_KEY); await page.click('[data-a=back]');
  await page.setInputFiles('#aiFile', { name: 'a.png', mimeType: 'image/png', buffer: await picture(page, 60, 40) }); await page.click('[data-a=send]');
  await expect(page.locator('.msg.bot')).toContainText('ציירתי'); expect(claude[0].messages[0].content[0].source.media_type).toBe('image/jpeg');
  expect(first[1].contents[0].parts[0].text).toContain('<photo>חדר 4 על 5</photo>');
});

test('several photos of a room go together with what was written', async ({ app: page }) => {
  const sent = await serve(page, GEMINI, [gemini(['חדר']), gemini(['ציירתי'])]);
  await page.click('#aiBtn'); await addKey(page, 'gemini', KEY); const buffer = await picture(page, 60, 40), file = (n) => ({ name: `${n}.png`, mimeType: 'image/png', buffer });
  await page.setInputFiles('#aiFile', [1, 2, 3].map(file)); await expect(page.locator('.aithumb img')).toHaveCount(3);
  await page.locator('[data-a=noimg]').first().click(); await page.setInputFiles('#aiFile', [4, 5, 6, 7].map(file)); await expect(page.locator('.aithumb img')).toHaveCount(5); await expect(page.locator('#toast')).toContainText('עד 5');
  await expect(page.locator('#aiTo')).toContainText('Gemini'); await page.click('[data-a=privacy]'); await expect(page.locator('#modal')).toContainText('לאן התמונות הולכות'); await page.keyboard.press('Escape');
  await say(page, 'הקיר עם החלון 4.20'); await expect(page.locator('.msg.bot')).toContainText('ציירתי'); await expect(page.locator('.msg.me img')).toHaveCount(5);
  const parts = sent[0].contents[0].parts; expect(parts.filter((p) => p.inlineData)).toHaveLength(5); expect(parts.at(-1).text).toContain('הקיר עם החלון 4.20');
});

test('stopping an answer keeps the sketch and the chat usable', async ({ app: page }) => {
  let release; const gate = new Promise((r) => { release = r; }); let n = 0;
  await page.route(GEMINI, async (r) => { if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers }); n += 1; if (n === 1) { await gate; return r.abort().catch(() => {}); } return r.fulfill({ headers, json: gemini(['כאן']) }); });
  await page.click('#aiBtn'); await addKey(page, 'gemini', KEY); await say(page, 'מטבח'); await page.click('[data-a=stop]');
  await expect(page.locator('[data-a=send]')).toBeVisible(); await expect(page.locator('.msg.bad')).toHaveCount(0); release();
  await say(page, 'היי'); await expect(page.locator('.msg.bot')).toContainText('כאן'); await expect(shapes(page)).toHaveCount(2);
});

test('a model on the same computer reads photos and draws without a key', async ({ app: page }) => {
  const talk = [{ message: { content: 'חדר 4 על 5' } }, { message: { content: '', tool_calls: [{ function: { name: 'add_shapes', arguments: { shapes: [{ kind: 'rect', params: { w: 5, h: 4 }, x: 0, y: 9 }] } } }] } }, { message: { content: 'ציירתי' } }], sent = []; let up = false;
  const abilities = { 'plain:latest': ['completion', 'tools'], 'gemma4:latest': ['completion', 'vision', 'tools'], 'tiny:latest': ['completion'] };
  await page.route('http://localhost:11434/**', (r) => {
    const q = r.request(), path = new URL(q.url()).pathname; if (!up) return r.abort(); if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers });
    if (path === '/api/tags') return r.fulfill({ headers, json: { models: [{ name: 'big:cloud' }, ...Object.keys(abilities).map((name) => ({ name }))] } });
    if (path === '/api/show') return r.fulfill({ headers, json: { capabilities: abilities[q.postDataJSON().model] } });
    sent.push(q.postDataJSON()); return r.fulfill({ headers, json: talk.shift() });
  });
  await page.evaluate(() => { const f = AbortSignal.timeout.bind(AbortSignal); window.__waits = []; AbortSignal.timeout = (ms) => { window.__waits.push(ms); return f(ms); }; });
  await page.click('#aiBtn'); await page.selectOption('#aiSvc', 'ollama'); await expect(page.locator('#ai')).toContainText('OLLAMA_ORIGINS=http://');
  await page.click('[data-a=savelocal]'); await expect(page.locator('#toast')).toContainText('Ollama לא עונה');
  up = true; await page.click('[data-a=savelocal]'); await expect(page.locator('#toast')).toContainText('gemma4:latest');
  await page.setInputFiles('#aiFile', { name: 'a.png', mimeType: 'image/png', buffer: await picture(page, 60, 40) });
  await expect(page.locator('#aiTo')).toContainText('בלי לצאת ממנו'); await page.click('[data-a=send]');
  await expect(shapes(page)).toHaveCount(3); await expect(page.locator('.msg.bot')).toContainText('ציירתי');
  expect(sent.map((s) => s.model)).toEqual(Array(3).fill('gemma4:latest')); expect(sent[0].messages[0].images).toHaveLength(1); expect(sent[0].messages[0].images[0]).not.toContain('data:');
  expect(await page.evaluate(() => window.__waits.filter((ms) => ms >= 600000).length)).toBeGreaterThanOrEqual(3);   // a slow computer gets minutes for each answer, not one
  await page.click('[data-a=setup]'); await expect(page.locator('select[data-m=ollama] option')).toHaveText(['gemma4:latest', 'plain:latest']);
  await page.selectOption('select[data-m=ollama]', 'plain:latest'); await page.click('[data-a=back]');
  await page.setInputFiles('#aiFile', { name: 'a.png', mimeType: 'image/png', buffer: await picture(page, 60, 40) }); await page.click('[data-a=send]');
  await expect(page.locator('.msg.bad')).toContainText('לא רואה תמונות'); expect(sent).toHaveLength(3);
  await page.click('[data-a=setup]'); await page.click('[data-a=delkey]'); await expect(page.locator('.svc')).toHaveCount(0);
});
