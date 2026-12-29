import { useCallback, useEffect, useRef, useState } from 'react';
import Backdrop from './components/Backdrop.jsx';
import Hero from './components/Hero.jsx';
import Marquee from './components/Marquee.jsx';
import { HowItWorks, Galleries, GalleryPage, Privacy, Faq, CtaBand, Footer } from './components/Sections.jsx';
import ScanOverlay from './components/ScanOverlay.jsx';
import Results from './components/Results.jsx';
import Lightbox from './components/Lightbox.jsx';
import { F, galleries, loadMeta, loadSiteSettings, match, saveResults, loadResults } from './lib/photos.js';

export default function App() {
  const [meta, setMeta] = useState(null);
  const [metaErr, setMetaErr] = useState(null);
  const [scan, setScan] = useState(null);     // { mode: 'camera' | 'upload', file, n }
  const [res, setRes] = useState(null);       // { yes, index }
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
  // coming back from a gallery: return to the gallery cards (not when the logo was tapped: that goes to the top)
  const toTop = useRef(false);
  useEffect(() => {
    if (!gal && lastGal.current) {
      if (toTop.current) window.scrollTo({ top: 0 });
      else requestAnimationFrame(() => document.getElementById('galleries')?.scrollIntoView());
    }
    toTop.current = false;
    lastGal.current = gal;
  }, [gal]);
  const plainUrl = () => window.location.pathname + window.location.search;
  // Opening a gallery adds one history entry (marked gal), so the phone's Back button closes it.
  const openGal = useCallback((name, sub) => {
    window.history.pushState({ gal: true }, '', plainUrl() + galHash(name, sub));
    setGal({ name, sub: sub || '' });
  }, []);
  // switching tabs inside a gallery replaces the address, so Back still goes straight to the cards
  const switchSub = useCallback(sub => {
    setGal(g => {
      if (!g) return g;
      window.history.replaceState(window.history.state, '', plainUrl() + galHash(g.name, sub));
      return { name: g.name, sub };
    });
  }, []);
  // "← Back": step back in history when we opened the gallery ourselves (no loop with the phone's Back);
  // after a shared link there is nothing to go back to, so just show the main page.
  const closeGal = useCallback(top => {
    toTop.current = top === true;
    if (top !== true && window.history.state && window.history.state.gal) { window.history.back(); return; }
    window.history.replaceState(null, '', plainUrl());
    setGal(null);
  }, []);

  const startScan = useCallback(() => setScan({ mode: 'camera', n: Date.now() }), []);
  // Only offered when the camera can't be used (blocked or missing): pick a photo instead.
  const pickPhoto = useCallback(() => { if (fileRef.current) { fileRef.current.value = ''; fileRef.current.click(); } }, []);
  const closeScan = useCallback(() => setScan(null), []);

  /* The phone's Back button:
     - the photo viewer adds a history entry (state lb), so Back closes the viewer and nothing else;
     - the results live at #photos, so Back from them goes to the main page;
     - the results are also kept for this tab (saveResults), so after Back, a reload or an app's in-app
       browser they come back with "Back to your photos" instead of a new face scan. */
  const openLb = useCallback((list, i) => {
    window.history.pushState(Object.assign({}, window.history.state, { lb: true }), '', window.location.href);
    setLb({ list, i });
  }, []);
  const closeLb = useCallback(() => {
    if (window.history.state && window.history.state.lb) window.history.back();   // popstate below closes it
    else setLb(null);
  }, []);
  const [hashNow, setHashNow] = useState(window.location.hash);
  const showRes = useCallback((yes, index, push) => {
    setRes({ yes, index });
    if (push) window.history.pushState({ res: true }, '', plainUrl() + '#photos');
    setHashNow(window.location.hash);
    window.scrollTo({ top: 0 });
  }, []);
  useEffect(() => {
    // a reload while the viewer was open: forget its history mark (the viewer itself isn't open now)
    if (window.history.state && window.history.state.lb) window.history.replaceState(Object.assign({}, window.history.state, { lb: false }), '', window.location.href);
    // one handler for Back/Forward and address changes: the address (hashNow) and the screen change together,
    // so the "show kept results at #photos" check below never sees the old address with the results gone
    const onNav = () => {
      if (!(window.history.state && window.history.state.lb)) setLb(null);
      if (window.location.hash !== '#photos') setRes(null);
      setHashNow(window.location.hash);
    };
    window.addEventListener('popstate', onNav);
    window.addEventListener('hashchange', onNav);
    return () => { window.removeEventListener('popstate', onNav); window.removeEventListener('hashchange', onNav); };
  }, []);
  // back at #photos (Forward, or a reload of the results page): show the kept results again
  useEffect(() => {
    if (hashNow !== '#photos' || res || !meta) return;
    const kept = loadResults(meta);
    if (kept) setRes({ yes: kept.yes, index: meta });
    else window.history.replaceState(null, '', plainUrl());
  }, [hashNow, meta, res]);
  const kept = !res && meta ? loadResults(meta) : null;

  const onResults = useCallback((selfies, data) => {
    const r = match(selfies, data);
    saveResults(r.yes, data.index);
    setScan(null);
    showRes(r.yes, data.index, window.location.hash !== '#photos');
  }, [showRes]);

  const home = () => {
    setRes(null);
    if (window.location.hash === '#photos') window.history.replaceState(null, '', plainUrl());
    setHashNow(window.location.hash);
    if (gal) closeGal(true);
    window.scrollTo({ top: 0 });
  };
  const showGal = !res && gal && site.open;

  return (
    <>
      <Backdrop paused={!!scan || !!lb} />
      <header className="nav">
        <div className="nav-in">
          <a className="brand" href="#top" onClick={e => { e.preventDefault(); home(); }}>
            {F.LOGO ? <img src={F.LOGO} alt="" /> : null}<span>{F.NAME || 'Culfest'} Visuals</span>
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
          <GalleryPage name={gal.name} subName={gal.sub} meta={meta} metaErr={metaErr} onOpen={openLb} onBack={closeGal} onSub={switchSub} />
        ) : (
          <>
            {kept && kept.yes.length ? (
              <div className="back-res">
                <button type="button" className="btn btn-gold btn-sm" onClick={() => showRes(kept.yes, meta, true)}>
                  ← Back to your {kept.yes.length} photo{kept.yes.length === 1 ? '' : 's'}
                </button>
              </div>
            ) : null}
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
