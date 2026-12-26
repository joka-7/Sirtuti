import test from 'node:test';
import assert from 'node:assert/strict';
import { runTool, format, describe, parseConfig } from '../web/ai.js';

const ctx = () => ({
  sk: { name: 's', shapes: [{ id: 'a', kind: 'rect', name: 'room', p: { w: 4, h: 3 }, x: 0, y: 0, rot: 0, color: '#2f6fb0' }], quote: { items: [], disc: 0, vat: 18, cur: 'ILS', client: 'Secret Client', address: 'Secret Street', notes: '' } },
  measure: () => ({ area: 12, per: 14, walls: 0, points: [] }), colorAt: () => '#1f8a7a', quoteDefaults: () => ({ items: [] }),
  polygon: (pts) => ({ kind: 'free', p: { segs: pts.map(() => ({ len: 1, ang: 90 })) }, x: 1, y: 1, rot: 0, name: '' }),
});

test('client details are never described to the model', () => {
  const c = ctx(); assert.ok(!/Secret/.test(describe(c.sk, c.measure)));
});
test('shapes are added and changed through the same checks as an imported file', () => {
  const c = ctx();
  runTool('add_shapes', { shapes: [{ kind: 'rect', params: { w: 2, h: 2 }, color: '"><script>', x: 5, y: 5 }] }, c);
  assert.equal(c.sk.shapes[1].color, '#2f6fb0');
  runTool('update_shapes', { changes: [{ id: 'a', params: { w: 6 }, ht: 2.7 }] }, c);
  assert.deepEqual([c.sk.shapes[0].p.w, c.sk.shapes[0].p.h, c.sk.shapes[0].ht], [6, 3, 2.7]);
});
test('a call with any bad part changes nothing', () => {
  for (const [n, i] of [['add_shapes', { shapes: [{ kind: 'rect' }, { kind: 'nope' }] }], ['add_shapes', { shapes: [null] }], ['add_shapes', { shapes: [{ kind: 'polygon', points: [[0, 0], [1]] }] }],
    ['update_shapes', { changes: [{ id: 'a', x: 9 }, { id: 'zz' }] }], ['remove_shapes', { ids: ['a', 'zz'] }], ['set_quote', {}], ['nope', {}], ['add_shapes', 'text']]) {
    const c = ctx(), before = JSON.stringify(c.sk);
    assert.throws(() => runTool(n, i, c)); assert.equal(JSON.stringify(c.sk), before, n);
  }
});
test('setting quote items keeps the client and the VAT', () => {
  const c = ctx(); runTool('set_quote', { items: [{ name: 'paint', basis: 'walls', rate: 40 }] }, c);
  assert.deepEqual([c.sk.quote.client, c.sk.quote.vat, c.sk.quote.items[0].rate], ['Secret Client', 18, 40]);
});
test('answers are escaped before formatting', () => {
  assert.equal(format('**hi** <img src=x>\n- a\n- b'), '<div><b>hi</b> &lt;img src=x&gt;</div><ul><li>a</li><li>b</li></ul>');
});
test('saved services are read back, and a key saved by an earlier version still works', () => {
  assert.deepEqual(parseConfig('sk-ant-abc', 'claude-sonnet-5-6').providers, [{ provider: 'anthropic', model: 'claude-sonnet-5-6', apiKeys: ['sk-ant-abc'] }]);
  const two = JSON.stringify({ providers: [{ provider: 'gemini', model: 'g', apiKeys: ['k'] }, { provider: 'groq', model: 'q', apiKeys: [] }, { provider: 'evil', model: 'x', apiKeys: ['k'] }] });
  assert.deepEqual(parseConfig(two).providers.map((p) => p.provider), ['gemini']);
  for (const bad of ['', '{', 'null']) assert.deepEqual(parseConfig(bad).providers, []);
});
