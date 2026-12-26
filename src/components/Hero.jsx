import { useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import Aurora from '../reactbits/Aurora.jsx';
import ShinyText from '../reactbits/ShinyText.jsx';
import SplitText from '../reactbits/SplitText.jsx';
import Magnet from '../reactbits/Magnet.jsx';
import Mandala from './Mandala.jsx';
import { F } from '../lib/photos.js';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const C = F.COLORS || {};
const MAROON = C.maroon || '#7a1c1f', GOLD = C.gold || '#c9a15a';

export default function Hero({ metaErr, site = { open: true, notice: '' }, paused, onScan }) {
  const ref = useRef(null);
  const noPhotos = metaErr === 'NO_PHOTOS';
  const closed = !site.open;

  useGSAP(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    tl.from('.hero-logo', { scale: 0.3, rotation: -40, opacity: 0, duration: 1.3, ease: 'back.out(1.7)' }, 0.2)
      .from('.pill', { y: 18, opacity: 0, filter: 'blur(6px)', duration: 0.8 }, 0.55)
      .from('.hero-sub', { y: 22, opacity: 0, filter: 'blur(8px)', duration: 0.9 }, 1.1)
      .from('.scan-wrap', { y: 26, scale: 0.9, opacity: 0, duration: 1, ease: 'back.out(1.6)' }, 1.3)
      .from('.trust', { opacity: 0, y: 10, duration: 0.7 }, 1.6);
    // halo rings breathe out of the scan button
    gsap.utils.toArray('.scan-halo', ref.current).forEach((h, k) => {
      gsap.fromTo(h, { scale: 1, opacity: 0.55 }, { scale: 1.9, opacity: 0, duration: 2.6, ease: 'power1.out', repeat: -1, delay: 2 + k * 1.3 });
    });
    // logo floats gently
    gsap.to('.hero-logo', { y: -8, duration: 3, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 1.5 });
    // scrolling away: mandala grows and turns, content lifts and fades
    gsap.timeline({ scrollTrigger: { trigger: ref.current, start: 'top top', end: 'bottom top', scrub: 0.8 } })
      .to('.hero-mandala', { scale: 1.35, rotation: 45, opacity: 0.25, ease: 'none' }, 0)
      .to('.hero-in', { yPercent: -12, opacity: 0.2, ease: 'none' }, 0);
  }, { scope: ref });

  return (
    <section className="hero" id="top" ref={ref}>
      <div className="hero-aurora" aria-hidden="true">
        <Aurora colorStops={[GOLD, MAROON, GOLD]} lightMode amplitude={1.1} blend={0.6} height={0.55} layers={2} opacity={0.55} speed={0.6} paused={paused} />
      </div>
      <Mandala className="hero-mandala" detail={2} draw spinning paused={paused} stroke={1.4} />

      <div className="container hero-in">
        {F.LOGO ? <img className="hero-logo" src={F.LOGO} alt={F.NAME || 'Culfest'} /> : null}

        <div className="pill">
          {F.SUBTITLE ? <span className="pill-tag">{F.SUBTITLE}</span> : null}
          <ShinyText text={[F.NAME, F.DATES].filter(Boolean).join(' · ')} color={MAROON} shineColor={GOLD} speed={2.6} delay={2} />
        </div>

        <SplitText tag="h1" className="hero-title" text="Find every photo of you." splitType="chars" delay={30} duration={1.1} trigger="load" effect="flip" textAlign="center" />

        <p className="hero-sub">
          One quick face scan and we'll find every {F.NAME || 'fest'} photo you appear in, from every stage, every day. In full quality.
        </p>

        {site.open && site.notice ? <div className="notice info hero-notice">📢 {site.notice}</div> : null}

        <div className="scan-wrap" hidden={closed}>
          <span className="scan-halo" aria-hidden="true" />
          <span className="scan-halo" aria-hidden="true" />
          <Magnet padding={80} magnetStrength={3.5} maxOffset={16}>
            <button type="button" className="btn btn-scan" onClick={onScan} disabled={noPhotos}>
              <span className="scan-ico" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" /><circle cx="12" cy="11" r="3" /><path d="M8 17c1-1.6 2.4-2.4 4-2.4s3 .8 4 2.4" /></svg>
              </span>
              Scan my face
            </button>
          </Magnet>
        </div>
        <div className="trust">🔒 <span><b>Your face never leaves your phone.</b> Matching happens on your device.</span></div>

        {closed ? (
          <div className="notice info hero-err closed-note">🕒 <b>Photo search isn't open right now.</b>{site.notice ? <><br />{site.notice}</> : <><br />Check back soon!</>}</div>
        ) : noPhotos ? (
          <div className="notice info hero-err">📷 Photos are being added. Check back after the fest photos are uploaded!</div>
        ) : metaErr ? (
          <div className="notice err hero-err">Couldn't load the photo list: {metaErr}. Check your internet and refresh.</div>
        ) : null}
      </div>
    </section>
  );
}
