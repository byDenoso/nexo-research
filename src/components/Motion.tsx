'use client';

import {usePathname} from 'next/navigation';
import {useEffect} from 'react';

export function MotionObserver() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.documentElement;
    const main = document.querySelector('main');
    const nav = document.querySelectorAll<HTMLAnchorElement>('.primary-nav a, .header-living');
    const chapters = new Map<Element, HTMLAnchorElement>();
    for (const link of nav) {
      const url = new URL(link.href);
      if (url.hash) {
        const section = document.getElementById(url.hash.slice(1))?.closest('[data-stream] > section');
        if (section) chapters.set(section, link);
        continue;
      }
      if (url.pathname === pathname) link.setAttribute('aria-current', 'page');
      else if (pathname.startsWith(url.pathname + '/')) link.setAttribute('aria-current', 'location');
    }

    // Use the same underline as keyboard navigation. A narrow band below the
    // fixed header tracks each chapter without measuring it on every scroll.
    let chapterObserver: IntersectionObserver | undefined;
    function observeChapters() {
      chapterObserver?.disconnect();
      if (!matchMedia('(min-width: 35rem)').matches) {
        chapters.forEach(link => link.removeAttribute('aria-current'));
        return;
      }
      const line = Math.max(0, Math.min(160, innerHeight - 2));
      chapterObserver = new IntersectionObserver(entries => {
        for (const entry of entries) {
          const link = chapters.get(entry.target)!;
          if (entry.isIntersecting) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        }
      }, {rootMargin: `-${line}px 0px -${Math.max(0, innerHeight - line - 1)}px 0px`});
      chapters.forEach((_, section) => chapterObserver!.observe(section));
    }
    if (chapters.size && 'IntersectionObserver' in window) {
      observeChapters();
      window.addEventListener('resize', observeChapters);
    }

    root.dataset.labMotion = '';
    const toc = Array.from(main?.querySelectorAll<HTMLAnchorElement>('.methods-index a[href^="#"], .research-index a[href^="#"], .research-story-index a[href^="#"], .about-layout nav a[href^="#"]') ?? [])
      .flatMap(link => {
        const target = document.getElementById(link.hash.slice(1));
        return target ? [{link, target}] : [];
      });
    let frame = 0;
    let currentLink: HTMLAnchorElement | undefined;
    let storyObserver: IntersectionObserver | undefined;
    function markSection() {
      frame = 0;
      const top = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
      let current = toc[0];
      for (const item of toc) {
        if (!item.target.isConnected) continue;
        const margin = parseFloat(getComputedStyle(item.target).scrollMarginTop) || 0;
        if (item.target.getBoundingClientRect().top <= top + margin + 8) current = item;
      }
      if (current?.link !== currentLink) {
        currentLink?.removeAttribute('aria-current');
        currentLink = current?.link;
        currentLink?.setAttribute('aria-current', 'location');
      }
    }
    function onScroll() {if (!frame) frame = requestAnimationFrame(markSection);}
    function observeStory() {
      storyObserver?.disconnect();
      const section = toc[0]?.target;
      if (!section) return;
      const top = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
      const margin = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
      const line = Math.max(0,Math.min(innerHeight-2, Math.round(top+margin+8)));
      storyObserver = new IntersectionObserver(markSection, {
        rootMargin: '-' + line + 'px 0px -' + Math.max(0, innerHeight-line-2) + 'px 0px'
      });
      toc.forEach(item => storyObserver!.observe(item.target));
      markSection();
    }
    if (toc.length && main?.querySelector('.research-story-index') && 'IntersectionObserver' in window) {
      observeStory();
      window.addEventListener('resize', observeStory);
    } else if (toc.length) {
      markSection();
      window.addEventListener('scroll', onScroll, {passive: true});
      window.addEventListener('resize', onScroll);
      window.addEventListener('hashchange', onScroll);
      // An entering section briefly changes its visual top without emitting a
      // scroll event. Recompute the outline once its real position settles.
      main?.addEventListener('animationend', onScroll);
      main?.addEventListener('animationcancel', onScroll);
    }

    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let observer: IntersectionObserver | undefined;
    let catalogueObserver: MutationObserver | undefined;
    const visited = new Set<HTMLElement>();
    // Animate meaningful, bounded units rather than every node in a document.
    // A single intersection observer is shared by the page and its footer.
    // Atlas chapters have their own observer. Document routes also animate
    // their sections when opened inside the reading slot.
    const selector = pathname.split('/').length === 2 ? 'article[id]' : [
      '.section-masthead', '.nx-observation > div', '.nx-observation > figure', '.nx-lead-copy', '.section-heading',
      '.model-lab > header', '.research-question h2', '.prose-nx h2', '.record-block h2', '.nx-index-title', '.motion-reveal',
      '.inst-log > li', '.inst-projects > li', '.family-section-title', '.atlas-intro h2', '.publication-strip', '.bibliography > li',
      '.external-references > header', '.external-references li', '.project-row', '.story-steps article', '.journal-stories > article',
      '.page-body > section > h2', '.home-card', '.home-card-copy', '.home-card-fig', '.observatory-call > div', '.observatory-call li',
      '.source-access-section', '.nx-paper-figure', '.cmb-copy', '.hl-head', '.record-block > header', '.family-chart-rows', '.activity-chart',
      '.telemetry', '.catalogue-note > :is(div, dl)', '.nx-filters', '.nx-question-index > li', '.results-more', '.empty-state',
      '.resource-routes a', '.inst-cite', '.inst-repos > li', '.inst-pre', '.inst-note', '.contact-card', '.brief-reading',
      '.record-provenance > h2', '.record-point', '.record-figure-caption', '.family-entry', '.result-card', '.pipeline-step',
      '.research-photo-card', '.editorial-featured-card', '.living-tabs', '.chapter-nav', '.area-filters',
      '.atlas-intro > p', '.expansion-story > header', '.experiment-note', '.lab-sources', '.lab-table',
      '.nx-fit-figure', '.record-rerun', 'article[id]', '.footer-inner > div', '.footer-links', '.footer-meta',
    ].join(', ');
    // Small, already visible secondary modules may fade on arrival, without
    // translating LCP content or positioning a chart/control incorrectly.
    const initialSelector = '.telemetry, .nx-filters, .resource-routes a, .contact-card, .living-tabs, .chapter-nav, .area-filters, .inst-repos > li, .inst-projects > li, .inst-log > li, .footer-inner > div, .footer-links, .footer-meta';
    const routeTitle = main?.querySelector<HTMLElement>('h1');
    const updateVisibility = () => {
      if (document.hidden) root.dataset.motionHidden = '';
      else delete root.dataset.motionHidden;
    };
    updateVisibility();
    document.addEventListener('visibilitychange', updateVisibility);

    function observe() {
      observer?.disconnect();
      catalogueObserver?.disconnect();
      if (motion.matches) {
        for (const element of visited) {
          delete element.dataset.scrollEnter;
          delete element.dataset.motionArrive;
        }
        if (routeTitle) delete routeTitle.dataset.routeEnter;
        return;
      }
      if (!main || !('IntersectionObserver' in window)) return;
      const settled = new WeakSet<Element>();
      const registered = new WeakSet<Element>();
      const inserted = new WeakSet<Element>();
      observer = new IntersectionObserver(entries => {
        let stagger = 0;
        for (const entry of entries) {
          const element = entry.target as HTMLElement;
          if (!element.isConnected) { observer?.unobserve(element); continue; }
          const first = !settled.has(element);
          settled.add(element);
          if (first && entry.boundingClientRect.bottom < 0) {
            observer?.unobserve(element);
            continue;
          }
          if (!entry.isIntersecting) continue;
          observer?.unobserve(element);
          if (first && !inserted.has(element) && !element.matches(initialSelector)) continue;
          visited.add(element);
          if (first) element.dataset.motionArrive = '';
          else element.dataset.scrollEnter = String(Math.min(stagger++, 2));
        }
      }, {threshold: 0, rootMargin: '0px 0px -3% 0px'});
      function register(element: HTMLElement, dynamicallyInserted = false) {
        // No duplicate traversal for re-ordered catalogue rows, or nested
        // targets which already move inside their nearest revealed section.
        if (registered.has(element) || visited.has(element) || element.parentElement?.closest(selector)) return;
        registered.add(element);
        if (dynamicallyInserted) inserted.add(element);
        observer?.observe(element);
      }
      for (const element of main.querySelectorAll<HTMLElement>(selector)) register(element);
      for (const element of document.querySelectorAll<HTMLElement>('.site-footer .footer-inner > div, .site-footer .footer-links, .site-footer .footer-meta')) register(element);
      // Filtering and pagination add real catalogue rows without changing the
      // pathname. Watch only that bounded content area, never the WebGL/SVG trees.
      const catalogue = main.querySelector('.nx-catalogue-content');
      if (catalogue && 'MutationObserver' in window) {
        catalogueObserver = new MutationObserver(records => {
          for (const element of visited) {
            if (!element.isConnected) {
              visited.delete(element);
              observer?.unobserve(element);
            }
          }
          for (const record of records) {
            for (const node of record.removedNodes) {
              if (!(node instanceof HTMLElement) || node.isConnected) continue;
              if (registered.has(node)) observer?.unobserve(node);
              for (const element of node.querySelectorAll<HTMLElement>('.nx-question-index > li, .results-more, .empty-state')) observer?.unobserve(element);
            }
            for (const node of record.addedNodes) {
              if (!(node instanceof HTMLElement)) continue;
              if (node.matches('.nx-question-index > li, .results-more, .empty-state')) register(node, true);
              for (const element of node.querySelectorAll<HTMLElement>('.nx-question-index > li, .results-more, .empty-state')) register(element, true);
            }
          }
        });
        catalogueObserver.observe(catalogue, {childList: true, subtree: true});
      }
    }

    if (routeTitle && !motion.matches) routeTitle.dataset.routeEnter = '';
    observe();
    motion.addEventListener('change', observe);
    return () => {
      motion.removeEventListener('change', observe);
      document.removeEventListener('visibilitychange', updateVisibility);
      observer?.disconnect();
      catalogueObserver?.disconnect();
      for (const element of visited) {
        delete element.dataset.scrollEnter;
        delete element.dataset.motionArrive;
      }
      if (routeTitle) delete routeTitle.dataset.routeEnter;
      cancelAnimationFrame(frame);
      storyObserver?.disconnect();
      window.removeEventListener('resize', observeStory);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('hashchange', onScroll);
      main?.removeEventListener('animationend', onScroll);
      main?.removeEventListener('animationcancel', onScroll);
      for (const {link} of toc) link.removeAttribute('aria-current');
      chapterObserver?.disconnect();
      window.removeEventListener('resize', observeChapters);
      nav.forEach(link => link.removeAttribute('aria-current'));
      delete root.dataset.labMotion;
      delete root.dataset.motionHidden;
    };
  }, [pathname]);
  return null;
}

export function CountUp({value, locale, digits=0}: {value:number; locale:string; digits?:number; duration?:number}) {
  return <span className="count-up">{new Intl.NumberFormat(locale,{minimumFractionDigits:digits,maximumFractionDigits:digits}).format(value)}</span>;
}
