import {RedshiftPlot} from './RedshiftPlot';
import {pick, type Locale} from '@/lib/i18n';
import {getDossier} from '@/lib/data';
import expected from '../../data/source/redshift-exclusion-expected.json';

export const redshiftId = 'T-05ae703af393';
export const redshiftSlug = redshiftId.toLowerCase();

// expected.json as published by byDenoso/nexo-analyses at 95bd99da855f.
const des = expected.compilations.find(entry => entry.compilation === 'DES-SN5YR')!;
const union = expected.compilations.find(entry => entry.compilation === 'Union3')!;
export const firstCut = [des.holds[0]!.fraction_removed!, union.holds[0]!.fraction_removed!] as const;

export const redshiftLimit = {
  'pt-BR': 'A queda do ganho de ajuste quantifica a contribuição do recorte. O baixo redshift concentra a preferência, sobretudo no DES-SN5YR.',
  en: 'The decrease in fit improvement quantifies the contribution of the cut. The preference is concentrated at low redshift, especially in DES-SN5YR.',
};

export function RedshiftFigure({locale}: {locale: Locale}) {
  const pt = locale === 'pt';
  const number = new Intl.NumberFormat(pt ? 'pt-BR' : 'en-GB', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const redshift = new Intl.NumberFormat(pt ? 'pt-BR' : 'en-GB', {maximumFractionDigits: 2});
  const rows = [
    {label: pt ? 'Amostra completa' : 'Full sample', values: [des.full.delta_chi2, union.full.delta_chi2]},
    ...des.holds.map(cut => {
      const other = union.holds.find(row => row.band[0] === cut.band[0] && row.band[1] === cut.band[1]);
      return {
        label: 'z = ' + cut.band.map(value => redshift.format(value)).join('–'),
        values: [cut.delta_chi2, other?.delta_chi2],
        removed: [cut.fraction_removed, other?.fraction_removed],
      };
    }),
  ];
  const missing = pt ? 'Sem ajuste' : 'No fit';
  const dossier = getDossier(redshiftId);
  const data = dossier?.artefacts?.[0];

  return (
    <figure className="nx-paper-figure" aria-labelledby="redshift-figure-title">
      <figcaption>
        <p className="nx-eyebrow">{pt ? 'Figura · DES-SN5YR × Union3' : 'Figure · DES-SN5YR × Union3'}</p>
        <h2 id="redshift-figure-title">{pt ? 'Ganho de ajuste por corte' : 'Fit improvement by cut'}</h2>
        <p>{pt ? 'O comprimento das barras mede quanto a energia escura variável melhora o ajuste em relação ao modelo padrão. Cada faixa é retirada separadamente.' : 'Bar length measures how much evolving dark energy improves the fit over the standard model. Each interval is removed separately.'}</p>
      </figcaption>
      <RedshiftPlot locale={locale} rows={rows}/>
      <p className="nx-figure-note">{pt ? 'Barras mais curtas indicam menor ganho de ajuste. Union3 fica com menos de 10 pontos no último corte.' : 'Shorter bars indicate a smaller improvement. Fewer than 10 Union3 points remain after the final cut.'}</p>
      <div className="nx-figure-links">
        <details className="nx-values">
          <summary>{pt ? 'Ler os valores em tabela' : 'Read values as a table'}</summary>
          <table>
            <caption>{pt ? 'Ganho de ajuste, Δχ²' : 'Fit improvement, Δχ²'}</caption>
            <thead><tr><th scope="col">{pt ? 'Faixa retirada' : 'Excluded range'}</th><th scope="col">DES-SN5YR</th><th scope="col">Union3</th></tr></thead>
            <tbody>
              {rows.map(row => <tr key={row.label}><th scope="row">{row.label}</th>{row.values.map((value, index) => <td key={index}>{value === undefined ? missing : number.format(value)}</td>)}</tr>)}
            </tbody>
          </table>
        </details>
        {data && <a className="text-link" href={data.url}>{pt ? 'Ver dados da figura' : 'View figure data'}</a>}
      </div>
    </figure>
  );
}

export function RedshiftFinding({locale, precise = false}: {locale: Locale; precise?: boolean}) {
  const pt = locale === 'pt';
  const percent = new Intl.NumberFormat(pt ? 'pt-BR' : 'en-GB', {style: 'percent', minimumFractionDigits: precise ? 1 : 0, maximumFractionDigits: precise ? 1 : 0});
  const [value, comparison] = firstCut.map(fraction => percent.format(fraction));
  return pt
    ? <>Retirar as supernovas entre <b>redshift 0,01–0,15</b> reduziu o ganho de ajuste em <strong>{value}</strong> no DES-SN5YR e em <strong>{comparison}</strong> no Union3. Ambos os ajustes usam BAO do DESI DR2 com a mesma condição de densidade de matéria.</>
    : <>Removing supernovae between <b>redshift 0.01–0.15</b> reduced the fit improvement by <strong>{value}</strong> in DES-SN5YR and <strong>{comparison}</strong> in Union3. Both fits use DESI DR2 BAO with the same matter-density prior.</>;
}

export function RedshiftLimit({locale}: {locale: Locale}) {
  return <div className="nx-limit" id="limits">
    <h2>{locale === 'pt' ? 'Leitura do ajuste' : 'Fit interpretation'}</h2>
    <p>{pick(redshiftLimit, locale)}</p><details><summary>{locale==='pt'?'Definição da redução':'Definition of the reduction'}</summary><p>{locale==='pt'?'A fração de Δχ² removida quantifica a contribuição do recorte ao ganho de ajuste.':'The fraction of Δχ² removed quantifies the contribution of the cut to the fit improvement.'}</p></details>
  </div>;
}
