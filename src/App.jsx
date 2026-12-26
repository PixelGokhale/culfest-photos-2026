import { useCallback, useEffect, useRef, useState } from 'react';
import Backdrop from './components/Backdrop.jsx';
import Hero from './components/Hero.jsx';
import Marquee from './components/Marquee.jsx';
import { HowItWorks, Privacy, Faq, CtaBand, Footer } from './components/Sections.jsx';
import ScanOverlay from './components/ScanOverlay.jsx';
import Results from './components/Results.jsx';
import Lightbox from './components/Lightbox.jsx';
import { F, loadMeta, loadSiteSettings, match } from './lib/photos.js';

export default function App() {
  const [meta, setMeta] = useState(null);
  const [metaErr, setMetaErr] = useState(null);
  const [scan, setScan] = useState(null);     // { mode: 'camera' | 'upload', file, n }
  const [res, setRes] = useState(null);       // { yes, maybe, index }
  const [lb, setLb] = useState(null);         // { list, i }
  const fileRef = useRef(null);

  const [site, setSite] = useState({ open: true, notice: '' });   // from the Admin portal's 📸 Photos tab

  useEffect(() => {
    loadMeta().then(setMeta, e => setMetaErr(e.message));
    loadSiteSettings().then(setSite);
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

  const home = () => { setRes(null); window.scrollTo({ top: 0 }); };

  return (
    <>
      <Backdrop paused={!!scan || !!lb} />
      <header className="nav">
        <div className="nav-in">
          <a className="brand" href="#top" onClick={e => { e.preventDefault(); home(); }}>
            {F.LOGO ? <img src={F.LOGO} alt="" /> : null}<span>{F.NAME || 'Culfest'} Photos</span>
          </a>
          <nav className="nav-links" aria-label="Main">
            {!res && <a className="nav-link hide-sm" href="#how">How it works</a>}
          </nav>
        </div>
      </header>

      <main>
        {res ? (
          <Results res={res} index={res.index} onOpen={openLb} onAgain={home} />
        ) : (
          <>
            <Hero metaErr={metaErr} site={site} paused={!!scan || !!lb} onScan={startScan} />
            <Marquee meta={meta} />
            <HowItWorks />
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
