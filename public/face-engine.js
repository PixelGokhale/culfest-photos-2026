/* =====================================================================
   Culfest face engine — runs 100% in the browser (nothing is uploaded).
   Detection: SCRFD (det_500m)   Recognition: ArcFace MobileFaceNet (w600k_mbf)
   Models: InsightFace buffalo_s (non-commercial use).
   Used by the Find My Photos page (students) and indexer.html (organisers).
   ===================================================================== */
const FaceEngine = (() => {
  const ORT_VER = '1.20.1';
  const ORT_URL = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ORT_VER}/dist/`;
  const CACHE = 'culfest-models-v1';
  const ARC = [[38.2946, 51.6963], [73.5318, 51.5014], [56.0252, 71.7366], [41.5493, 92.3655], [70.7299, 92.2041]];
  let det = null, rec = null, loading = null;

  /** Loads ONNX Runtime from its CDN the first time it is needed */
  function ensureOrt() {
    if (typeof ort !== 'undefined') return Promise.resolve();
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = ORT_URL + 'ort.min.js';
      s.onload = () => resolve();
      s.onerror = () => reject(new Error('Could not load the face engine. Check your internet connection.'));
      document.head.appendChild(s);
    });
  }

  async function readWithProgress(res, onBytes) {
    const total = Number(res.headers.get('content-length')) || 0;
    if (!res.body || !res.body.getReader) { const b = await res.arrayBuffer(); onBytes && onBytes(b.byteLength, total); return b; }
    const reader = res.body.getReader(); const chunks = []; let got = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value); got += value.length; onBytes && onBytes(got, total);
    }
    const out = new Uint8Array(got); let o = 0;
    for (const c of chunks) { out.set(c, o); o += c.length; }
    return out.buffer;
  }

  /** Fetches a model: browser cache first, then each base URL in turn (CDN, then the site's own copy) */
  async function fetchModel(name, bases, onBytes) {
    let cache = null;
    try { if (self.caches) cache = await caches.open(CACHE); } catch (_) { cache = null; }
    if (cache) {
      for (const base of bases) {
        try { const hit = await cache.match(base + name); if (hit) return await readWithProgress(hit, onBytes); } catch (_) {}
      }
    }
    let lastErr = null;
    for (const base of bases) {
      try {
        const res = await fetch(base + name);
        if (!res.ok) throw new Error('Could not load ' + name + ' (' + res.status + ')');
        const buf = await readWithProgress(res, onBytes);
        if (buf.byteLength < 100000) throw new Error('Model file ' + name + ' looks incomplete');
        if (cache) { try { await cache.put(base + name, new Response(buf.slice(0), { headers: { 'content-length': String(buf.byteLength) } })); } catch (_) {} }
        return buf;
      } catch (e) { lastErr = e; }
    }
    throw lastErr || new Error('Could not load ' + name);
  }

  /** Loads both models. bases: a folder URL or a list of them (tried in order). onProgress(0..1) */
  function load(bases = 'models/', onProgress) {
    if (det && rec) return Promise.resolve();
    if (loading) return loading;
    const list = (Array.isArray(bases) ? bases : [bases]).filter(Boolean);
    loading = (async () => {
      await ensureOrt();
      ort.env.wasm.wasmPaths = ORT_URL;
      ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
      const sizes = { d: 2.5e6, r: 13.6e6 }, got = { d: 0, r: 0 };
      const tick = () => onProgress && onProgress(Math.min(1, (got.d + got.r) / (sizes.d + sizes.r)));
      const [dBuf, rBuf] = await Promise.all([
        fetchModel('det_500m.onnx', list, (n, t) => { got.d = n; if (t) sizes.d = t; tick(); }),
        fetchModel('w600k_mbf.onnx', list, (n, t) => { got.r = n; if (t) sizes.r = t; tick(); })
      ]);
      const opt = { executionProviders: ['wasm'], graphOptimizationLevel: 'all' };
      det = await ort.InferenceSession.create(dBuf, opt);
      rec = await ort.InferenceSession.create(rBuf, opt);
    })();
    loading.catch(() => { loading = null; });
    return loading;
  }

  function sourceSize(src) {
    return [src.videoWidth || src.naturalWidth || src.width, src.videoHeight || src.naturalHeight || src.height];
  }

  /* ---------------- detection ---------------- */
  const detCanvas = document.createElement('canvas');
  /** Detect faces in src (img/canvas/video/ImageBitmap).
   *  opts: size (input, multiple of 32), th (score), region [x,y,w,h] in source pixels.
   *  Returns [{box:[x1,y1,x2,y2], score, kps:[[x,y]x5]}] in source pixel coordinates. */
  async function detect(src, opts = {}) {
    const size = opts.size || 640, th = opts.th == null ? 0.5 : opts.th;
    const [SW, SH] = sourceSize(src);
    const [rx, ry, rw, rh] = opts.region || [0, 0, SW, SH];
    const r = Math.min(size / rw, size / rh), nw = Math.round(rw * r), nh = Math.round(rh * r);
    detCanvas.width = size; detCanvas.height = size;
    const ctx = detCanvas.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, size, size);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, rx, ry, rw, rh, 0, 0, nw, nh);
    const px = ctx.getImageData(0, 0, size, size).data, n = size * size;
    const input = new Float32Array(3 * n);
    for (let i = 0; i < n; i++) {
      input[i] = (px[i * 4] - 127.5) / 128;
      input[n + i] = (px[i * 4 + 1] - 127.5) / 128;
      input[2 * n + i] = (px[i * 4 + 2] - 127.5) / 128;
    }
    const out = await det.run({ [det.inputNames[0]]: new ort.Tensor('float32', input, [1, 3, size, size]) });
    const o = det.outputNames.map(k => out[k].data);
    const faces = [];
    [8, 16, 32].forEach((s, si) => {
      const sc = o[si], bb = o[si + 3], kp = o[si + 6], g = size / s;
      for (let a = 0; a < sc.length; a++) {
        if (sc[a] < th) continue;
        const cell = a >> 1, cx = (cell % g) * s, cy = Math.floor(cell / g) * s;
        const box = [cx - bb[a * 4] * s, cy - bb[a * 4 + 1] * s, cx + bb[a * 4 + 2] * s, cy + bb[a * 4 + 3] * s].map((v, k) => (v / r) + (k % 2 ? ry : rx));
        const kps = []; for (let k = 0; k < 5; k++) kps.push([(cx + kp[a * 10 + k * 2] * s) / r + rx, (cy + kp[a * 10 + k * 2 + 1] * s) / r + ry]);
        faces.push({ box, score: sc[a], kps });
      }
    });
    return nms(faces, 0.4);
  }

  function iou(a, b) {
    const w = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0]) + 1), h = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]) + 1);
    const i = w * h; return i / ((a[2] - a[0] + 1) * (a[3] - a[1] + 1) + (b[2] - b[0] + 1) * (b[3] - b[1] + 1) - i);
  }
  function nms(faces, t) {
    faces.sort((a, b) => b.score - a.score);
    const keep = [];
    for (const f of faces) if (!keep.some(k => iou(k.box, f.box) > t)) keep.push(f);
    return keep;
  }

  /** Thorough detection for event photos: whole image + overlapping tiles (finds small faces in group shots).
   *  Borderline candidates (score 0.35 to th) get a "second look": detection again on a zoomed square around
   *  them. Real faces (turned, half-hidden, in the back rows) score clearly higher close up; shadows, hands
   *  and banner text don't. Checked on the fest's own photos: real faces rose to 0.55-0.74, everything else
   *  stayed at 0.42 or below. */
  const LOW = 0.35, SECOND = 0.5;
  async function detectThorough(src, th = 0.55) {
    const [W, H] = sourceSize(src);
    const low = Math.min(LOW, th);
    let all = await detect(src, { size: 640, th: low });
    if (Math.max(W, H) > 900) {
      const tw = Math.round(W * 0.6), thh = Math.round(H * 0.6);
      for (const [x, y] of [[0, 0], [W - tw, 0], [0, H - thh], [W - tw, H - thh], [(W - tw) >> 1, (H - thh) >> 1]])
        all = all.concat(await detect(src, { size: 640, th: low, region: [x, y, tw, thh] }));
    }
    all = nms(all, 0.4);
    const sure = all.filter(f => f.score >= th);
    for (const f of all) {
      if (f.score >= th) continue;
      const w = f.box[2] - f.box[0], h = f.box[3] - f.box[1], cx = (f.box[0] + f.box[2]) / 2, cy = (f.box[1] + f.box[3]) / 2;
      const R = Math.min(Math.max(Math.max(w, h) * 3, 192), W, H);
      const rx = Math.max(0, Math.min(W - R, cx - R / 2)), ry = Math.max(0, Math.min(H - R, cy - R / 2));
      const hit = (await detect(src, { size: 640, th: 0.3, region: [rx, ry, R, R] }))
        .filter(d => { const dx = (d.box[0] + d.box[2]) / 2, dy = (d.box[1] + d.box[3]) / 2; return dx > f.box[0] && dx < f.box[2] && dy > f.box[1] && dy < f.box[3]; })
        .sort((a, b) => b.score - a.score)[0];
      if (hit && hit.score >= SECOND) sure.push(Object.assign(hit, { second: true }));
    }
    return nms(sure, 0.4);   // a face found twice (first and second look) is kept once
  }

  /* ---------------- alignment + embedding ---------------- */
  const alCanvas = document.createElement('canvas'); alCanvas.width = alCanvas.height = 112;
  function similarity(src) {   // least-squares similarity transform src(5pts) -> ARC
    let mxs = 0, mys = 0, mxd = 0, myd = 0;
    for (let i = 0; i < 5; i++) { mxs += src[i][0]; mys += src[i][1]; mxd += ARC[i][0]; myd += ARC[i][1]; }
    mxs /= 5; mys /= 5; mxd /= 5; myd /= 5;
    let sa = 0, sb = 0, ss = 0;
    for (let i = 0; i < 5; i++) {
      const xs = src[i][0] - mxs, ys = src[i][1] - mys, xd = ARC[i][0] - mxd, yd = ARC[i][1] - myd;
      sa += xs * xd + ys * yd; sb += xs * yd - ys * xd; ss += xs * xs + ys * ys;
    }
    const a = sa / ss, b = sb / ss;
    return [a, b, mxd - (a * mxs - b * mys), myd - (b * mxs + a * mys)];
  }
  /** 512-d L2-normalised face fingerprint (Float32Array) */
  async function embed(src, kps) {
    const [a, b, tx, ty] = similarity(kps);
    const ctx = alCanvas.getContext('2d', { willReadFrequently: true });
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 112, 112);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.setTransform(a, b, -b, a, tx, ty);
    ctx.drawImage(src, 0, 0);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const px = ctx.getImageData(0, 0, 112, 112).data, n = 112 * 112, input = new Float32Array(3 * n);
    for (let i = 0; i < n; i++) {
      input[i] = (px[i * 4] - 127.5) / 127.5;
      input[n + i] = (px[i * 4 + 1] - 127.5) / 127.5;
      input[2 * n + i] = (px[i * 4 + 2] - 127.5) / 127.5;
    }
    const out = await rec.run({ [rec.inputNames[0]]: new ort.Tensor('float32', input, [1, 3, 112, 112]) });
    const e = Float32Array.from(out[rec.outputNames[0]].data);
    let norm = 0; for (const v of e) norm += v * v; norm = Math.sqrt(norm) || 1;
    for (let i = 0; i < e.length; i++) e[i] /= norm;
    return e;
  }

  /** Head turn: ~0 facing camera; >0 / <0 turned to one side */
  function yaw(kps) {
    const [le, re, nose] = kps, mid = (le[0] + re[0]) / 2, eyeDist = Math.abs(re[0] - le[0]) || 1;
    return (nose[0] - mid) / eyeDist;
  }

  /* ---------------- storage helpers (8-bit fingerprints) ---------------- */
  const Q = 400;   // value * 400 → int8
  function quantize(e) { const q = new Int8Array(512); for (let i = 0; i < 512; i++) q[i] = Math.max(-127, Math.min(127, Math.round(e[i] * Q))); return q; }
  /** cosine similarity between a Float32 fingerprint and a stored int8 one at offset */
  function simQ(e, q8, off) { let s = 0, n = 0; for (let i = 0; i < 512; i++) { const v = q8[off + i]; s += e[i] * v; n += v * v; } return s / (Math.sqrt(n) || 1); }
  function sim(a, b) { let s = 0; for (let i = 0; i < 512; i++) s += a[i] * b[i]; return s; }

  return { load, detect, detectThorough, embed, yaw, quantize, simQ, sim, ready: () => !!(det && rec) };
})();
// A top-level const is not a window property; the React app reads window.FaceEngine.
window.FaceEngine = FaceEngine;
