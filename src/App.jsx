import { useCallback, useEffect, useRef, useState } from 'react';
import Backdrop from './components/Backdrop.jsx';
import Hero from './components/Hero.jsx';
import Marquee from './components/Marquee.jsx';
import { HowItWorks, Galleries, GalleryPage, Privacy, Faq, CtaBand, Footer } from './components/Sections.jsx';
import ScanOverlay from './components/ScanOverlay.jsx';
import Results from './components/Results.jsx';
import Lightbox from './components/Lightbox.jsx';
import { F, galleries, loadMeta, loadSiteSettings, match } from './lib/photos.js';

export default function App() {
  const [meta, setMeta] = useState(null);
  const [metaErr, setMetaErr] = useState(null);
  const [scan, setScan] = useState(null);     // { mode: 'camera' | 'upload', file, n }
  const [res, setRes] = useState(null);       // { yes, maybe, index }
  const [lb, setLb] = useState(null);         // { list, i }
  const fileRef = useRef(null);

  const [site, setSite] = useState({ open: true, notice: '' });   // from the Admin portal's 📸 Photos tab

  // An open gallery lives in the address (#gallery/Artistic%20Memories/Mime), so the phone's Back button and shared links work.
  // Each part is encoded on its own, so a name containing "/" stays intact.
  const galFromHash = () => {
    const m = /^#gallery\/([^/]+)(?:\/([^/]*))?$/.exec(window.location.hash);
    try { return m ? { name: decodeURIComponent(m[1]), sub: m[2] ? decodeURIComponent(m[2]) : '' } : null; } catch (_) { return null; }
  };
  const galHash = (name, sub) => '#gallery/' + encodeURIComponent(name) + (sub ? '/' + encodeURIComponent(sub) : '');
  const [gal, setGal] = useState(galFromHash);
  const lastGal = useRef(null);

  useEffect(() => {
    loadMeta().then(setMeta, e => setMetaErr(e.message));
    loadSiteSettings().then(setSite);
    const onHash = () => setGal(galFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  // coming back from a gallery: return to the gallery cards
  useEffect(() => {
    if (!gal && lastGal.current) requestAnimationFrame(() => document.getElementById('galleries')?.scrollIntoView());
    lastGal.current = gal;
  }, [gal]);
  const openGal = useCallback((name, sub) => { window.location.hash = galHash(name, sub); }, []);
  // switching tabs inside a gallery replaces the address, so Back still goes straight to the cards
  const switchSub = useCallback(sub => {
    setGal(g => {
      if (!g) return g;
      window.history.replaceState(null, '', window.location.pathname + window.location.search + galHash(g.name, sub));
      return { name: g.name, sub };
    });
  }, []);
  const closeGal = useCallback(() => {
    window.history.pushState(null, '', window.location.pathname + window.location.search);
    setGal(null);
  }, []);

  const startScan = useCallback(() => setScan({ mode: 'camera', n: Date.now() }), []);
  // Only offered when the camera can't be used (blocked or missing): pick a photo instead.
  const pickPhoto = useCallback(() => { if (fileRef.current) { fileRef.current.value = ''; fileRef.current.click(); } }, []);
  const closeScan = useCallback(() => setScan(null), []);
  const closeLb = useCallback(() => setLb(null), []);
  const openLb = useCallback((list, i) => setLb({ list, i }), []);

  const onResults = useCallback((selfies, data) => {
    const r = match(selfies, data);
    setRes({ ...r, index: data.index });
    setScan(null);
    window.scrollTo({ top: 0 });
  }, []);

  const home = () => { setRes(null); if (gal) closeGal(); window.scrollTo({ top: 0 }); };
  const showGal = !res && gal && site.open;

  return (
    <>
      <Backdrop paused={!!scan || !!lb} />
      <header className="nav">
        <div className="nav-in">
          <a className="brand" href="#top" onClick={e => { e.preventDefault(); home(); }}>
            {F.LOGO ? <img src={F.LOGO} alt="" /> : null}<span>{F.NAME || 'Culfest'} Photos</span>
          </a>
          <nav className="nav-links" aria-label="Main">
            {!res && !showGal && site.open && meta && galleries(meta).length ? <a className="nav-link" href="#galleries">Galleries</a> : null}
            {!res && !showGal && <a className="nav-link hide-sm" href="#how">How it works</a>}
          </nav>
        </div>
      </header>

      <main>
        {res ? (
          <Results res={res} index={res.index} onOpen={openLb} onAgain={home} />
        ) : showGal ? (
          <GalleryPage name={gal.name} subName={gal.sub} meta={meta} onOpen={openLb} onBack={closeGal} onSub={switchSub} />
        ) : (
          <>
            <Hero metaErr={metaErr} site={site} paused={!!scan || !!lb} onScan={startScan} />
            <Marquee meta={meta} />
            <HowItWorks />
            {site.open ? <Galleries meta={meta} onPick={openGal} /> : null}
            <Privacy />
            <Faq />
            {site.open ? <CtaBand onScan={startScan} /> : null}
          </>
        )}
      </main>
      <Footer />

      <input ref={fileRef} type="file" accept="image/*" hidden
        onChange={e => { const f = e.target.files && e.target.files[0]; if (f) setScan({ mode: 'upload', file: f, n: Date.now() }); }} />

      {scan && <ScanOverlay key={scan.n} mode={scan.mode} file={scan.file} onClose={closeScan} onResults={onResults} onPickPhoto={pickPhoto} />}
      {lb && <Lightbox list={lb.list} start={lb.i} index={res ? res.index : meta} onClose={closeLb} />}
    </>
  );
}
