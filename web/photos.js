/* Site photos of project documents, and plans to draw over. A photo is far larger than a sketch, so it lives in IndexedDB and the document
 * keeps only its id, size and caption. Photos are shrunk and re-encoded when they are added, which also drops the
 * location and camera details a phone writes into the file. */

const DB = 'sirtuti-photos', STORE = 'photos', MAX_PX = 1400, QUALITY = 0.8;
let opening = null;
function open() {
  opening = opening || new Promise((resolve, reject) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => { r.result.onclose = () => { opening = null; }; resolve(r.result); };
    r.onerror = () => { opening = null; reject(r.error); };
  });
  return opening;
}
async function run(mode, job) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode), req = job(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req.result); tx.onerror = tx.onabort = () => reject(tx.error);
  });
}
/** Entries are {data: 'data:image/jpeg;base64,…', at: time added}. */
export const photoDb = {
  get: (id) => run('readonly', (s) => s.get(id)),
  put: (id, data) => run('readwrite', (s) => s.put({ data, at: Date.now() }, id)),
  del: (id) => run('readwrite', (s) => s.delete(id)),
  keys: () => run('readonly', (s) => s.getAllKeys()),
  clear: () => run('readwrite', (s) => s.clear()),
};

/** Shrink a picture file to a JPEG data URL. Throws when the browser cannot read the format. */
export async function shrink(file, max = MAX_PX, quality = QUALITY) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image(); img.src = url; await img.decode();   // an <img> turns the picture the way the camera was held
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    return { data: c.toDataURL('image/jpeg', quality), w: c.width, h: c.height };
  } finally { URL.revokeObjectURL(url); }
}
export const photoBytes = (data) => Uint8Array.from(atob(data.split(',')[1]), (c) => c.charCodeAt(0));
