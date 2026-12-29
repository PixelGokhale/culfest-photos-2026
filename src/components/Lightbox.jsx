import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';
import { thumbUrl, viewUrls, fullUrl, isGallery, photoNo, downloadOne } from '../lib/photos.js';

gsap.registerPlugin(useGSAP);

/** Full-screen photo viewer: thumbnail first, then the big photo (Drive, with fallbacks). Swipe, arrows and Esc work. */
export default function Lightbox({ list, start, index, onClose }) {
  const [i, setI] = useState(start);
  const [src, setSrc] = useState('');
  const root = useRef(null), imgRef = useRef(null), touch = useRef(null);
  const p = index.photos[list[i]];
  const go = d => setI(k => (k + d + list.length) % list.length);

  // ⬇ Download saves the original right here (no trip to Google Drive, so the page and the results stay).
  // Only if that fails, the Drive download opens in a new tab.
  const [dl, setDl] = useState('');
  const [failed, setFailed] = useState(false);
  const save = async () => {
    if (dl) return;
    setDl('Saving…'); setFailed(false);
    try {
      const r = await downloadOne(p);
      setDl(r.full ? '✔ Saved' : '✔ Saved (smaller copy)');
      setTimeout(() => setDl(d => (d.startsWith('✔') ? '' : d)), 1800);
    } catch (_) {
      setDl(''); setFailed(true);   // then a link to the Drive download is offered (a tap, so it isn't blocked)
    }
  };
  useEffect(() => { setDl(''); setFailed(false); }, [i]);

  // thumbnail instantly, then swap in the best big copy that loads
  useEffect(() => {
    let live = true;
    setSrc(thumbUrl(p));
    const urls = viewUrls(p);
    (function tryUrl(k) {
      if (k >= urls.length || !live) return;
      const im = new Image();
      im.referrerPolicy = 'no-referrer';
      im.onload = () => { if (live) setSrc(urls[k]); };
      im.onerror = () => tryUrl(k + 1);
      im.src = urls[k];
    })(0);
    return () => { live = false; };
  }, [p]);

  // keyboard + no page scroll behind
  useEffect(() => {
    const onKey = e => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'ArrowRight') go(1);
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [onClose, list.length]);

  useGSAP(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    gsap.from(root.current, { opacity: 0, duration: 0.25, ease: 'power1.out' });
  }, { scope: root });

  useGSAP(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    gsap.fromTo(imgRef.current, { opacity: 0, scale: 0.97 }, { opacity: 1, scale: 1, duration: 0.35, ease: 'power2.out' });
  }, { dependencies: [i], scope: root });

  const onTouchStart = e => { touch.current = e.touches[0].clientX; };
  const onTouchEnd = e => {
    if (touch.current == null) return;
    const dx = e.changedTouches[0].clientX - touch.current;
    touch.current = null;
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
  };

  return (
    <div className="lb" ref={root} role="dialog" aria-modal="true" aria-label="Photo viewer" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <div className="lb-top">
        <span>{i + 1} / {list.length}{photoNo(p) ? ' · Photo #' + photoNo(p) : ''}{isGallery(p.a) ? ' · ' + p.a + (p.g ? ' · ' + p.g : '') : ''}</span>
        <button type="button" className="lb-btn" onClick={onClose} autoFocus>✕ Close</button>
      </div>
      <div className="lb-img" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
        <img ref={imgRef} src={src} alt={`Photo ${i + 1}`} referrerPolicy="no-referrer" />
      </div>
      <div className="lb-nav">
        <button type="button" className="lb-btn" onClick={() => go(-1)} aria-label="Previous photo">‹</button>
        <div className="mid">
          {failed
            ? <a className="btn btn-gold btn-sm" href={fullUrl(p)} target="_blank" rel="noopener">Open full photo ↗</a>
            : <button type="button" className="btn btn-gold btn-sm" onClick={save} disabled={!!dl}>{dl || '⬇ Download'}</button>}
        </div>
        <button type="button" className="lb-btn" onClick={() => go(1)} aria-label="Next photo">›</button>
      </div>
    </div>
  );
}
