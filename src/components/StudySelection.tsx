'use client';

import {createContext, useContext, useState, type ReactNode} from 'react';
import Link from 'next/link';
import {Arrow} from './Arrow';
import {instruments, type Topic} from '@/lib/astro-week';
import type {Locale} from '@/lib/i18n';

export type Field = Topic | 'desi';
type Selection = {field:Field; topic:Topic; choose:(field:Field)=>void};
const Study = createContext<Selection | null>(null);
export function useStudy() {
  const selection = useContext(Study);
  if (!selection) throw new Error('StudyProvider is missing');
  return selection;
}

// One selection changes the introduction, the atlas and the finding together.
// The overlay responds to the pointer independently of the scientific data.
export function StudyProvider({children}:{children:ReactNode}) {
  const [topic,setTopic] = useState<Topic>('tnos');
  const [cosmology,showCosmology] = useState(false);
  // Looking at DESI leaves the last astrophysics result open below the atlas.
  function choose(field:Field) {
    showCosmology(field==='desi');
    if(field!=='desi') setTopic(field);
  }
  return <Study.Provider value={{field:cosmology?'desi':topic,topic,choose}}>{children}</Study.Provider>;
}

export function StudyIntro({copy}:{copy:Record<Field,string>}) {
  const {field}=useStudy();
  // Reserve the tallest paragraph so that the switcher stays under the finger.
  return Object.entries(copy).map(([key,text])=>
    <span key={key} aria-hidden={field!==key}>{text}</span>);
}

const titles = {
  pt: {
    tnos:['Sistema Solar','Além de','Netuno'],
    quadruples:['Sistemas múltiplos','Quatro','estrelas?'],
    'dusty-giants':['Evolução estelar','Gigantes','com poeira'],
    'compact-red':['Galáxias distantes','O Universo','jovem'],
    desi:['Cosmologia','A expansão','cósmica']
  },
  en: {
    tnos:['Solar System','Beyond','Neptune'],
    quadruples:['Multiple stars','Four stars','in one dot?'],
    'dusty-giants':['Stellar evolution','Dusty','giants'],
    'compact-red':['Distant galaxies','The early','Universe'],
    desi:['Cosmology','Cosmic','expansion']
  }
} as const;

export function StudyHeadline({locale}:{locale:Locale}) {
  const {field}=useStudy();
  const [,first,last]=titles[locale][field];
  return <>{first}{' '}<span key={field}>{last}</span></>;
}

export function StudyKicker({locale}:{locale:Locale}) {
  const {field}=useStudy();
  return <>{titles[locale][field][0]} <span>/</span> {field==='desi'?'DESI':instruments[field]}</>;
}

export function studyPath(locale:Locale, field:Field){
  return '/'+locale+(field==='desi'?'/observatorio#estruturas':'/campaigns/'+field);
}

export function StudyLink({locale,className}:{locale:Locale;className:string|undefined}) {
  const {field}=useStudy();
  const pt=locale==='pt';
  return <Link href={studyPath(locale,field)} className={className} prefetch={false} data-study-link>
    {field==='desi'?(pt?'Ver mapa':'View map'):(pt?'Ver estudo':'View study')} <Arrow/>
  </Link>;
}
