'use client';

import Link from 'next/link';
import {useEffect, useState} from 'react';
import {MAIN_OF} from '@/lib/main-questions';
import type {Locale} from '@/lib/i18n';

export function CatalogueReturn({locale, familyKey}: {locale: Locale; familyKey?: string}) {
  const [search, setSearch] = useState('');
  useEffect(() => {
    try {
      const stored = sessionStorage.getItem('nexo:results');
      const groups = sessionStorage.getItem('nexo:result-groups');
      const belongs = !familyKey || !groups || JSON.parse(groups).includes(MAIN_OF[familyKey] ?? familyKey);
      setSearch(stored && belongs ? '?' + new URLSearchParams(stored).toString() : '');
    } catch { /* The catalogue still works without session storage. */ }
  }, [familyKey]);
  return <Link className="text-link record-back" href={'/'+locale+'/results'+search} prefetch={false}
    onNavigate={() => {
      if (!familyKey) return;
      try { sessionStorage.setItem('nexo:return-family', MAIN_OF[familyKey] ?? familyKey); }
      catch { /* The URL still restores the query. */ }
    }}>
    ← {search ? (locale==='pt'?'Voltar à busca':'Back to search') : (locale==='pt'?'Todas as perguntas':'All questions')}
  </Link>;
}
