import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanRecord, cleanShape, cleanQuote, cleanBiz, priceQuote, wallArea, isConflict, isExpiredTrash, rateFromDisplay, rateToDisplay, TRASH_DAYS, layoutOpenings, photoIds, cleanPhoto, GUESS, FORMAT, keepFields } from '../web/model.js';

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
test('door positions survive cleaning, and nonsense positions are dropped', () => {
  const op = (at) => cleanShape({ kind: 'rect', p: { w: 4, h: 3 }, op: [{ t: 'door', w: 0.9, h: 2, q: 2, at }] }).op[0].at;
  assert.deepEqual(op([[1, 0.5, 3], null]), [[1, 0.5, 3], null]);
  assert.deepEqual(op([[0, 0.123456789, 99], [1, 2]]), [[0, 0.12346, 3], null]);
  for (const bad of [undefined, 'x', [[-1, 0.5]], [[0, NaN]], [['0', 0.5]], [[0.5, 0.5]]]) assert.equal(op(bad), undefined);
});
test('a placed door keeps its place, stays on a wall that got shorter, and the rest go around it', () => {
  const door = { t: 'door', w: 1, h: 2, q: 2, at: [[0, 0.5, 0]] }, [a, b] = layoutOpenings([4, 3, 4, 3], [door]);
  assert.deepEqual([a.wall, a.from, a.flags], [0, 1.5, 0]); assert.equal(b.flags, GUESS); assert.ok(b.wall !== 0);
  const [tight] = layoutOpenings([1.2, 3], [{ ...door, q: 1, at: [[0, 1, 0]] }]); assert.ok(Math.abs(tight.from - 0.2) < 1e-9);
  assert.equal(layoutOpenings([4], [{ ...door, q: 1, at: [[7, 0.5, 0]] }])[0].wall, 0);   // the side it was on is gone
  for (const o of layoutOpenings([3], [{ ...door, q: 9 }])) assert.ok(o.from >= 0 && o.from + o.w <= 3 + 1e-9);
});
test('documents keep photos by id and accept only pictures', () => {
  const r = cleanRecord({ id: 'p1', kind: 'project', shapes: [], blocks: [{ t: 'img', id: 'f1', v: 'x', w: 800, h: 'q' }, { t: 'img', id: '"><b' }] });
  assert.deepEqual(r.blocks, [{ t: 'img', id: 'f1', v: 'x', w: 800, h: 3 }]); assert.deepEqual([...photoIds([r, {}])], ['f1']);
  assert.ok(cleanPhoto('data:image/jpeg;base64,AAAA'));
  for (const bad of ['data:image/svg+xml;base64,AAAA', 'data:image/jpeg;base64,AA"A', 'https://x.y/z.jpg', 7, null]) assert.equal(cleanPhoto(bad), '');
});
test('fields dropped by an older version come back, and ones removed by this version stay removed', () => {
  const known = { quote: { items: [] }, bg: { id: 'p1' } };
  assert.deepEqual(keepFields({ id: 'a' }, known), { id: 'a', ...known }); assert.deepEqual(keepFields({ id: 'a', fmt: FORMAT }, known), { id: 'a', fmt: FORMAT });
  assert.deepEqual(keepFields({ id: 'a', fmt: 2 }, known), { id: 'a', fmt: 2, bg: known.bg });   // this one knew quotes but not plans
  const own = { id: 'a', quote: { items: [1] }, bg: { id: 'p2' } }; assert.equal(keepFields(own, known), own); assert.equal(keepFields(null, known), null); assert.equal(keepFields(7, known), 7);
});
test('the plan under a sketch is validated, and its picture counts as used', () => {
  const bg = { id: 'p1', w: 800, h: 600, x: 1, y: 2, k: 0.01, rot: 90, op: 0.5 }, rec = (b) => cleanRecord({ id: 'a', shapes: [], bg: b });
  assert.deepEqual(rec({ ...bg, junk: 1 }).bg, bg); assert.deepEqual([...photoIds([rec(bg)])], ['p1']);
  for (const bad of [null, 'x', { ...bg, id: '"><img>' }, { ...bg, w: 0 }, { ...bg, k: -1 }, { ...bg, k: NaN }]) assert.equal(rec(bad).bg, undefined);
  assert.deepEqual([rec({ ...bg, op: 9, x: 'a' }).bg.op, rec({ ...bg, op: 9, x: 'a' }).bg.x], [1, 0]);
});
test('a window keeps its height above the floor, a door has none', () => {
  const op = (o) => cleanShape(rect({ op: [{ w: 1, h: 1, q: 1, ...o }] })).op[0];
  assert.equal(op({ t: 'win', sill: 0 }).sill, 0); assert.equal(op({ t: 'win', sill: -1 }).sill, undefined); assert.equal(op({ t: 'win', sill: 'x' }).sill, undefined); assert.equal(op({ t: 'door', sill: 1 }).sill, undefined);
});
