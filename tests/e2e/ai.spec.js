import { test, expect, records, shapes } from './helpers.js';

/** One streamed answer, in the shape the Anthropic API sends it. */
function answer(blocks, stop) {
  let out = ''; const send = (type, data) => { out += `event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`; };
  send('message_start', { message: { id: 'm', type: 'message', role: 'assistant', model: 'test', content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } } });
  blocks.forEach((b, index) => {
    if (typeof b === 'string') { send('content_block_start', { index, content_block: { type: 'text', text: '' } }); send('content_block_delta', { index, delta: { type: 'text_delta', text: b } }); } else {
      send('content_block_start', { index, content_block: { type: 'tool_use', id: `t${index}`, name: b.name, input: {} } }); send('content_block_delta', { index, delta: { type: 'input_json_delta', partial_json: JSON.stringify(b.input) } });
    }
    send('content_block_stop', { index });
  });
  send('message_delta', { delta: { stop_reason: stop, stop_sequence: null }, usage: { output_tokens: 1 } }); send('message_stop', {}); return out;
}
const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'x-should-retry': 'false' };

test('the assistant draws, prices, can be undone and recovers from errors', async ({ app: page }) => {
  const sent = [], replies = [
    answer(['משרטט <img src=x onerror="window.__ran=1">', { name: 'add_shapes', input: { shapes: [{ kind: 'rect', name: 'מטבח', params: { w: 3, h: 3 }, x: 0, y: 7, ht: 2.7 }] } }], 'tool_use'),
    answer([{ name: 'set_quote', input: { items: [{ name: 'צביעה', basis: 'walls', rate: 40 }] } }], 'tool_use'), answer(['מוכן'], 'end_turn'), 401, answer(['היי'], 'end_turn')];
  await page.route('https://api.anthropic.com/**', (r) => {
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers });
    sent.push(r.request().postDataJSON()); const next = replies.shift();
    return next === 401 ? r.fulfill({ status: 401, headers, contentType: 'application/json', body: '{"type":"error","error":{"type":"authentication_error","message":"no"}}' }) : r.fulfill({ headers, contentType: 'text/event-stream', body: next });
  });
  const say = async (t) => { await page.fill('#aiText', t); await page.click('[data-a=send]'); };
  await page.click('#aiBtn'); await page.fill('#aiKey', 'sk-ant-' + 'x'.repeat(20)); await page.click('[data-a=savekey]');
  await say('מטבח'); await expect(shapes(page)).toHaveCount(3); await expect(page.locator('[data-a=undo]')).toBeVisible();
  await expect.poll(async () => (await records(page))[0]?.quote?.items[0]?.name).toBe('צביעה');
  expect(await page.evaluate(() => window.__ran)).toBeUndefined();
  await page.click('[data-a=undo]'); await expect(shapes(page)).toHaveCount(2);
  await say('שוב'); await expect(page.locator('.msg.bad')).toContainText('המפתח לא התקבל');
  await say('היי'); await expect(page.locator('.msg.bot').last()).toContainText('היי');
  expect(sent.at(-1).messages.map((m) => m.role).filter((r, i, l) => r === l[i - 1])).toEqual([]);   // roles still alternate after the failure
  expect(await page.evaluate(() => localStorage.getItem('sketcher.v1'))).not.toContain('sk-ant');
});
