/* 3D view of a sketch: every room is raised to its wall height and can be turned, zoomed and saved as a picture.
 *
 * Plain WebGL, loaded only when the view is opened. Walls between the viewer and a room are left out, like a doll's
 * house, so the inside is always visible. buildScene has no DOM and runs under node --test. */

import { layoutOpenings } from './model.js';

const SILL = 0.9, CIRCLE_STEPS = 48;
const area2 = (P) => P.reduce((t, a, i) => { const b = P[(i + 1) % P.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0);

/** Triangles (as index triples) that fill a simple polygon, by ear clipping. */
export function triangulate(P) {
  const idx = P.map((_, i) => i), out = [], sign = Math.sign(area2(P)) || 1;
  const cross = (a, b, c) => ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) * sign;
  const isEar = (a, b, c) => cross(P[a], P[b], P[c]) > 1e-12
    && !idx.some((k) => k !== a && k !== b && k !== c && cross(P[a], P[b], P[k]) >= 0 && cross(P[b], P[c], P[k]) >= 0 && cross(P[c], P[a], P[k]) >= 0);
  while (idx.length > 3) {
    const n = idx.length, i = idx.findIndex((b, j) => isEar(idx[(j + n - 1) % n], b, idx[(j + 1) % n]));
    if (i < 0) {   // corners on one line, or sides that cross: drop a flat corner if there is one, else fill as well as possible
      const flat = idx.findIndex((b, j) => Math.abs(cross(P[idx[(j + n - 1) % n]], P[b], P[idx[(j + 1) % n]])) <= 1e-12);
      if (flat >= 0) { idx.splice(flat, 1); continue; }
      break;
    }
    out.push([idx[(i + n - 1) % n], idx[i], idx[(i + 1) % n]]); idx.splice(i, 1);
  }
  for (let i = 1; i + 1 < idx.length; i += 1) out.push([idx[0], idx[i], idx[i + 1]]);
  return out;
}

/** A room's doors and windows with their height on the wall: {wall, from, w, y, h, t} in metres, measured along the wall. */
export const placeOpenings = (lengths, openings, ht) => layoutOpenings(lengths, openings).map((o) => {
  const h = Math.min(o.h, ht); return { ...o, h, y: o.t === 'win' ? Math.max(0, o.sill != null ? Math.min(o.sill, ht - h) : Math.min(SILL, ht - h - 0.1)) : 0 };
});

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const WHITE = [1, 1, 1], INK = [0.2, 0.24, 0.3], DOOR = [0.62, 0.43, 0.27], GLASS = [0.62, 0.8, 0.92];

/**
 * @param {Array} rooms {pts:[[x,y]…] | circle:{x,y,r}, closed, ht, color, op, name, sub, sides:show its lengths, guess:its height is not measured}
 * @param {Function} len writes a length in the units of this device
 * @returns floor and wall triangles, outline segments, labels, dims and bounds. y of the sketch becomes z; up is y.
 */
export function buildScene(rooms, len = (m) => m.toFixed(2)) {
  const dims = [], floors = [], walls = [], labels = [], min = [Infinity, Infinity], max = [-Infinity, -Infinity]; let top = 0;
  for (const room of rooms) {
    let P = room.circle ? Array.from({ length: CIRCLE_STEPS }, (_, i) => { const t = 2 * Math.PI * i / CIRCLE_STEPS; return [room.circle.x + room.circle.r * Math.cos(t), room.circle.y + room.circle.r * Math.sin(t)]; }) : room.pts;
    const turned = room.closed && area2(P) < 0; if (turned) P = [...P].reverse();
    P.forEach(([x, y]) => { min[0] = Math.min(min[0], x); min[1] = Math.min(min[1], y); max[0] = Math.max(max[0], x); max[1] = Math.max(max[1], y); });
    top = Math.max(top, room.ht);
    const base = rgb(room.color), wallCol = mix(base, WHITE, 0.78);
    if (room.closed) {
      const tris = triangulate(P);
      floors.push({ tris: tris.flatMap((t) => t.map((i) => [P[i][0], 0, P[i][1]])), col: mix(base, WHITE, 0.45), lines: P.flatMap((a, i) => { const b = P[(i + 1) % P.length]; return [[a[0], 0, a[1]], [b[0], 0, b[1]]]; }) });
      if (room.name || room.sub) {
        // the middle of the largest triangle is always inside the room, also in an L shape
        const size = (t) => Math.abs(area2(t.map((i) => P[i]))), big = tris.reduce((a, t) => (size(t) > size(a) ? t : a), tris[0]);
        const A = area2(P), c = P.reduce((t, a, i) => { const b = P[(i + 1) % P.length], k = a[0] * b[1] - b[0] * a[1]; return [t[0] + (a[0] + b[0]) * k, t[1] + (a[1] + b[1]) * k]; }, [0, 0]).map((v) => v / (3 * A));
        const mid = inside(c, P) ? c : [0, 1].map((k) => big.reduce((t, i) => t + P[i][k], 0) / 3);
        labels.push({ at: [mid[0], 0, mid[1]], name: room.name, sub: room.sub });
      }
    }
    const n = room.closed ? P.length : P.length - 1, lens = [], sides = [];
    for (let i = 0; i < n; i += 1) { const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); lens.push(L); sides.push([a, b, L]); }
    dims.push(...roomDims(room, P, sides, len));
    let open = [];
    if (room.op && room.circle) {   // a round wall is one long side; each opening hangs on the step of the circle its middle is on
      const { x, y, r } = room.circle, spot = (d) => [x + (r - 0.02) * Math.cos(d / r), y + (r - 0.02) * Math.sin(d / r)];
      open = placeOpenings([2 * Math.PI * r], room.op, room.ht).map((o) => ({ ...o, wall: Math.floor((o.from + o.w / 2) / (2 * Math.PI * r) * CIRCLE_STEPS) % CIRCLE_STEPS, ends: [spot(o.from), spot(o.from + o.w)] }));
    } else if (room.op) {   // sides are counted the way the sketch draws them, also when the corners had to be turned round here
      const side = (i) => (turned ? (2 * n - 2 - i) % n : i);
      open = placeOpenings(lens.map((_, i) => lens[side(i)]), room.op, room.ht).map((o) => ({ ...o, wall: side(o.wall), from: turned ? lens[side(o.wall)] - o.from - o.w : o.from }));
    }
    sides.forEach(([a, b, L], i) => {
      if (L < 1e-6) return;
      const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, inward = [-uy, 0, ux];   // points into the room, because its corners run clockwise on screen
      const quad = (from, to, y0, y1, off) => upright([from, to].map((d) => [a[0] + ux * d + inward[0] * off, a[1] + uy * d + inward[2] * off]), y0, y1);
      const shade = 0.86 + 0.12 * (inward[0] * 0.6 + inward[2] * 0.8), face = quad(0, L, 0, room.ht, 0);
      const parts = [{ tris: face.tris, col: wallCol.map((v) => v * shade) }];
      const lines = room.circle ? [face.lines[4], face.lines[5]] : [...face.lines];
      open.filter((o) => o.wall === i).forEach((o) => {
        for (const off of room.closed ? [0.02] : [0.02, -0.02]) {
          const q = o.ends ? upright(o.ends, o.y, o.y + o.h) : quad(o.from, o.from + o.w, o.y, o.y + o.h, off); parts.push({ tris: q.tris, col: o.t === 'win' ? GLASS : DOOR }); lines.push(...q.lines);
        }
      });
      walls.push({ at: [a[0], 0, a[1]], along: [ux, 0, uy], size: L, ht: room.ht, inward, twoSided: !room.closed, parts, lines });
    });
  }
  return { floors, walls, labels, dims: dims.sort((a, b) => b.up - a.up || b.size - a.size), min, max, top };
}
/** What to write along the edges of a room: {text, up, size, at:[[from, to, direction into the room]…]}. Equal sides that run the same way are one
 * measurement with several places it can stand, so a rectangle shows its length and its width once each. */
