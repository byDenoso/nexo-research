import Link from 'next/link';
import observations from '../../public/observations-2026-12-25.json';
import type {Locale} from '@/lib/i18n';
import {number} from '@/lib/astro-week';
import {BurstPlot} from './BurstPlot';
import styles from './NewResults.module.css';

export function NewResults({locale}:{locale:Locale}) {
  const pt=locale==='pt';
  const {grb,eclipses:e,transits:t,lithium:l}=observations;
  const ratios=(values:number[])=>values.join('/');
  const compact=[
    {
      survey:e.survey,
      value:e.oppositeDelays+'/'+e.pairs,
      title:pt?'Eclipses na Pequena Nuvem de Magalhães':'Eclipses in the Small Magellanic Cloud',
      body:pt?
        `Em ${e.oppositeDelays} dos ${e.pairs} sistemas com ao menos ${e.minimumSeasons} temporadas, os atrasos dos eclipses têm sinais opostos. A expectativa ao acaso é de ${number(e.expected,locale,2)} (p = ${number(e.p,locale,4)}).`:
        `Of ${e.pairs} systems with at least ${e.minimumSeasons} seasons of observations, ${e.oppositeDelays} showed opposite eclipse timing shifts. We expected ${e.expected} by chance (p = ${e.p}).`
    },
    {
      survey:l.survey,
      value:ratios(l.rapidNoCloseCompanionDetected),
      title:pt?'Lítio em gigantes de rotação rápida':'Lithium in rapidly rotating giants',
      body:pt?
        `A largura equivalente de Li I em 6707,8 Å superou ${l.thresholdMilliAngstrom} mÅ em ${ratios(l.rapidNoCloseCompanionDetected)} gigantes rápidas sem companheira próxima detectada, ${ratios(l.rapidCloseBinary)} em binárias próximas e ${ratios(l.comparisonGiants)} no controle.`:
        `The equivalent width of Li I at 6707.8 Å exceeded ${l.thresholdMilliAngstrom} mÅ in ${ratios(l.rapidNoCloseCompanionDetected)} rapid rotators with no detected close companion, ${ratios(l.rapidCloseBinary)} in close binaries and ${ratios(l.comparisonGiants)} controls.`
    },
    {
      survey:t.survey,
      value:t.periodMatches+'/'+t.systems,
      title:pt?'Períodos de trânsito e órbitas binárias':'Transit periods and binary orbits',
      body:pt?
        <>Dos {t.systems} candidatos a planeta com solução orbital do Gaia, {t.periodMatches} têm períodos compatíveis a 1% com razões 1, 2 ou ½. <a href={t.reference}>Tarrants e Mendes (2023)</a> já haviam listado {t.previouslyListed} deles.</>:
        <>Of {t.systems} planet candidates with Gaia orbital solutions, {t.periodMatches} match period ratios of 1, 2 or ½ within 1%. <a href={t.reference}>Tarrants and Mendes (2023)</a> listed {t.previouslyListed} of them.</>
    }
  ];
  return <section className={'wrap '+styles.results} id="latest" aria-labelledby="latest-title" data-atlas-chapter>
    <div className={styles.intro}>
      <h2 id="latest-title">{pt?'Resultados recentes':'Recent results'}</h2>
      <div className={styles.resources}>
        <Link prefetch={false} href={'/'+locale+'/results'}>{pt?'Consultar o catálogo':'Browse the catalogue'} <span aria-hidden="true">→</span></Link>
        <a href={'/observations-'+observations.through+'.json'} download>{pt?'Dados':'Data'} · JSON <span aria-hidden="true">↓</span></a>
      </div>
    </div>
    <div className={styles.feature}>
      <div>
        <p className={styles.label}>{grb.survey}</p>
        <h3>{pt?'Pulsos tardios em explosões de raios gama':'Late pulses in gamma-ray bursts'}</h3>
        <p>{pt?'O mesmo pulso de raios gama aparece em dois satélites depois da explosão?':'Did two satellites see the same pulse of gamma rays after the burst?'}</p>
        <p>{pt?
          <>O perfil tardio do Swift/BAT reaparece no Fermi/GBM em <strong>{grb.matches.length} de {grb.coverage} eventos</strong> com cobertura simultânea. Nenhuma das {grb.controls} janelas de controle passou pelo mesmo corte.</>:
          <>The late Swift/BAT profile recurs in Fermi/GBM data for <strong>{grb.matches.length} of {grb.coverage} events</strong> with simultaneous coverage. None of the {grb.controls} control windows passed the same test.</>}</p>
        <p>{pt?
          `Ao admitir que o brilho de fundo varie até 3% por segundo, em vez de 1%, ${grb.robustAtThreePercent} perfis ainda passam pelo teste. Identificar a causa dos pulsos exige outro teste.`:
          `When the allowed background variation per second rose from 1% to 3%, ${grb.robustAtThreePercent} profiles retained the signal. Identifying the cause of the pulses requires a separate test.`}</p>
      </div>
      <BurstPlot points={grb.matches} locale={locale}/>
    </div>
    <div className={styles.rows}>
      {compact.map(row=><article key={row.survey}>
        <div><p className={styles.label}>{row.survey}</p><strong>{row.value}</strong></div>
        <h3>{row.title}</h3>
        <p>{row.body}</p>
      </article>)}
    </div>
  </section>;
}
