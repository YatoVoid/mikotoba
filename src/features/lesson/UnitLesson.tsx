import { useMemo } from 'react'
import { unitById } from '../../content/foundations'
import { cardsForLesson } from '../../domain/cards'
import { questionForCard, type Question } from '../../domain/prompts'
import { shuffle } from '../../domain/random'
import type { DrillResult } from '../../components/drill/DrillRunner'
import { DrillRunner } from '../../components/drill/DrillRunner'
import { RubyText } from '../../components/RubyText'
import { SpeakButton } from '../../components/SpeakButton'
import { useSettings } from '../../app/settings'
import { StepFlow, type Step } from './StepFlow'
import { plainText } from '../../domain/ruby'

interface Props {
  unitId: string
  onComplete: (results: DrillResult[]) => void
}

function Explain({ unitId, onDone }: { unitId: string; onDone: () => void }) {
  const unit = unitById.get(unitId)!
  const { settings } = useSettings()
  return (
    <div className="stack">
      <p className="lede">{unit.summary}</p>
      {unit.explanation.map((block) => (
        <section key={block.heading} className="stack stack--tight">
          <h2>{block.heading}</h2>
          <p className="prose">{block.body}</p>
        </section>
      ))}
      <section className="stack stack--tight">
        <h2>Examples</h2>
        <ul className="examples" role="list">
          {unit.examples.map((ex) => (
            <li key={ex.ja} className="example">
              <p className="jp example__ja"><RubyText source={ex.ja} furigana={settings.furigana} /></p>
              <p className="muted">{ex.en}</p>
              <SpeakButton text={plainText(ex.ja)} />
            </li>
          ))}
        </ul>
      </section>
      {unit.vocab.length > 0 && (
        <section className="stack stack--tight">
          <h2>New words</h2>
          <ul className="wordlist" role="list">
            {unit.vocab.map((word) => (
              <li key={word.id} className="wordlist__row">
                <span className="jp wordlist__ja"><RubyText source={word.ja} furigana /></span>
                <span className="muted">{word.en}</span>
                <SpeakButton text={word.reading} label="Listen" />
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="btn-row"><button type="button" className="btn btn--primary" onClick={onDone}>Start practice</button></div>
    </div>
  )
}

export function UnitLesson({ unitId, onComplete }: Props) {
  const steps = useMemo<Step[]>(() => {
    const cards = cardsForLesson(unitId)
    const ctx = { introduced: () => [] as string[] }
    const build = (filter: (id: string) => boolean, seed: string): Question[] =>
      shuffle(cards.filter((c) => filter(c.id)), seed)
        .map((card) => questionForCard(card, ctx, `${unitId}:${card.id}`))
        .filter((q): q is Question => q !== null)
    const vocab = build((id) => id.startsWith('vocabulary:'), `${unitId}-vocab`)
    const grammar = build((id) => id.startsWith('grammar:'), `${unitId}-grammar`)

    const drill = (id: string, label: string, questions: Question[]): Step => ({
      id, label,
      render: ({ next, collect }) => <DrillRunner title={label} questions={questions} onFinish={(r) => { collect(r); next() }} />,
    })
    return [
      { id: 'explain', label: 'Explanation', render: ({ next }) => <Explain unitId={unitId} onDone={next} /> },
      ...(vocab.length > 0 ? [drill('vocab', 'Words', vocab)] : []),
      drill('grammar', 'Grammar', grammar),
    ]
  }, [unitId])

  return <StepFlow steps={steps} onComplete={onComplete} />
}