function roomDims(room, P, sides, len) {
  const out = [{ up: true, size: room.ht, text: `↕ ${room.guess ? '≈' : ''}${len(room.ht)}`, at: P.map(([x, y]) => [[x, 0, y], [x, room.ht, y], [0, 0, 0]]) }];
  if (!room.sides) return out;
  if (room.circle) return [...out, { up: false, size: room.circle.r * 2, text: `⌀ ${len(room.circle.r * 2)}`, at: P.map(([x, y]) => [[x, 0, y], [x, 0, y], [(room.circle.x - x) / room.circle.r, 0, (room.circle.y - y) / room.circle.r]]) }];
  for (const [a, b, size] of sides) {
    if (size < 1e-6) continue;
    const dir = [(b[0] - a[0]) / size, (b[1] - a[1]) / size], text = len(size), at = [[a[0], 0, a[1]], [b[0], 0, b[1]], room.closed ? [-dir[1], 0, dir[0]] : [0, 0, 0]];
    const same = out.find((d) => !d.up && d.text === text && Math.abs(d.dir[0] * dir[1] - d.dir[1] * dir[0]) < 0.01);
    if (same) same.at.push(at); else out.push({ up: false, size, text, dir, at: [at] });
  }
  return out;
}
function upright([a, b], y0, y1) {
  const q = [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]];
  return { tris: [q[0], q[1], q[2], q[0], q[2], q[3]], lines: [q[0], q[1], q[1], q[2], q[2], q[3], q[3], q[0]] };
}
function inside([x, y], P) {
  let hit = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i, i += 1) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) hit = !hit;
  return hit;
}

