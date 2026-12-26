'use client';

import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import type {StreamEntry} from '@/lib/record-stream';
import type {Locale} from '@/lib/i18n';
import {Arrow} from './Arrow';
import {ReadingSlot} from './ReadingFlow';
import styles from './RecordStream.module.css';

export function RecordStream({initial,total,locale}:{initial:StreamEntry[];total:number;locale:Locale}){
  const pt=locale==='pt';
  const [rows,update]=useState(initial);
  const [count,show]=useState(initial.length);
  const [failed,fail]=useState(false);
  const [attempt,retry]=useState(0);
  const end=useRef<HTMLButtonElement>(null);
  const all=rows.length===total;
  const path='/'+locale+'/results';
  useEffect(()=>{
    const target=end.current;
    if(!target||failed)return;
    const controller=new AbortController();
    const observer=new IntersectionObserver(async entries=>{
      if(!entries[0]?.isIntersecting&&!attempt)return;
      observer.disconnect();
      if(!all){
        try {
          const response=await fetch('/'+locale+'/archive.json',{signal:controller.signal});
          if(!response.ok)throw Error();
          const records:StreamEntry[]=await response.json();
          if(records.length!==total||records[0]?.slug!==initial[0]?.slug)throw Error();
          update(records);
        } catch {
          if(!controller.signal.aborted)fail(true);
          return;
        }
      }
      if(!controller.signal.aborted){retry(0);show(n=>Math.min(n+8,total));}
    },{rootMargin:'0px 0px 550px 0px'});
    observer.observe(target);
    return ()=>{observer.disconnect();controller.abort();};
  },[count,all,failed,attempt,locale,total,initial]);
  return <section id="archive" className={'wrap '+styles.stream} aria-labelledby="archive-label">
    <div className={styles.heading}>
      <h2 id="archive-label">{pt?'Arquivo de resultados':'Results archive'}</h2>
      <Link href={path} prefetch={false}>{pt?'Busca e filtros':'Search and filters'} <Arrow/></Link>
    </div>
    <ReadingSlot at="archive"/>
    <ol role="list">
      {rows.slice(0,count).map(row=><li key={row.slug}>
        <div><time dateTime={row.iso}>{row.date}</time>{row.context&&<span>{row.context}</span>}</div>
        <div>
          <h3><Link href={path+'/'+row.slug} prefetch={false}>{row.title} <Arrow/></Link></h3>
          <p>{row.text}</p>
        </div>
      </li>)}
    </ol>
    <div className={styles.end}>
      <span>{Math.min(count,rows.length)} / {total}</span>
      {count<total&&<button type="button" ref={end} onClick={()=>{
        if(all)show(n=>Math.min(n+8,total));
        else {fail(false);retry(n=>n+1);}
      }}>{failed?(pt?'Tentar novamente':'Retry'):(pt?'Mais resultados':'More results')}</button>}

    </div>
  </section>;
}
