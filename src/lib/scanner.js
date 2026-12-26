/* Guided 3-angle camera scan (front → left → right). Same logic as the tested original site.
   Everything stays on the phone: frames are only read into a canvas and turned into fingerprints. */

export const STEPS = [
  { name: 'Front', ok: y => Math.abs(y) < 0.15, say: 'Look straight at the camera', sub: 'Keep your face inside the oval', arrow: '' },
  { name: 'Left', ok: y => y > 0.22 && y < 0.9, say: 'Slowly turn your head left', sub: 'A little is enough', arrow: 'l' },
  { name: 'Right', ok: y => y < -0.22 && y > -0.9, say: 'Now slowly turn right', sub: 'A little is enough', arrow: 'r' }
];
const SHOTS = [3, 2, 2];

/** Starts the camera on `video` and guides the scan.
 *  onUpdate({step, say, sub, good, canSkip, shots}) · onShot() · onDone(fingerprints) · onError('CAMERA' | Error)
 *  Returns { stop, skip }. */
export function runCameraScan({ video, onUpdate, onShot, onDone, onError }) {
  const FE = window.FaceEngine;
  const frame = document.createElement('canvas');
  let stream = null, alive = true, timer = 0;
  let step = 0, hold = 0, stepStart = 0, stepShots = 0, skipReq = false;
  const selfies = [];

  const emit = patch => alive && onUpdate({ step, shots: selfies.length, ...patch });

  function setStep(i) {
    step = i; stepStart = performance.now(); hold = 0; stepShots = 0; skipReq = false;
    emit({ say: STEPS[i].say, sub: STEPS[i].sub, good: false, canSkip: false });
  }

  async function loop() {
    if (!alive) return;
    if (skipReq) return next();
    try {
      if (video.readyState >= 2 && video.videoWidth) {
        frame.width = video.videoWidth; frame.height = video.videoHeight;
        frame.getContext('2d').drawImage(video, 0, 0);
        const faces = await FE.detect(frame, { size: 320, th: 0.6 });
        if (!alive) return;
        const W = frame.width, H = frame.height;
        const f = faces.sort((a, b) => (b.box[2] - b.box[0]) * (b.box[3] - b.box[1]) - (a.box[2] - a.box[0]) * (a.box[3] - a.box[1]))[0];
        let good = false, say, sub = '';
        if (!f) { say = 'Position your face in the oval'; sub = 'Make sure your face is well lit'; }
        else {
          const fw = f.box[2] - f.box[0], cx = (f.box[0] + f.box[2]) / 2 / W, cy = (f.box[1] + f.box[3]) / 2 / H;
          const y = FE.yaw(f.kps);
          if (fw < W * 0.2) { say = 'Move a little closer'; sub = 'Fill the oval with your face'; }
          else if (Math.abs(cx - 0.5) > 0.22 || Math.abs(cy - 0.46) > 0.25) say = 'Centre your face in the oval';
          else if (STEPS[step].ok(y)) { good = true; say = 'Hold still…'; }
          else { say = STEPS[step].say; sub = STEPS[step].sub; }
        }
        const canSkip = step > 0 && performance.now() - stepStart > 10000;
        emit({ say, sub, good, canSkip });
        if (good && ++hold >= 2) {
          selfies.push(await FE.embed(frame, f.kps)); stepShots++;
          if (!alive) return;
          onShot && onShot();
          emit({ say: 'Got it!', sub: '', good: true, canSkip });
          if (stepShots >= SHOTS[step]) return next();
          hold = 0;
        } else if (!good) hold = 0;
      }
    } catch (e) { if (alive) { stop(); onError(e); } return; }
    timer = setTimeout(loop, 60);
  }

  function next() {
    if (step < 2) { setStep(step + 1); timer = setTimeout(loop, 400); }
    else { const out = selfies.slice(); stop(); onDone(out); }
  }

  function stop() {
    alive = false; clearTimeout(timer);
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = null;
    try { video.srcObject = null; } catch (_) { /* ignore */ }
  }

  (async () => {
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
    } catch (_) { if (alive) onError('CAMERA'); return; }
    if (!alive) { stream.getTracks().forEach(t => t.stop()); return; }
    video.srcObject = stream;
    try { await video.play(); } catch (_) { /* autoplay attrs handle it */ }
    setStep(0); loop();
  })();

  return { stop, skip: () => { skipReq = true; } };
}

/** Finds the biggest face in an uploaded selfie and returns its fingerprint, or null. */
export async function selfieFingerprint(file) {
  const FE = window.FaceEngine;
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const c = document.createElement('canvas');
  const s = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close && bmp.close();
  const faces = (await FE.detect(c, { size: 640, th: 0.5 })).sort((a, b) => (b.box[2] - b.box[0]) - (a.box[2] - a.box[0]));
  if (!faces.length) return null;
  return FE.embed(c, faces[0].kps);
}
