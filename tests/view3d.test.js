import test from 'node:test';
import assert from 'node:assert/strict';
import { triangulate, placeOpenings, buildScene, isHidden } from '../web/view3d.js';

const area = (a, b, c) => Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
const filled = (P) => triangulate(P).reduce((t, [i, j, k]) => t + area(P[i], P[j], P[k]), 0);
const L = [[0, 0], [3, 0], [3, 2], [6, 2], [6, 5], [0, 5]];

test('a floor is filled exactly, whichever way its corners run', () => {
  for (const P of [[[0, 0], [4, 0], [4, 3], [0, 3]], L, [[0, 0], [2, 0], [4, 0], [4, 3], [0, 3]]]) {
    const want = Math.abs(P.reduce((t, a, i) => { const b = P[(i + 1) % P.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;
    assert.ok(Math.abs(filled(P) - want) < 1e-9); assert.ok(Math.abs(filled([...P].reverse()) - want) < 1e-9);
  }
});
test('sides that cross each other still end in a picture, not a hang', () => {
  assert.ok(triangulate([[0, 0], [4, 4], [4, 0], [0, 4]]).length > 0);
});
test('openings stay on their wall, under the ceiling and apart from each other', () => {
  const len = [4, 3, 4, 3], out = placeOpenings(len, [{ t: 'door', w: 0.9, h: 2.1, q: 3 }, { t: 'win', w: 2, h: 5, q: 3 }], 2.5);
  assert.equal(out.length, 6);
  for (const o of out) {
    assert.ok(o.from >= 0 && o.from + o.w <= len[o.wall] + 1e-9 && o.y >= 0 && o.y + o.h <= 2.5 + 1e-9);
    for (const p of out) if (p !== o && p.wall === o.wall) assert.ok(o.from + o.w <= p.from || p.from + p.w <= o.from);
  }
});
test('a hundred thousand windows do not freeze the view', () => {
  assert.ok(placeOpenings([4], [{ t: 'win', w: 1, h: 1, q: 1e5 }], 2.5).length <= 60);
});
test('walls face into the room and the label stands inside an L shape', () => {
  const room = { pts: L, closed: true, ht: 2.7, color: '#2f6fb0', name: 'L' }, s = buildScene([room, { ...room, pts: [...L].reverse() }]);
  assert.equal(s.walls.length, 12);
  for (const w of s.walls.filter((x) => x.at[2] === 0 && x.inward[0] === 0)) assert.ok(w.inward[2] > 0);
  const [x, , y] = s.labels[0].at; assert.ok(x > 0 && x < 6 && y > 0 && y < 5 && !(x > 3 && y < 2));
  assert.deepEqual([s.min, s.max, s.top], [[0, 0], [6, 5], 2.7]);
});
test('an open wall line has walls seen from both sides and no floor', () => {
  const s = buildScene([{ pts: [[0, 0], [3, 0], [3, 2]], closed: false, ht: 1, color: '#2f6fb0' }]);
  assert.deepEqual([s.walls.length, s.floors.length, s.walls.every((w) => w.twoSided)], [2, 0, true]);
});
test('a placed door stands on the same wall in 3D as on the plan, whichever way the corners run', () => {
  const P = [[0, 0], [6, 0], [6, 4], [0, 4]], op = [{ t: 'door', w: 1, h: 2, q: 1, at: [[1, 0.25, 0]] }];   // right wall, 1 m from the top corner
  const mirrored = P.map(([x, y]) => [6 - x, y]);
  for (const [pts, x] of [[P, 6], [mirrored, 0]]) {
    const wall = buildScene([{ pts, closed: true, ht: 2.5, color: '#2f6fb0', op }]).walls.find((w) => w.parts.length > 1);
    const door = wall.parts[1].tris; for (const [dx, , dz] of door) { assert.ok(Math.abs(dx - x) < 0.03); assert.ok(dz > 0.49 && dz < 1.51); }
  }
});
test('a round room keeps its door on the circle', () => {
  const s = buildScene([{ circle: { x: 0, y: 0, r: 2 }, closed: true, ht: 2.5, color: '#2f6fb0', op: [{ t: 'door', w: 1, h: 2, q: 1, at: [[0, 0.25, 0]] }] }]);
  const [door] = s.walls.flatMap((w) => w.parts.slice(1)); for (const [x, , y] of door.tris) { assert.ok(Math.abs(Math.hypot(x, y) - 1.98) < 0.01 && y > 1.8); }
});
test('a window stands at its own height, but never above the ceiling', () => {
  const y = (sill, ht = 2.7) => placeOpenings([4], [{ t: 'win', w: 1, h: 1, q: 1, sill }], ht)[0].y;
  assert.equal(y(undefined), 0.9); assert.equal(y(0), 0); assert.equal(y(1.2), 1.2); assert.ok(Math.abs(y(5) - 1.7) < 1e-9);
});
test('a rectangle shows its length, width and height once each, wherever they fit', () => {
  const P = [[0, 0], [4, 0], [4, 3], [0, 3]], room = { pts: P, closed: true, ht: 2.7, color: '#2f6fb0', sides: true };
  const of = (r) => buildScene([{ ...room, ...r }]).dims.map((d) => [d.text, d.at.length]);
  assert.deepEqual(of({}), [['↕ 2.70', 4], ['4.00', 2], ['3.00', 2]]);
  assert.deepEqual(of({ guess: true, sides: false }), [['↕ ≈2.70', 4]]);
  assert.deepEqual(of({ pts: [[0, 0], [3, 0], [3, 3], [0, 3]] }).slice(1), [['3.00', 2], ['3.00', 2]]);   // a square still has two directions
  assert.deepEqual(of({ pts: L }).slice(1).map((d) => d[0]), ['6.00', '5.00', '3.00', '3.00', '3.00', '2.00'].filter((v, i, l) => !(v === '3.00' && i === l.lastIndexOf('3.00'))));
  assert.deepEqual(of({ circle: { x: 0, y: 0, r: 2 }, pts: undefined })[1][0], '⌀ 4.00');
  assert.deepEqual(buildScene([room], (m) => `${m * 100} cm`).dims[1].text, '400 cm');
});
test('a point behind a wall counts as hidden, one in front of it or above it does not', () => {
  const { walls } = buildScene([{ pts: [[0, 0], [4, 0]], closed: false, ht: 2, color: '#2f6fb0' }]), eye = [2, 1, 5];
  assert.deepEqual([[2, 1, -3], [2, 1, 1], [2, 8, -3], [30, 1, -3], [2, 1, 0]].map((p) => isHidden(eye, p, walls)), [true, false, false, false, false]);
});
