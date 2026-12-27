/* Data rules shared by the whole app, with no DOM: what a valid sketch looks like, and how a quote is priced.
 *
 * Everything that comes from outside this page (backup files, Google Drive, the auto-save folder, the AI
 * assistant) goes through cleanRecord/cleanShape before it is stored or drawn. */

export const KINDS = ['rect', 'tri', 'trap', 'reg', 'L', 'free', 'circle', 'line', 'arrow', 'text'];
const PARAMS = {
  rect: { w: 4, h: 3 }, tri: { a: 4, b: 3, c: 5 }, trap: { a: 5, b: 3, h: 2.5, o: 1 }, reg: { n: 5, s: 2 },
  L: { w: 6, h: 5, cw: 2.5, ch: 2 }, circle: { r: 1.5 }, line: { len: 3 }, arrow: { len: 2 }, text: { size: 0.4 },
};
export const BASES = ['floor', 'walls', 'per', 'unit', 'hour'];
export const CURRENCIES = { ILS: '₪', USD: '$', EUR: '€', GBP: '£' };
export const SETTINGS_ID = 'settings';
export const TRASH_DAYS = 30;

const MAX_M = 100000;          // no side is longer than 100 km
const LIMITS = { shapes: 2000, segs: 500, blocks: 1000, items: 200, openings: 100 };
const ID = /^[A-Za-z0-9][\w-]{0,63}$/;   // must not start with "_", so "__proto__" is never a key
const COLOR = /^#[0-9a-f]{6}$/i;

const isObj = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
const finite = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const size = (v, d) => { const n = finite(v, d); return n > 0 ? Math.min(n, MAX_M) : d; };
const text = (v, max) => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '').slice(0, max);
const list = (v, max) => (Array.isArray(v) ? v.slice(0, max) : []);

export const validId = (v) => typeof v === 'string' && ID.test(v);
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const round2 = (v) => Math.round((v + Number.EPSILON) * 100) / 100;

function cleanParams(kind, p) {
  const src = isObj(p) ? p : {};
  if (kind === 'free') {
    const segs = list(src.segs, LIMITS.segs).filter(isObj)
      .map((g) => ({ len: size(g.len, 1), ang: clamp(finite(g.ang, 90), 0.1, 359.9) }));
    if (!segs.length) return null;
    return src.open ? { segs, open: true } : { segs };
  }
  const out = {};
  for (const [k, d] of Object.entries(PARAMS[kind])) {
    if (k === 'n') out.n = clamp(Math.round(finite(src.n, d)), 3, 12);
    else if (k === 'o') out.o = clamp(finite(src.o, d), -MAX_M, MAX_M);
    else out[k] = size(src[k], d);
  }
  return out;
}
// Where one door or window stands: [side, middle as a fraction of that side, flags].
export const HINGE = 1, OUTWARD = 2, GUESS = 4;   // hinged at the far end · opens outward · placed by the app, not by the person
export const MAX_OPENINGS = 60;
const cleanSpot = (a) => (Array.isArray(a) && Number.isInteger(a[0]) && a[0] >= 0 && a[0] <= LIMITS.segs && finite(a[1], -1) >= 0 && a[1] <= 1
  ? [a[0], Math.round(a[1] * 1e5) / 1e5, finite(a[2], 0) & 7] : null);
function cleanOpening(o) {
  const out = { t: o.t === 'win' ? 'win' : 'door', w: size(o.w, 0.9), h: size(o.h, 2.1), q: clamp(Math.round(finite(o.q, 1)), 1, 999) };
  const at = list(o.at, Math.min(out.q, MAX_OPENINGS)).map(cleanSpot);
  if (at.some(Boolean)) out.at = at;
  if (out.t === 'win' && finite(o.sill, -1) >= 0) out.sill = Math.min(o.sill, 1000);   // height of a window above the floor
  return out;
}
/** Every single door and window of a room: {i, n, t, w, h, wall, from, flags}. `i` is its line in `openings`, `n` counts within
 *  the line, `from` is in metres along the wall. Those nobody placed are spread over the longest free stretches of wall. */
export function layoutOpenings(lengths, openings = []) {
  const out = [], loose = [], taken = lengths.map(() => []); let count = 0;
  openings.forEach((o, i) => {
    for (let n = 0; n < o.q && count < MAX_OPENINGS; n += 1, count += 1) {
      const at = o.at && o.at[n], L = at ? lengths[at[0]] : 0, one = { i, n, t: o.t, h: o.h, sill: o.sill };
      if (!(L > 1e-6)) { loose.push({ ...one, w: o.w }); continue; }
      const w = Math.min(o.w, L), from = clamp(at[1] * L - w / 2, 0, L - w);
      taken[at[0]].push([from, from + w]); out.push({ ...one, w, wall: at[0], from, flags: at[2] || 0 });
    }
  });
  const gaps = lengths.flatMap((L, wall) => {
    const free = []; let start = 0;
    for (const [a, b] of [...taken[wall].sort((x, y) => x[0] - y[0]), [L, L]]) { if (a > start) free.push({ wall, start, L: a - start, free: (a - start) * 0.94, items: [] }); start = Math.max(start, b); }
    return free;
  });
  for (const o of loose) {
    const best = gaps.reduce((a, b) => (!a || b.free > a.free ? b : a), null); if (!best || best.free <= 0.05) break;
    const w = Math.min(o.w, best.free); best.free -= w; best.items.push({ ...o, w });
  }
  for (const g of gaps) {
    const pad = (g.L - g.items.reduce((t, o) => t + o.w, 0)) / (g.items.length + 1); let at = g.start;
    for (const o of g.items) { at += pad; out.push({ ...o, wall: g.wall, from: at, flags: GUESS }); at += o.w; }
  }
  return out;
}

