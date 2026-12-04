import { useMemo, useState } from 'react'
import { kanjiByChar, kanjiLessons } from '../../content/kanji'
import { cardsForLesson } from '../../domain/cards'
import { questionForCard, type Question } from '../../domain/prompts'
import { shuffle } from '../../domain/random'
import { formatRef, parseVerseKey } from '../../content/bible'
import type { DrillResult } from '../../components/drill/DrillRunner'
import { DrillRunner } from '../../components/drill/DrillRunner'
import { SpeakButton } from '../../components/SpeakButton'
import { StrokeOrder } from '../../components/StrokeOrder'
import { StepFlow, type Step } from './StepFlow'

interface Props {
  lessonId: string
  onComplete: (results: DrillResult[]) => void
}

function KanjiPager({ chars, onDone }: { chars: string[]; onDone: () => void }) {
  const [index, setIndex] = useState(0)
  const kanji = kanjiByChar.get(chars[index]!)!
  return (
    <div className="stack">
      <div className="learn-card">
        <p className="learn-card__glyph jp" lang="ja">{kanji.char}</p>
        <h2>{kanji.meaning}</h2>
        <dl className="facts">
          <div><dt>On</dt><dd className="jp-ui" lang="ja">{kanji.on.join('、') || '-'}</dd></div>
          <div><dt>Kun</dt><dd className="jp-ui" lang="ja">{kanji.kun.join('、') || '-'}</dd></div>
          <div><dt>In scripture</dt><dd>{formatRef(parseVerseKey(kanji.seenIn))}</dd></div>
        </dl>
        {kanji.note && <p className="muted small">{kanji.note}</p>}
        <StrokeOrder text={kanji.char} size={150} />
        <ul className="wordlist" role="list">
          {kanji.examples.map((ex) => (
            <li key={ex.ja} className="wordlist__row">
              <span className="jp wordlist__ja" lang="ja">{ex.ja}</span>
              <span className="muted"><span className="jp-ui" lang="ja">{ex.reading}</span> · {ex.en}</span>
              <SpeakButton text={ex.reading} />
            </li>
          ))}
        </ul>
      </div>
      <div className="btn-row">
        <button type="button" className="btn" disabled={index === 0} onClick={() => setIndex(index - 1)}>Back</button>
        <span className="muted small">{index + 1} of {chars.length}</span>
        {index + 1 < chars.length ? (
          <button type="button" className="btn btn--primary" onClick={() => setIndex(index + 1)}>Next</button>
        ) : (
          <button type="button" className="btn btn--primary" onClick={onDone}>Start practice</button>
        )}
      </div>
    </div>
  )
}

export function KanjiLesson({ lessonId, onComplete }: Props) {
  const lesson = kanjiLessons.find((l) => l.id === lessonId)!
  const steps = useMemo<Step[]>(() => {
    const cards = cardsForLesson(lessonId)
    const ctx = { introduced: () => [] as string[] }
    const questionsOf = (kind: string) =>
      shuffle(cards.filter((c) => c.id.endsWith(`:${kind}`)), `${lessonId}-${kind}`)
        .map((card) => questionForCard(card, ctx, `${lessonId}:${card.id}`))
        .filter((q): q is Question => q !== null)
    const drill = (id: string, label: string, kind: string): Step => ({
      id, label,
      render: ({ next, collect }) => <DrillRunner title={label} questions={questionsOf(kind)} onFinish={(r) => { collect(r); next() }} />,
    })
    return [
      { id: 'learn', label: 'Learn', render: ({ next }) => <KanjiPager chars={lesson.chars} onDone={next} /> },
      drill('meaning', 'Meaning', 'meaning'),
      drill('reading', 'Reading', 'reading'),
      drill('write', 'Write', 'write'),
    ]
  }, [lessonId, lesson.chars])

  return <StepFlow steps={steps} onComplete={onComplete} />
}
