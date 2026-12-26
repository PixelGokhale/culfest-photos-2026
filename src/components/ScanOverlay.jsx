import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { prepare } from '../lib/photos.js';
import { runCameraScan, selfieFingerprint, STEPS } from '../lib/scanner.js';

gsap.registerPlugin(useGSAP);
const reduce = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const R = 66, CIRC = 2 * Math.PI * R;

/** Full-screen scan flow: get ready (download models) → camera or uploaded selfie → hand fingerprints to onResults. */
export default function ScanOverlay({ mode, file, onClose, onResults, onPickPhoto }) {
  const [phase, setPhase] = useState('prep');        // prep | camera | matching | error
  const [pct, setPct] = useState(0);
  const [err, setErr] = useState(null);
  const [camErr, setCamErr] = useState(false);
  const [cam, setCam] = useState({ step: 0, say: 'Starting camera…', sub: '', good: false, canSkip: false });
  const root = useRef(null), videoRef = useRef(null), flashRef = useRef(null), lineRef = useRef(null);
  const scanRef = useRef(null), dataRef = useRef(null);
  const doneRef = useRef(onResults); doneRef.current = onResults;

  const fail = e => {
    setCamErr(e === 'CAMERA');
    setErr(e === 'CAMERA'
      ? 'We couldn\'t open your camera. Allow the camera for this site in your browser settings and try again, or use a clear photo of your face instead.'
      : e && e.message === 'NO_PHOTOS'
        ? '📷 Photos are not uploaded yet. Please check back after the fest photos are added!'
        : 'Something went wrong: ' + ((e && e.message) || e) + '. Check your internet connection and try again.');
    setPhase('error');
  };

  // 1. get ready
  useEffect(() => {
    let live = true;
    prepare(p => live && setPct(p)).then(async data => {
      if (!live) return;
      dataRef.current = data;
      if (mode === 'upload') {
        setPhase('matching');
        const fp = await selfieFingerprint(file);
        if (!live) return;
        if (!fp) { fail(new Error('no face was found in that photo. Try a clear, front-facing selfie')); return; }
        doneRef.current([fp], data);
      } else setPhase('camera');
    }).catch(e => { if (live) fail(e); });
    return () => { live = false; };
  }, [mode, file]);

  // 2. camera scan
  useEffect(() => {
    if (phase !== 'camera' || !videoRef.current) return undefined;
    const s = runCameraScan({
      video: videoRef.current,
      onUpdate: u => setCam(u),
      onShot: () => {
        try { navigator.vibrate && navigator.vibrate(30); } catch (_) { /* not supported */ }
        if (flashRef.current && !reduce()) gsap.fromTo(flashRef.current, { opacity: 0.6 }, { opacity: 0, duration: 0.35 });
      },
      onDone: selfies => { setPhase('matching'); setTimeout(() => doneRef.current(selfies, dataRef.current), 60); },
      onError: fail
    });
    scanRef.current = s;
    return () => { s.stop(); scanRef.current = null; };
  }, [phase]);

  // overlay fade-in + scanning line
  useGSAP(() => {
    if (reduce()) return;
    gsap.from(root.current, { opacity: 0, duration: 0.3 });
  }, { scope: root });
  useGSAP(() => {
    if (phase !== 'camera' || !lineRef.current || reduce()) return;
    gsap.fromTo(lineRef.current, { top: '20%' }, { top: '72%', duration: 1.6, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  }, { dependencies: [phase], scope: root, revertOnUpdate: true });

  // Esc closes, page doesn't scroll behind
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  const arrow = STEPS[cam.step] ? STEPS[cam.step].arrow : '';
  const ring = (label, value) => (
    <div className="ring" aria-hidden="true">
      <svg viewBox="0 0 150 150"><circle className="track" cx="75" cy="75" r={R} fill="none" strokeWidth="8" />
        <circle className="bar" cx="75" cy="75" r={R} fill="none" strokeWidth="8" strokeDasharray={CIRC} strokeDashoffset={CIRC * (1 - value)} /></svg>
      <span>{label}</span>
    </div>
  );

  return (
    <div className="overlay" ref={root} role="dialog" aria-modal="true" aria-label="Face scan">
      <button type="button" className="ov-close" onClick={onClose}>✕ Cancel</button>

      {phase === 'prep' && (
        <div className="prep" aria-live="polite">
          {ring(Math.round(pct * 100) + '%', pct)}
          <h3>Getting ready…</h3>
          <p>Loading the face scanner onto your phone. The first time takes a moment; after that it starts in seconds.</p>
        </div>
      )}

      {phase === 'matching' && (
        <div className="prep" aria-live="polite">
          {ring('🔍', 1)}
          <h3>Finding your photos…</h3>
          <p>Comparing your face with every face from the fest, right here on your phone.</p>
        </div>
      )}

      {phase === 'error' && (
        <div className="prep" role="alert">
          {ring('!', 0)}
          <h3>We couldn't continue</h3>
          <div className="notice err">{err}</div>
          <div className="ov-actions" style={{ justifyContent: 'center' }}>
            {camErr && onPickPhoto ? <button type="button" className="btn btn-gold" onClick={onPickPhoto}>Use a photo instead</button> : null}
            <button type="button" className={camErr ? 'btn btn-ghost' : 'btn btn-gold'} onClick={onClose}>{camErr ? 'Close' : 'OK'}</button>
          </div>
        </div>
      )}

      {phase === 'camera' && (
        <>
          <div className="ov-chips">
            {STEPS.map((s, k) => (
              <span key={s.name} className={'ov-chip' + (k < cam.step ? ' done' : k === cam.step ? ' on' : '')}>{k < cam.step ? '✓ ' : ''}{s.name}</span>
            ))}
          </div>
          <div className="cam">
            <video ref={videoRef} playsInline muted autoPlay />
            <div className={'oval' + (cam.good ? ' good' : '')} />
            <div className="scanline" ref={lineRef} />
            {arrow === 'l' && <div className="arrow l" aria-hidden="true">⬅</div>}
            {arrow === 'r' && <div className="arrow r" aria-hidden="true">➡</div>}
            <div className="instr" aria-live="polite"><b>{cam.say}</b><small>{cam.sub}</small></div>
            <div className="flash" ref={flashRef} />
          </div>
          <div className="ov-actions">
            {cam.canSkip && <button type="button" className="btn btn-ghost btn-sm" onClick={() => scanRef.current && scanRef.current.skip()}>Skip this angle</button>}
          </div>
        </>
      )}
    </div>
  );
}