/** A drawable shape, or null when it cannot be understood. */
export function cleanShape(s) {
  if (!isObj(s) || !KINDS.includes(s.kind)) return null;
  const p = cleanParams(s.kind, s.p); if (!p) return null;
  const out = {
    id: validId(s.id) ? s.id : newId(), kind: s.kind, name: text(s.name, 2000), p,
    x: clamp(finite(s.x, 0), -MAX_M, MAX_M), y: clamp(finite(s.y, 0), -MAX_M, MAX_M),
    rot: ((finite(s.rot, 0) % 360) + 360) % 360, color: COLOR.test(s.color) ? s.color : '#2f6fb0',
  };
  for (const k of ['labels', 'showArea', 'showPer', 'include']) if (s[k] === false) out[k] = false;
  for (const k of ['flip', 'lock']) if (s[k] === true) out[k] = true;
  if (finite(s.ht, 0) > 0) out.ht = Math.min(s.ht, 1000);
  const op = list(s.op, LIMITS.openings).filter(isObj).map(cleanOpening);
  if (op.length) out.op = op;
  return out;
}

const cleanItem = (i) => ({
  id: validId(i.id) ? i.id : newId(), name: text(i.name, 200), basis: BASES.includes(i.basis) ? i.basis : 'unit',
  rate: clamp(finite(i.rate, 0), 0, 1e9), qty: clamp(finite(i.qty, 1), 0, 1e9), waste: clamp(finite(i.waste, 0), 0, 100),
});
export function cleanQuote(q) {
  if (!isObj(q)) return null;
  return {
    items: list(q.items, LIMITS.items).filter(isObj).map(cleanItem),
    disc: clamp(finite(q.disc, 0), 0, 100), vat: clamp(finite(q.vat, 0), 0, 100),
    cur: CURRENCIES[q.cur] ? q.cur : 'ILS', valid: clamp(Math.round(finite(q.valid, 30)), 0, 3650),
    client: text(q.client, 200), address: text(q.address, 300), notes: text(q.notes, 5000),
  };
}
function cleanBlock(b) {
  if (!isObj(b)) return null;
  switch (b.t) {
    case 'h': case 'p': return { t: b.t, v: text(b.v, 50000) };
    case 'todo': return { t: 'todo', v: text(b.v, 5000), done: b.done === true };
    case 'sk': return validId(b.id) ? { t: 'sk', id: b.id } : null;
    case 'img': return validId(b.id) ? { t: 'img', id: b.id, v: text(b.v, 500), w: clamp(finite(b.w, 4), 1, 10000), h: clamp(finite(b.h, 3), 1, 10000) } : null;
    case 'areas': case 'quote': return { t: b.t };
    default: return null;
  }
}
/** A photo as it is stored: a JPEG data URL of a sensible size, or '' when it is anything else. */
export const cleanPhoto = (v) => (typeof v === 'string' && v.length < 4e6 && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(v) ? v : '');
/** Ids of the photos these records show. */
export const photoIds = (records) => new Set(records.flatMap((r) => [...(r.blocks || []).filter((b) => b.t === 'img').map((b) => b.id), ...(r.bg ? [r.bg.id] : [])]));
/** The plan a sketch is drawn over (see trace.js). */
function cleanBg(b) {
  if (!isObj(b) || !validId(b.id) || !(finite(b.w, 0) >= 1) || !(finite(b.h, 0) >= 1) || !(finite(b.k, 0) > 0)) return null;
  const at = (v) => clamp(finite(v, 0), -1e5, 1e5), out = { id: b.id, w: Math.min(b.w, 1e4), h: Math.min(b.h, 1e4), x: at(b.x), y: at(b.y), k: clamp(b.k, 1e-6, 100), rot: finite(b.rot, 0) % 360, op: clamp(finite(b.op, 0.6), 0.1, 1) };
  if (b.hide === true) out.hide = true;
  return out;
}

