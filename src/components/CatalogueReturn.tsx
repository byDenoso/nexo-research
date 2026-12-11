'use client';

import Link from 'next/link';
import {useEffect, useState} from 'react';
import type {Locale} from '@/lib/i18n';

export function CatalogueReturn({locale}: {locale: Locale}) {
  const [search, setSearch] = useState('');
  useEffect(() => {
    try {
      const stored = sessionStorage.getItem('nexo:results');
      if (stored) setSearch('?' + new URLSearchParams(stored).toString());
    } catch { /* The catalogue still works without session storage. */ }
  }, []);
  return <Link className="text-link record-back" href={'/'+locale+'/results'+search} prefetch={false}>
    ← {search ? (locale==='pt'?'Voltar à busca':'Back to search') : (locale==='pt'?'Todas as perguntas':'All questions')}
  </Link>;
}
