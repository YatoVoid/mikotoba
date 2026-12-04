import { useMemo, useState } from 'react'
import { useSettings } from '../../app/settings'
import { formatRef, parseVerseKey } from '../../content/bible'
import { answerMode, memoryLevel } from '../../domain/recall'
import type { Grade } from '../../domain/scheduler'
import type { FsrsState } from '../../domain/types'
import { ArrangeExercise } from './ArrangeExercise'
import { ClozeExercise } from './ClozeExercise'
import { ReadVerse } from './ReadVerse'
import { RecallExercise } from './RecallExercise'
import { verseModel, type VerseLanguage } from './verseModel'

interface Props {
  verseKey: string
  language: VerseLanguage
  state?: FsrsState
  onDone: (rating: Grade) => void
}

const LEVEL_LABEL = ['', 'Fill the gaps', 'Reconstruct', 'Type the gaps', 'Type most of it', 'Recite']

export function VerseExercise({ verseKey, language, state, onDone }: Props) {
  const { settings } = useSettings()
  const model = useMemo(
    () => verseModel(verseKey, language, { englishTranslation: settings.englishTranslation, japaneseTranslation: settings.japaneseTranslation }),
    [verseKey, language, settings.englishTranslation, settings.japaneseTranslation],
  )
  const reps = state?.reps ?? 0
  const level = memoryLevel(state?.stability ?? 0, reps)
  const [stage, setStage] = useState<'read' | 'try'>(reps === 0 ? 'read' : 'try')

  if (!model) return <p className="muted">This verse is not available.</p>

  const heading = (
    <div className="page__head">
      <h2>{formatRef(parseVerseKey(verseKey))} <span className="muted small">{language === 'en' ? 'English' : '日本語'}</span></h2>
      <p className="small muted">{stage === 'read' ? 'Read it carefully first' : `Level ${level} of 5: ${LEVEL_LABEL[level]}`}</p>
    </div>
  )

  return (
    <div className="stack">
      {heading}
      {stage === 'read' && <ReadVerse model={model} onContinue={() => setStage('try')} />}
      {stage === 'try' && level === 2 && <ArrangeExercise model={model} onDone={onDone} />}
      {stage === 'try' && (level === 1 || level === 3 || level === 4) && (
        <ClozeExercise model={model} level={level} mode={answerMode(level)} onDone={onDone} />
      )}
      {stage === 'try' && level === 5 && <RecallExercise model={model} onDone={onDone} />}
    </div>
  )
}
