import {runLabel} from '@/lib/run-label';
import {familyLab} from '@/lib/laboratories';
import {ReadingMode} from './ReadingMode';
import {CatalogueReturn} from './CatalogueReturn';
import {SchoolLink} from '@/components/SchoolLink';
import {familyFor, pathSlug} from '@/lib/families';
import {ModelCurves} from '@/components/experiments/ModelCurves';
import Link from 'next/link';
import {redshiftQuestion} from '@/lib/editorial';
import {RecordTools} from './RecordTools';
import {currentMethod, getManifest, lastDossierCorrection} from '@/lib/data';
import {D, tr} from '@/lib/dict';
import {fmtDate, pick, type Locale} from '@/lib/i18n';
import {href} from '@/lib/seo';
import {releaseLabel} from '@/lib/format';
import {visualText} from '@/lib/visual-language';
import type {Dossier, Result} from '@/lib/schemas';
import {NonPhantomProfile} from './DossierFitComparisons';
import {RedshiftFigure, RedshiftFinding, RedshiftLimit} from './RedshiftFigure';

export function RedshiftRecord({item, dossier, locale, archivedFigures}: {
  item: Result; dossier: Dossier; locale: Locale; archivedFigures: React.ReactNode;
}) {
  const pt = locale === 'pt';
  const family = familyFor(getManifest().results, item)!;
  const familyUrl = href(locale, '/results/families/' + pathSlug(family, locale));
  const snapshot = getManifest().generatedFrom;
  const correction = lastDossierCorrection(dossier);

  return (
    <article className="nexo-editorial nx-record">
      <div className="wrap">
        <nav className="nx-crumbs" aria-label={pt ? 'Localização' : 'Breadcrumb'}>
          <CatalogueReturn familyKey={family?.slugs.en} locale={locale}/>
          <Link href={familyUrl}>{pt ? 'Cortes por redshift' : 'Redshift cuts'}</Link>
        </nav>
        <header className="nx-record-header" id="question">
          <p className="nx-eyebrow">{pt ? 'Exclusão por redshift / Supernovas Ia' : 'Redshift exclusion / Type Ia supernovae'}</p>
          <h1>{pick(redshiftQuestion, locale)}</h1>
          <div className="analysis-context"><span>{runLabel(item,locale)}</span><code>{item.id}</code></div>
        </header>
        <div className="nx-lead nx-record-lead">
          <div className="nx-lead-copy" id="result">
            <ReadingMode locale={locale} technical={<>
              <p className="nx-deck"><RedshiftFinding locale={locale} precise /></p>
              <p>{pt?'Comparamos ΛCDM e CPL com Ωₘ = 0,30 ± 0,01. A redução é 1 − Δχ² do corte / Δχ² da amostra completa. O intervalo em Ωₘ é uma condição do ajuste.':'We compare ΛCDM and CPL with Ωₘ = 0.30 ± 0.01. The reduction is 1 − Δχ² after exclusion / full-sample Δχ². The interval on Ωₘ is a fit condition.'}</p>
            </>}>
              <p className="nx-deck"><RedshiftFinding locale={locale} precise /></p>
              <p>{pt?'O teste pergunta quanto da preferência pelo modelo variável se concentra nas supernovas próximas. As porcentagens medem a queda no ganho de ajuste.':'This test asks how much of the preference for the evolving model comes from nearby supernovae. The percentages measure the drop in fit improvement.'}</p>
            </ReadingMode>
            <p className="nx-status">{tr(D.status[item.status].d, locale)}</p>
            <RedshiftLimit locale={locale} />
            <nav className="nx-jumps" aria-label={pt ? 'Seções do teste' : 'Sections of the test'}>
              <a className="text-link" href="#method">{pt ? 'Condições e método' : 'Conditions and method'} <span aria-hidden="true">↓</span></a>
              <a className="text-link" href="#record-provenance-title">{pt ? 'Fontes e código' : 'Sources and code'} <span aria-hidden="true">↓</span></a>
            </nav>
          </div>
          <RedshiftFigure locale={locale} />
        </div>

        <div className="nx-record-body">
          <section className="nx-method" id="method">
            <h2>{pt ? 'Condições e método' : 'Conditions and method'}</h2>
            <p>{pt?'Comparamos o ajuste à amostra completa com o ajuste depois de retirar uma faixa de redshift, preservando as demais condições.':'We compare the fit to the full sample with the fit after excluding a redshift band, keeping the other conditions fixed.'}</p><details className="nx-archive"><summary>{pt?'Configuração e cálculo':'Configuration and calculation'}</summary><p>{pick(currentMethod(item), locale)}</p><p>Ωm = 0.3 ± 0.01</p>
            <p>{pt ? 'A fração removida é 1 − Δχ² após o corte / Δχ² da amostra completa, em cada compilação. Repetições com diferentes recortes e priors compartilham dados.' : 'The fraction removed is 1 − Δχ² after the cut / full-sample Δχ², for each compilation. Repeated analyses with different cuts and priors share data.'}</p></details>
            {dossier.corrections?.map(entry => (
              <div key={entry.date} className="record-correction nx-correction">
                <h3>{pt ? 'Correção sobre o CMB' : 'CMB correction'} · <time dateTime={entry.date}>{fmtDate(entry.date, locale)}</time></h3>
                <p>{visualText(pick(entry.note, locale),locale)}</p><details className="nx-archive"><summary>{pt?'Nota técnica original':'Original technical note'}</summary><p>{pick(entry.note, locale)}</p></details>
              </div>
            ))}
            {dossier.rerun && (
              <details id="rerun" className="nx-archive">
                <summary>{pt ? 'Consultar a tabela da reexecução publicada' : 'Read the published rerun table'}</summary>
                <table className="record-rerun">
                  <caption>{pt ? 'Reexecução de' : 'Rerun of'} <time dateTime={dossier.rerun.date}>{fmtDate(dossier.rerun.date, locale)}</time></caption>
                  <thead><tr><th scope="col">{pt ? 'Ajuste' : 'Fit'}</th><th scope="col">{pt ? 'Valor' : 'Value'}</th></tr></thead>
                  <tbody>{dossier.rerun.values.map(entry => <tr key={entry.label.en}><th scope="row">{pick(entry.label, locale)}</th><td>{pick(entry.value, locale)}</td></tr>)}</tbody>
                </table>
                <p className="nx-source-technical">{pt
                  ? 'A tabela histórica registra +15,5% no corte DES-SN5YR de z = 0,5–2,3. O arredondamento direto da fração no expected.json dá +15,4%. A figura usa os valores de Δχ² do JSON.'
                  : 'The archived table reports +15.5% for the DES-SN5YR cut at z = 0.5–2.3. Direct rounding of the fraction in expected.json gives +15.4%. The figure uses the Δχ² values in the JSON.'}</p>
              </details>
            )}
            <details className="nx-archive">
              <summary>{pt ? 'Ler a pergunta e as condições do registro original' : 'Read the original question and conditions'}</summary>
              <p>{pick(item.question, locale)}</p>
              <p>{pick(item.result, locale)}</p>
              <p>{pt
                ? 'O registro original arredonda a redução ao inteiro mais próximo. A comparação acima usa as frações de cada corte disponíveis no arquivo de reprodução.'
                : 'The original record rounds the reduction to the nearest whole percent. The comparison above uses the fractions for each cut in the reproduction file.'}</p>
              {archivedFigures}
              {item.figure && <ul>{item.figure.limitations.map(entry => <li key={entry.en}>{pick(entry, locale)}</li>)}</ul>}
              <Link className="text-link" href={href(locale, '/data')}>{pt ? 'Consultar o catálogo público' : 'View the public catalogue'}</Link>
            </details>
            <p><Link className="text-link arrow-link" href={familyUrl}>{pt ? 'Comparar análises com outros cortes' : 'Compare analyses with other cuts'}</Link></p>
          </section>

          <aside className="nx-sources" aria-labelledby="record-provenance-title">
            <h2 id="record-provenance-title">{pt ? 'Fontes e código' : 'Sources and code'}</h2>
            <dl>
              {dossier.datasets.map(entry => (
                <div key={entry.name}>
                  <dt title={entry.name}>{entry.name==='Prior em Ωm'?(pt?'Distribuição prévia da fração de matéria':'Matter fraction prior'):entry.name}</dt>
                  <dd title={pick(entry.role,locale)}>{entry.name==='Prior em Ωm'?(pt?'Distribuição gaussiana da fração de matéria centrada em 0,3, com desvio-padrão de 0,01, usada no lugar do ajuste aos dados do CMB no código reproduzido.':'Gaussian distribution for the matter fraction centred on 0.3, with a standard deviation of 0.01, used in place of the CMB likelihood in the reproduced code.'):visualText(pick(entry.role,locale),locale)}</dd>
                  {entry.release && <dd className="nx-source-technical">{releaseLabel(entry.release)}</dd>}
                  {entry.table && <dd className="nx-source-technical">{entry.table}</dd>}
                  {entry.reference && <dd>{entry.reference.url ? <a className="text-link" href={entry.reference.url}>{entry.reference.label}</a> : entry.reference.label}</dd>}
                </div>
              ))}
            </dl>
            <h3>{pt ? 'Análise reproduzível' : 'Reproducible analysis'}</h3>
            <ul role="list">
              {dossier.code?.map(entry => <li key={entry.url}><a className="text-link" href={entry.url}>{entry.label}</a></li>)}
              {dossier.artefacts?.map(entry => <li key={entry.url}><a className="text-link" href={entry.url}>{entry.label}</a></li>)}
              <li><a className="text-link" href="/atlas-public.json">{pt ? 'Catálogo público (JSON)' : 'Public catalogue (JSON)'}</a></li>
            </ul>
            <details className="nx-archive">
              <summary>{pt ? 'Como repetir o ajuste' : 'How to rerun the fit'}</summary>
              <p>{pt ? 'Baixe a versão 95bd99da855f e, na pasta T-05ae703af393, execute os dois comandos em um ambiente Python isolado.' : 'Download revision 95bd99da855f and run these commands in T-05ae703af393 using an isolated Python environment.'}</p>
              <pre style={{whiteSpace:'pre-wrap'}}><code>{'pip install -r requirements.txt\npython reproduce.py'}</code></pre>
              <p>{pt ? 'Compare result.json com expected.json. A reexecução de referência é de 12/11/2026.' : 'Compare result.json with expected.json from the reference rerun on 12 November 2026.'}</p>
            </details>
            <RecordTools item={item} locale={locale} />
            <p className="nx-source-technical">{pt ? 'Versão do catálogo' : 'Catalogue version'} · <time dateTime={snapshot.latestUpdate}>{fmtDate(snapshot.latestUpdate, locale)}</time></p>
            {correction && <p className="nx-source-technical">{pt ? 'Última correção editorial' : 'Last editorial correction'} · <time dateTime={correction}>{fmtDate(correction, locale)}</time></p>}
            <p className="nx-source-technical">{pt ? 'Data da análise' : 'Analysis date'} · {dossier.analysisDate ? <time dateTime={dossier.analysisDate}>{fmtDate(dossier.analysisDate, locale)}</time> : (pt ? 'Data não informada na fonte' : 'Date not reported by the source')}</p>
            {item.publishedAt && <p className="nx-source-technical">{tr(D.results.publicRecordDate, locale)} · <time dateTime={item.publishedAt}>{fmtDate(item.publishedAt, locale)}</time></p>}
            <p className="nx-source-technical">{tr(D.results.updated, locale)} · <time dateTime={item.updatedAt}>{fmtDate(item.updatedAt, locale)}</time></p>
            <Link className="text-link arrow-link" href={href(locale, '/data')}>{tr(D.data.title, locale)}</Link>
          </aside>
        </div>
        <section className="run-links">
          <h2>{pt?'Sensibilidade aos cortes de redshift':'Sensitivity to redshift cuts'}</h2>
          <p>{pt?'Compare faixas e condições de ajuste. As variantes usam dados em comum.':'Compare ranges and fit conditions. Variants share data.'}</p>
          <Link href={familyUrl+'#compare-runs'} className="text-link">{pt?'Explorar as execuções relacionadas':'Explore related runs'}</Link>
        </section>
        <ModelCurves locale={locale} />
        {dossier.nonPhantomProfile && <NonPhantomProfile profile={dossier.nonPhantomProfile} locale={locale} />}
      </div>
      <div className="wrap"><SchoolLink locale={locale} lab={family && familyLab(family)} /></div>
    </article>
  );
}
