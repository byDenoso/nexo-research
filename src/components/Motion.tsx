'use client';

import {usePathname} from 'next/navigation';
import {useEffect} from 'react';

const chapterByRoute: Readonly<Record<string, string>> = {
  research: 'research',
  results: 'catalogue',
  observatorio: 'observatory',
  'resultado-vivo': 'experiment',
  'live-result': 'experiment',
  methods: 'method',
  data: 'archive',
  code: 'code',
  conhecimento: 'knowledge',
  knowledge: 'knowledge',
  projects: 'projects',
  updates: 'updates',
  publications: 'bibliography',
  about: 'institute',
  autor: 'profile',
  author: 'profile',
  contact: 'contact',
};

function chapterFor(pathname: string) {
  const [, , section, page] = pathname.split('/');
  if (!section) return 'cover';
  if (section === 'research' && page) return 'research-line';
  if (section === 'results' && page === 'families') return 'family';
  if (section === 'results' && page && page !== 'page') return 'record';
  return chapterByRoute[section] ?? 'index';
}

export function MotionObserver() {
  const pathname = usePathname();

  useEffect(() => {
    const root = document.documentElement;
    const main = document.querySelector('main');
    root.dataset.labMotion = '';
    if (main) main.dataset.motionChapter = chapterFor(pathname);
    const nav = document.querySelectorAll<HTMLAnchorElement>('.primary-nav a, .header-living');
    for (const link of nav) {
      const url = new URL(link.href);
      if (url.pathname === pathname) link.setAttribute('aria-current', 'page');
      else if (pathname.startsWith(url.pathname + '/')) link.setAttribute('aria-current', 'location');
    }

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
      const line = Math.min(innerHeight-2, Math.round(top+margin+8));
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
    }

    const updateVisibility = () => {
      if (document.hidden) root.dataset.motionHidden = '';
      else delete root.dataset.motionHidden;
    };
    updateVisibility();
    document.addEventListener('visibilitychange', updateVisibility);

    return () => {
      document.removeEventListener('visibilitychange', updateVisibility);
      cancelAnimationFrame(frame);
      storyObserver?.disconnect();
      window.removeEventListener('resize', observeStory);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('hashchange', onScroll);
      if (main) delete main.dataset.motionChapter;
      for (const {link} of toc) link.removeAttribute('aria-current');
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
