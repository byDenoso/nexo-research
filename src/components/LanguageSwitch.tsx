'use client';
import {useEffect, useRef, type MouseEvent} from 'react';
import {usePathname} from 'next/navigation';
import type {Locale} from '@/lib/i18n';
import catalogue from '../../data/generated/catalogue-translations.json';
import {translatedPaths} from '@/lib/navigation-redirects';
import {localeCookie} from '@/lib/locale-preference';

// Use a shared section key across locales. URLs and hashes have priority.
const readingPosition = 'nexo:language-position';
function rememberPosition(path:string) {
  try {
    sessionStorage.removeItem(readingPosition);
    if (location.hash || scrollY < 96) return;
    const sections = document.querySelectorAll<HTMLElement>('main :is(section,article,li,h2,figure,div)[id]:not([id^="_"])');
    const anchor = [...sections].filter(node=>node.offsetHeight && node.getBoundingClientRect().bottom>96)
      .sort((a,b)=>Math.abs(a.getBoundingClientRect().top-96)-Math.abs(b.getBoundingClientRect().top-96))[0];
    if (anchor && anchor.getBoundingClientRect().top < innerHeight) {
      sessionStorage.setItem(readingPosition,JSON.stringify({path,id:anchor.id,offset:anchor.getBoundingClientRect().top}));
    }
  } catch { /* Storage may be disabled. */ }
}
const translations = [...Object.entries(translatedPaths).map(([pt, en]) => ({pt, en})), ...catalogue];

export function LanguageSwitch({locale}: {locale: Locale}) {
  const target = locale === 'pt' ? 'en' : 'pt';
  const language = target === 'pt' ? 'pt-BR' : 'en';
  const pathname = usePathname().replace(/^\/(?:pt|en)(?=\/|$)/, '');
  const selection = translations.find(entry => entry[locale] === pathname);
  const path = '/' + target + (selection?.[target] ?? pathname);
  const link = useRef<HTMLAnchorElement>(null);
  // Search and fragment belong to the current document, including client-only filters and anchors.
  useEffect(() => {
    function sync() {
      link.current?.setAttribute('href', path + location.search + location.hash);
    }
    sync();
    let frame = 0;
    try {
      const saved = JSON.parse(sessionStorage.getItem(readingPosition) ?? 'null');
      sessionStorage.removeItem(readingPosition);
      if (saved?.path === location.pathname && !location.hash) {
        frame = requestAnimationFrame(() => {
          frame = requestAnimationFrame(() => {
            const el = document.getElementById(saved.id);
            if (el && el.offsetHeight && scrollY === 0) {
              window.scrollBy({top:el.getBoundingClientRect().top - saved.offset,behavior:'instant'});
            }
          });
        });
      }
    } catch { /* The link works independently of remembered position. */ }
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
    };
  }, [path]);
  function choose(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button > 1) return;
    if (!event.button && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) rememberPosition(path);
    event.currentTarget.href = path + location.search + location.hash;
    document.cookie = `${localeCookie}=${target}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
  }
  return <a ref={link} href={path} hrefLang={language} lang={language} className="btn header-control language-switch"
    aria-label={(locale === 'pt' ? 'Idioma' : 'Language') + ': ' + target.toUpperCase()}
    onClick={choose} onAuxClick={choose}>{target.toUpperCase()}</a>;
}
