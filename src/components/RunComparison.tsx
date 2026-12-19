'use client';

import {useEffect, useState} from 'react';
import {fold, matches} from '@/lib/search';
import type {Locale} from '@/lib/i18n';
import styles from './RunComparison.module.css';

export type Run = {
  id:string; label:string; url:string; question:string; answer:string; updated:string;
  cut?: {range:string; sample:string; value:number};
};

export function RunComparison({rows,locale}: {rows:Run[];locale:Locale}) {
  const pt = locale === 'pt';
  const [a,b] = rows;
  const [pair,select] = useState([a!,b!]);
  const [query,search] = useState('');
  const [message,report] = useState('');
  useEffect(() => {
    function read() {
      const ids = new URLSearchParams(location.search).get('compare')?.split(',') ?? [];
      const [left,right] = ids.map(id => rows.find(r => r.id === id));
      if (ids.length === 2 && left && right && left !== right) select([left,right]);
      else select([rows[0]!,rows[1]!]);
      report('');
    }
    read();
    window.addEventListener('popstate',read);
    return () => window.removeEventListener('popstate',read);
  },[rows]);

  function choose(col:number,id:string) {
    const run = rows.find(r => r.id === id);
    if (!run || pair.includes(run)) return;
    const next = pair.map((r,i)=>i===col ? run : r);
    select(next);
    report('');
    const url = new URL(location.href);
    url.searchParams.set('compare',next.map(r=>r.id).join(','));
    history.replaceState(history.state,'',url);
  }

  async function share() {
    const url = new URL(location.href);
    url.searchParams.set('compare',pair.map(r=>r.id).join(','));
    url.hash = 'compare-runs';
    try {
      await navigator.clipboard.writeText(url.href);
      report(pt?'Link copiado':'Link copied');
    } catch {report(url.href);}
  }
  const number = new Intl.NumberFormat(pt?'pt-BR':'en-GB');
  const filtered = !query.trim() ? rows : rows.filter(row=>matches(fold([row.id,row.label,row.question,
    row.cut?.sample,row.cut?.range,row.answer].join(' ')),query));
  return <section id="compare-runs" className={styles.compare} aria-labelledby="variants-heading">
    <div className={styles.heading}>
      <h2 id="variants-heading">{pt?'Comparar execuções':'Compare runs'}</h2>
      <button type="button" onClick={share}>{pt?'Copiar comparação':'Copy comparison link'}</button>
    </div>
    <p className={styles.note}>{a?.cut ? (pt
      ? 'Maior redução do ganho de ajuste em cada execução, conforme o resumo original. Os testes compartilham dados.'
      : 'Largest reduction in fit improvement in each original summary. The tests share data.') :
      (pt?'Confira as condições de cada teste antes de comparar os resultados.':'Check the conditions of each test before comparing results.')}</p>
    <div role="status">{message.startsWith('http') ? <input readOnly value={message} aria-label="URL" onFocus={e=>e.target.select()} /> : message}</div>
    <div className={styles.columns}>
      {pair.map((row,i)=><div className={styles.run} key={i}>
        <label>{pt?'Execução':'Run'} {i?'B':'A'}
          <select value={row.id} onChange={e=>choose(i,e.target.value)}>
            {rows.map((r,j)=><option key={r.id} value={r.id} disabled={r===pair[1-i]}>
              {String(j+1).padStart(2,'0')} · {r.cut ? number.format(r.cut.value)+'% · '+r.cut.range+' · ' : ''}{r.label || r.question}
            </option>)}
          </select>
        </label>
        <div aria-live="polite" aria-atomic="true">
          {row.cut ? <>
            <strong>{number.format(row.cut.value)}%</strong>
            <div className={styles.track} aria-hidden="true"><i style={{width:row.cut.value+'%'}} /></div>
            <p><b>{row.cut.sample}</b> · {pt?'sem':'without'} z = {row.cut.range}</p>
            <p>{row.label}</p>
          </> : <p>{row.answer}</p>}
          <details><summary>{pt?'Condições do teste':'Test conditions'}</summary>
            <p>{row.question}</p>{row.cut && <p>{row.answer}</p>}
            <small>{row.id} · {row.updated}</small>
          </details>
          <a href={row.url}>{pt?'Abrir ficha':'Open record'} {i?'B':'A'} →</a>
        </div>
      </div>)}
    </div>
    <details className={styles.list}>
      <summary>{pt?'Todas as execuções':'All runs'} · {rows.length}</summary>
      <label>{pt?'Filtrar por amostra, faixa, prior ou código':'Filter by sample, range, prior or ID'}
        <input type="search" value={query} onChange={e=>search(e.target.value)} />
      </label>
      <span role="status">{filtered.length} / {rows.length}</span>
      <ul role="list">{filtered.map(row=><li key={row.id}>
        <div>
          <a href={row.url}>{row.cut ? number.format(row.cut.value)+'% · '+row.cut.sample+' · z = '+row.cut.range : row.question}</a>
          <p>{row.label}</p><small>{row.id} · {row.updated}</small>
        </div>
        <div>{['A','B'].map((letter,i)=><button key={letter} type="button" aria-pressed={row===pair[i]}
          disabled={row===pair[1-i]} aria-label={(pt?'Usar como ':'Use as ')+letter+' · '+row.id}
          onClick={()=>choose(i,row.id)}>{letter}</button>)}</div>
      </li>)}</ul>
      <a href="#compare-runs">{pt?'Voltar à comparação':'Return to comparison'} ↑</a>
    </details>
  </section>;
}
