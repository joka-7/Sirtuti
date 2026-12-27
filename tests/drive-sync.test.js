import test from 'node:test';
import assert from 'node:assert/strict';
import { createDriveSync } from '../web/drive-sync.js';
import { DriveSyncError } from '../web/vendor/sync.js';

/** In-memory Drive appDataFolder + Google endpoints. */
function fakeGoogle({ pageSize = 1000, user = { sub: 'u1', email: 'a@b.c', name: 'A' } } = {}) {
  const files = new Map(); let seq = 0; const log = []; const failures = [];
  const res = (status, body, text) => ({ ok: status >= 200 && status < 300, status, headers: { get: () => null }, json: async () => body, text: async () => text ?? JSON.stringify(body) });
  async function fetchImpl(url, init = {}) {
    const f = failures.shift(); if (f) return f(url, init);
    const u = new URL(url); const method = init.method || 'GET'; log.push(`${method} ${u.pathname}`);
    if (u.host === 'openidconnect.googleapis.com') return res(200, user);
    if (u.pathname === '/drive/v3/files' && method === 'GET') {
      const q = u.searchParams.get('q'); let list = [...files.values()];
      const m = q.match(/name contains '(.*)'/); const e = q.match(/name = '(.*)'/);
      if (m) list = list.filter((x) => x.name.includes(m[1])); if (e) list = list.filter((x) => x.name === e[1]);
      const start = Number(u.searchParams.get('pageToken') || 0); const page = list.slice(start, start + pageSize);
      return res(200, { files: page.map(({ id, name, modifiedTime }) => ({ id, name, modifiedTime })), nextPageToken: start + pageSize < list.length ? String(start + pageSize) : undefined });
    }
    const id = decodeURIComponent(u.pathname.split('/').pop());
    if (u.pathname.startsWith('/drive/v3/files/') && method === 'GET') { const x = files.get(id); return x ? res(200, null, x.body) : res(404, {}); }
    if (u.pathname.startsWith('/drive/v3/files/') && method === 'DELETE') { files.delete(id); return res(204, {}); }
    if (u.pathname.startsWith('/upload/drive/v3/files/') && method === 'PATCH') { const x = files.get(id); if (!x) return res(404, {}); x.body = init.body; x.modifiedTime = new Date(++seq * 1000).toISOString(); return res(200, { id }); }
    if (u.pathname === '/upload/drive/v3/files' && method === 'POST') {
      const meta = JSON.parse(init.body.split('\r\n')[3]); const body = init.body.split('\r\n')[7]; const nid = `f${++seq}`;
      files.set(nid, { id: nid, name: meta.name, body, modifiedTime: new Date(seq * 1000).toISOString() }); return res(200, { id: nid });
    }
    return res(500, {});
  }
  return { fetchImpl, files, log, failures };
}
const store = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const gisStub = (expiresIn = 3600) => ({ accounts: { oauth2: { initTokenClient: () => ({ requestAccessToken() { this.callback({ access_token: 'tok', expires_in: expiresIn }); } }), revoke: (t, cb) => cb() } } });
function client(google, over = {}) {
  let t = 1_000_000; const clock = { now: () => t, advance: (ms) => { t += ms; } };
  let n = 0;
  const api = createDriveSync({ clientId: 'cid', fetchImpl: google.fetchImpl, loadGis: async () => gisStub(over.expiresIn), storage: store(), tabStorage: store(), now: clock.now, newDeviceId: () => over.device || `dev${++n}`, withLock: (f) => f(), persistDeviceId: true, flushDelayMs: 0, sleep: async () => {}, random: () => 0, ...over.deps });
  return { api, clock };
}
const sk = (id, updated, name = id) => ({ id, name, updated, shapes: [] });

