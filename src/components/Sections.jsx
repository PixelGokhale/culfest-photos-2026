import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { useGSAP } from '@gsap/react';
import SpotlightCard from '../reactbits/SpotlightCard.jsx';
import AnimatedContent from '../reactbits/AnimatedContent.jsx';
import SplitText from '../reactbits/SplitText.jsx';
import Magnet from '../reactbits/Magnet.jsx';
import Mandala from './Mandala.jsx';
import PhotoGrid from './PhotoGrid.jsx';
import { F, galleries, thumbUrl } from '../lib/photos.js';

gsap.registerPlugin(ScrollTrigger, DrawSVGPlugin, useGSAP);

const GOLD = (F.COLORS && F.COLORS.gold) || '#c9a15a';
const reduce = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/* Section heading: words rise out of a blur as it scrolls into view. */
function Title({ children, light, align = 'center' }) {
  return <SplitText tag="h2" className={'h2' + (light ? ' light' : '')} text={children} splitType="words" delay={70} duration={1} effect="blur" trigger="view" textAlign={align} />;
}

const ICONS = [
  <svg key="a" viewBox="0 0 24 24"><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" /><circle cx="12" cy="11" r="3" /><path d="M8 17c1-1.6 2.4-2.4 4-2.4s3 .8 4 2.4" /></svg>,
  <svg key="b" viewBox="0 0 24 24"><rect x="6" y="2.5" width="12" height="19" rx="2.5" /><circle cx="12" cy="10" r="2.6" /><path d="M9 15.5c.8-1 1.8-1.5 3-1.5s2.2.5 3 1.5M10.5 18.5h3" /></svg>,
  <svg key="c" viewBox="0 0 24 24"><path d="M12 3v12M7 10l5 5 5-5M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" /></svg>
];

const STEPS = [
  { title: 'Scan your face', text: 'Look straight, then turn a little left and right. It takes about 10 seconds.' },
  { title: 'We match on your phone', text: 'Your phone compares your face with every face in the fest photos. Nothing about your face is uploaded or saved.' },
  { title: 'Download in full quality', text: 'See every photo you\'re in and download the original files from the fest Drive.' }
];

export function HowItWorks() {
  const ref = useRef(null);
  useGSAP(() => {
    if (reduce()) return;
    // the dotted path joining the three steps draws itself as you scroll
    gsap.fromTo('.steps-line path', { drawSVG: '0%' }, { drawSVG: '100%', ease: 'none',
      scrollTrigger: { trigger: '.steps', start: 'top 75%', end: 'bottom 55%', scrub: 0.6 } });
    // step numbers spin in one after another
    gsap.from('.step-num', { rotation: -180, scale: 0, duration: 0.9, ease: 'back.out(2)', stagger: 0.18,
      scrollTrigger: { trigger: '.steps', start: 'top 78%', once: true } });
  }, { scope: ref });

  return (
    <section className="section" id="how" ref={ref}>
      <div className="container">
        <div className="center">
          <AnimatedContent distance={20}><span className="eyebrow">How it works</span></AnimatedContent>
          <Title>3 steps, 10 seconds</Title>
          <AnimatedContent distance={20} delay={0.2}><p className="lead">Built for a fest with thousands of photos and thousands of students.</p></AnimatedContent>
        </div>
        <div className="steps-wrap">
          <svg className="steps-line" viewBox="0 0 1000 120" preserveAspectRatio="none" aria-hidden="true">
            <path d="M80 60 C 260 -10, 380 130, 500 60 S 760 -10, 920 60" fill="none" stroke={GOLD} strokeWidth="2" strokeOpacity="0.7" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
          <AnimatedContent distance={70} tilt={18} blur={6} stagger={0.16} duration={1} className="steps">
            {STEPS.map((s, i) => (
              <SpotlightCard key={i} className="step-card" theme="light" spotlightColor={GOLD} intensity={0.55} borderGlow={0.9}>
                <div className="step-top">
                  <div className="step-num">{i + 1}</div>
                  <span className="step-icon" aria-hidden="true">{ICONS[i]}</span>
                </div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </SpotlightCard>
            ))}
          </AnimatedContent>
        </div>
      </div>
    </section>
  );
}

