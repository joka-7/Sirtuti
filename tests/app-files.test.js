import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const html = read('web/index.html');

test('every interface string has an English and a French translation', () => {
  const window = {}; new Function('window', read('web/i18n.js'))(window);
  const keys = new Set();
  for (const f of ['web/app.js', 'web/ai.js']) for (const m of read(f).matchAll(/\btt\(("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')\)/g)) keys.add(new Function(`return ${m[1]}`)());
  for (const m of html.replace(/<head>[\s\S]*<\/head>/, '').matchAll(/(?:title|aria-label|placeholder)="([^"]*[א-ת][^"]*)"|>([^<]*[א-ת][^<]*)</g)) keys.add((m[1] || m[2]).trim());
  assert.ok(keys.size > 200);
  for (const lang of ['en', 'fr']) assert.deepEqual([...keys].filter((k) => window.SIRTUTI_I18N[lang][k] == null), [], lang);
});
test('the desktop app and the web page have the same Content-Security-Policy', () => {
  const page = html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
  assert.equal(JSON.parse(read('src-tauri/tauri.conf.json')).app.security.csp, page);
});
test('the service worker caches every app file', () => {
  const files = new Function(`${read('web/sw.js').match(/const FILES = \[[\s\S]*?\];/)[0]} return FILES;`)();
  for (const f of files) assert.doesNotThrow(() => read(`web/${f}`), f);
  const dir = (d) => readdirSync(new URL(`../web/${d}`, import.meta.url)).filter((f) => /\.(js|css|woff2|html)$/.test(f) && f !== 'sw.js').map((f) => d + f);
  assert.deepEqual([...dir(''), ...dir('vendor/'), ...dir('fonts/')].filter((f) => !files.includes(f)), []);
});