test('sign in, write, and read back through a second device (one file per device)', async () => {
  const g = fakeGoogle(); const A = client(g, { device: 'A' }); const B = client(g, { device: 'B' });
  await A.api.signIn(); await B.api.signIn();
  await A.api.upsert(sk('s1', 1, 'from A')); await B.api.upsert(sk('s2', 1, 'from B'));
  assert.equal(g.files.size, 2);
  const seen = await A.api.loadAll(); assert.deepEqual(seen.items.map((i) => i.name).sort(), ['from A', 'from B']);
});
test('a delete reaches the other device as a tombstone and wins over the older copy', async () => {
  const g = fakeGoogle(); const A = client(g, { device: 'A' }); const B = client(g, { device: 'B' });
  await A.api.signIn(); await B.api.signIn();
  await A.api.upsert(sk('s1', 1)); A.clock.advance(5000);
  await B.api.remove('s1');
  const m = await A.api.loadAll(); assert.deepEqual(m.items, []); assert.deepEqual(m.deletedIds, ['s1']);
});
test('a device with a slow clock still wins with a later edit', async () => {
  const g = fakeGoogle(); const A = client(g, { device: 'A', expiresIn: 100000 }); const B = client(g, { device: 'B' });
  await A.api.signIn(); await B.api.signIn();
  A.clock.advance(10_000_000); await A.api.upsert(sk('s1', 1, 'first'));
  await B.api.loadAll(); await B.api.upsert(sk('s1', 2, 'second from slow clock'));
  assert.equal((await A.api.loadAll()).items[0].name, 'second from slow clock');
});
test('listing follows pagination', async () => {
  const g = fakeGoogle({ pageSize: 2 }); const A = client(g, { device: 'A' });
  await A.api.signIn();
  for (let i = 0; i < 5; i += 1) g.files.set(`x${i}`, { id: `x${i}`, name: `sirtuti-d${i}.json`, modifiedTime: '2026-01-01T00:00:00Z', body: JSON.stringify({ version: 1, device: `d${i}`, records: { [`s${i}`]: { at: 1, item: sk(`s${i}`, 1) } } }) });
  assert.equal((await A.api.loadAll()).items.length, 5);
});
test('a corrupt or newer file is skipped', async () => {
  const g = fakeGoogle(); const A = client(g, { device: 'A' });
  await A.api.signIn(); await A.api.upsert(sk('s1', 1));
  g.files.set('bad', { id: 'bad', name: 'sirtuti-bad.json', modifiedTime: '2026-01-01T00:00:00Z', body: 'not json' });
  g.files.set('new', { id: 'new', name: 'sirtuti-new.json', modifiedTime: '2026-01-01T00:00:00Z', body: JSON.stringify({ version: 99, device: 'n' }) });
  assert.equal((await A.api.loadAll()).items.length, 1);
});
test('a transient read error fails the whole read instead of merging without that device', async () => {
  const g = fakeGoogle(); const A = client(g, { device: 'A' });
  await A.api.signIn(); await A.api.upsert(sk('s1', 1));
  const orig = g.fetchImpl; let hit = false;
  const flaky = { ...g, fetchImpl: async (url, init) => { if (!hit && url.includes('alt=media')) { hit = true; return { ok: false, status: 403, headers: { get: () => null }, json: async () => ({}), text: async () => '' }; } return orig(url, init); } };
  const C = client(flaky, { device: 'C' }); await C.api.signIn();
  await assert.rejects(C.api.loadAll(), (e) => e.status === 403);
});
test('a corrupt own file is left in place and writing continues in a new file', async () => {
  const g = fakeGoogle(); let n = 0; const A = client(g, { device: undefined, deps: { newDeviceId: () => `dev-${++n}` } });
  await A.api.signIn(); await A.api.upsert(sk('s1', 1));
  [...g.files.values()][0].body = 'garbage';
  await A.api.upsert(sk('s2', 1));
  assert.equal(g.files.size, 2); assert.equal([...g.files.values()][0].body, 'garbage');
  assert.deepEqual((await A.api.loadAll()).items.map((i) => i.id), ['s2']);
});
test('429 and 5xx on reads are retried; a 5xx on file creation is not', async () => {
  const g = fakeGoogle(); const A = client(g, { device: 'A' }); await A.api.signIn();
  const orig = g.fetchImpl; let n = 0;
  const flaky = { ...g, fetchImpl: async (url, init) => { if (url.includes('/drive/v3/files?') && n++ < 2) return { ok: false, status: 503, headers: { get: () => null }, json: async () => ({}), text: async () => '' }; return orig(url, init); } };
  const B = client(flaky, { device: 'B' }); await B.api.signIn();
  assert.deepEqual((await B.api.loadAll()).items, []); assert.ok(n >= 3);
  const g3 = fakeGoogle(); const o3 = g3.fetchImpl; let posts = 0;
  const bad = { ...g3, fetchImpl: async (url, init) => { if (init && init.method === 'POST') { posts++; return { ok: false, status: 503, headers: { get: () => null }, json: async () => ({}), text: async () => '' }; } return o3(url, init); } };
  const C = client(bad, { device: 'C' }); await C.api.signIn();
  await assert.rejects(C.api.upsert(sk('s1', 1)), (e) => e.status === 503); assert.equal(posts, 1);
});
test('an expired token reports signed out once and never opens a popup in the background', async () => {
  const g = fakeGoogle(); const { api, clock } = client(g, { device: 'A', expiresIn: 3600 });
  const seen = []; api.onAuthChange((u) => seen.push(u && u.uid));
  await api.signIn(); assert.deepEqual(seen, [null, 'u1']);
  clock.advance(3600 * 1000);
  await assert.rejects(api.loadAll(), (e) => e.code === 'signed-out');
  assert.deepEqual(seen, [null, 'u1', null]);
});
test('a token swap for the same user does not re-notify listeners', async () => {
  const g = fakeGoogle(); const { api } = client(g, { device: 'A' }); const seen = [];
  api.onAuthChange((u) => seen.push(u && u.uid)); await api.signIn(); await api.signIn();
  assert.deepEqual(seen, [null, 'u1']);
});
test('offline is reported as offline, not as a sign-out', async () => {
  const g = fakeGoogle(); const { api } = client(g, { device: 'A', deps: { isOnline: () => false } });
  await api.signIn();
  const off = client({ fetchImpl: async () => { throw new TypeError('network'); } }, { device: 'B' });
  await assert.rejects(off.api.signIn(), (e) => e.code === 'offline');
});
test('two tabs without Web Locks keep separate device ids (separate files)', async () => {
  const g = fakeGoogle(); const shared = store(); let n = 0;
  const mk = () => createDriveSync({ clientId: 'c', fetchImpl: g.fetchImpl, loadGis: async () => gisStub(), storage: shared, tabStorage: store(), now: () => 1, newDeviceId: () => `t${++n}`, withLock: (f) => f(), persistDeviceId: false, flushDelayMs: 0, sleep: async () => {} });
  const a = mk(), b = mk(); await a.signIn(); await b.signIn();
  await a.upsert(sk('s1', 1)); await b.upsert(sk('s2', 1)); assert.equal(g.files.size, 2);
});
test('deleteAllSyncedData removes every sync file, revokes access and signs out', async () => {
  const g = fakeGoogle(); const A = client(g, { device: 'A' }); const B = client(g, { device: 'B' });
  await A.api.signIn(); await B.api.signIn(); await A.api.upsert(sk('s1', 1)); await B.api.upsert(sk('s2', 1));
  g.files.set('other', { id: 'other', name: 'unrelated.json', modifiedTime: 'x', body: '{}' });
  await A.api.deleteAllSyncedData();
  assert.deepEqual([...g.files.keys()], ['other']); let user; A.api.onAuthChange((u) => { user = u; }); assert.equal(user, null);
  await assert.rejects(A.api.upsert(sk('s3', 1)), (e) => e.code === 'signed-out');
});
test('sign-out cancels queued writes so they are never sent', async () => {
  const g = fakeGoogle(); const { api } = client(g, { device: 'A', deps: { flushDelayMs: 50 } });
  await api.signIn(); const p = api.upsert(sk('s1', 1)); await api.signOut();
  await assert.rejects(p, (e) => e.code === 'signed-out'); assert.equal(g.files.size, 0);
});
test('sign-in is refused when no client id is configured', async () => {
  const off = createDriveSync({ clientId: '', fetchImpl: async () => { throw new Error('no'); } });
  await assert.rejects(off.signIn(), (e) => e instanceof DriveSyncError && e.code === 'not-configured');
});
test('photos are files of their own: listed, read back, never mixed with device files, and deleted with everything else', async () => {
  const g = fakeGoogle(); const { api } = client(g); await api.signIn();
  await api.upsert(sk('s1', 1)); await api.putPhoto('f1', 'data:image/jpeg;base64,AAAA');
  const list = await api.listPhotos(); assert.deepEqual([...list.keys()], ['f1']);
  assert.equal(await api.getPhoto(list.get('f1')[0].fileId), 'data:image/jpeg;base64,AAAA');
  assert.deepEqual((await api.loadAll()).items.map((i) => i.id), ['s1']);
  await api.removePhoto(list.get('f1')[0].fileId); assert.equal((await api.listPhotos()).size, 0);
  await api.putPhoto('f2', 'x'); await api.deleteAllSyncedData(); assert.equal(g.files.size, 0);
});
/** Device files as versions before the shared package wrote them. */
const put = (g, device, at, item, id = 's1') => g.files.set(device, { id: device, name: `sirtuti-${device}.json`, modifiedTime: '2026-01-01T00:00:00Z', body: JSON.stringify({ version: 1, device, records: { [id]: { item, at } } }) });
const readAll = async (...entries) => { const g = fakeGoogle(), { api } = client(g, { device: 'R' }); for (const e of entries) put(g, ...e); await api.signIn(); return api.loadAll(); };

