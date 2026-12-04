import Link from 'next/link';
import {D, tr} from '@/lib/dict';
import type {Locale} from '@/lib/i18n';
import {href} from '@/lib/seo';
import styles from './home-chapters.module.css';

const lines = ['expansion', 'probes', 'galaxies'] as const;
const reading = D.how.steps.filter(step => ['hypothesis', 'tests', 'result'].includes(step.k));

const copy = {
  pt: {
    research: 'Por onde começa a pesquisa',
    researchLead: 'Da expansão do Universo às primeiras galáxias, cada pergunta leva a observações e testes diferentes.',
    questions: [
      'O que muda na história da expansão quando muda a calibração das supernovas?',
      'Observações de épocas diferentes do Universo sustentam a mesma história de expansão?',
      'O que o telescópio James Webb permite distinguir entre galáxias distantes e fontes compactas?',
    ],
    allLines: 'Ver todas as linhas de pesquisa',
    observatories: 'Mapas do céu',
    mapTitle: 'Do Grupo Local ao céu de micro-ondas',
    maps: [
      ['Via Láctea × Andrômeda', 'Explore os encontros simulados das galáxias do Grupo Local.', '/research/local-group'],
      ['DESI × eROSITA', 'Alterne entre galáxias e aglomerados e selecione uma faixa de redshift.', '/observatorio#estruturas'],
      ['Planck', 'Gire a esfera da radiação cósmica de fundo.', '/observatorio#cmb'],
      ['Luz em expansão', 'Acompanhe como o comprimento de onda da luz muda conforme o Universo se expande.', '/resultado-vivo#expansao-em-etapas'],
    ],
    evidence: 'Métodos',
    evidenceTitle: 'Como ler um resultado',
    evidenceLead: 'Siga a pergunta, as condições do teste e a interpretação para saber até onde a evidência vai.',
    sources: 'Consultar dados e fontes',
  },
  en: {
    research: 'Where the research begins',
    researchLead: 'From cosmic expansion to the earliest galaxies, each question leads to different observations and tests.',
    questions: [
      'How does supernova calibration change the inferred expansion history?',
      'Do observations from different cosmic epochs support the same expansion history?',
      'What can the James Webb Space Telescope distinguish between distant galaxies and compact sources?',
    ],
    allLines: 'See all research areas',
    observatories: 'Maps of the sky',
    mapTitle: 'From the Local Group to the microwave sky',
    maps: [
      ['Milky Way × Andromeda', 'Explore simulated encounters between the Local Group galaxies.', '/research/local-group'],
      ['DESI × eROSITA', 'Switch between galaxies and clusters and select a redshift range.', '/observatorio#estruturas'],
      ['Planck', 'Rotate the cosmic microwave background sky.', '/observatorio#cmb'],
      ['Light in an expanding Universe', 'Follow how the wavelength of light changes as the Universe expands.', '/resultado-vivo#expansao-em-etapas'],
    ],
    evidence: 'Methods',
    evidenceTitle: 'How to read a result',
    evidenceLead: 'Follow the question, the test conditions and the interpretation to see how far the evidence goes.',
    sources: 'Browse data and sources',
  },
} as const;

export function HomeChapters({locale}: {locale: Locale}) {
  const t = copy[locale];
  return (
    <>
      <section id="pesquisa-na-capa" className={styles.chapter} aria-labelledby="home-research">
        <div className={styles.chapterIntro}>
          <p className={styles.label}>{tr(D.nav.research, locale)}</p>
          <h2 id="home-research">{t.research}</h2>
          <p>{t.researchLead}</p>
          <Link href={href(locale, '/research')} className="text-link" prefetch={false}>{t.allLines} <span aria-hidden="true">→</span></Link>
        </div>
        <ul className={styles.chaptersList} role="list">
          {lines.map((line, index) => (
            <li key={line}>
              <h3><Link href={href(locale, '/research/' + line)} prefetch={false}>{tr(D.lines.items[line].n, locale)} <span aria-hidden="true">→</span></Link></h3>
              <p>{t.questions[index]}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="mapas-do-ceu" className={styles.chapter} aria-labelledby="home-observatory">
        <div className={styles.chapterIntro}>
          <p className={styles.label}>{t.observatories}</p>
          <h2 id="home-observatory">{t.mapTitle}</h2>
        </div>
        <ul className={styles.chaptersList} role="list">
          {t.maps.map(([title, detail, path]) => <li key={path}>
            <h3><Link href={href(locale, path)} prefetch={false}>{title} <span aria-hidden="true">→</span></Link></h3>
            <p>{detail}</p>
          </li>)}
        </ul>
      </section>

      <section id="ler-evidencia" className={styles.chapter} aria-labelledby="home-evidence">
        <div className={styles.chapterIntro}>
          <p className={styles.label}>{t.evidence}</p>
          <h2 id="home-evidence">{t.evidenceTitle}</h2>
          <p>{t.evidenceLead}</p>
          <Link href={href(locale, '/data')} className="text-link" prefetch={false}>{t.sources} <span aria-hidden="true">→</span></Link>
        </div>
        <ol className={styles.chaptersList} role="list">
          {reading.map(step => (
            <li key={step.k}>
              <h3><Link href={href(locale, '/methods#' + step.k)} prefetch={false}>{tr(step.n, locale)} <span aria-hidden="true">→</span></Link></h3>
              <p>{tr(step.d, locale)}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
