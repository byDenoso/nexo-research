'use client';

import {createContext, useContext, useLayoutEffect, useRef, useState, type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {usePathname} from 'next/navigation';
import Link from 'next/link';
import {topics} from '@/lib/astro-week';
import type {Locale} from '@/lib/i18n';

const InFlow = createContext(false);

export function StandaloneOnly({children}:{children:ReactNode}){
  return useContext(InFlow)?null:children;
}

export function CoverTitle({children}:{children:ReactNode}){
  return usePathname().split('/').length===2 ? <h1 className="sr-only">{children}</h1> : null;
}

function position(path:string) {
  const [, ,section,study]=path.split('/');
  if(!section)return null;
  if(section==='campaigns')return topics.some(t=>t===study)?'week':'campaigns';
  if(section==='observatorio'||section==='research')return 'observing-title';
  if(section==='results')return 'archive';
  return 'library-heading';
}

export function ReadingSlot({at}:{at:NonNullable<ReturnType<typeof position>>}) {
  return <div data-slot={at}/>;
}

// A soft navigation retains the stream. Keep Next's route context intact while
// placing its live article immediately after the corresponding section.
export function ReadingFlow({children,locale}:{children:ReactNode;locale:Locale}) {
  const path=usePathname();
  const at=position(path);
  const [places,setPlaces]=useState<Map<string,HTMLElement>>();
  const box=useRef<HTMLDivElement>(null);
  const origin=useRef<HTMLAnchorElement|null>(null);
  // Keep a reader's place even when a detail was opened far down the archive.
  useLayoutEffect(()=>{
    function remember(event:MouseEvent){
      if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.button)return;
      const link=event.target instanceof Element?event.target.closest('a'):null;
      if(!link||link.closest('[data-reading-slot]'))return;
      origin.current=link.closest('[data-stream]')?link:null;
    }
    document.addEventListener('click',remember,true);
    return ()=>document.removeEventListener('click',remember,true);
  },[]);
  useLayoutEffect(()=>{
    if(!at){
      const slots=document.querySelectorAll<HTMLElement>('[data-stream] [data-slot]');
      setPlaces(new Map(Array.from(slots,e=>[e.dataset.slot!,e])));
    }
  },[at]);
  const place=at&&places?.get(at);
  useLayoutEffect(()=>{
    if(!place){
      const from=origin.current;
      if(!at&&from?.isConnected&&from.closest('#archive')&&(!location.hash||location.hash==='#archive')){
        origin.current=null;
        const frame=requestAnimationFrame(()=>{
          from.focus({preventScroll:true});
          from.scrollIntoView({block:'center',behavior:'instant'});
        });
        return ()=>cancelAnimationFrame(frame);
      }
      return;
    }
    const frame=requestAnimationFrame(()=>{
      const el=box.current;
      if(!el)return;
      const target=document.getElementById(location.hash.slice(1));
      if(target&&el.contains(target))target.scrollIntoView();
      else {
        el.focus({preventScroll:true});
        el.scrollIntoView({block:'start',behavior:'instant'});
      }
    });
    return ()=>cancelAnimationFrame(frame);
  },[path,place]);
  if(!place||!place.isConnected)return children;
  return createPortal(<InFlow.Provider value>
    <div ref={box} tabIndex={-1} data-reading-slot={at}>
      <div className="wrap reading-close">
        <Link href={'/'+locale+'#'+at} prefetch={false}>{locale==='pt'?'Fechar seção':'Close section'} <span aria-hidden="true">×</span></Link>
      </div>
      {children}
    </div>
  </InFlow.Provider>,place);
}
