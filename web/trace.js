/* A photographed plan under the board, to draw on top of. The record keeps the picture's id, its size in pixels and how
 * it lies on the board: x, y is the centre in metres, k is metres per pixel and rot is degrees clockwise. The picture
 * itself is stored and synced like the photos of project documents (photos.js). */

const turn = (deg, x, y) => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };
/** A point of the picture, in pixels, as a place on the board in metres, and back. */
export function toBoard(bg, [px, py]) { const [x, y] = turn(bg.rot, (px - bg.w / 2) * bg.k, (py - bg.h / 2) * bg.k); return [bg.x + x, bg.y + y]; }
export function toPicture(bg, [x, y]) { const [px, py] = turn(-bg.rot, x - bg.x, y - bg.y); return [px / bg.k + bg.w / 2, py / bg.k + bg.h / 2]; }

/** How far the line between two points of the picture is from level or upright on the board, -45 to 45 degrees. */
export function lean(bg, a, b) {
  const p = toBoard(bg, a), q = toBoard(bg, b), d = Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI;
  return d - Math.round(d / 90) * 90;
}
/** The picture scaled so that a and b are `length` metres apart, around the middle between them. */
export function calibrate(bg, a, b, length, straighten) {
  const px = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!(px >= 1) || !(length > 0)) return null;
  const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], stay = toBoard(bg, mid);
  const out = { ...bg, k: length / px, rot: straighten ? bg.rot - lean(bg, a, b) : bg.rot }, now = toBoard(out, mid);
  return { ...out, x: out.x + stay[0] - now[0], y: out.y + stay[1] - now[1] };
}
/** The corners on the board. */
export const corners = (bg) => [[0, 0], [bg.w, 0], [bg.w, bg.h], [0, bg.h]].map((p) => toBoard(bg, p));
