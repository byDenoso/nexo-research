import {RedshiftPlot} from './RedshiftPlot';
import {pick, type Locale} from '@/lib/i18n';
import {getDossier} from '@/lib/data';
import expected from '../../data/source/redshift-exclusion-expected.json';

export const redshiftId = 'T-05ae703af393';
export const redshiftSlug = redshiftId.toLowerCase();

// expected.json as published by byDenoso/nexo-analyses at 95bd99da855f.
const des = expected.compilations.find(entry => entry.compilation === 'DES-SN5YR')!;
const union = expected.compilations.find(entry => entry.compilation === 'Union3')!;
const firstCut = [des.holds[0]!.fraction_removed!, union.holds[0]!.fraction_removed!] as const;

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
    ...des.holds.map(cut => ({
      label: 'z = ' + cut.band.map(value => redshift.format(value)).join('–'),
      values: [cut.delta_chi2, union.holds.find(other => other.band[0] === cut.band[0] && other.band[1] === cut.band[1])?.delta_chi2],
    })),
  ];
  const missing = pt ? 'Sem ajuste' : 'No fit';
  const maximum = 10;
  const dossier = getDossier(redshiftId);
  const data = dossier?.artefacts?.[0];
  const table = (
    <table className="nx-redshift-table">
      <caption>{pt ? 'Δχ² do CPL sobre ΛCDM por faixa retirada' : 'Δχ² of CPL over ΛCDM by excluded range'}</caption>
      <thead><tr><th scope="col">{pt ? 'Faixa retirada' : 'Excluded range'}</th><th scope="col">DES-SN5YR</th><th scope="col">Union3</th></tr></thead>
      <tbody>
        {rows.map(row => (
          <tr key={row.label}>
            <th scope="row">{row.label}</th>
            {row.values.map((value, series) => (
              <td key={series}>
                {value === undefined ? <span className="nx-redshift-missing">{missing}</span> : <>
                  {number.format(value)}
                  <span className="nx-redshift-track" aria-hidden="true">
                    <span className={series === 0 ? 'nx-solid' : 'nx-hatched'} style={{inlineSize: `${value / maximum * 100}%`}} />
                  </span>
                </>}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <figure className="nx-paper-figure" aria-labelledby="redshift-figure-title">
      <figcaption>
        <p className="nx-eyebrow">{pt ? 'Figura · DES-SN5YR × Union3' : 'Figure · DES-SN5YR × Union3'}</p>
        <h2 id="redshift-figure-title">{pt ? 'Ganho do CPL sobre ΛCDM por corte de redshift' : 'CPL fit improvement over ΛCDM by redshift cut'}</h2>
        <p>{pt ? 'Δχ² = χ²(ΛCDM) − χ²(CPL), com BAO do DESI DR2 e prior Ωₘ = 0,30 ± 0,01. Cada faixa é retirada separadamente.' : 'Δχ² = χ²(ΛCDM) − χ²(CPL), with DESI DR2 BAO and an Ωₘ = 0.30 ± 0.01 prior. Each interval is removed separately.'}</p>
      </figcaption>
      <RedshiftPlot locale={locale} rows={rows} maximum={maximum} />
      <div className="nx-redshift-compact">{table}</div>
      <p className="nx-figure-note">{pt ? 'Barras mais curtas indicam menor ganho de ajuste. Union3 fica com menos de 10 pontos no último corte.' : 'Shorter bars indicate a smaller improvement. Fewer than 10 Union3 points remain after the final cut.'}</p>
      <div className="nx-figure-links">
        <details className="nx-values">
          <summary>{pt ? 'Ler os valores em tabela' : 'Read values as a table'}</summary>
          {table}
        </details>
        {data && <a className="text-link" href={data.url} title={data.sha256 ? `SHA-256 ${data.sha256}` : undefined}>
          {pt ? 'Ver dados da figura' : 'View figure data'}{data.sha256 && <small> · SHA-256 {data.sha256.slice(0, 8)}…{data.sha256.slice(-4)}</small>}
        </a>}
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
