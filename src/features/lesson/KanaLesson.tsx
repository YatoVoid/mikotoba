import { useMemo, useState } from 'react'
import { kanaLessons, type KanaEntry, type KanaScript } from '../../content/kana'
import { drillWords } from '../../content/drillWords'
import { cardsForLesson } from '../../domain/cards'
import { expandLongVowels, kanaToRomaji } from '../../domain/romaji'
import { questionForCard, type Question } from '../../domain/prompts'
import { shuffle } from '../../domain/random'
import type { DrillResult } from '../../components/drill/DrillRunner'
import { DrillRunner } from '../../components/drill/DrillRunner'
import { SpeakButton } from '../../components/SpeakButton'
import { StrokeOrder } from '../../components/StrokeOrder'
import { StepFlow, type Step } from './StepFlow'

interface Props {
  lessonId: string
  script: KanaScript
  onComplete: (results: DrillResult[]) => void
}

const EXTRA_CHARS_FROM_LESSON = 14
const EXTRAS = 'っッーゃゅょャュョ'

function allowedCharacters(script: KanaScript, lessonIndex: number): Set<string> {
  const learned = kanaLessons(script).slice(0, lessonIndex + 1).flatMap((l) => l.chars.map((c) => c[script]))
  const set = new Set([...learned.join('')])
  if (lessonIndex + 1 >= EXTRA_CHARS_FROM_LESSON) for (const c of EXTRAS) set.add(c)
  return set
}

function wordQuestions(script: KanaScript, lessonIndex: number, lessonChars: string): Question[] {
  const allowed = allowedCharacters(script, lessonIndex)
  const fresh = new Set([...lessonChars])
  const usable = drillWords(script).filter((w) => [...w.kana].every((c) => allowed.has(c)))
  const useful = usable.filter((w) => [...w.kana].some((c) => fresh.has(c)))
  return shuffle(useful, `${script}-${lessonIndex}-words`)
    .slice(0, 6)
    .map((word) => ({
      kind: 'typed' as const,
      cardId: `word:${word.kana}`,
      prompt: word.kana,
      promptStyle: 'japanese' as const,
      hint: `${word.en}. Type how it is read`,
      accepted: [word.kana, expandLongVowels(word.kana)],
      reveal: kanaToRomaji(word.kana),
      speak: word.kana,
    }))
}

function LearnPager({ entries, script, onDone }: { entries: KanaEntry[]; script: KanaScript; onDone: () => void }) {
  const [index, setIndex] = useState(0)
  const entry = entries[index]!
  const char = entry[script]
  const example = drillWords(script).find((w) => w.kana.includes(char))
  return (
    <div className="stack">
      <div className="learn-card">
        <p className="learn-card__glyph jp-ui" lang="ja">{char}</p>
        <p className="learn-card__romaji">{entry.romaji}</p>
        <SpeakButton text={entry.hiragana} />
        <StrokeOrder text={char} size={132} />
        {example && (
          <p className="muted small">
            Seen in <span className="jp-ui" lang="ja">{example.kana}</span> ({example.en})
          </p>
        )}
      </div>
      <div className="btn-row">
        <button type="button" className="btn" disabled={index === 0} onClick={() => setIndex(index - 1)}>Back</button>
        <span className="muted small">{index + 1} of {entries.length}</span>
        {index + 1 < entries.length ? (
          <button type="button" className="btn btn--primary" onClick={() => setIndex(index + 1)}>Next</button>
        ) : (
          <button type="button" className="btn btn--primary" onClick={onDone}>Start practice</button>
        )}
      </div>
    </div>
  )
}

export function KanaLesson({ lessonId, script, onComplete }: Props) {
  const lessons = kanaLessons(script)
  const lessonIndex = lessons.findIndex((l) => l.id === lessonId)
  const lesson = lessons[lessonIndex]!

  const steps = useMemo<Step[]>(() => {
    const cards = cardsForLesson(lessonId)
    const ctx = { introduced: () => lessons.slice(0, lessonIndex + 1).flatMap((l) => l.chars.map((c) => c[script])) }
    const questionsOf = (kind: string) =>
      shuffle(cards.filter((c) => c.id.endsWith(`:${kind}`)), `${lessonId}-${kind}`)
        .map((card) => questionForCard(card, ctx, `${lessonId}:${card.id}`))
        .filter((q): q is Question => q !== null)

    const drill = (id: string, label: string, kind: string): Step => ({
      id, label,
      render: ({ next, collect }) => (
        <DrillRunner title={label} questions={questionsOf(kind)} onFinish={(r) => { collect(r); next() }} />
      ),
    })

    const words = wordQuestions(script, lessonIndex, lesson.chars.map((c) => c[script]).join(''))
    const wordStep: Step[] = words.length === 0 ? [] : [{
      id: 'words', label: 'Read words',
      render: ({ next }) => <DrillRunner title="Read words" questions={words} onFinish={next} />,
    }]

    return [
      { id: 'learn', label: 'Learn', render: ({ next }) => <LearnPager entries={lesson.chars} script={script} onDone={next} /> },
      drill('recognize', 'Recognize', 'read'),
      drill('type', 'Type', 'type'),
      drill('write', 'Write', 'write'),
      ...wordStep,
    ]
  }, [lessonId])

  return <StepFlow steps={steps} onComplete={onComplete} />
}
