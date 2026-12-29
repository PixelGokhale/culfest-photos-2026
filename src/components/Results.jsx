import { useState } from 'react';
import AnimatedContent from '../reactbits/AnimatedContent.jsx';
import SplitText from '../reactbits/SplitText.jsx';
import PhotoGrid from './PhotoGrid.jsx';
import { byAlbum, downloadZip } from '../lib/photos.js';

/** "We found N photos of you": fest photos in one grid (days are never shown), gallery photos under the
    gallery's name, with download-all and "Might be you". */
export default function Results({ res, index, onOpen, onAgain }) {
  const { yes, maybe } = res;
  const [zipLabel, setZipLabel] = useState('');
  const groups = byAlbum(yes, index);
  const shown = [...groups.values()].flat();   // the order on screen, so the viewer's ‹ › follow it

  const zip = async () => {
    setZipLabel('Preparing…');
    try {
      const r = await downloadZip(yes, index, (k, n) => setZipLabel(`Preparing ${k}/${n}…`));
      const missed = yes.length - r.got;
      const notes = [];
      if (r.parts > 1) notes.push(`Your photos were saved as ${r.parts} zip files (big sets are split so your phone doesn't run out of memory).`);
      if (missed) notes.push(`${missed} photo${missed === 1 ? '' : 's'} couldn't be downloaded. Open ${missed === 1 ? 'it' : 'them'} and use ⬇ Download.`);
      if (r.reduced) notes.push(`${r.reduced} photo${r.reduced === 1 ? ' is' : 's are'} a smaller copy because the original couldn't be reached. Open ${r.reduced === 1 ? 'it' : 'them'} and use ⬇ Download for full quality.`);
      if (notes.length) alert(notes.join('\n\n'));
    } catch (e) { alert('Download failed: ' + e.message); }
    setZipLabel('');
  };

  const title = yes.length ? `We found ${yes.length} photo${yes.length === 1 ? '' : 's'} of you` : 'No confident matches';

  return (
    <section className="results">
      <div className="container">
        <div className="res-head">
          <div>
            <span className="eyebrow">Your photos</span>
            <SplitText tag="h2" className="h2" text={title + (yes.length ? ' 🎉' : '')} splitType="words" delay={60} duration={0.9} trigger="load" textAlign="left" />
          </div>
          <AnimatedContent trigger="mount" distance={16} delay={0.2} className="res-acts">
            {yes.length ? <button type="button" className="btn btn-gold btn-sm" onClick={zip} disabled={!!zipLabel}>{zipLabel || '⬇ Download all'}</button> : null}
            <button type="button" className="btn btn-ghost btn-sm" onClick={onAgain}>↺ Scan again</button>
          </AnimatedContent>
        </div>

        {yes.length ? (
          [...groups.entries()].map(([a, list]) => (
            <div key={a}>
              {a && groups.size > 1 ? <h3 className="album-h">{a}<small>{list.length} photo{list.length === 1 ? '' : 's'}</small></h3> : null}
              <PhotoGrid list={list} index={index} onOpen={(_, i) => onOpen(shown, shown.indexOf(list[i]))} />
            </div>
          ))
        ) : (
          <div className="notice info empty">
            We couldn't find a confident match. Check <b>Might be you</b> below, or scan again in good light, facing the camera without glasses or a mask.
          </div>
        )}

        {maybe.length ? (
          <details className="maybe" open={!yes.length}>
            <summary>Might be you ({maybe.length})</summary>
            <PhotoGrid list={maybe} index={index} onOpen={onOpen} />
          </details>
        ) : null}
      </div>
    </section>
  );
}
