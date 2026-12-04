import { useMemo, useState } from 'react'
import { useSettings } from '../../app/settings'
import { DrillRunner } from '../../components/drill/DrillRunner'
import { chooseOptions } from '../../domain/recall'
import type { ChoiceQuestion } from '../../domain/prompts'
import { Rating, type Grade } from '../../domain/scheduler'
import { passages, passageVerseKeys, verseText, type Passage } from '../../content/bible'
import { ReadVerse } from './ReadVerse'
import { RecallExercise } from './RecallExercise'
import { verseModel, type VerseLanguage } from './verseModel'

export type PracticeMode = 'listen' | 'comprehension' | 'production' | 'shadow' | 'recite'

export const PRACTICE_LABEL: Record<PracticeMode, string> = {
  listen: 'Listening',
  comprehension: 'Japanese to English',
  production: 'English to Japanese',
  shadow: 'Pronunciation',
  recite: 'Recite the passage',
}

interface Props {
  passage: Passage
  language: VerseLanguage
  mode: PracticeMode
  onExit: () => void
}

const allKeys = passages.flatMap(passageVerseKeys)

function useChoice() {
  const { settings } = useSettings()
  return { englishTranslation: settings.englishTranslation, japaneseTranslation: settings.japaneseTranslation }
}

function choiceQuestions(passage: Passage, language: VerseLanguage, mode: 'listen' | 'comprehension', english: string): ChoiceQuestion[] {
  const pool = allKeys.map((k) => verseText(english, k) ?? '').filter(Boolean)
  return passageVerseKeys(passage).map((key) => {
    const correct = verseText(english, key) ?? ''
    const ja = verseModel(key, 'ja', { englishTranslation: english, japaneseTranslation: 'bungo' })
    const base = {
      kind: 'choice' as const,
      cardId: `practice:${mode}:${key}`,
      options: chooseOptions(correct, pool, `${mode}:${key}`),
      optionStyle: 'text' as const,
      answer: correct,
    }
    if (mode === 'listen') {
      const spoken = language === 'ja' ? ja?.speakText ?? '' : correct
      return { ...base, prompt: 'Which verse is this?', promptStyle: 'text' as const, listen: spoken }
    }
    return { ...base, prompt: ja?.units.map((u) => u.label).join('') ?? '', promptStyle: 'japanese' as const, hint: 'Choose the English that matches.' }
  })
}

function Shadow({ keys, language, onExit }: { keys: string[]; language: VerseLanguage; onExit: () => void }) {
  const choice = useChoice()
  const [index, setIndex] = useState(0)
  const model = verseModel(keys[index]!, language, choice)
  const next = () => (index + 1 < keys.length ? setIndex(index + 1) : onExit())
  if (!model) return null
  return (
    <div className="stack">
      <p className="muted small">Verse {index + 1} of {keys.length}. Listen, then say it aloud twice, matching the rhythm.</p>
      <ReadVerse model={model} />
      <p className="muted small">Self-check only. This does not change your schedule.</p>
      <div className="btn-row">
        <button type="button" className="btn" onClick={next}>Needs work</button>
        <button type="button" className="btn btn--primary" onClick={next}>Said it well</button>
      </div>
    </div>
  )
}

function Recite({ keys, language, onExit }: { keys: string[]; language: VerseLanguage; onExit: () => void }) {
  const choice = useChoice()
  const [index, setIndex] = useState(0)
  const [grades, setGrades] = useState<Grade[]>([])
  const model = verseModel(keys[index]!, language, choice)

  const done = (rating: Grade) => {
    setGrades([...grades, rating])
    if (index + 1 < keys.length) setIndex(index + 1)
  }

  if (grades.length === keys.length) {
    const good = grades.filter((g) => g !== Rating.Again).length
    return (
      <div className="stack">
        <h2>Recited {good} of {keys.length} verses</h2>
        <p className="muted">Recitation is a check. Your schedule changes only through the regular sessions.</p>
        <div className="btn-row"><button type="button" className="btn btn--primary" onClick={onExit}>Done</button></div>
      </div>
    )
  }
  if (!model) return null
  return (
    <div className="stack">
      <p className="muted small">Verse {index + 1} of {keys.length}. Recite in order without looking back.</p>
      <RecallExercise key={model.key} model={model} onDone={done} />
    </div>
  )
}

export function PracticeSession({ passage, language, mode, onExit }: Props) {
  const choice = useChoice()
  const keys = passageVerseKeys(passage)
  const questions = useMemo(
    () => (mode === 'listen' || mode === 'comprehension' ? choiceQuestions(passage, language, mode, choice.englishTranslation) : []),
    [passage, language, mode, choice.englishTranslation],
  )

  return (
    <div className="stack">
      <div className="section-head">
        <h2>{PRACTICE_LABEL[mode]}</h2>
        <button type="button" className="btn btn--quiet" onClick={onExit}>Exit</button>
      </div>
      {(mode === 'listen' || mode === 'comprehension') && <DrillRunner title={PRACTICE_LABEL[mode]} questions={questions} onFinish={onExit} />}
      {mode === 'production' && <ProductionRunner keys={keys} onExit={onExit} />}
      {mode === 'shadow' && <Shadow keys={keys} language={language} onExit={onExit} />}
      {mode === 'recite' && <Recite keys={keys} language={language} onExit={onExit} />}
    </div>
  )
}

function ProductionRunner({ keys, onExit }: { keys: string[]; onExit: () => void }) {
  const choice = useChoice()
  const [index, setIndex] = useState(0)
  const model = verseModel(keys[index]!, 'ja', choice)
  if (!model) return null
  return (
    <div className="stack">
      <p className="muted small">Verse {index + 1} of {keys.length}</p>
      <RecallExercise key={model.key} model={model} promptWith="english" onDone={() => (index + 1 < keys.length ? setIndex(index + 1) : onExit())} />
    </div>
  )
}
