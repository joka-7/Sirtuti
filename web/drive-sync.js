/* Optional sync of sketches to the user's own Google Drive.
 *
 * The engine is the shared @joka-07/drive-sync package of joka-7/local-first-kit (vendor/sync.js): a hidden Drive folder
 * that only this app can read, one file per device, newest version of each record wins. There is no Sirtuti server, so the
 * operator has no copy of anyone's sketches. This file holds what is Sirtuti's own. */
import { keepFields, knownFields } from './model.js';
import { createDriveSync as createEngine } from './vendor/sync.js';

const SKETCHES = 'sketches';
/** Files keep the shape they had before the shared package, so a device on an older version still reads and writes them. */
export const codec = {
  decode: ({ records, ...rest }) => ({ ...rest, collections: { [SKETCHES]: records } }),
  encode: ({ version, device, collections }) => ({ version, device, records: collections[SKETCHES] || {} }),
};
/** A device on an older version sends its edits without the newer fields, so each is taken from the newest copy that knows it. */
export function completeItem(_, item, older) {
  const known = {};
  for (const copy of [item, ...older]) for (const f of knownFields(copy)) if (!(f in known)) known[f] = copy[f];
  return keepFields(item, known);
}

/** @param {object} deps clientId, plus anything a test replaces (see DriveSyncOptions in the package). An empty clientId disables sync. */
export function createDriveSync({ fetchImpl = (...a) => fetch(...a), ...deps }) {
  const d = createEngine({
    filePrefix: 'sirtuti-', attachmentPrefix: 'sirtuti-photo-', lockName: 'sirtuti-drive-write',
    storageKeys: { session: 'sirtuti.drive.session', device: 'sirtuti.drive.device' }, codec, completeItem, fetchImpl, ...deps,
  });
  return {
    onAuthChange: d.onAuthChange, preload: d.preloadSignIn, signIn: d.signInWithGoogle, signOut: d.signOut, deleteAllSyncedData: d.deleteAllSyncedData,
    /** Live records and the ids whose newest version is a delete. */
    loadAll: async () => await d.pullCollection(SKETCHES) || { items: [], deletedIds: [] },
    upsert: (item) => d.upsert(SKETCHES, item), remove: (id) => d.remove(SKETCHES, id),
    /** Photos are files of their own: id → [{fileId, modifiedAt}]. */
    listPhotos: d.listAttachments, putPhoto: d.putAttachment, getPhoto: d.getAttachment, removePhoto: d.removeAttachment,
    /** Resolves once everything queued so far has landed in Drive. */
    flushed: d.flush,
  };
}

/** Which message code to show for a failed "Connect". */
export function signInErrorCode(err) {
  const code = (err && err.code) || '';
  if (code === 'popup_failed_to_open') return 'popup-blocked';
  if (code === 'popup_closed' || code === 'access_denied') return 'cancelled';
  if (code === 'gis-load-failed' || code === 'offline') return 'offline';
  if (code === 'not-configured') return 'not-configured';
  return 'failed';
}