/** A sketch or project document that is safe to store, draw and export; null when it is not one. */
export function cleanRecord(r) {
  if (!isObj(r) || !validId(r.id) || r.id === SETTINGS_ID || !Array.isArray(r.shapes)) return null;
  const seen = new Set();
  const shapes = r.shapes.slice(0, LIMITS.shapes).map(cleanShape).filter(Boolean);
  for (const s of shapes) { if (seen.has(s.id)) s.id = newId(); seen.add(s.id); }
  const out = { id: r.id, name: text(r.name, 300), updated: Math.max(0, finite(r.updated, 0)), shapes };
  if (r.showDate === false) out.showDate = false;
  if (r.fav === true) out.fav = true;
  if (r.example === true) out.example = true;
  if (finite(r.deleted, 0) > 0) out.deleted = r.deleted;
  if (typeof r.inFolder === 'string') out.inFolder = r.inFolder;
  const quote = cleanQuote(r.quote); if (quote) out.quote = quote;
  const bg = cleanBg(r.bg); if (bg) out.bg = bg;
  if (r.kind === 'project') {
    const m = isObj(r.meta) ? r.meta : {};
    out.kind = 'project';
    out.meta = { client: text(m.client, 200), address: text(m.address, 300), date: /^\d{4}-\d{2}-\d{2}$/.test(m.date) ? m.date : '' };
    out.blocks = list(r.blocks, LIMITS.blocks).map(cleanBlock).filter(Boolean);
  }
  return out;
}

/** Written on every record that is saved or sent. An older version drops the fields that are newer than itself. */
export const FORMAT = 3;
const SINCE = { quote: 2, bg: 3 };
/** The newer fields whose value, or absence, this record can be trusted on. */
export const knownFields = (r) => Object.keys(SINCE).filter((f) => r.fmt >= SINCE[f] || r[f]);
/** A record edited by an older version, with the fields it dropped put back from the last copies that knew them. */
export function keepFields(r, known) {
  if (!isObj(r)) return r;
  const has = knownFields(r), back = Object.keys(SINCE).filter((f) => !has.includes(f) && known && known[f]);
  return back.length ? { ...r, ...Object.fromEntries(back.map((f) => [f, known[f]])) } : r;
}

/** Business details and price list: the one settings record that syncs between devices. */
export function cleanBiz(b, defaults = {}) {
  const s = isObj(b) ? b : {};
  return {
    updated: Math.max(0, finite(s.updated, 0)),
    name: text(s.name, 200), phone: text(s.phone, 60), email: text(s.email, 200), taxid: text(s.taxid, 60),
    footer: text(s.footer, 2000), cur: CURRENCIES[s.cur] ? s.cur : defaults.cur || 'ILS',
    vat: clamp(finite(s.vat, defaults.vat ?? 0), 0, 100), valid: clamp(Math.round(finite(s.valid, 30)), 0, 3650),
    catalog: list(s.catalog, LIMITS.items).filter(isObj).map(cleanItem),
  };
}

/** Wall area of one room or wall run: length x height, minus doors and windows. */
export function wallArea(perimeter, shape) {
  if (!(shape.ht > 0)) return 0;
  return Math.max(0, perimeter * shape.ht - (shape.op || []).reduce((t, o) => t + o.w * o.h * o.q, 0));
}

const FT = 0.3048;
const unitFactor = (basis, imperial) => (!imperial ? 1 : basis === 'floor' || basis === 'walls' ? 1 / (FT * FT) : basis === 'per' ? 1 / FT : 1);
/** Rates are stored per metre / square metre; these convert to and from the unit the user sees. */
export const rateToDisplay = (rate, basis, imperial) => Math.round((rate / unitFactor(basis, imperial)) * 10000) / 10000;
export const rateFromDisplay = (rate, basis, imperial) => rate * unitFactor(basis, imperial);

/** Price a quote. `measured` = {floor, walls, per} in metres. Quantities are rounded as printed before they are
 *  multiplied, so a client who checks the arithmetic on paper gets the same totals. */
export function priceQuote(quote, measured, imperial = false) {
  const lines = quote.items.map((i) => {
    const auto = i.basis === 'floor' || i.basis === 'walls' || i.basis === 'per';
    const raw = auto ? (measured[i.basis] || 0) * unitFactor(i.basis, imperial) * (1 + i.waste / 100) : i.qty;
    const qty = round2(raw), rate = rateToDisplay(i.rate, i.basis, imperial);
    return { item: i, auto, qty, rate, total: round2(qty * rate) };
  });
  const sub = round2(lines.reduce((t, l) => t + l.total, 0));
  const disc = round2(sub * quote.disc / 100), net = round2(sub - disc), vat = round2(net * quote.vat / 100);
  return { lines, sub, disc, net, vat, total: round2(net + vat) };
}

/** Did another device change this record since we last saw it? `known` = the version stamps this device has pulled or sent. */
export function isConflict({ remote, local, known }) {
  if (!remote || !local || remote.updated === local.updated) return false;
  if (known && known.length) return !known.includes(remote.updated);
  return (remote.updated || 0) > (local.updated || 0);
}
export const isExpiredTrash = (r, now = Date.now()) => r.deleted > 0 && now - r.deleted > TRASH_DAYS * 86400e3;
