'use client';

import {useEffect, useRef, type ReactNode} from 'react';
import type {gsap} from 'gsap';
import styles from './SimulationGuide.module.css';

// Keep the server-rendered figure, both counts and the export controls intact.
// Hovering links each annotation to the corresponding symbols. Nothing needs JavaScript to be readable.
export function SimulationGuide({children, className = ''}: {children: ReactNode; className?: string}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const figure = ref.current;
    if (!figure || typeof IntersectionObserver !== 'function' || typeof matchMedia !== 'function') return;
    const note = figure.querySelector<HTMLElement>(':scope > figcaption > span');
    const rows = figure.querySelectorAll(':scope > ul > li');
    if (!note || rows.length !== 2) return;
    const cues = new Map<Element, HTMLElement[]>([[note, [note]]]);
    for (const row of rows) {
      const pair = Array.from(row.querySelectorAll<HTMLElement>(':scope > strong, :scope > b'));
      if (pair.length !== 2) return;
      cues.set(row, pair);
    }

    const motion = matchMedia('screen and (prefers-reduced-motion: no-preference)');
    if (typeof motion.addEventListener !== 'function') return;
    const visible = new Set<Element>();
    let stopped = false, revision = 0;
    let active: Element | undefined;
    let bundle: Promise<typeof import('gsap')> | undefined;
    let timeline: gsap.core.Timeline | undefined;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting || entry.intersectionRatio <= 0.25) visible.delete(entry.target);
        else if (entry.intersectionRatio >= 0.75) visible.add(entry.target);
      }
      void sync();
    }, {threshold: [0, 0.25, 0.75]});

    function release() {
      // Imports cannot be aborted. Invalidate the continuation even on rapid re-entry.
      revision++;
      active = undefined;
      timeline?.revert();
      timeline = undefined;
    }

    function stop() {
      if (stopped) return;
      stopped = true;
      observer.disconnect();
      motion.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
      release();
    }

    function advance() {
      if (!active) return;
      observer.unobserve(active);
      cues.delete(active);
      visible.delete(active);
      if (!cues.size) return stop();
      release();
      void sync();
    }

    const allowed = () => motion.matches && !document.hidden && figure.isConnected;
    async function sync() {
      if (stopped) return;
      if (active && (!allowed() || !visible.has(active))) release();
      if (active || !allowed()) return;
      const cue = Array.from(cues).find(([anchor]) => visible.has(anchor));
      if (!cue) return;
      const [anchor, targets] = cue;
      active = anchor;
      const ticket = revision;
      try {
        const {gsap} = await (bundle ??= import('gsap'));
        if (ticket !== revision || stopped) return;
        if (!allowed() || !visible.has(anchor)) return release();
        timeline = gsap.timeline({onComplete: advance});
        timeline.fromTo(targets, {'--nx-guide-x': 0, '--nx-guide-a': 1}, {
          '--nx-guide-x': 1, duration: 0.36, ease: 'power2.out', stagger: 0.18, immediateRender: false
        }).to(targets, {'--nx-guide-a': 0, duration: 0.22, ease: 'sine.in'}, '+=0.28');
      } catch {
        // An unavailable optional chunk must never block the article.
        if (ticket === revision) stop();
      }
    }

    motion.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    for (const anchor of cues.keys()) observer.observe(anchor);
    return stop;
  }, []);

  return <figure ref={ref} className={className + ' ' + styles.guide}>{children}</figure>;
}
