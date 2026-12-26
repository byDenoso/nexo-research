'use client';

import {useEffect} from 'react';
import type {Locale} from '@/lib/i18n';
import {href} from '@/lib/seo';

export function ExpansionBookmark({locale}: {locale: Locale}) {
  useEffect(() => {
    const followBookmark = () => {
      if (location.pathname===href(locale) && location.hash === '#expansao-em-etapas') {
        location.replace(href(locale, '/resultado-vivo') + location.search + location.hash);
      }
    };
    followBookmark();
    window.addEventListener('hashchange', followBookmark);
    return () => window.removeEventListener('hashchange', followBookmark);
  }, [locale]);
  return null;
}