/** Whether one of these walls stands between the eye and a point. */
export const isHidden = (eye, p, walls) => walls.some((w) => {
  const ray = sub(p, eye), k = dot(w.inward, sub(w.at, eye)) / (dot(w.inward, ray) || 1e-12); if (k <= 0 || k > 0.999) return false;
  const hit = eye.map((v, i) => v + ray[i] * k), d = dot(sub(hit, w.at), w.along); return d > 0 && d < w.size && hit[1] < w.ht;
});

const sub = (a, b) => a.map((v, i) => v - b[i]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const SPOTS = [0.5, 0.35, 0.65, 0.2, 0.8];   // where along an edge its length may stand, best first
const HOME = { yaw: 0.55, pitch: 0.85 }, FOV = 0.7;

/** Draw a scene on a canvas. `labels` is a second canvas on top of it for the text. Returns null without WebGL. */
export function createView(canvas, labels, { rtl = false } = {}) {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: true, preserveDrawingBuffer: true }); if (!gl) return null;
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, 'attribute vec3 p;attribute vec3 c;uniform mat4 m;varying vec3 v;void main(){v=c;gl_Position=m*vec4(p,1.0);}'));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec3 v;void main(){gl_FragColor=vec4(v,1.0);}'));
  gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  const buf = gl.createBuffer(), uM = gl.getUniformLocation(prog, 'm'); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  ['p', 'c'].forEach((n, i) => { const l = gl.getAttribLocation(prog, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 3, gl.FLOAT, false, 24, i * 12); });
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1);

  let scene = null, floorTris = [0, 0], floorLines = [0, 0], ranges = [], showDims = true, cam = { ...HOME, zoom: 1, pan: [0, 0] }, matrix = null, frame = 0;
  function setScene(next) {
    scene = next; const data = []; let count = 0;
    const put = (pts, col) => { const from = count; for (const p of pts) data.push(...p, ...col); count += pts.length; return [from, pts.length]; };
    let from = count; scene.floors.forEach((f) => put(f.tris, f.col)); floorTris = [from, count - from];
    from = count; scene.floors.forEach((f) => put(f.lines, INK)); floorLines = [from, count - from];
    ranges = scene.walls.map((w) => { const a = count; w.parts.forEach((q) => put(q.tris, q.col)); return { w, tris: [a, count - a], lines: put(w.lines, INK) }; });
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); draw();
  }
  function camera() {
    const c = [(scene.min[0] + scene.max[0]) / 2 + cam.pan[0], scene.top * 0.35, (scene.min[1] + scene.max[1]) / 2 + cam.pan[1]];
    const R = Math.max(0.5, Math.hypot(scene.max[0] - scene.min[0], scene.max[1] - scene.min[1], scene.top) * 0.42), asp = canvas.width / canvas.height;
    const d = R / Math.sin(Math.atan(Math.tan(FOV / 2) * Math.min(1, asp))) / cam.zoom;
    const eye = [c[0] + d * Math.cos(cam.pitch) * Math.sin(cam.yaw), c[1] + d * Math.sin(cam.pitch), c[2] + d * Math.cos(cam.pitch) * Math.cos(cam.yaw)];
    const f = unit(sub(c, eye)), s = [Math.cos(cam.yaw), 0, -Math.sin(cam.yaw)], u = cross3(s, f), k = 1 / Math.tan(FOV / 2), near = Math.max(d / 200, d - R * 4), far = d + R * 4 + 10;
    const A = -(far + near) / (far - near), B = -2 * far * near / (far - near), row = (v, m, e) => [v[0] * m, v[1] * m, v[2] * m, e * m];
    const X = row(s, k / asp, -dot(s, eye)), Y = row(u, k, -dot(u, eye)), Z = [-f[0] * A, -f[1] * A, -f[2] * A, dot(f, eye) * A + B], W = [f[0], f[1], f[2], -dot(f, eye)];
    matrix = new Float32Array([0, 1, 2, 3].flatMap((i) => [X[i], Y[i], Z[i], W[i]]));
    return { eye, d };
  }
  const project = (p) => { const m = matrix, r = [0, 1, 3].map((i) => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i]); return r[2] > 0 ? [(r[0] / r[2] + 1) / 2 * canvas.width, (1 - r[1] / r[2]) / 2 * canvas.height] : null; };
  function render() {
    frame = 0; if (!scene || !canvas.isConnected) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr); if (!w || !h) return;
    for (const c of [canvas, labels]) if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const { eye } = camera(); gl.uniformMatrix4fv(uM, false, matrix);
    if (floorTris[1]) gl.drawArrays(gl.TRIANGLES, ...floorTris);
    const seen = ranges.filter((r) => r.w.twoSided || dot(r.w.inward, sub(eye, r.w.at)) > 0);
    seen.forEach((r) => gl.drawArrays(gl.TRIANGLES, ...r.tris));
    if (floorLines[1]) gl.drawArrays(gl.LINES, ...floorLines);
    seen.forEach((r) => gl.drawArrays(gl.LINES, ...r.lines));
    const t = labels.getContext('2d'); t.clearRect(0, 0, w, h); t.textAlign = 'center'; t.textBaseline = 'middle'; t.lineJoin = 'round'; t.direction = rtl ? 'rtl' : 'ltr'; t.strokeStyle = '#fff'; t.lineWidth = 4 * dpr;
    const taken = [], free = (b) => !taken.some((q) => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]);
    scene.labels.forEach((l) => {
      const p = project(l.at); if (!p) return;
      const rows = [[l.name, 700, 14, '#1c232d'], [l.sub, 600, 12.5, '#b44612']].filter((r) => r[0]);
      const tw = Math.max(...rows.map(([s, wt, size]) => { t.font = `${wt} ${size * dpr}px Rubik, sans-serif`; return t.measureText(s).width; })), box = [p[0] - tw / 2, p[1] - 18 * dpr, p[0] + tw / 2, p[1] + 18 * dpr];
      if (!free(box)) return; taken.push(box);
      rows.forEach(([s, wt, size, col], i) => { const y = p[1] + (i - (rows.length - 1) / 2) * 18 * dpr; t.font = `${wt} ${size * dpr}px Rubik, sans-serif`; t.strokeText(s, p[0], y); t.fillStyle = col; t.fillText(s, p[0], y); });
    });
    if (!showDims) return;
    t.direction = 'ltr'; t.font = `600 ${12.5 * dpr}px Rubik, sans-serif`;
    const solid = seen.map((r) => r.w), middle = ([a, b]) => a.map((v, i) => (v + b[i]) / 2), far = (at) => Math.hypot(...sub(eye, middle(at)));
    for (const d of scene.dims) {
      // a height stands at the right or left end of its room, where a wall is always drawn; a length on the side nearest to the viewer
      let places = d.at.map((at) => ({ at, ends: at.map(project) })).filter((q) => q.ends[0] && q.ends[1]);
      if (d.up) { places.sort((a, b) => b.ends[0][0] - a.ends[0][0]); places = [places[0], places.at(-1)].filter(Boolean); } else places.sort((a, b) => far(a.at) - far(b.at));
      const tw = t.measureText(d.text).width / 2 + 3 * dpr, th = 9 * dpr;
      for (const [x, y, p] of places.flatMap(({ at: [from, to, into], ends: [a, b] }) => {
        const flat = from.every((v, k) => v === to[k]); if (!flat && Math.hypot(b[0] - a[0], b[1] - a[1]) < 24 * dpr) return [];   // too short from here: it appears when zooming in
        return (flat ? [0.5] : SPOTS).map((k) => {   // a little inside its own room, because the next room may share the wall
          const edge = from.map((v, n) => v + (to[n] - v) * k), step = into.map((v) => v * 0.1), q = project(edge), o = project(edge.map((v, n) => v + step[n]));
          const move = q && o ? Math.min(6, 13 * dpr / (Math.hypot(o[0] - q[0], o[1] - q[1]) || Infinity)) : 0, p = edge.map((v, n) => v + step[n] * move);
          return [...(project(p) || [-1, -1]), p];
        });
      })) {
        const box = [x - tw, y - th, x + tw, y + th]; if (box[0] < 0 || box[1] < 0 || box[2] > w || box[3] > h || !free(box) || isHidden(eye, p, solid)) continue;
        taken.push(box); t.strokeText(d.text, x, y); t.fillStyle = d.up ? '#1f5f99' : '#1c232d'; t.fillText(d.text, x, y); break;
      }
    }
  }
  const draw = () => { if (!frame) frame = requestAnimationFrame(render); };
  const turn = (dx, dy) => { cam.yaw -= dx; cam.pitch = Math.min(Math.PI / 2, Math.max(0.15, cam.pitch + dy)); draw(); };
  const zoom = (f) => { cam.zoom = Math.min(12, Math.max(0.4, cam.zoom * f)); draw(); };
  function pan(dx, dy) {   // pixels on screen → metres on the floor
    const R = Math.hypot(scene.max[0] - scene.min[0], scene.max[1] - scene.min[1]) || 1, k = R / Math.min(canvas.clientWidth, canvas.clientHeight) / cam.zoom, c = Math.cos(cam.yaw), s = Math.sin(cam.yaw), lim = (v) => Math.min(R, Math.max(-R, v));
    cam.pan = [lim(cam.pan[0] - (dx * c + dy * s) * k), lim(cam.pan[1] - (-dx * s + dy * c) * k)]; draw();
  }

  const fingers = new Map();
  labels.addEventListener('pointerdown', (e) => { labels.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); });
  labels.addEventListener('pointermove', (e) => {
    const was = fingers.get(e.pointerId); if (!was) return; const now = [e.clientX, e.clientY], dx = now[0] - was[0], dy = now[1] - was[1];
    if (fingers.size === 1) { if (e.shiftKey || e.buttons === 2) pan(dx, dy); else turn(dx * 0.01, dy * 0.01); } else if (fingers.size === 2) {
      const other = [...fingers].find(([id]) => id !== e.pointerId)[1], gap = (p) => Math.hypot(p[0] - other[0], p[1] - other[1]) || 1;
      zoom(gap(now) / gap(was)); pan(dx / 2, dy / 2);
    }
    fingers.set(e.pointerId, now);
  });
  for (const t of ['pointerup', 'pointercancel']) labels.addEventListener(t, (e) => fingers.delete(e.pointerId));
  labels.addEventListener('contextmenu', (e) => e.preventDefault());
  labels.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(-e.deltaY * 0.0015)); }, { passive: false });
  labels.addEventListener('keydown', (e) => {
    const k = { ArrowLeft: () => turn(0.12, 0), ArrowRight: () => turn(-0.12, 0), ArrowUp: () => turn(0, 0.1), ArrowDown: () => turn(0, -0.1), '+': () => zoom(1.2), '=': () => zoom(1.2), '-': () => zoom(1 / 1.2) }[e.key];
    if (k) { e.preventDefault(); k(); }
  });
  new ResizeObserver(draw).observe(canvas);
  return {
    setScene, zoom,
    dims(on) { showDims = on; draw(); },
    top() { cam = { yaw: 0, pitch: Math.PI / 2, zoom: 1, pan: [0, 0] }; draw(); },
    reset() { cam = { ...HOME, zoom: 1, pan: [0, 0] }; draw(); },
    /** The current view as a PNG on white. */
    picture() {
      render(); const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height;
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(canvas, 0, 0); x.drawImage(labels, 0, 0);
      return new Promise((r) => { c.toBlob(r, 'image/png'); });
    },
    destroy() { cancelAnimationFrame(frame); scene = null; const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); },
  };
}
