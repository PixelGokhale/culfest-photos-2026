import { useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { thumbUrl } from '../lib/photos.js';

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Square thumbnail grid. Tiles fade up in batches as they scroll into view; new tiles (Show more) animate too. */
export default function PhotoGrid({ list, index, onOpen }) {
  const ref = useRef(null);

  useGSAP(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const fresh = gsap.utils.toArray('.ptile', ref.current).filter(el => !el.dataset.seen);
    if (!fresh.length) return;
    fresh.forEach(el => { el.dataset.seen = '1'; });
    gsap.set(fresh, { opacity: 0, y: 26, scale: 0.96 });
    ScrollTrigger.batch(fresh, {
      start: 'top 96%',
      once: true,
      onEnter: batch => gsap.to(batch, { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: 'power3.out', stagger: 0.035, overwrite: true, clearProps: 'transform' })
    });
    ScrollTrigger.refresh();
  }, { dependencies: [list.length, list[0]], scope: ref });

  return (
    <div className="pgrid" ref={ref}>
      {list.map((pi, i) => {
        const p = index.photos[pi];
        return (
          <button key={pi} type="button" className="ptile" onClick={() => onOpen(list, i)} aria-label={`Open photo ${i + 1} of ${list.length}`}>
            <img loading="lazy" decoding="async" src={thumbUrl(p)} alt="" onError={e => { e.currentTarget.parentNode.style.display = 'none'; }} />
          </button>
        );
      })}
    </div>
  );
}
