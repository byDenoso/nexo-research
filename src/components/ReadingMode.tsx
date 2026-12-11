'use client';

import {useId,useState,type ReactNode} from 'react';
import type {Locale} from '@/lib/i18n';

export function ReadingMode({locale,children,technical}: {locale:Locale;children:ReactNode;technical:ReactNode}) {
  const [full,show]=useState(false);
  const id=useId(), pt=locale==='pt';
  return <>
    <div className="reading-mode" role="group" aria-label={pt?'Modo de leitura':'Reading mode'}>
      <button type="button" aria-pressed={!full} aria-controls={id} onClick={()=>show(false)}>{pt?'Visão geral':'Overview'}</button>
      <button type="button" aria-pressed={full} aria-controls={id} onClick={()=>show(true)}>{pt?'Leitura técnica':'Technical view'}</button>
    </div>
    <div id={id} className="reading-text" key={String(full)}>{full?technical:children}</div>
  </>;
}
