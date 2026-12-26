/* =====================================================================
   Culfest "Find My Photos": photo settings + Drive helper (Google Apps Script)

   What it does
   - Keeps the photo settings you change in the Admin portal (📸 Photos tab):
     the Drive folder of each Day/Event, and whether the photo site is open.
   - Lets the Photo Indexer list a day's Drive folder and read each photo to scan the faces.
   - Gives the website the original photo for "Download all" (full quality).

   SET UP ONCE (on the committee Google account, the one with the photos):
   1. script.google.com → New project → delete everything → paste this file → 💾 Save
      (name it "Culfest photos").
   2. Change ADMIN_PIN below to the SAME PIN you use for the Admin portal.
   3. Deploy → New deployment → ⚙ → Web app
        Execute as:      Me
        Who has access:  Anyone
      → Deploy → Authorize access (allow it to see your Drive).
   4. Copy the Web app URL (ends in /exec). Paste it as PHOTOS_API_URL in
      BOTH config.js files: the photo website's and the Admin portal's.

   UPDATING: paste the new code → 💾 Save → Deploy → Manage deployments → ✎
   → Version: New version → Deploy. The /exec URL stays the same.

   SAFETY: changing settings needs the admin PIN. It only reads folders and
   photos that are already shared "Anyone with the link → Viewer". It never
   changes, deletes or shares anything on your Drive.
   ===================================================================== */

// ← Type the SAME PIN as your Admin portal between the quotes, in the Apps Script editor only.
//   Don't put the real PIN in the copy of this file on GitHub (the repo is public).  
const ADMIN_PIN = '';
const VERSION = 3;

/* ---------- web entry points ---------- */

function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    if (p.settings) return json_(publicSettings_());
    if (p.img) return json_(scanImage_(String(p.img).trim()));
    if (p.file) return json_(originalFile_(String(p.file).trim()));
    if (p.folder) return json_(listFolder_(String(p.folder).trim()));
    return json_({ ok: true, version: VERSION });
  } catch (err) {
    return json_({ ok: false, error: msg_(err) });
  }
}

function doPost(e) {
  let p = {};
  try { p = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (_) { return json_({ ok: false, error: 'Bad request' }); }
  try {
    if (!ADMIN_PIN) throw new Error('Set ADMIN_PIN at the top of the photos Google script, then deploy a new version.');
    if (String(p.pin || '').trim() !== String(ADMIN_PIN)) throw new Error('Wrong admin PIN.');
    switch (p.action) {
      case 'photosGet':  return json_(Object.assign({ ok: true, version: VERSION }, readSettings_()));
      case 'photosSave': return json_(saveSettings_(p));
      default: throw new Error('Unknown action');
    }
  } catch (err) {
    return json_({ ok: false, error: msg_(err) });
  }
}

/* ---------- settings ---------- */

function defaults_() { return { open: true, notice: '', folders: [], updated: 0 }; }

function readSettings_() {
  const raw = getBig_('photoSettings');
  if (!raw) return defaults_();
  try { return Object.assign(defaults_(), JSON.parse(raw)); } catch (_) { return defaults_(); }
}

/* Only what every visitor may see. Cached for a minute so busy fest hours stay fast. */
function publicSettings_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('public');
  if (hit) return JSON.parse(hit);
  const s = readSettings_();
  const out = { ok: true, open: s.open !== false, notice: String(s.notice || ''), updated: s.updated || 0 };
  cache.put('public', JSON.stringify(out), 60);
  return out;
}

/* p: { open, notice, folders: [{ day, event, url }] } → checks every folder, saves, returns the result */
function saveSettings_(p) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const old = readSettings_();
    const folders = [];
    (p.folders || []).forEach(f => {
      const day = String(f.day || '').trim().slice(0, 40), event = String(f.event || '').trim().slice(0, 80);
      const url = String(f.url || '').trim().slice(0, 300);
      if (!day && !event && !url) return;
      folders.push(Object.assign({ day, event, url }, checkFolder_(url)));
    });
    const s = {
      open: p.open !== false,
      notice: String(p.notice || '').slice(0, 300),
      folders,
      updated: Date.now()
    };
    if (p.open === undefined) s.open = old.open;
    if (p.notice === undefined) s.notice = old.notice;
    if (p.folders === undefined) s.folders = old.folders;
    putBig_('photoSettings', JSON.stringify(s));
    CacheService.getScriptCache().remove('public');
    return Object.assign({ ok: true, version: VERSION }, s);
  } finally {
    lock.releaseLock();
  }
}

function folderId_(url) {
  const m = /\/folders\/([\w-]{10,})/.exec(url) || /[?&]id=([\w-]{10,})/.exec(url) || /^([\w-]{10,})$/.exec(url);
  return m ? m[1] : '';
}

