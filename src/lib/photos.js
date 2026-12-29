/* Photo index, URLs and face matching. Same logic as the tested original site. */
export const F = window.FEST || {};
export const BASE = 'photos/';

/* Face matching (tuned on the real Culfest photos, Dec 2026: the same person scores about 0.46 and up, look-alike
   strangers 0.36–0.45):
   SURE   a photo whose best face scores this much is "your photo".
   LOW    between LOW and SURE a photo is only shown when that face also looks like (>= LINK) one of the
          person's clear photos (score >= ANCHOR). Real hard shots (hair over the face, hand on the face) link
          to the person's other photos; a stranger who just looks similar doesn't. */
const FM = F.FACE_MATCH || {};
const num = (v, d) => (typeof v === 'number' && v > 0 && v < 1 ? v : d);
const SURE = num(FM.sure, 0.45), LOW = num(FM.low, 0.36), LINK = num(FM.link, 0.60), ANCHOR = num(FM.anchor, 0.50);

/* Where each photo lives: thumbnails are always on GitHub (photos/thumbs/).
   Photos indexed with a Drive folder have p.d = Drive file id: viewed and downloaded from Google Drive. */
export const thumbUrl = p => BASE + 'thumbs/' + p.f;
export const viewUrls = p => (p.d
  ? ['https://lh3.googleusercontent.com/d/' + p.d + '=w1600', 'https://drive.google.com/thumbnail?id=' + p.d + '&sz=w1600', thumbUrl(p)]
  : [BASE + p.f, thumbUrl(p)]);
export const fullUrl = p => (p.d ? 'https://drive.google.com/uc?export=download&id=' + p.d : BASE + p.f);

export const modelBases = () => [String(F.MODELS_CDN || '').trim(), 'models/'].filter(Boolean);

/* The committee's Google script (photos-api.gs). DRIVE_LIST_URL is its old name. */
export const photosApi = () => String(F.PHOTOS_API_URL || F.DRIVE_LIST_URL || '').trim();

/* Open/closed + message, set in the Admin portal's 📸 Photos tab.
   Never blocks the site: if the script is slow or unreachable, the site stays open. */
export async function loadSiteSettings() {
  const api = photosApi();
  if (!api) return { open: true, notice: '' };
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 6000);
    const r = await fetch(api + (api.includes('?') ? '&' : '?') + 'settings=1', { signal: ctl.signal });
    clearTimeout(t);
    const j = await r.json();
    if (j && j.ok) return { open: j.open !== false, notice: String(j.notice || '') };
  } catch (_) { /* offline or busy: keep the site open */ }
  return { open: true, notice: '' };
}

let metaP = null, data = null, dataP = null;

