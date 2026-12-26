'use client';

import Link from 'next/link';
import {Arrow} from '@/components/Arrow';
import {usePathname} from 'next/navigation';
import {useEffect, useRef, useState} from 'react';
import type {Locale} from '@/lib/i18n';
import {href} from '@/lib/seo';
import {fold, matches, findResources} from '@/lib/search';

type Destination = {href: string; label: string};

export function SiteMenu({locale, sections, tools}: {locale: Locale; sections: Destination[]; tools: Destination[]}) {
  const pt = locale === 'pt';
  const pathname = usePathname();
  const details = useRef<HTMLDetailsElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState<typeof import('../../data/generated/discovery.json')>();
  function loadIndex() {
    if (!index) void import('../../data/generated/discovery.json').then(data => setIndex(data.default)).catch(() => {
      // The ordinary menu and the link to catalogue search stay available offline.
    });
  }
  const term = fold(query);
  const resources = findResources(index?.resources ?? [], term);
  const questions = term.length >= 2 ? (index?.questions ?? []).filter(q => matches(q.keywords,term)) : [];
  const exact = index?.runs.find(item => item.id.toLowerCase() === term);
  const knowledge = {href: href(locale, '/conhecimento'), label: pt ? 'Atlas de conhecimento' : 'Knowledge atlas'};
  const groups = [
    {title: pt ? 'Acessos diretos' : 'Shortcuts', links: tools},
    {title: pt ? 'Seções' : 'Sections', links: [...sections, knowledge]},
  ].map(group => ({...group, links: group.links.filter(item => matches(fold(item.label), query))}));
  const direct = groups.reduce((n,g) => n+g.links.length,0);
  const resourceLinks = (prefix:string) => resources.filter(item => item.path.startsWith(prefix))
    .map(item => ({href:href(locale,item.path),label:item[locale]}));
  groups.push(
    {title:pt?'Campanhas':'Campaigns', links:resourceLinks('/campaigns/')},
    {title:pt?'Publicações':'Publications', links:resourceLinks('/publications#')},
    {title:pt?'Perguntas científicas':'Research questions', links:questions.slice(0,4).map(q => ({
      href:href(locale,'/results/families/'+q.slugs[locale]),label:q[locale]
    }))},
  );
  if (exact) groups.push({title:pt?'Execução':'Run',links:[{href:href(locale,'/results/'+exact.slugs[locale]),label:exact.id}]});
  const catalogueSearch = href(locale,'/results') + '?' + new URLSearchParams({q:query.trim()});
  const total = direct + resources.length + questions.length + Number(!!exact);
  const showCatalogue = term && (!direct || questions.length || resources.length);

  useEffect(() => {
    if (!details.current) return;
    const menu = details.current;
    function keydown(event: globalThis.KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && !event.altKey && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (!menu.open) setQuery('');
        menu.open = true;
        input.current?.focus();
        input.current?.select();
      } else if (event.key === 'Escape' && menu.open) {
        event.preventDefault();
        menu.open = false;
        setQuery('');
        menu.querySelector('summary')?.focus();
      }
    }
    function dismiss(event: Event) {
      if (event.target instanceof Node && menu.open && !menu.contains(event.target)) menu.open = false;
    }
    document.addEventListener('keydown', keydown);
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    return () => {
      document.removeEventListener('keydown', keydown);
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
    };
  }, []);
  return <details ref={details} className="site-menu" onToggle={event => {if (event.currentTarget.open) loadIndex();}}>
    <summary className="btn header-control" aria-label="Menu" aria-keyshortcuts="Control+K Meta+K"
      onClick={() => {if (!details.current?.open) setQuery('');}}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path className="menu-stroke top" d="M3 6L21 6"/><path className="menu-stroke middle" d="M3 12L21 12"/><path className="menu-stroke bottom" d="M3 18L21 18"/></svg>
      <span className="site-menu-label">Menu</span>
    </summary>
    <nav className="card site-menu-panel" aria-label={pt ? 'Todas as páginas' : 'All pages'}
      onKeyDown={event => {
        if (!['ArrowDown','ArrowUp'].includes(event.key) || !(event.target instanceof HTMLAnchorElement)) return;
        const links = Array.from(event.currentTarget.querySelectorAll('a'));
        const next = links.indexOf(event.target) + (event.key === 'ArrowDown' ? 1 : -1);
        event.preventDefault();
        if (next < 0) input.current?.focus();
        else links[next]?.focus();
      }}>
      <label className="menu-search"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/></svg>
        <span className="sr-only">{pt ? 'Filtrar páginas do menu' : 'Filter menu pages'}</span>
        <input ref={input} type="search" value={query} placeholder={pt ? 'Buscar no NEXO' : 'Search NEXO'} onChange={e => setQuery(e.target.value)} onKeyDown={e => {
          if (e.nativeEvent.isComposing) return;
          if (e.key === 'ArrowDown') {e.preventDefault(); details.current?.querySelector<HTMLAnchorElement>('nav a')?.focus();}
          if (e.key === 'Enter' && term) {
            e.preventDefault();
            details.current?.querySelector<HTMLAnchorElement>(total > 1 && showCatalogue ? '.menu-catalogue' : 'nav a')?.click();
          }
        }}/>
        <kbd>Ctrl / ⌘ K</kbd>
      </label>
      <div className="menu-groups" data-search={term ? 'true' : undefined}>
        {groups.filter(group => group.links.length).map(group => <div key={group.title}>
          <p>{group.title}</p>
          <ul>{group.links.map(item => <li key={item.href}>
            <Link prefetch={false} href={item.href} aria-current={item.href === pathname ? 'page' : pathname.startsWith(item.href+'/') && item.href !== href(locale) ? 'location' : undefined}
              onClick={() => {if (details.current) details.current.open = false;}}>{item.label}{item.href.startsWith('https://') && <Arrow out />}</Link>
          </li>)}</ul>
        </div>)}
      </div>
      <p className={total ? 'sr-only' : 'menu-empty'} role="status">{query.trim() && (total ? (pt ? 'Destinos encontrados' : 'Matching destinations') + ' · ' + total : (pt ? 'Nenhuma página encontrada.' : 'No matching pages.'))}</p>
      {!!showCatalogue && <Link prefetch={false} className="menu-catalogue" href={catalogueSearch}
        onClick={() => {if (details.current) details.current.open = false;}}>
        {pt ? 'Buscar no catálogo' : 'Search the catalogue'} <Arrow />
      </Link>}
    </nav>
  </details>;
}