/* → { id, name, shared, error } for the Admin portal's status column */
function checkFolder_(url) {
  const id = folderId_(url);
  if (!url) return { id: '', name: '', shared: false, error: 'No link yet' };
  if (!id) return { id: '', name: '', shared: false, error: 'Not a Drive folder link' };
  try {
    const f = DriveApp.getFolderById(id);
    const a = f.getSharingAccess();
    const shared = a === DriveApp.Access.ANYONE_WITH_LINK || a === DriveApp.Access.ANYONE;
    return { id, name: f.getName(), shared, error: shared ? '' : 'Not shared: set General access to "Anyone with the link"' };
  } catch (_) {
    return { id, name: '', shared: false, error: 'Folder not found on this Google account' };
  }
}

/* ---------- Drive helpers for the indexer and the website ---------- */

/* ?folder=ID → every image in the folder and its sub-folders: {n: name, p: sub-folder path, id, s: bytes} */
function listFolder_(id) {
  if (!/^[\w-]{10,}$/.test(id)) throw new Error('Missing or invalid folder id');
  const folder = DriveApp.getFolderById(id);
  const access = folder.getSharingAccess();
  if (access !== DriveApp.Access.ANYONE_WITH_LINK && access !== DriveApp.Access.ANYONE) throw new Error('NOT_SHARED');
  const files = [];
  listImages_(folder, '', files);
  return { ok: true, folder: folder.getName(), files };
}

function listImages_(folder, path, files) {
  const it = folder.getFiles();
  while (it.hasNext()) {
    const f = it.next();
    if (String(f.getMimeType()).indexOf('image/') === 0) files.push({ n: f.getName(), p: path, id: f.getId(), s: f.getSize() });
  }
  const subs = folder.getFolders();
  while (subs.hasNext()) {
    const d = subs.next();
    listImages_(d, path + d.getName() + '/', files);
  }
}

/* ?file=ID → the original photo (base64) for "Download all". Shared images only, at most 40 MB. */
function originalFile_(id) {
  if (!/^[\w-]{10,}$/.test(id)) throw new Error('Missing or invalid file id');
  const f = DriveApp.getFileById(id);
  if (String(f.getMimeType()).indexOf('image/') !== 0) throw new Error('NOT_IMAGE');
  const a = f.getSharingAccess();
  if (a !== DriveApp.Access.ANYONE_WITH_LINK && a !== DriveApp.Access.ANYONE) throw new Error('NOT_SHARED');
  if (f.getSize() > 40 * 1024 * 1024) throw new Error('TOO_BIG');
  const blob = f.getBlob();
  return { ok: true, mime: blob.getContentType(), name: f.getName(), b64: Utilities.base64Encode(blob.getBytes()) };
}

/* ?img=ID → a copy of the photo about 3000 px wide (base64) for the Photo Indexer's face scan.
   Google makes this copy (it also turns iPhone HEIC into JPEG). Shared images only. */
function scanImage_(id) {
  if (!/^[\w-]{10,}$/.test(id)) throw new Error('Missing or invalid file id');
  const f = DriveApp.getFileById(id);
  if (String(f.getMimeType()).indexOf('image/') !== 0) throw new Error('NOT_IMAGE');
  const a = f.getSharingAccess();
  if (a !== DriveApp.Access.ANYONE_WITH_LINK && a !== DriveApp.Access.ANYONE) throw new Error('NOT_SHARED');
  let blob = null;
  try {
    const r = UrlFetchApp.fetch('https://drive.google.com/thumbnail?sz=w3000&id=' + id, {
      headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true, followRedirects: true });
    const b = r.getBlob();
    if (r.getResponseCode() === 200 && String(b.getContentType()).indexOf('image/') === 0) blob = b;
  } catch (_) { /* fall back to the original file */ }
  if (!blob) {
    if (f.getSize() > 25 * 1024 * 1024) throw new Error('TOO_BIG');
    blob = f.getBlob();
  }
  return { ok: true, mime: blob.getContentType(), b64: Utilities.base64Encode(blob.getBytes()) };
}

/* ---------- small helpers ---------- */

function json_(out) {
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
function msg_(err) { return String((err && err.message) || err); }

/* Script properties hold at most 9 KB per value, so long text is stored in pieces
   (2,800 characters each: safe even when every character takes 3 bytes, like Hindi text). */
const PIECE = 2800;
function putBig_(key, text) {
  const props = PropertiesService.getScriptProperties();
  const old = Number(props.getProperty(key + '#n') || 0);
  const n = Math.max(1, Math.ceil(text.length / PIECE));
  const all = {};
  for (let i = 0; i < n; i++) all[key + '#' + i] = text.slice(i * PIECE, (i + 1) * PIECE);
  all[key + '#n'] = String(n);
  props.setProperties(all);
  for (let i = n; i < old; i++) props.deleteProperty(key + '#' + i);
}
function getBig_(key) {
  const props = PropertiesService.getScriptProperties();
  const n = Number(props.getProperty(key + '#n') || 0);
  let s = '';
  for (let i = 0; i < n; i++) s += props.getProperty(key + '#' + i) || '';
  return s;
}
