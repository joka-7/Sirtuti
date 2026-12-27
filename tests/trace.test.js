import test from 'node:test';
import assert from 'node:assert/strict';
import { toBoard, toPicture, lean, calibrate, corners } from '../web/trace.js';

const bg = { id: 'p', w: 800, h: 600, x: 3, y: -2, k: 0.02, rot: 30, op: 0.6 };
const near = (a, b) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-9, `${a} is not ${b}`));
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

test('a point goes to the board and back', () => { near(toPicture(bg, toBoard(bg, [120, 450])), [120, 450]); near(toBoard(bg, [400, 300]), [3, -2]); });
test('the marked length becomes the real one, and the place marked stays put', () => {
  const a = [100, 100], b = [500, 140], out = calibrate(bg, a, b, 4.2, false), mid = [300, 120];
  assert.ok(Math.abs(dist(toBoard(out, a), toBoard(out, b)) - 4.2) < 1e-9); near(toBoard(out, mid), toBoard(bg, mid)); assert.equal(out.rot, 30);
});
test('a tilted picture is straightened to the nearest direction, level or upright', () => {
  const flat = { ...bg, rot: 0 };
  for (const [a, b] of [[[100, 100], [500, 120]], [[500, 120], [100, 100]], [[100, 100], [90, 500]]]) { const out = calibrate(flat, a, b, 4, true); assert.ok(Math.abs(lean(out, a, b)) < 1e-9); assert.ok(Math.abs(out.rot) < 5); }
});
test('two points on one spot or no length give nothing', () => { assert.equal(calibrate(bg, [5, 5], [5, 5], 4), null); assert.equal(calibrate(bg, [5, 5], [50, 5], 0), null); });
test('corners', () => near(corners({ ...bg, rot: 0 })[0], [3 - 8, -2 - 6]));