/** Loads only photos/index.json (photo list + galleries, small). Throws Error('NO_PHOTOS') when nothing is indexed yet. */
export function loadMeta() {
  if (metaP) return metaP;
  metaP = (async () => {
    const r = await fetch(BASE + 'index.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error('NO_PHOTOS');
    const text = await r.text();
    // Some servers (e.g. the local dev server) answer a missing file with an HTML page instead of a 404.
    if (/^\s*</.test(text)) throw new Error('NO_PHOTOS');
    const index = JSON.parse(text);
    if (!index.photos || !index.photos.length) throw new Error('NO_PHOTOS');
    index.albums = index.albums || {};
    index.faces = index.faces || [];
    return index;
  })();
  metaP.catch(() => { metaP = null; });
  return metaP;
}

/** Loads index.json + faces.bin (the face fingerprints) once. */
export function loadIndex() {
  if (data) return Promise.resolve(data);
  if (dataP) return dataP;
  dataP = (async () => {
    const index = await loadMeta();
    const b = await fetch(BASE + 'faces.bin', { cache: 'no-cache' });
    if (!b.ok) throw new Error('NO_PHOTOS');
    const q8 = new Int8Array(await b.arrayBuffer());
    if (q8.length !== index.faces.length * 512) throw new Error('The photo index is being updated. Please try again in a few minutes.');
    data = { index, q8 };
    return data;
  })();
  dataP.catch(() => { dataP = null; });
  return dataP;
}

/** Loads the face models (with progress 0..1) and the photo index together. */
export async function prepare(onProgress) {
  let pm = 0, pd = 0;
  const show = () => onProgress && onProgress(pm * 0.8 + pd * 0.2);
  const dp = loadIndex().then(d => { pd = 1; show(); return d; });
  await Promise.all([window.FaceEngine.load(modelBases(), p => { pm = p; show(); }), dp]);
  return dp;
}

// cosine similarity of two stored (int8) faces
function faceSim(q8, a, b) {
  let s = 0, na = 0, nb = 0;
  for (let k = 0; k < 512; k++) { const x = q8[a * 512 + k], y = q8[b * 512 + k]; s += x * y; na += x * x; nb += y * y; }
  return s / (Math.sqrt(na * nb) || 1);
}

/** Compares the selfie fingerprints with every face in the index.
 *  Returns { yes: [photo index...] } best match first (see SURE / LOW / LINK / ANCHOR above). */
export function match(selfies, { index, q8 }) {
  const mean = new Float32Array(512);
  selfies.forEach(e => e.forEach((v, i) => { mean[i] += v; }));
  let n = 0; mean.forEach(v => { n += v * v; }); n = Math.sqrt(n) || 1;
  for (let i = 0; i < 512; i++) mean[i] /= n;
  const temps = selfies.concat([mean]);
  const best = new Map();   // photo → { s: best score, f: that face }
  // Galleries (Artistic Memories, Precious Moments…) are browse-only: a face scan only searches the fest photos.
  const skip = index.photos.map(p => isGallery(p.a));
  for (let i = 0; i < index.faces.length; i++) {
    if (skip[index.faces[i][0]]) continue;
    let s = -1;
    for (const t of temps) s = Math.max(s, window.FaceEngine.simQ(t, q8, i * 512));
    const pi = index.faces[i][0];
    if (!best.has(pi) || best.get(pi).s < s) best.set(pi, { s, f: i });
  }
  const all = [...best.entries()].filter(([, b]) => b.s >= LOW);
  // clear photos of the person (strongest first, at most 150 to keep it fast on phones)
  const anchors = all.filter(([, b]) => b.s >= ANCHOR).sort((a, b) => b[1].s - a[1].s).slice(0, 150).map(([, b]) => b.f);
  const keep = all.filter(([, b]) => b.s >= SURE ||
    anchors.some(a => a !== b.f && faceSim(q8, b.f, a) >= LINK));
  // the same photo copied into two Drive folders is shown once
  const seen = new Set();
  const ranked = keep.sort((a, b) => b[1].s - a[1].s).filter(([pi]) => {
    const p = index.photos[pi], key = (p.o || p.f) + '|' + (p.s || '');
    if (seen.has(key)) return false;
    seen.add(key); return true;
  });
  return { yes: ranked.map(([pi]) => pi) };
}

/** Downloads the given photos as one zip (Drive copy first, else the GitHub preview / thumbnail). */
/* The original file from Drive, byte for byte. Two routes, because browsers only let a page read
   files from sites that allow it (CORS):
   1. Google's image server at original size (=s0), when it allows it;
   2. the committee's Apps Script (PHOTOS_API_URL, ?file=ID), which always allows it. */
async function fetchOriginal(p) {
  if (!p.d) {
    const r = await fetch(BASE + p.f);
    if (r.ok) return { blob: await r.blob(), full: false };
    throw new Error('missing');
  }
  try {
    const r = await fetch('https://lh3.googleusercontent.com/d/' + p.d + '=s0', { referrerPolicy: 'no-referrer' });
    if (r.ok && /^image\//.test(r.headers.get('content-type') || '')) return { blob: await r.blob(), full: true };
  } catch (_) { /* not allowed or offline: try the Apps Script */ }
  const api = photosApi();
  // Google's script sometimes answers "busy" when many students download at once: try up to 3 times
  for (let t = 0; api && t < 3; t++) {
    try {
      const j = await (await fetch(api + (api.includes('?') ? '&' : '?') + 'file=' + encodeURIComponent(p.d))).json();
      if (j.ok && j.b64) {
        const bin = atob(j.b64), bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return { blob: new Blob([bytes], { type: j.mime || 'image/jpeg' }), full: true };
      }
      if (j.error && /NOT_SHARED|NOT_IMAGE|TOO_BIG|not found/i.test(j.error)) break;   // retrying won't help
    } catch (_) { /* network hiccup: try again */ }
    await new Promise(r => setTimeout(r, 1200 * (t + 1)));
  }
  // last resort: the large preview, so the zip never comes out empty
  for (const u of viewUrls(p)) {
    try { const r = await fetch(u, { referrerPolicy: 'no-referrer' }); if (r.ok) return { blob: await r.blob(), full: false }; } catch (_) { /* next */ }
  }
  throw new Error('missing');
}

const extOf = (p, blob) => {
  const m = /\.(\w{3,4})$/.exec(p.o || '');
  if (m) return m[1].toLowerCase();
  return /png/.test(blob.type) ? 'png' : 'jpg';
};

const PART_BYTES = 150 * 1024 * 1024;   // phones run out of memory on much bigger zips

function saveBlob(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

/** Saves one photo (the original from Drive) without leaving the page. Returns { full } (false = a smaller copy). */
export async function downloadOne(p) {
  const r = await fetchOriginal(p);
  saveBlob(r.blob, (p.o ? p.o.replace(/\.\w+$/, '') : 'Culfest_' + p.f.replace(/\.\w+$/, '')) + '.' + extOf(p, r.blob));
  return { full: r.full };
}

/* The search results are kept for this browser tab (photo names only), so Back, a page reload or an app's
   in-app browser never makes anyone scan again. Cleared when the tab is closed. */
const RES_KEY = 'culfestResults';
export function saveResults(yes, index) {
  try { sessionStorage.setItem(RES_KEY, JSON.stringify({ u: index.updated || '', f: yes.map(pi => index.photos[pi].f) })); } catch (_) { /* private mode: skip */ }
}
export function loadResults(index) {
  try {
    const j = JSON.parse(sessionStorage.getItem(RES_KEY) || 'null');
    if (!j || !Array.isArray(j.f)) return null;
    const pos = new Map(index.photos.map((p, i) => [p.f, i]));
    const yes = j.f.map(f => pos.get(f)).filter(i => i != null);   // photos removed since are simply left out
    return yes.length || !j.f.length ? { yes } : null;
  } catch (_) { return null; }
}
export function clearResults() { try { sessionStorage.removeItem(RES_KEY); } catch (_) { /* ignore */ } }

/** Zips the user's photos as the original full-quality files. Big sets are split into
 *  parts of about 150 MB. onStep(done, total). Returns { got, reduced, parts }. */
export async function downloadZip(list, index, onStep) {
  const { default: JSZip } = await import('jszip');
  const base = 'My_' + String(F.NAME || 'Culfest').replace(/\s+/g, '_') + '_Photos';
  let zip = new JSZip(), size = 0, parts = 0;
  let done = 0, got = 0, reduced = 0;
  const names = new Set();
  const flush = async last => {
    if (!size) return;
    parts++;
    const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' });   // JPEGs don't compress further
    saveBlob(blob, base + (last && parts === 1 ? '' : '_part' + parts) + '.zip');
    zip = new JSZip(); size = 0;
  };
  // three downloads at a time: faster than one by one, gentle on Drive
  for (let k = 0; k < list.length; k += 3) {
    const batch = list.slice(k, k + 3).map(pi => index.photos[pi]);
    const out = await Promise.all(batch.map(p => fetchOriginal(p).catch(() => null)));
    out.forEach((r, j) => {
      done++;
      if (!r) return;
      const p = batch[j];
      let name = (p.o ? p.o.replace(/\.\w+$/, '') : p.f.replace(/\.\w+$/, '')) + '.' + extOf(p, r.blob);
      while (names.has(name)) name = '_' + name;
      names.add(name);
      zip.file(name, r.blob);
      size += r.blob.size; got++; if (!r.full) reduced++;
    });
    onStep && onStep(done, list.length);
    if (size >= PART_BYTES && k + 3 < list.length) await flush(false);
  }
  if (!got) throw new Error('could not fetch the photos. Open each photo and use ⬇ instead');
  await flush(true);
  return { got, reduced, parts };
}

/** The browse-only galleries from config.js (GALLERIES) that have photos: [{ name, note, subs: [{ name, list }], count, cover }]. */
export function galleries(index) {
  const defs = Array.isArray(F.GALLERIES) ? F.GALLERIES : [];
  return defs.map(g => {
    const list = index.photos.reduce((out, p, i) => { if (p.a === g.name) out.push(i); return out; }, []);
    // sub-galleries (Fine Arts, Mime, Awards…) = p.g, set by the indexer from the folder's sub-gallery name.
    // A gallery without any sub-gallery shows all its photos as one.
    const by = new Map();
    for (const i of list) { const s = index.photos[i].g || ''; if (!by.has(s)) by.set(s, []); by.get(s).push(i); }
    const named = [...by.keys()].filter(Boolean).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    const subs = named.length ? named.map(s => ({ name: s, list: by.get(s) })) : [{ name: '', list }];
    // photos without a sub-gallery next to named ones (e.g. indexed before sub-galleries existed): their own "Other" card
    if (named.length && by.has('')) {
      const other = subs.find(s => s.name === 'Other');
      if (other) other.list = other.list.concat(by.get('')).sort((a, b) => a - b);
      else subs.push({ name: 'Other', list: by.get('') });
    }
    const shown = subs.reduce((n, s) => n + s.list.length, 0);
    return { name: String(g.name || ''), note: String(g.note || ''), subs, count: shown, cover: subs[0].list[0] };
  }).filter(g => g.name && g.count);
}

/** "Photo #457": the number in the preview's name (p00457.jpg, r1-p00457.jpg). Students quote it to get a photo removed. */
export const photoNo = p => { const m = /p(\d+)\.jpg$/i.exec(String((p && p.f) || '')); return m ? Number(m[1]) : 0; };

/** Is this a browse-anyone gallery (Artistic Memories…)? Days (Day 1, Day 2…) are only an internal label. */
export const isGallery = name => !!name && (Array.isArray(F.GALLERIES) ? F.GALLERIES : []).some(g => g.name === name);

/** Groups search results for display: all fest photos together (key '', no heading; the day is never shown),
    then one group per gallery. Order inside each group is kept (best match first). */
export function byAlbum(list, index) {
  const groups = new Map([['', []]]);
  for (const pi of list) {
    const a = index.photos[pi].a;
    const key = isGallery(a) ? a : '';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(pi);
  }
  if (!groups.get('').length) groups.delete('');
  return groups;
}
