'use client';

import {useEffect, useRef, useState, type ReactNode} from 'react';
import type {Locale} from '@/lib/i18n';
import {fold, matches} from '@/lib/search';

type Category = {id: string; label: string};

const noCategories: Category[] = [];
/** Filter real server-rendered records without duplicating them in a client dataset. */
export function ExploreCollection({locale, label, categories = noCategories, children}: {
  locale: Locale; label: string; categories?: Category[]; children: ReactNode;
}) {
  const pt = locale === 'pt';
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [count, setCount] = useState<number | null>(null);
  const [total, setTotal] = useState(0);
  const [restored,restore]=useState(false);
  useEffect(()=>{
    const read=()=>{
      const params=new URLSearchParams(location.search);
      const topic=params.get('topic');
      setQuery(params.get('q')??'');
      setCategory(categories.find(c=>c.id===topic)?.id??'all');
      restore(true);
    };
    read();
    window.addEventListener('popstate',read);
    return ()=>window.removeEventListener('popstate',read);
  },[categories]);
  useEffect(()=>{
    if(!restored)return;
    const url=new URL(location.href);
    if(query.trim())url.searchParams.set('q',query.trim());else url.searchParams.delete('q');
    if(category!=='all')url.searchParams.set('topic',category);else url.searchParams.delete('topic');
    if(location.href!==url.href)history.replaceState(history.state,'',url);
  },[query,category,restored]);
  useEffect(() => {
    const elements = Array.from(list.current?.querySelectorAll<HTMLElement>('[data-explore-item]') ?? []);
    let visible = 0;
    for (const el of elements) {
      const tags = (el.dataset.exploreCategory ?? '').split(' ');
      const show = (category === 'all' || tags.includes(category)) && matches(fold(el.dataset.exploreIndex ?? el.textContent ?? ''), query);
      el.hidden = !show;
      if (show) visible++;
    }
    setCount(visible); setTotal(elements.length);
    return () => {for (const el of elements) el.hidden = false;};
  }, [category, query, children]);
  useEffect(() => {
    const showAnchor = () => {
      let id: string;
      try {id = decodeURIComponent(location.hash.slice(1));} catch {return;}
      const target = id && document.getElementById(id);
      if (target && list.current?.contains(target) && target.closest('[data-explore-item][hidden]')) {
        setQuery(''); setCategory('all');
        requestAnimationFrame(() => target.scrollIntoView({block:'start'}));
      }
    };
    window.addEventListener('hashchange', showAnchor);
    return () => window.removeEventListener('hashchange', showAnchor);
  }, []);
  return <div className="nx-explore-collection">
    <div className="nx-explore-tools">
      <label><span>{label}</span><input ref={input} type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder={pt ? 'Buscar por palavra ou tema…' : 'Search by word or topic…'} /></label>
      {categories.length > 1 && <div className="nx-explore-categories" role="group" aria-label={pt ? 'Filtrar por tema' : 'Filter by topic'}>
        {[{id:'all',label:pt?'Todos':'All'}, ...categories].map(item => <button key={item.id} type="button" aria-pressed={category===item.id} onClick={() => setCategory(item.id)}>{item.label}</button>)}
      </div>}
      <div className="nx-explore-feedback"><span role="status" aria-live="polite">{count === null ? '' : pt ? `${count} de ${total} itens` : `${count} of ${total} items`}</span>
        {(query || category !== 'all') && <button type="button" className="text-link" onClick={() => {setQuery('');setCategory('all');input.current?.focus();}}>{pt ? 'Limpar filtros' : 'Clear filters'}</button>}
      </div>
    </div>
    {count === 0 && <p className="nx-explore-empty">{pt ? 'Nenhum item corresponde à busca.' : 'No items match your search.'}</p>}
    <div ref={list}>{children}</div>
  </div>;
}

export function CopyText({text, locale, label}: {text: string; locale: Locale; label: string}) {
  const [status, setStatus] = useState('');
  return <div className="nx-copy-action"><button type="button" className="btn" onClick={async () => {
    try {await navigator.clipboard.writeText(text); setStatus(locale === 'pt' ? 'Copiado.' : 'Copied.');}
    catch {setStatus(locale === 'pt' ? 'Selecione e copie o texto diretamente.' : 'Select and copy the text directly.');}
  }}>{label}</button><span role="status">{status}</span></div>;
}

export function SectionNavigator({locale, sections}: {locale: Locale; sections: Category[]}) {
  const [active, setActive] = useState(sections[0]?.id ?? '');
  const keys = sections.map(item=>item.id).join('|');
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const nodes = keys.split('|').map(id=>document.getElementById(id)).filter((node):node is HTMLElement=>!!node);
    const observer = new IntersectionObserver(entries => {
      const newest = entries.filter(item=>item.isIntersecting).sort((a,b)=>a.boundingClientRect.top-b.boundingClientRect.top)[0];
      if (newest) setActive(newest.target.id);
    }, {rootMargin:'-15% 0px -70% 0px'});
    nodes.forEach(node=>observer.observe(node));
    return ()=>observer.disconnect();
  }, [keys]);
  return <nav className="nx-section-navigator" aria-label={locale==='pt'?'Neste documento':'On this page'}><ul>{sections.map(item=><li key={item.id}><a aria-current={active===item.id?'location':undefined} href={'#'+item.id} onClick={()=>setActive(item.id)}>{item.label}</a></li>)}</ul></nav>;
}