export function Privacy() {
  const ref = useRef(null);
  useGSAP(() => {
    if (reduce()) return;
    gsap.fromTo('.privacy-mandala', { rotation: -30, scale: 0.85 }, { rotation: 60, scale: 1.1, ease: 'none',
      scrollTrigger: { trigger: ref.current, start: 'top bottom', end: 'bottom top', scrub: 1 } });
    gsap.from('.priv-item', { y: 40, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.14,
      scrollTrigger: { trigger: '.priv-list', start: 'top 85%', once: true } });
  }, { scope: ref });

  return (
    <section className="section" style={{ paddingTop: 0 }} ref={ref}>
      <div className="container">
        <AnimatedContent distance={60} scale={0.96} duration={1.1}>
          <div className="privacy">
            <Mandala className="privacy-mandala" detail={2} spinning={false} color="var(--gold2)" stroke={1.2} />
            <span className="eyebrow" style={{ color: 'var(--gold2)', position: 'relative', zIndex: 1 }}>Private by design</span>
            <Title light align="left">Your face never leaves your phone.</Title>
            <p className="lead">Most photo apps upload your selfie to their servers. We don't. The face scan and the matching run entirely in your browser.</p>
            <div className="priv-list">
              <div className="priv-item"><b>Nothing uploaded</b><span>No selfie, no face data and no fingerprint is sent anywhere.</span></div>
              <div className="priv-item"><b>Nothing stored</b><span>Close the page and your scan is gone. Nothing is saved on your phone either.</span></div>
              <div className="priv-item"><b>No sign-up</b><span>No login, no phone number, no app to install. Just open the link.</span></div>
            </div>
          </div>
        </AnimatedContent>
      </div>
    </section>
  );
}

/* Galleries anyone can browse without a face scan (Artistic Memories, Precious Moments…).
   The main page shows each gallery as a heading with one card per sub-gallery (Mehndi, Mime, Awards…);
   tapping a card opens that sub-gallery on its own page. */
export function Galleries({ meta, onPick }) {
  const gs = meta ? galleries(meta) : [];
  if (!gs.length) return null;
  return (
    <section className="section" id="galleries" style={{ paddingTop: 0 }}>
      <div className="container">
        <div className="center">
          <AnimatedContent distance={20}><span className="eyebrow">Galleries</span></AnimatedContent>
          <Title>Moments for everyone</Title>
          <AnimatedContent distance={20} delay={0.2}><p className="lead" style={{ marginInline: 'auto' }}>Open to all, no face scan needed. Pick a gallery to see its photos.</p></AnimatedContent>
        </div>
        {gs.map(g => (
          <div key={g.name} className="ggroup">
            <AnimatedContent distance={20}>
              <h3 className="ggroup-h">{g.name}</h3>
              {g.note ? <p className="ggroup-note">{g.note}</p> : null}
            </AnimatedContent>
            <AnimatedContent distance={50} stagger={0.1} className="gcards">
              {g.subs.map(s => {
                const title = s.name || g.name;
                const n = s.list.length;
                return (
                  <button key={s.name || '-'} type="button" className="gcard" onClick={() => onPick(g.name, s.name)} aria-label={`Open ${title}, ${n} photos`}>
                    <img src={thumbUrl(meta.photos[s.list[0]])} alt="" loading="lazy" onError={e => { e.currentTarget.style.visibility = 'hidden'; }} />
                    <span className="gcard-in">
                      <b>{title}</b>
                      <em>{n} photo{n === 1 ? '' : 's'} →</em>
                    </span>
                  </button>
                );
              })}
            </AnimatedContent>
          </div>
        ))}
      </div>
    </section>
  );
}

const STEP = 36;   // photos added each time the end of the grid comes into view
export function GalleryPage({ name, subName, meta, metaErr, onOpen, onBack, onSub }) {
  const g = meta ? galleries(meta).find(x => x.name === name) : null;
  const sub = g ? Math.max(0, g.subs.findIndex(s => s.name === subName)) : 0;
  const [shown, setShown] = useState(STEP);
  const end = useRef(null);
  const list = g ? g.subs[sub].list : [];
  useEffect(() => { setShown(STEP); }, [name, sub]);
  // load more photos as you scroll (no button)
  useEffect(() => {
    if (!end.current || shown >= list.length) return;
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) setShown(s => s + STEP); }, { rootMargin: '600px 0px' });
    io.observe(end.current);
    return () => io.disconnect();
  }, [shown, list.length, sub]);
  useEffect(() => { window.scrollTo({ top: 0 }); }, [name]);
  if (!g) return (
    <section className="results"><div className="container">
      <p className="notice info">{!meta && !metaErr ? 'Loading the gallery…' : 'This gallery has no photos yet.'}</p>
      <button type="button" className="btn btn-ghost btn-sm" onClick={onBack}>← Back</button>
    </div></section>
  );
  const pick = i => { if (i !== sub) onSub(g.subs[i].name); };
  return (
    <section className="results gpage">
      <div className="container">
        <div className="res-head">
          <div>
            <span className="eyebrow">Gallery</span>
            <SplitText tag="h2" className="h2" text={g.name} splitType="words" delay={60} duration={0.9} trigger="load" textAlign="left" />
            {g.note ? <p className="gallery-note">{g.note}</p> : null}
          </div>
          <div className="res-acts"><button type="button" className="btn btn-ghost btn-sm" onClick={onBack}>← Back</button></div>
        </div>
        {g.subs.length > 1 || g.subs[0].name ? (
          <div className="subs" role="tablist" aria-label={g.name}>
            {g.subs.map((s, i) => (
              <button key={s.name} type="button" role="tab" aria-selected={i === sub} className={'sub' + (i === sub ? ' on' : '')} onClick={() => pick(i)}>
                {s.name} <small>{s.list.length}</small>
              </button>
            ))}
          </div>
        ) : null}
        <PhotoGrid key={sub} list={list.slice(0, shown)} index={meta} onOpen={(_, i) => onOpen(list, i)} />
        <div ref={end} aria-hidden="true" style={{ height: 1 }} />
      </div>
    </section>
  );
}