test('the files in Drive keep the shape that older versions read and write', async () => {
  const g = fakeGoogle(), { api } = client(g, { device: 'A' }); put(g, 'A', 5, sk('s0', 1), 's0'); await api.signIn();
  await api.upsert(sk('s1', 1)); await api.remove('s2');
  const { records, ...rest } = JSON.parse(g.files.get('A').body);
  assert.deepEqual(rest, { version: 1, device: 'A' });
  assert.deepEqual(Object.fromEntries(Object.entries(records).map(([id, e]) => [id, e.item])), { s0: sk('s0', 1), s1: sk('s1', 1), s2: null });
});
test('an edit from a version without quotes keeps the quote, for every reader', async () => {
  const q = { items: [] }, known = ['B', 1, { id: 's1', name: 'a', quote: q, fmt: 2 }], read = async (...d) => (await readAll(...d)).items[0];
  const kept = await read(known, ['A', 2, { id: 's1', name: 'b' }]); assert.deepEqual([kept.name, kept.quote], ['b', q]);
  assert.equal((await read(known, ['A', 2, { id: 's1', name: 'b', fmt: 2 }])).quote, undefined);
  const plan = { id: 'p1' }, both = await read(known, ['C', 2, { id: 's1', name: 'c', bg: plan, fmt: 3 }], ['A', 3, { id: 's1', name: 'd', fmt: 2 }]);
  assert.deepEqual([both.name, both.quote, both.bg], ['d', undefined, plan]);   // each field from the newest one that knows it
  assert.deepEqual(await readAll(known, ['A', 2, null]), { items: [], deletedIds: ['s1'] });
});
test('a file that no device has touched for months stays, since it may hold the only copy of a quote', async () => {
  const g = fakeGoogle(), { api, clock } = client(g, { device: 'R', expiresIn: 1e12 }); put(g, 'B', 1, { id: 's1', quote: { items: [] }, fmt: 2 }); put(g, 'A', 2, { id: 's1' });
  g.files.get('A').modifiedTime = '2026-12-01T00:00:00Z'; clock.advance(Date.parse('2026-12-01')); await api.signIn();
  assert.deepEqual((await api.loadAll()).items[0].quote, { items: [] }); assert.ok(g.files.has('B'));
});
