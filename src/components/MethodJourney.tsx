'use client';

import {useId, useState} from 'react';
import Link from 'next/link';
import styles from './MethodJourney.module.css';
import type {Locale} from '@/lib/i18n';
import {href} from '@/lib/seo';

const stages = {
  pt: [
    ['Imagine uma pergunta', 'O que faria uma explicação falhar? O critério é definido antes de olhar o resultado.', 'hypothesis'],
    ['Escolha observações', 'Usamos levantamentos públicos. Cada conjunto observa uma parte diferente da história cósmica.', 'data'],
    ['Compare histórias', 'As previsões de duas histórias da expansão são confrontadas nas mesmas observações.', 'model'],
    ['Mude uma condição', 'Retirar uma parte da amostra ou variar uma hipótese mostra quanto a conclusão depende dela.', 'tests'],
    ['Tente refutar', 'A revisão procura explicações rivais, escolhas ocultas e efeitos do método.', 'review'],
    ['Leia o resultado', 'Veja a conclusão registrada, as condições do teste e o estado da evidência.', 'result'],
    ['Consulte as fontes', 'Os artigos aprovados e materiais originais permitem examinar a análise em detalhe.', 'publication'],
  ],
  en: [
    ['Imagine a question', 'What would make an explanation fail? The criterion is set before examining the outcome.', 'hypothesis'],
    ['Choose observations', 'Public surveys observe different portions of cosmic history.', 'data'],
    ['Compare histories', 'Predictions from two expansion histories are confronted with the same observations.', 'model'],
    ['Change a condition', 'Removing a part of the sample or varying an assumption reveals how much the conclusion depends on it.', 'tests'],
    ['Try to refute', 'Review looks for competing explanations, hidden choices and effects of the method.', 'review'],
    ['Read the outcome', 'See the recorded conclusion, test conditions and evidence status.', 'result'],
    ['Consult sources', 'Authorised papers and original materials allow the analysis to be examined in detail.', 'publication'],
  ],
} as const;

export function MethodJourney({locale}: {locale: Locale}) {
  const pt = locale === 'pt', id = useId();
  const [selected, setSelected] = useState(0);
  const steps = stages[locale], [title, description, anchor] = steps[selected]!;
  return <section className={`card method-journey motion-reveal ${styles.journey}`} aria-labelledby={id}>
    <p className="kicker">{pt ? 'Experiência guiada' : 'Guided experience'}</p>
    <h2 id={id}>{pt ? 'Faça o percurso de uma investigação' : 'Follow the path of an investigation'}</h2>
    <div className="experiment-tools" role="group" aria-label={pt ? 'Etapas da investigação' : 'Investigation stages'}>
      {steps.map(([name], index) => <button type="button" key={name} aria-pressed={index === selected} onClick={() => setSelected(index)}>{name}</button>)}
    </div>
    <div className={styles.reading} aria-live="polite"><strong>{title}</strong><p>{description}</p></div>
    <div className="experiment-tools">
      <button type="button" disabled={selected === 0} onClick={() => setSelected(n => n - 1)}>{pt ? 'Anterior' : 'Previous'}</button>
      <button type="button" disabled={selected === steps.length - 1} onClick={() => setSelected(n => n + 1)}>{pt ? 'Próxima etapa' : 'Next stage'}</button>
      <a className="text-link" href={'#' + anchor}>{pt ? 'Como funciona esta etapa' : 'How this stage works'} ↓</a>
      <Link className="text-link" prefetch={false} href={href(locale, '/resultado-vivo')}>{pt ? 'Experimente com dados' : 'Experiment with data'} →</Link>
    </div>
  </section>;
}