const FAQS = [
  ['Is my face uploaded anywhere?', 'No. The face models download to your phone once, and the scan and matching happen there. Nothing about your face is sent to any server, and nothing is saved after you close the page.'],
  ['It didn\'t find all my photos.', 'Scan again in good light, facing the camera, without sunglasses or a mask. Check "Might be you" below your results. Very small faces at the back of a crowd may not be found.'],
  ['It shows a photo that isn\'t me.', 'Face matching isn\'t perfect, especially in group shots. Just skip it.'],
  ['Are the downloads full quality?', 'Yes. ⬇ Download on any photo, and "Download all", give you the original files straight from the fest Google Drive.'],
  ['My camera doesn\'t work.', 'Allow the camera for this site in your browser settings. If it still won\'t open, the scan screen lets you use a clear photo of your face instead.'],
  ['The first scan is slow.', 'The first time, your phone downloads the face models (about 16 MB). After that they are saved by your browser, so the next scan starts in seconds.'],
  ['I want a photo of me removed.', 'Open the photo and note the Photo # at the top (for example "Photo #457"). ' + (F.PHOTO_NOTE || 'Send it to the organisers and they will remove it.')]
];

export function Faq() {
  return (
    <section className="section" id="faq" style={{ paddingTop: 0 }}>
      <div className="container">
        <div className="center">
          <AnimatedContent distance={20}><span className="eyebrow">Questions</span></AnimatedContent>
          <Title>Good to know</Title>
        </div>
        <AnimatedContent distance={40} stagger={0.07} blur={4} className="faq">
          {FAQS.map(([q, a]) => (
            <details key={q}><summary>{q}</summary><p>{a}</p></details>
          ))}
        </AnimatedContent>
      </div>
    </section>
  );
}

export function CtaBand({ onScan }) {
  const ref = useRef(null);
  useGSAP(() => {
    if (reduce()) return;
    gsap.fromTo('.cta-mandala', { rotation: 0, scale: 0.7 }, { rotation: 90, scale: 1.05, ease: 'none',
      scrollTrigger: { trigger: ref.current, start: 'top bottom', end: 'bottom top', scrub: 1 } });
  }, { scope: ref });

  return (
    <section className="section" style={{ paddingTop: 0 }} ref={ref}>
      <div className="container">
        <AnimatedContent distance={50} scale={0.96}>
          <div className="cta-band">
            <Mandala className="cta-mandala" detail={2} spinning={false} stroke={1.3} />
            <Title>Ready to find yourself?</Title>
            <p className="lead" style={{ marginInline: 'auto', position: 'relative' }}>It takes ten seconds and works on any phone.</p>
            <div style={{ marginTop: 26, position: 'relative' }}>
              <Magnet padding={60} magnetStrength={4} maxOffset={14}>
                <button type="button" className="btn btn-scan" onClick={onScan}>Scan my face</button>
              </Magnet>
            </div>
          </div>
        </AnimatedContent>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-logos">
          {F.COLLEGE_LOGO ? <img src={F.COLLEGE_LOGO} alt="" /> : null}
          {F.LOGO ? <img src={F.LOGO} alt="" /> : null}
        </div>
        <div><b>{F.NAME}</b>{F.TAGLINE ? ' · ' + F.TAGLINE : ''}</div>
        <div>{F.COLLEGE_NAME}</div>
        <div>{F.ORGANISER}</div>
        {F.CREDIT ? (
          <div className="footer-credit">
            <span className="fc-rule" aria-hidden="true" />
            <span className="fc-label">Designed &amp; developed by</span>
            <span className="fc-name">{F.CREDIT}</span>
          </div>
        ) : null}
        <div className="footer-copy">© {F.NAME}</div>
      </div>
    </footer>
  );
}
