import { useMemo, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import Mandala from './Mandala.jsx';

gsap.registerPlugin(ScrollTrigger, useGSAP);

/* Fixed artistic layer behind the whole site: warm drifting glows, paper grain,
   two corner mandalas that turn as you scroll, and marigold petals + gold embers rising slowly. */
export default function Backdrop({ paused = false }) {
  const ref = useRef(null);
  const tweens = useRef([]);
  const small = typeof window !== 'undefined' && window.innerWidth < 700;
  const items = useMemo(() => {
    const n = small ? 12 : 22;
    return Array.from({ length: n }, (_, i) => ({ petal: i % 3 === 0, hue: i % 2 }));
  }, [small]);

  useGSAP(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const R = gsap.utils.random;
    const list = [];
    // glows wander
    gsap.utils.toArray('.bd-glow', ref.current).forEach((g, k) => {
      list.push(gsap.to(g, { xPercent: k ? -18 : 22, yPercent: k ? 14 : -12, scale: 1.15, duration: 14 + k * 4, ease: 'sine.inOut', yoyo: true, repeat: -1 }));
    });
    // petals and embers float up, sway and turn, forever
    gsap.utils.toArray('.bd-float', ref.current).forEach(el => {
      // outer element travels bottom → top (new random path every lap); inner element sways and turns
      const W = () => window.innerWidth, H = () => window.innerHeight;
      const rise = gsap.fromTo(el,
        { x: () => R(0, W()), y: () => H() + R(20, 120), scale: () => R(0.6, 1.25) },
        { x: () => R(0, W()), y: -120, scale: () => R(0.6, 1.25), duration: R(18, 32), ease: 'none', repeat: -1, repeatRefresh: true });
      rise.progress(R(0, 1));   // start spread over the screen, not all at the bottom
      const sway = gsap.fromTo(el.firstChild, { x: -R(20, 60), rotation: R(-90, 0) }, { x: R(20, 60), rotation: R(0, 180), duration: R(4, 8), ease: 'sine.inOut', yoyo: true, repeat: -1 });
      list.push(rise, sway);
    });
    tweens.current = list;
    // corner mandalas turn with the scroll
    gsap.to('.bd-corner.tr', { rotation: 120, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 1.2 } });
    gsap.to('.bd-corner.bl', { rotation: -120, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: 1.2 } });
  }, { scope: ref });

  useGSAP(() => { tweens.current.forEach(t => (paused ? t.pause() : t.resume())); }, { dependencies: [paused] });

  return (
    <div className="backdrop" ref={ref} aria-hidden="true">
      <div className="bd-glow g1" />
      <div className="bd-glow g2" />
      <div className="bd-grain" />
      <div className="bd-corner tr"><Mandala detail={2} spinning={false} stroke={2} /></div>
      <div className="bd-corner bl"><Mandala detail={2} spinning={false} stroke={2} /></div>
      {items.map((it, i) => (
        <span key={i} className="bd-float"><i className={it.petal ? 'petal' + (it.hue ? ' alt' : '') : 'ember'} /></span>
      ))}
    </div>
  );
}
