'use client';

import {useLayoutEffect, useRef} from 'react';
import calibration from '../../public/downloads/calibration-models.json';

export const plotX = (mmag: number) => 52 + 490 * mmag / 60;
export const plotY = (gain: number) => 196 - 168 * gain / 15;
const mix = (a: number, b: number, t: number) => a + (b-a) * t;

// Only the visual cursor traverses the line segments. Labels and tables show fitted points.
function cursorPath(position: number) {
  const left = Math.floor(position);
  const a = calibration.points[left]!;
  const b = calibration.points[Math.min(left + 1, calibration.points.length-1)]!;
  const t = position - left;
  const x = plotX(mix(a.mmag, b.mmag, t));
  return {x, cplY: plotY(mix(a.cpl, b.cpl, t)), edeY: plotY(mix(a.ede, b.ede, t))};
}

export function CalibrationCursor({index}: {index: number}) {
  const root = useRef<SVGGElement>(null);
  const cpl = useRef<SVGCircleElement>(null);
  const ede = useRef<SVGCircleElement>(null);
  const span = useRef<SVGPathElement>(null);
  const position = useRef(index);
  const initial = useRef(cursorPath(index)).current;

  useLayoutEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const start = position.current;
    if (start === index) return;
    let animation = 0;
    const began = performance.now();
    const duration = Math.min(440, 150 + Math.abs(index-start)*45);

    function draw(value: number) {
      const {x, cplY, edeY} = cursorPath(value);
      root.current?.setAttribute('transform', 'translate(' + x + ' 0)');
      cpl.current?.setAttribute('cy', String(cplY));
      ede.current?.setAttribute('cy', String(edeY));
      span.current?.setAttribute('d', 'M0 ' + cplY + 'V' + edeY);
      position.current = value;
    }
    function finish() {
      cancelAnimationFrame(animation);
      draw(index);
    }
    function frame(now: number) {
      const progress = Math.min(1, Math.max(0, (now-began)/duration));
      draw(progress === 1 ? index : mix(start, index, 1-(1-progress)**3));
      if (progress < 1) animation = requestAnimationFrame(frame);
    }
    if (media.matches || document.hidden) { finish(); return; }
    animation = requestAnimationFrame(frame);
    media.addEventListener('change', finish);
    document.addEventListener('visibilitychange', finish);
    return () => {
      cancelAnimationFrame(animation);
      media.removeEventListener('change', finish);
      document.removeEventListener('visibilitychange', finish);
    };
  }, [index]);

  return <g className="calibration-cursor" ref={root} aria-hidden="true" transform={'translate(' + initial.x + ' 0)'}>
    <path className="plot-guide" d="M0 24V196"/>
    <path ref={span} className="calibration-span" d={'M0 ' + initial.cplY + 'V' + initial.edeY}/>
    <circle ref={cpl} className="plot-cpl" cy={initial.cplY} r="6"/>
    <circle ref={ede} className="plot-ede" cy={initial.edeY} r="6"/>
  </g>;
}
