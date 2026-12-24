import test from 'node:test';
import assert from 'node:assert/strict';
import { triangulate, placeOpenings, buildScene } from '../web/view3d.js';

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
