'use client';
import {useEffect, useRef, type MouseEvent} from 'react';
import {usePathname} from 'next/navigation';
import type {Locale} from '@/lib/i18n';
import catalogue from '../../data/generated/catalogue-translations.json';
import {translatedPaths} from '@/lib/navigation-redirects';
import {localeCookie} from '@/lib/locale-preference';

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
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
    };
  }, [path]);
  function choose(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button > 1) return;
    event.currentTarget.href = path + location.search + location.hash;
    document.cookie = `${localeCookie}=${target}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
  }
  return <a ref={link} href={path} hrefLang={language} lang={language} className="btn header-control language-switch"
    aria-label={(locale === 'pt' ? 'Idioma' : 'Language') + ': ' + target.toUpperCase()}
    onClick={choose} onAuxClick={choose}>{target.toUpperCase()}</a>;
}
