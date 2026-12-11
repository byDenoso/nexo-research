'use client';

import Link from 'next/link';
import {useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {D, tr} from '@/lib/dict';
import type {Locale} from '@/lib/i18n';
import type {Line, Status} from '@/lib/schemas';
import {PAGE_SIZE as PAGE, fold, matches} from '@/lib/search';
import {href} from '@/lib/seo';
import {CatalogueMap} from './CatalogueMap';
import {EmptyState} from './ui';

export type FamilyRow = {
  slug: string;
  title: string;
  preview?: {label: string; unit: string; values: number[]} | null;
  technicalTitle?: string;
  description: string;
  finding: string;
  entrySlug: string;
  negative: boolean;
  recordCount: number;
  updated: string;
  year: string;
  lines: Line[];
  statuses: Status[];
  surveys: string[];
  haystack: string;
  related?: {slug: string; title: string; recordCount: number; keywords: string}[];
};
const lines = Object.keys(D.lines.items) as Line[];
const statuses = Object.keys(D.status) as Status[];
const asLine = (value: string | null): Line | 'all' => (lines.some(line => line === value) ? value as Line : 'all');
const asStatus = (value: string | null): Status | 'all' => (statuses.some(status => status === value) ? value as Status : 'all');

export function ResultsBrowser({rows, locale}: {rows: FamilyRow[]; locale: Locale}) {
  const [advanced, showFilters] = useState(false);
  const [sort,setSort] = useState('editorial');
  const [query, setQuery] = useState('');
  const [line, setLine] = useState<Line | 'all'>('all');
  const [status, setStatus] = useState<Status | 'all'>('all');
  const [survey, setSurvey] = useState('all');
  const [outcome, setOutcome] = useState('all');
  const [year, setYear] = useState('all');
  const [page, setPage] = useState(1);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const read = () => {
    const params = new URLSearchParams(window.location.search);
    const order=params.get("sort") ?? "";
    setSort(["latest","title","runs"].includes(order) ? order : "editorial");
    setQuery(params.get('q') ?? '');
    setLine(asLine(params.get('line')));
    setStatus(asStatus(params.get('status')));
    setSurvey(params.get('survey') ?? 'all');
    setOutcome(params.get('outcome') === 'negative' ? 'negative' : 'all');
    setYear(params.get('year') ?? 'all');
    setPage(Math.max(1, Math.min(100, Number(params.get('page')) || 1)));
    setHydrated(true);
    }; read(); window.addEventListener("popstate",read); return ()=>window.removeEventListener("popstate",read);
  }, []);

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

  const f = D.filters;
  const availableLines = lines; // Keep a zero-count research area selectable when linked from /research.
  const availableStatuses = useMemo(() => statuses.filter(code => rows.some(row => row.statuses.includes(code))), [rows]);
  const availableSurveys = useMemo(() => [...new Set(rows.flatMap(row=>row.surveys))].sort(),[rows]);
  const years = useMemo(() => [...new Set(rows.map(row => row.year))].sort().reverse(), [rows]);
  const filtered = useMemo(() => {
    const result=rows.filter(row =>
      (line === 'all' || row.lines.includes(line)) &&
      (status === 'all' || row.statuses.includes(status)) &&
      (survey === 'all' || row.surveys.includes(survey)) &&
      (year === 'all' || row.year === year) &&
      (outcome === 'all' || row.negative) &&
      (!query.trim() || matches(row.haystack, query))
    );
    if (sort === 'editorial' && query.trim()) {
      const score = (row: FamilyRow) => Number(matches(fold(row.title), query))*2 + Number(matches(fold(row.surveys.join(' ')), query));
      result.sort((a,b) => score(b)-score(a));
    }
    if(sort==="latest") result.sort((a,b)=>b.updated.localeCompare(a.updated));
    if(sort==="title") result.sort((a,b)=>a.title.localeCompare(b.title,locale));
    if(sort==="runs") result.sort((a,b)=>b.recordCount-a.recordCount);
    return result;
  }, [sort, locale, rows, query, line, status, survey, year, outcome]);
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
  const mapOpen = mapChoice ?? (!mobile && !searching);
  const maxRuns = Math.max(...rows.map(r=>r.recordCount));
  const shown = filtered.slice(0, page * PAGE);
  const indexRef = useRef<HTMLUListElement>(null);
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
  const reset = () => {setSort('editorial');setQuery(''); setLine('all'); setStatus('all'); setSurvey('all'); setYear('all'); setOutcome('all'); setPage(1);};
  const change = <T,>(setter: (value: T) => void) => (value: T) => {setter(value); setPage(1);};

  return (
    <div>
      <form onChangeCapture={event => {if (event.target instanceof HTMLSelectElement) remember();}} role="search" onSubmit={event => {
        event.preventDefault();
        showFilters(false);
        indexRef.current?.focus({preventScroll:true});
        document.getElementById('catalogue-count')?.scrollIntoView({block:'start'});
      }} className="results-filters nx-filters" data-open={advanced}>
        <label className="wide-filter">{tr(f.search, locale)}
          <input placeholder={locale === 'pt' ? 'Pesquisar no catálogo…' : 'Search the catalogue…'} type="search" value={query} onChange={event => change(setQuery)(event.target.value)} autoComplete="off" enterKeyHint="search" />
        </label>
        <button type="button" className="journal-toggle" aria-expanded={advanced} onClick={() => showFilters(!advanced)}>
          {locale === 'pt' ? 'Filtros' : 'Filters'} {filterCount ? '('+filterCount+')' : ''} {advanced ? '−' : '+'}
        </button>
        <button className="journal-clear" type="button" onClick={reset}>{locale === 'pt' ? 'Limpar' : 'Reset'}</button>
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
          <label>{locale === 'pt' ? 'Levantamento mencionado' : 'Mentioned survey'}
            <select value={survey} onChange={event => change(setSurvey)(event.target.value)}>
              <option value="all">{tr(f.all, locale)}</option>
              {availableSurveys.map(code => <option key={code} value={code}>{code} ({rows.filter(row => row.surveys.includes(code)).length})</option>)}
            </select>
          </label>
        )}
        {availableStatuses.length > 0 && (
          <label>{tr(f.status, locale)}
            <select value={status} onChange={event => change(setStatus)(event.target.value as Status | 'all')}>
              <option value="all">{tr(f.all, locale)}</option>
              {availableStatuses.map(code => <option key={code} value={code}>{tr(D.status[code].n, locale)} ({rows.filter(row => row.statuses.includes(code)).length})</option>)}
            </select>
          </label>
        )}
        <label>{locale === 'pt' ? 'Desfecho' : 'Outcome'}<select value={outcome} onChange={event => change(setOutcome)(event.target.value)}><option value="all">{locale === 'pt' ? 'Todos os resultados' : 'All results'}</option><option value="negative">{locale === 'pt' ? 'Resultado negativo em destaque' : 'Featured negative result'}</option></select></label>
        {years.length > 1 && (
          <label>{tr(f.year, locale)}
            <select value={year} onChange={event => change(setYear)(event.target.value)}>
              <option value="all">{tr(f.all, locale)}</option>
              {years.map(value => <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
        )}
        <label>{locale==='pt'?'Ordenar por':'Sort by'}<select value={sort} onChange={e=>change(setSort)(e.target.value)}>
          <option value="editorial">{locale==='pt'?'Ordem editorial':'Editorial order'}</option><option value="latest">{locale==='pt'?'Mais recentes':'Most recent'}</option><option value="title">A–Z</option><option value="runs">{locale==='pt'?'Mais execuções':'Most runs'}</option></select></label>
      </form>
      <div className="catalogue-tools">
        <p className="results-count" id="catalogue-count" role="status" aria-live="polite" aria-atomic="true">
          <span key={filtered.length+'-'+executionCount}>{shown.length} {tr(f.of, locale)} {filtered.length} {locale === 'pt' ? 'perguntas exibidas' : 'questions shown'} · {executionCount} {locale === 'pt' ? 'registros de testes nos grupos' : 'records in these groups'}</span>
        </p>
        <div>
          {filtered.length>0 && <button type="button" aria-expanded={mapOpen} aria-controls="question-map" onClick={()=>chooseMap(!mapOpen)}>
            {locale==='pt'?'Mapa das perguntas':'Research map'} {mapOpen?'−':'+'}
          </button>}
          <button type="button" onClick={async()=>{
            try {await navigator.clipboard.writeText(location.href); share('copied');}
            catch {share('manual');}
          }}>{shareState==='copied'?(locale==='pt'?'Link copiado':'Link copied'):(locale==='pt'?'Copiar link':'Copy link')}</button>
        </div>
      </div>
      {shareState==='manual' && <input readOnly aria-label="URL" value={location.href} onFocus={e=>e.target.select()} className="catalogue-url" />}
      <div id="question-map" data-auto={mapChoice===undefined || undefined} hidden={!mapOpen}>
        {filtered.length>0 && mapOpen && <CatalogueMap rows={filtered} locale={locale} />}
      </div>
      <h2 className="nx-index-title">{locale === 'pt' ? 'Perguntas científicas' : 'Research questions'}</h2>
      <p className="filter-precision-note">{locale === 'pt'
        ? 'Cada grupo reúne uma pergunta principal e suas variações. Os levantamentos vêm das menções nos resumos.'
        : 'Groups collect a main question and its variants. Surveys are identified from mentions in the summaries.'}</p>
      {filtered.length === 0 ? (
        <EmptyState message={tr(f.none,locale)+' '+(locale==='pt'?'Tente DESI, Gaia ou H₀, ou remova um dos filtros.':'Try DESI, Gaia or H₀, or remove a filter.')} action={<button type="button" onClick={reset} className="btn">{tr(f.reset, locale)}</button>} />
      ) : (
        <ul tabIndex={-1} ref={indexRef} className="nx-question-index" role="list">
          {shown.map(row => {
            const related = query.trim() ? row.related?.filter(r => matches(r.keywords,query)) : [];
            return (
            <li data-family={row.slug} key={row.slug}>
              <article>
                <div>
                  <h3><Link prefetch={false} href={href(locale, '/results/families/' + row.slug)}>{row.title}</Link></h3>
                  <p>{row.surveys.length ? (locale==='pt'?'Observações mencionadas: ':'Observations mentioned: ')+row.surveys.filter(s=>s!=='DESI'||!row.surveys.some(v=>v.startsWith('DESI DR'))).join(' · ') : locale==='pt'?'Explore os testes e as condições da análise.':'Explore the tests and analysis conditions.'}</p>
                  {related?.length ? <p className="catalogue-match">
                    {locale==='pt'?'Pergunta relacionada':'Related question'} · <Link prefetch={false} href={href(locale,'/results/families/'+related[0]!.slug)}>{related[0]!.title}</Link>
                  </p> : null}
                  {row.related?.length ? <details className="nx-catalogue-detail"><summary>{locale==='pt'?`Reúne ${row.related.length} ${row.related.length===1?'pergunta relacionada':'perguntas relacionadas'}`:`Groups ${row.related.length} related ${row.related.length===1?'question':'questions'}`}</summary><ul role="list">{row.related.map(item=><li key={item.slug} data-match={related?.includes(item)||undefined}><Link prefetch={false} className="text-link" href={href(locale, '/results/families/' + item.slug)}>{item.title}</Link> · {item.recordCount} {locale==='pt'?(item.recordCount===1?'execução':'execuções'):(item.recordCount===1?'run':'runs')}</li>)}</ul></details> : null}
                  <details className="nx-catalogue-detail"><summary>{locale==='pt'?'Contexto científico':'Scientific context'}</summary>{row.technicalTitle!==row.title && <p>{row.technicalTitle}</p>}<p>{row.description}</p></details>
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
                  <Link prefetch={false} className="text-link arrow-link" href={href(locale, '/results/' + row.entrySlug)}
                    aria-label={(locale === 'pt' ? 'Ler uma execução de ' : 'Read a run for ') + row.title}>
                    {locale === 'pt' ? 'Ler uma execução' : 'Read a run'}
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
