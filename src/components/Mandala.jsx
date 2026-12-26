import { useMemo, useRef } from 'react';
import { gsap } from 'gsap';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(DrawSVGPlugin, useGSAP);

/* A hand-built line-art mandala (rangoli style), drawn with SVG.
   Each ring is its own <svg> layer so it can spin as a single GPU-composited image:
   phones never redraw hundreds of paths per frame. */

const P = (r, deg) => { const a = (deg - 90) * Math.PI / 180; return [r * Math.cos(a), r * Math.sin(a)]; };
const pt = ([x, y]) => x.toFixed(1) + ' ' + y.toFixed(1);

function petal(r1, r2, hw, deg, bulge = 0.55) {
  const m = r1 + (r2 - r1) * bulge;
  return `M${pt(P(r1, deg))} Q${pt(P(m, deg - hw))} ${pt(P(r2, deg))} Q${pt(P(m, deg + hw))} ${pt(P(r1, deg))}Z`;
}
function scallop(r, out, a, span) {
  return `M${pt(P(r, a))} Q${pt(P(out, a + span / 2))} ${pt(P(r, a + span))}`;
}
const range = n => Array.from({ length: n }, (_, i) => i);

/* Ring layers, centre outwards. spin: degrees per second (+ clockwise, − anticlockwise). */
function buildRings(detail) {
  const rings = [];
  rings.push({ spin: 6, lines: [
    { c: 38 }, { c: 46 },
    ...range(8).map(i => ({ d: petal(46, 112, 17, i * 45) })),
    ...range(8).map(i => ({ d: petal(58, 92, 8, i * 45 + 22.5) }))
  ], dots: range(16).map(i => ({ at: P(124, i * 22.5), r: 3.2 })) });

  rings.push({ spin: -4, lines: [
    { c: 136 },
    ...range(16).map(i => ({ d: petal(136, 208, 9.5, i * 22.5) })),
    ...range(16).map(i => ({ d: petal(142, 184, 5, i * 22.5 + 11.25) })),
    { c: 216 }, { c: 223 }
  ] });

  rings.push({ spin: 3, lines: [
    ...range(32).map(i => ({ d: scallop(223, 246, i * 11.25, 11.25) })),
    ...range(24).map(i => ({ d: petal(262, 352, 6.2, i * 15) })),
    ...range(24).map(i => ({ d: petal(270, 322, 2.6, i * 15 + 7.5) }))
  ], dots: range(32).map(i => ({ at: P(254, i * 11.25 + 5.6), r: 2.4 })) });

  if (detail > 1) {
    rings.push({ spin: -2, lines: [
      { c: 362 }, { c: 370, dash: '2 7' },
      ...range(36).map(i => ({ d: petal(372, 442, 4.4, i * 10) })),
      ...range(36).map(i => ({ d: scallop(442, 456, i * 10 - 5, 10) })),
      { c: 470 }
    ], dots: range(72).map(i => ({ at: P(462, i * 5), r: 1.5 })) });
  }
  return rings;
}

/**
 * <Mandala size="min(980px, 150vw)" detail={2} draw spinning />
 * draw: line-drawing intro (once). spinning: slow continuous rotation of each ring. paused: freeze.
 */
export default function Mandala({ className = '', style, detail = 2, draw = false, spinning = true, paused = false, color = 'var(--gold)', stroke = 1.6 }) {
  const ref = useRef(null);
  const spins = useRef([]);
  const rings = useMemo(() => buildRings(detail), [detail]);
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  useGSAP(() => {
    if (reduce) return;
    const layers = gsap.utils.toArray('.md-layer', ref.current);
    if (draw) {
      const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } });
      layers.forEach((layer, k) => {
        tl.fromTo(layer.querySelectorAll('.md-line'), { drawSVG: '50% 50%' }, { drawSVG: '0% 100%', duration: 1.5, stagger: { amount: 0.6, from: 'random' } }, k * 0.22);
        const dots = layer.querySelectorAll('.md-dot');
        if (dots.length) tl.from(dots, { scale: 0, transformOrigin: '50% 50%', duration: 0.5, ease: 'back.out(3)', stagger: { amount: 0.5 } }, k * 0.22 + 0.7);
      });
    }
    if (spinning) {
      spins.current = layers.map((layer, k) => {
        const s = rings[k].spin;
        return gsap.to(layer, { rotation: s > 0 ? 360 : -360, duration: 360 / Math.abs(s), ease: 'none', repeat: -1 });
      });
    }
  }, { scope: ref, dependencies: [detail, draw, spinning] });

  useGSAP(() => { spins.current.forEach(t => (paused ? t.pause() : t.resume())); }, { dependencies: [paused] });

  return (
    <div ref={ref} className={'mandala ' + className} style={style} aria-hidden="true">
      {rings.map((ring, k) => (
        <svg key={k} className="md-layer" viewBox="-500 -500 1000 1000" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
          {ring.lines.map((l, i) => (l.c
            ? <circle key={i} className={l.dash ? 'md-dash' : 'md-line'} r={l.c} strokeDasharray={l.dash} />
            : <path key={i} className="md-line" d={l.d} />))}
          {(ring.dots || []).map((d, i) => <circle key={'d' + i} className="md-dot" cx={d.at[0].toFixed(1)} cy={d.at[1].toFixed(1)} r={d.r} fill={color} stroke="none" />)}
        </svg>
      ))}
    </div>
  );
}
