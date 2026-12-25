'use client';

import {Arrow} from '@/components/Arrow';
import Link from 'next/link';
import {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {D, tr} from '@/lib/dict';
import type {Locale} from '@/lib/i18n';
import type {Line, Status} from '@/lib/schemas';
import {PAGE_SIZE as PAGE, fold, matches, type Resource, findResources} from '@/lib/search';
import {href} from '@/lib/seo';
import {CatalogueMap} from './CatalogueMap';
import {EmptyState} from './ui';

export type FamilyRow = {
  slug: string;
  familyKey: string;
  title: string;
  preview?: {label: string; unit: string; values: number[]} | null;
  technicalTitle?: string;
  description: string;
  finding: string;
  entrySlug: string;
  negative: boolean;
  recordCount: number;
  runs: {id:string;slug:string}[];
  updated: string;
  year: string;
  lines: Line[];
  statuses: Status[];
  surveys: string[];
  haystack: string;
  related?: {slug: string; entrySlug: string; title: string; recordCount: number; keywords: string}[];
};
const lines = Object.keys(D.lines.items) as Line[];
const statuses = Object.keys(D.status) as Status[];
const asLine = (value: string | null): Line | 'all' => (lines.some(line => line === value) ? value as Line : 'all');
const asStatus = (value: string | null): Status | 'all' => (statuses.some(status => status === value) ? value as Status : 'all');

export function ResultsBrowser({rows, locale, resources = [], highlights}: {highlights?:React.ReactNode; rows: FamilyRow[]; locale: Locale; resources?: Resource[]}) {
  const [advanced, showFilters] = useState(false);
  const [sort,setSort] = useState<'editorial' | 'latest' | 'runs' | 'title'>('editorial');
  const [query, setQuery] = useState('');
  const [line, setLine] = useState<Line | 'all'>('all');
  const [status, setStatus] = useState<Status | 'all'>('all');
  const [survey, setSurvey] = useState('all');
  const [outcome, setOutcome] = useState('all');
  const [year, setYear] = useState('all');
  const [page, setPage] = useState(1);
  const [hydrated, setHydrated] = useState(false);

  const pt = locale === 'pt';
  const searchInput = useRef<HTMLInputElement>(null);
  const sortOptions = {
    editorial: pt ? 'Relevância' : 'Relevance',
    latest: pt ? 'Mais recentes' : 'Most recent',
    title: 'A–Z',
    runs: pt ? 'Mais execuções' : 'Most runs'
  };
  const f = D.filters;
  const availableLines = lines; // Keep a zero-count research area selectable when linked from /research.
  const availableStatuses = useMemo(() => statuses.filter(code => rows.some(row => row.statuses.includes(code))), [rows]);
  const availableSurveys = useMemo(() => [...new Set(rows.flatMap(row=>row.surveys))].sort(),[rows]);
  const years = useMemo(() => [...new Set(rows.map(row => row.year))].sort().reverse(), [rows]);

  useEffect(() => {
    function read() {
      const params = new URLSearchParams(window.location.search);
      const order = params.get('sort') ?? '';
      const status = asStatus(params.get('status'));
      const survey = params.get('survey') ?? '';
      const year = params.get('year') ?? '';
      setSort(order === 'latest' || order === 'title' || order === 'runs' ? order : 'editorial');
      setQuery(params.get('q') ?? '');
      setLine(asLine(params.get('line')));
      setStatus(status !== 'all' && availableStatuses.includes(status) ? status : 'all');
      setSurvey(availableSurveys.includes(survey) ? survey : 'all');
      setOutcome(params.get('outcome') === 'negative' ? 'negative' : 'all');
      setYear(years.includes(year) ? year : 'all');
      const page = Math.floor(Number(params.get('page')) || 1);
      setPage(Math.max(1, Math.min(Math.ceil(rows.length / PAGE), page)));
      setHydrated(true);
    }
    read();
    window.addEventListener('popstate', read);
    return () => window.removeEventListener('popstate', read);
  }, [availableStatuses, availableSurveys, years, rows.length]);

  useEffect(() => {
    if (!hydrated) return;
    const params = new URLSearchParams();
    if (sort!=='editorial') params.set('sort',sort);
    if (query.trim()) params.set('q', query.trim());
    if (line !== 'all') params.set('line', line);
    if (status !== 'all') params.set('status', status);
    if (survey !== 'all') params.set('survey', survey);
    if (outcome !== 'all') params.set('outcome', outcome);
    if (year !== 'all') params.set('year', year);
    if (page > 1) params.set('page', String(page));
    const search = params.toString();
    try { sessionStorage.setItem('nexo:results', search); } catch { /* URL remains canonical. */ }
    const next = window.location.pathname + (search ? '?' + search : '') + window.location.hash;
    if (next !== window.location.pathname + window.location.search + window.location.hash) {
      window.history.replaceState(window.history.state, '', next);
    }
  }, [query, line, status, survey, year, outcome, page, hydrated, sort]);

  // Exact public test keys only. Do not put identifiers in the free-text index.
  const key = query.trim().toLowerCase();
  const byId = /^t-[a-f0-9]{12}$/.test(key);
  const run = byId ? rows.flatMap(row=>row.runs).find(item=>item.id.toLowerCase()===key) : undefined;
  const [suggesting, suggest] = useState(false);
  const term = fold(query);
  const links = findResources(resources, term);
  const suggestions = suggesting && term.length >= 2 && !byId
    ? [...availableSurveys,'H₀','S₈','Ωm','w₀wₐ','Δχ²','Lyα','CMB','BAO',pt?'Energia escura':'Dark energy']
        .filter(label=>fold(label).startsWith(term) && term!==fold(label) && rows.some(row=>matches(row.haystack,label))).slice(0,4)
    : [];
  const filtered = useMemo(() => {
    const result=rows.filter(row =>
      (line === 'all' || row.lines.includes(line)) &&
      (status === 'all' || row.statuses.includes(status)) &&
      (survey === 'all' || row.surveys.includes(survey)) &&
      (year === 'all' || row.year === year) &&
      (outcome === 'all' || row.negative) &&
      (byId ? !!run && row.runs.includes(run) : !query.trim() || matches(row.haystack, query))
    );
    if (sort === 'editorial' && query.trim()) {
      const score = (row: FamilyRow) => Number(matches(fold(row.title), query))*2 + Number(matches(fold(row.surveys.join(' ')), query));
      result.sort((a,b) => score(b)-score(a));
    }
    if(sort==="latest") result.sort((a,b)=>b.updated.localeCompare(a.updated));
    if(sort==="title") result.sort((a,b)=>a.title.localeCompare(b.title,locale));
    if(sort==="runs") result.sort((a,b)=>b.recordCount-a.recordCount);
    return result;
  }, [byId,run,sort, locale, rows, query, line, status, survey, year, outcome]);
  useEffect(() => {
    if (!hydrated) return;
    try { sessionStorage.setItem('nexo:result-groups',JSON.stringify(filtered.map(row=>row.familyKey))); }
    catch { /* The URL is sufficient for sharing. */ }
  }, [hydrated,filtered]);
  const filterCount = [line,status,survey,year,outcome].filter(v => v !== 'all').length;
  const searching = !!query.trim() || filterCount > 0;
  const [mapChoice, chooseMap] = useState<boolean>();
  const [mobile, setMobile] = useState(false);
  const [shareState, share] = useState<'copied'|'manual'>();
  useEffect(() => {
    const media = matchMedia('(max-width: 50rem)');
    const update = () => setMobile(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  useEffect(() => { chooseMap(undefined); share(undefined); }, [filtered]);
  const mapOpen = filtered.length > 0 && (mapChoice ?? (!mobile && !searching));
  const maxRuns = Math.max(...rows.map(r=>r.recordCount));
  const shown = filtered.slice(0, page * PAGE);
  const indexRef = useRef<HTMLUListElement>(null);
  // Only the explicit return link requests focus. Reloads, shared links and Back
  // retain the browser's normal scroll behaviour.
  useLayoutEffect(() => {
    if (!hydrated) return;
    let key: string | null;
    try {
      key = sessionStorage.getItem('nexo:return-family');
      sessionStorage.removeItem('nexo:return-family');
    } catch { return; }
    if (!key || location.hash) return;
    const row = document.getElementById('question-' + key);
    const link = row?.querySelector('h3 a');
    if (!(link instanceof HTMLAnchorElement)) return;
    const frame = requestAnimationFrame(() => {
      link.focus({preventScroll: true});
      link.scrollIntoView({block:'center', behavior:'instant'});
    });
    return () => cancelAnimationFrame(frame);
  }, [hydrated]);
  const before = useRef(new Map<string, DOMRect>());
  // Capture before React commits the new order; use layout coordinates independent of page scroll.
  const remember = () => {
    before.current.clear();
    // Touch keyboards and rapid search do not need a layout measurement for
    // every catalogue row. Newly inserted rows have a one-shot observer fade;
    // FLIP is reserved for desktop select/sort changes, on screen only.
    if (document.hidden || matchMedia('(prefers-reduced-motion: reduce), (pointer: coarse)').matches) return;
    indexRef.current?.querySelectorAll<HTMLElement>('[data-family]').forEach(el => {
      const box = el.getBoundingClientRect();
      if (box.top < innerHeight && box.bottom > 0) before.current.set(el.dataset.family!, box);
    });
  };
  useLayoutEffect(() => {
    const list = indexRef.current;
    if (!list || !before.current.size) return;
    for (const el of list.querySelectorAll<HTMLElement>('[data-family]')) {
      const old = before.current.get(el.dataset.family!);
      if (!old) continue;
      const next = el.getBoundingClientRect(), dy = old.top - next.top;
      if (dy && Math.abs(dy) < innerHeight && next.top < innerHeight && next.bottom > 0)
        el.animate([{transform: `translateY(${dy}px)`}, {transform: 'translateY(0)'}], {duration: 240, easing: 'cubic-bezier(.2,.75,.3,1)'});
    }
    before.current.clear();
  }, [filtered, page]);
  const executionCount = filtered.reduce((total, item) => total + item.recordCount, 0);
  // Expanding a sticky toolbar puts it back in normal flow. Keep it near
  // the top when filtering from deep in the list, without moving the focus.
  const start = useRef<HTMLDivElement>(null);
  const revealFilters = () => {
    const panel = start.current;
    if (panel && panel.getBoundingClientRect().top < 0) {
      requestAnimationFrame(() => panel.scrollIntoView({block:'start', behavior:'instant'}));
    }
  };
  const reset = () => {
    revealFilters();
    setSort('editorial'); setQuery(''); setLine('all'); setStatus('all'); setSurvey('all');
    setYear('all'); setOutcome('all'); setPage(1); showFilters(false);
    searchInput.current?.focus();
  };
  const change = <T,>(setter: (value: T) => void) => (value: T) => {setter(value); setPage(1);};
  const active = [
    {id: 'line', label: line !== 'all' && tr(D.lines.items[line].n, locale), remove: () => setLine('all')},
    {id: 'survey', label: survey !== 'all' && survey, remove: () => setSurvey('all')},
    {id: 'status', label: status !== 'all' && tr(D.status[status].n, locale), remove: () => setStatus('all')},
    {id: 'outcome', label: outcome !== 'all' && (pt ? 'Resultado negativo' : 'Negative result'), remove: () => setOutcome('all')},
    {id: 'year', label: year !== 'all' && year, remove: () => setYear('all')},
    {id: 'sort', label: sort !== 'editorial' && sortOptions[sort], remove: () => setSort('editorial')}
  ].filter(item => item.label);
  const all = pt ? 'Todos' : 'All';
  const count = filtered.length + ' ' + tr(f.of, locale) + ' ' + rows.length;
  const countLabel = pt ? 'perguntas exibidas' : 'questions shown';
  const runLabel = pt
    ? (executionCount === 1 ? 'registro no grupo' : filtered.length === 1 ? 'registros no grupo' : 'registros nos grupos')
    : (executionCount === 1 ? 'record in group' : filtered.length === 1 ? 'records in group' : 'records in groups');
  return (
    <div ref={start}>
      <form onChangeCapture={event => {
        if (event.target instanceof HTMLSelectElement) remember();
        if (!advanced) revealFilters();
      }} role="search" onSubmit={event => {
        event.preventDefault();
        suggest(false);
        showFilters(false);
        chooseMap(false);
        const counter = document.getElementById('catalogue-count');
        counter?.focus({preventScroll: true});
        requestAnimationFrame(() => counter?.scrollIntoView({block:'start'}));
      }} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))suggest(false);}}
        onKeyDown={e=>{if(e.key==='Escape' && suggestions.length){e.preventDefault();suggest(false);searchInput.current?.focus();}}}
        className="results-filters nx-filters" data-open={advanced}>
        <label className="wide-filter nx-search">
          <span>{tr(f.search, locale)}</span>
          <svg aria-hidden="true" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.7"><circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/></svg>
          <input ref={searchInput} placeholder={pt ? 'Buscar' : 'Search'} type="search" value={query}
            onChange={event => {suggest(true);change(setQuery)(event.target.value);}}
            onKeyDown={event=>{if(event.key==='ArrowDown' && suggestions.length){event.preventDefault();document.querySelector<HTMLButtonElement>('.search-options button')?.focus()}}}
            autoComplete="off" enterKeyHint="search" />
        </label>
        {suggestions.length>0 && <div className="search-options" role="group" aria-label={pt?'Sugestões de busca':'Suggested searches'}>
          {suggestions.map(label=><button key={label} type="button" onMouseDown={e=>e.preventDefault()} onClick={()=>{
            change(setQuery)(label);suggest(false);searchInput.current?.focus();
          }}>{label}</button>)}
        </div>}
        <button type="button" className="journal-toggle" aria-expanded={advanced} onClick={() => {
          if (!advanced) revealFilters();
          showFilters(!advanced);
        }}>
          {pt ? 'Filtros' : 'Filters'} {filterCount ? '('+filterCount+')' : ''} {advanced ? '−' : '+'}
        </button>
        <button className="journal-clear" type="button" disabled={!searching && sort === 'editorial' && page === 1} onClick={reset}>{pt ? 'Limpar' : 'Reset'}</button>
        {availableLines.length > 1 && (
          <label className="wide-filter">{tr(f.line, locale)}
            <select value={line} onChange={event => change(setLine)(event.target.value as Line | 'all')}>
              <option value="all">{tr(f.all, locale)}</option>
              {availableLines.map(code => (
                <option key={code} value={code}>{tr(D.lines.items[code].n, locale)} ({rows.filter(row => row.lines.includes(code)).length})</option>
              ))}
            </select>
          </label>
        )}
        {availableSurveys.length > 0 && (
          <label>{pt ? 'Levantamento' : 'Survey'}
            <select aria-label={pt ? 'Levantamento mencionado' : 'Survey mentioned'} value={survey} onChange={event => change(setSurvey)(event.target.value)}>
              <option value="all">{all}</option>
              {availableSurveys.map(code => <option key={code} value={code}>{code} ({rows.filter(row => row.surveys.includes(code)).length})</option>)}
            </select>
          </label>
        )}
        {(availableStatuses.length > 1 || status !== 'all') && (
          <label>{tr(f.status, locale)}
            <select value={status} onChange={event => change(setStatus)(event.target.value as Status | 'all')}>
              <option value="all">{all}</option>
              {availableStatuses.map(code => <option key={code} value={code}>{tr(D.status[code].n, locale)} ({rows.filter(row => row.statuses.includes(code)).length})</option>)}
            </select>
          </label>
        )}
        <label>{locale === 'pt' ? 'Desfecho' : 'Outcome'}<select value={outcome} onChange={event => change(setOutcome)(event.target.value)}><option value="all">{all}</option><option value="negative">{pt ? 'Negativo' : 'Negative'}</option></select></label>
        {years.length > 1 && (
          <label>{tr(f.year, locale)}
            <select value={year} onChange={event => change(setYear)(event.target.value)}>
              <option value="all">{all}</option>
              {years.map(value => <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
        )}
        <label>{locale==='pt'?'Ordenar por':'Sort by'}<select value={sort} onChange={e=>change(setSort)(e.target.value as typeof sort)}>
          {Object.entries(sortOptions).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select></label>
        {advanced && <button className="journal-apply btn" type="submit">
          {pt ? 'Ver resultados' : 'Show results'} ({filtered.length})
        </button>}
      </form>
      {active.length > 0 && <div className="active-filters" role="group" aria-label={pt ? 'Filtros e ordenação' : 'Filters and order'}>
        {active.map(item => <button key={item.id} type="button"
          aria-label={(pt ? 'Remover ' : 'Remove ') + item.label}
          onClick={() => {
            item.remove(); setPage(1);
            const toggle = start.current?.querySelector<HTMLButtonElement>('.journal-toggle');
            (toggle?.offsetWidth ? toggle : searchInput.current)?.focus({preventScroll:true});
          }}>{item.label}<span aria-hidden="true">×</span></button>)}
      </div>}
      {!searching && highlights}
      <div className="catalogue-tools">
        <p tabIndex={-1} className="results-count" id="catalogue-count" role="status" aria-live="polite" aria-atomic="true">
          <span key={filtered.length+'-'+executionCount}>
            {links.length > 0 && <>
              <strong>{links.length}</strong> {links.length === 1
                ? (links[0]!.path.startsWith('/campaigns/') ? (pt?'campanha':'campaign') : (pt?'publicação':'publication'))
                : (pt?'campanhas ou publicações':'campaigns or publications')}
              {filtered.length > 0 && ' · '}
            </>}
            {(filtered.length > 0 || !links.length) && <><strong>{count}</strong> {countLabel} · {executionCount} {runLabel}</>}
            {shown.length < filtered.length && (pt ? ` · primeiras ${shown.length}` : ` · first ${shown.length}`)}
          </span>
        </p>
        <div>
          {filtered.length>0 && <button type="button" aria-expanded={mapOpen} aria-controls="question-map" onClick={()=>chooseMap(!mapOpen)}>
            {locale==='pt'?'Mapa das perguntas':'Research map'} {mapOpen?'−':'+'}
          </button>}
          <button type="button" aria-live="polite" onClick={async()=>{
            try {await navigator.clipboard.writeText(location.href); share('copied');}
            catch {share('manual');}
          }}>{shareState==='copied'?(locale==='pt'?'Link copiado':'Link copied'):(locale==='pt'?'Copiar link':'Copy link')}</button>
        </div>
      </div>
      {shareState==='manual' && <input readOnly aria-label="URL" value={location.href} onFocus={e=>e.target.select()} className="catalogue-url" />}
      {links.length > 0 && <section className="site-matches" aria-labelledby="site-results">
        <h2 id="site-results">{pt ? 'Campanhas e publicações' : 'Campaigns and publications'}</h2>
        <ul role="list">{links.map(link => <li key={link.path}>
          <Link href={href(locale,link.path)} prefetch={false}>
            <span>{link.path.startsWith('/campaigns/') ? (pt ? 'Campanha' : 'Campaign') : (pt ? 'Publicação' : 'Publication')}</span>
            <strong>{link[locale]}</strong><Arrow />
          </Link>
        </li>)}</ul>
        {filterCount > 0 && <p>{pt ? 'Os filtros se aplicam apenas às perguntas científicas.' : 'Filters apply to research questions only.'}</p>}
      </section>}
      <div id="question-map" data-auto={mapChoice===undefined || undefined} hidden={!mapOpen}>
        {filtered.length>0 && mapOpen && <CatalogueMap rows={filtered} locale={locale} />}
      </div>
      <h2 className={searching ? "sr-only" : "nx-index-title"}>{locale === 'pt' ? 'Perguntas científicas' : 'Research questions'}</h2>
      {!searching && <p className="filter-precision-note">{locale === 'pt'
        ? 'Os registros incluem as investigações relacionadas. Os levantamentos são identificados nas perguntas, nos métodos e nos resultados.'
        : 'Records include related investigations. Surveys are identified in the questions, methods and results.'}</p>}
      {filtered.length === 0 ? links.length ? null : (
        <EmptyState message={term.includes('gaia')
          ? pt?'O estudo de Andrômeda com Gaia está nas campanhas. Nenhuma execução corresponde a esta busca.':'The Andromeda study with Gaia is in Campaigns. No run matches this search.'
          : tr(f.none,locale)+' '+(pt?'Tente DESI, Planck ou H₀, ou remova um dos filtros.':'Try DESI, Planck or H₀, or remove a filter.')}
          action={<div className="search-recovery">{term.includes('gaia') && <Link className="text-link" href={href(locale,'/campaigns')}>{pt?'Ver campanhas de pesquisa':'View research campaigns'} <Arrow /></Link>}
            <button type="button" onClick={reset} className="btn">{tr(f.reset, locale)}</button></div>} />
      ) : (
        <ul tabIndex={-1} ref={indexRef} className="nx-question-index" role="list">
          {shown.map(row => {
            const match = query.trim() ? row.related?.find(r => matches(r.keywords,query)) : undefined;
            const others = row.related?.filter(item => item !== match);
            return (
            <li id={'question-'+row.familyKey} data-family={row.slug} key={row.slug}>
              <article>
                <div>
                  {run && <Link className="exact-run" href={href(locale,'/results/'+run.slug)} prefetch={false}>
                    <code>{run.id}</code> {pt?'Abrir execução':'Open run'} <Arrow/>
                  </Link>}
                  <h3><Link prefetch={false} href={href(locale, '/results/families/' + row.slug)}>{row.title}</Link></h3>
                  <p>{row.surveys.length ? (locale==='pt'?'Observações mencionadas: ':'Observations mentioned: ')+row.surveys.filter(s=>s!=='DESI'||!row.surveys.some(v=>v.startsWith('DESI DR'))).join(' · ') : locale==='pt'?'Explore os testes e as condições da análise.':'Explore the tests and analysis conditions.'}</p>
                  {match && <p className="catalogue-match">
                    {locale==='pt'?'Pergunta relacionada':'Related question'} · <Link prefetch={false} href={href(locale,'/results/families/'+match.slug)}>{match.title}</Link>
                    {' · '}{match.recordCount} {pt ? (match.recordCount===1?'execução':'execuções') : (match.recordCount===1?'run':'runs')}
                  </p>}
                  {!!others?.length && <details className="nx-catalogue-detail">
                    <summary>{pt
                      ? `${others.length} ${others.length === 1 ? 'investigação relacionada' : 'investigações relacionadas'}`
                      : `${others.length} related ${others.length === 1 ? 'investigation' : 'investigations'}`}</summary>
                    <ul role="list">{others.map(item => <li key={item.slug}>
                      <Link prefetch={false} className="text-link" href={href(locale, '/results/families/' + item.slug)}>{item.title}</Link>
                      {' · '}{item.recordCount} {pt ? (item.recordCount===1?'execução':'execuções') : (item.recordCount===1?'run':'runs')}
                    </li>)}</ul>
                  </details>}
                  <details className="nx-catalogue-detail"><summary>{locale==='pt'?'Contexto científico':'Scientific context'}</summary>{row.technicalTitle!==row.title && <p>{row.technicalTitle}</p>}<p>{row.description}</p>{row.finding && row.finding!==row.description && <p className="group-finding"><strong>{pt?'Achado da investigação principal':'Main investigation finding'}</strong> {row.finding}</p>}</details>
                </div>
                <div className="nx-question-run">
                  {row.preview ? <Preview data={row.preview} locale={locale} /> : (
                    <figure className="journal-mini">
                      <svg viewBox="0 0 180 24" aria-hidden="true">
                        <rect x="0" y="7" width="180" height="10" fill="var(--line)" />
                        <rect x="0" y="7" width={180*row.recordCount/maxRuns} height="10" fill="currentColor" />
                      </svg>
                      <figcaption>{locale==='pt'?'Execuções por grupo':'Runs per group'} · 0–{maxRuns}</figcaption>
                    </figure>)}
                  <p>{row.recordCount} {locale === 'pt' ? (row.recordCount === 1 ? 'execução' : 'execuções') : (row.recordCount === 1 ? 'run' : 'runs')}</p>
                  <Link prefetch={false} className="text-link" href={href(locale, '/results/' + (run?.slug ?? match?.entrySlug ?? row.entrySlug))}
                    aria-label={(locale === 'pt' ? 'Ler uma execução de ' : 'Read a run for ') + (match?.title ?? row.title)}>
                    {locale === 'pt' ? 'Ler uma execução' : 'Read a run'} <Arrow />
                  </Link>
                </div>
              </article>
            </li>
          );})}
        </ul>
      )}
      {shown.length < filtered.length && (
        <div className="results-more">
          {hydrated
            ? <button type="button" className="btn" onClick={() => setPage(value => value + 1)}>{tr(f.more, locale)}</button>
            // Before scripts run the same control is a link to the next server-rendered page.
            : <a className="btn" href={href(locale, '/results/page/2')}>{tr(f.more, locale)}</a>}
        </div>
      )}
    </div>
  );
}

// Each point is a reported measurement on the same axis. Keep the original units.
function Preview({data, locale}: {data: NonNullable<FamilyRow['preview']>; locale: Locale}) {
  const lo = Math.min(...data.values), hi = Math.max(...data.values);
  const fmt = new Intl.NumberFormat(locale === 'pt' ? 'pt-BR' : 'en', {maximumSignificantDigits: 3});
  return <figure className="journal-mini">
    <svg viewBox="0 0 180 26" aria-hidden="true">
      <path d="M6 13H174" stroke="currentColor" opacity=".3" />
      {data.values.map((value,index) => <circle key={index} cx={lo===hi ? 90 : 6+168*(value-lo)/(hi-lo)} cy="13" r="3.8" fill="currentColor" opacity=".65" />)}
    </svg>
    <figcaption>{data.label} · {fmt.format(lo)}{lo!==hi && ` – ${fmt.format(hi)}`} {data.unit}</figcaption>
  </figure>;
}
