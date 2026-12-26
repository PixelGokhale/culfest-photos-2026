import { useMemo, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { thumbUrl } from '../lib/photos.js';

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Two rows of fest thumbnails drifting in opposite directions. Shown once there are enough photos. */
export default function Marquee({ meta }) {
  const ref = useRef(null);
  const rows = useMemo(() => {
    if (!meta || meta.photos.length < 8) return null;
    // spread picks across the whole fest, preferring photos with people in them
    const pool = meta.photos.filter(p => p.n > 0);
    const src = pool.length >= 8 ? pool : meta.photos;
    const pick = [], want = Math.min(24, src.length), step = src.length / want;
    for (let k = 0; k < want; k++) pick.push(src[Math.floor(k * step)]);
    const half = Math.ceil(pick.length / 2);
    return [pick.slice(0, half), pick.slice(half).length ? pick.slice(half) : pick.slice(0, half)];
  }, [meta]);

  useGSAP(() => {
    if (!rows || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    gsap.utils.toArray('.mq-row', ref.current).forEach((row, k) => {
      const dur = 40 + k * 8;
      if (k % 2) gsap.fromTo(row, { xPercent: -50 }, { xPercent: 0, duration: dur, ease: 'none', repeat: -1 });
      else gsap.to(row, { xPercent: -50, duration: dur, ease: 'none', repeat: -1 });
    });
    // photos lean with the speed of your scroll, then settle back
    const skew = gsap.quickTo(ref.current.querySelectorAll('.mq-row img'), 'skewX', { duration: 0.6, ease: 'power3' });
    const settle = gsap.delayedCall(0.15, () => skew(0)).pause();
    ScrollTrigger.create({ trigger: ref.current, start: 'top bottom', end: 'bottom top',
      onUpdate: self => { skew(gsap.utils.clamp(-12, 12, self.getVelocity() / -250)); settle.restart(true); } });
  }, { dependencies: [rows], scope: ref });

  if (!rows) return null;
  return (
    <div className="marquee" ref={ref} aria-hidden="true">
      {rows.map((row, k) => (
        <div className="mq-row" key={k}>
          {row.concat(row).map((p, i) => <img key={i} src={thumbUrl(p)} alt="" loading="lazy" decoding="async" onError={e => { e.currentTarget.style.display = 'none'; }} />)}
        </div>
      ))}
    </div>
  );
}
