import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanRecord, cleanShape, cleanQuote, cleanBiz, priceQuote, wallArea, isConflict, isExpiredTrash, rateFromDisplay, rateToDisplay, TRASH_DAYS } from '../web/model.js';

const X = '"><img src=x onerror=alert(1)>';
const rect = (o = {}) => ({ id: 'a', kind: 'rect', name: 'r', p: { w: 4, h: 3 }, x: 1, y: 2, rot: 0, color: '#2f6fb0', ...o });

test('markup in ids, colours and enums never survives', () => {
  const r = cleanRecord({ id: 's1', name: 'ok', updated: 5, shapes: [rect({ id: X, color: X, op: [{ t: X, w: X, h: 1, q: X }] })], quote: { cur: X, items: [{ id: X, basis: X, name: 'n' }] } });
  assert.ok(!JSON.stringify(r).includes('<img'));
  assert.equal(r.shapes[0].color, '#2f6fb0');
});
test('records with a bad id, no shapes or the settings id are refused', () => {
  for (const r of [null, 7, [], {}, { id: X, shapes: [] }, { id: '__proto__', shapes: [] }, { id: 'settings', shapes: [] }, { id: 'a' }]) assert.equal(cleanRecord(r), null);
});
test('unknown shapes are dropped, broken numbers get defaults, duplicate ids are split', () => {
  const r = cleanRecord({ id: 's', shapes: [{ kind: 'zzz' }, null, rect({ p: { w: 'x', h: -1 }, x: NaN }), rect()] });
  assert.equal(r.shapes.length, 2);
  assert.deepEqual([r.shapes[0].p, r.shapes[0].x], [{ w: 4, h: 3 }, 0]);
  assert.notEqual(r.shapes[0].id, r.shapes[1].id);
});
test('cleaning a valid record twice changes nothing', () => {
  const r = cleanRecord({ id: 's', name: 'n', updated: 9, fav: true, showDate: false, shapes: [rect({ ht: 2.7, lock: true, showPer: false, op: [{ t: 'win', w: 1, h: 1, q: 2 }] }), { id: 'f', kind: 'free', p: { open: true, segs: [{ len: 2, ang: 90 }] } }] });
  assert.deepEqual(cleanRecord(JSON.parse(JSON.stringify(r))), r);
  assert.equal(cleanShape({ kind: 'free', p: { segs: [] } }), null);
});
test('a quote adds up from the printed numbers', () => {
  const q = cleanQuote({ disc: 10, vat: 18, items: [{ name: 'walls', basis: 'walls', rate: 10 }, { name: 'floor', basis: 'floor', rate: 20 }] });
  const p = priceQuote(q, { floor: 31.05, walls: 89.5, per: 0 });
  assert.deepEqual([p.sub, p.disc, p.net, p.vat, p.total], [1516, 151.6, 1364.4, 245.59, 1609.99]);
});
test('waste applies to measured quantities; units and hours use the typed quantity', () => {
  const p = priceQuote(cleanQuote({ items: [{ basis: 'floor', rate: 1, waste: 10 }, { basis: 'hour', rate: 100, qty: 3, waste: 10 }] }), { floor: 100 });
  assert.deepEqual(p.lines.map((l) => l.qty), [110, 3]);
});
test('rates survive the trip to feet and back', () => {
  for (const b of ['floor', 'walls', 'per', 'unit', 'hour']) assert.equal(rateToDisplay(rateFromDisplay(12.5, b, true), b, true), 12.5);
});
test('wall area subtracts openings and never goes below zero', () => {
  assert.equal(wallArea(14, { ht: 2.5, op: [{ w: 1, h: 2, q: 2 }] }), 31);
  assert.equal(wallArea(1, { ht: 1, op: [{ w: 9, h: 9, q: 1 }] }), 0);
  assert.equal(wallArea(14, {}), 0);
});
test('conflict: only a remote version this device never saw', () => {
  const v = (updated) => ({ updated });
  assert.equal(isConflict({ remote: v(5), local: v(9), known: [5] }), false);
  assert.equal(isConflict({ remote: v(6), local: v(9), known: [5] }), true);
  assert.equal(isConflict({ remote: v(9), local: v(9), known: [] }), false);
});
test('trash expires after the promised number of days', () => {
  const now = 1e12;
  assert.equal(isExpiredTrash({ deleted: now - (TRASH_DAYS - 1) * 864e5 }, now), false);
  assert.equal(isExpiredTrash({ deleted: now - (TRASH_DAYS + 1) * 864e5 }, now), true);
  assert.equal(isExpiredTrash({}, now), false);
});
test('business details are bounded and typed', () => {
  const b = cleanBiz({ name: { a: 1 }, vat: 900, cur: X, catalog: [null, { name: 'x', rate: -4 }] }, { cur: 'EUR', vat: 20 });
  assert.deepEqual([b.name, b.vat, b.cur, b.catalog.length, b.catalog[0].rate], ['', 100, 'EUR', 1, 0]);
});
