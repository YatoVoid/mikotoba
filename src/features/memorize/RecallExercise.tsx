import { useState } from 'react'
import { useSettings } from '../../app/settings'
import { ratingForScore } from '../../domain/grading'
import { diffWords } from '../../domain/recall'
import { romajiToHiragana } from '../../domain/romaji'
import { Rating, type Grade } from '../../domain/scheduler'
import { translationById } from '../../content/bible'
import { Feedback } from './Feedback'
import { recallScore, verseModel, type VerseModel } from './verseModel'

interface Props {
  model: VerseModel
  promptWith?: 'nothing' | 'english'
  allowHint?: boolean
  onDone: (rating: Grade) => void
}

export function RecallExercise({ model, promptWith = 'nothing', allowHint = true, onDone }: Props) {
  const { settings } = useSettings()
  const [typed, setTyped] = useState('')
  const [hinted, setHinted] = useState(false)
  const [result, setResult] = useState<{ score: number; rating: Grade } | null>(null)

  const english = promptWith === 'english'
    ? verseModel(model.key, 'en', { englishTranslation: settings.englishTranslation, japaneseTranslation: settings.japaneseTranslation })
    : null

  if (result) {
    return (
      <div className="stack">
        {model.language === 'en' && typed.trim() && (
          <p className="diff" aria-label="Comparison with the verse">
            {diffWords(typed, model.fullText).map((d, i) => <span key={i} className={`diff__word diff__word--${d.status}`}>{d.word} </span>)}
          </p>
        )}
        {model.language === 'ja' && typed.trim() && <p className="muted small">You wrote: <span className="jp-ui" lang="ja">{romajiToHiragana(typed)}</span></p>}
        <Feedback model={model} score={result.score} rating={result.rating} onContinue={() => onDone(result.rating)} />
      </div>
    )
  }

  const check = () => {
    const score = recallScore(model, typed)
    const base = ratingForScore(score)
    setResult({ score, rating: hinted && base === Rating.Good ? Rating.Hard : base })
  }

  const hintText = model.units[0] ? (model.language === 'ja' ? model.units[0].say : model.units[0].plain) : ''

  return (
    <div className="stack">
      {english && (
        <div className="stack stack--tight">
          <p className="small muted">{translationById.get(english.translationId)?.name}</p>
          <p className="scripture scripture--en">{english.fullText}</p>
        </div>
      )}
      <p className="muted small">
        {model.language === 'ja'
          ? 'Write the verse from memory. Type the pronunciation in romaji or kana.'
          : 'Write the verse from memory.'}
      </p>
      <label className="visually-hidden" htmlFor="recall-input">The verse</label>
      <textarea
        id="recall-input"
        className="typed typed--area"
        rows={4}
        value={typed}
        onChange={(e) => setTyped(e.target.value)}
        autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false}
        lang={model.language}
      />
      {model.language === 'ja' && typed && <p className="muted small jp-ui">{romajiToHiragana(typed)}</p>}
      {hinted && <p className="muted small">Starts with: <strong className="jp-ui">{hintText}</strong></p>}
      <div className="btn-row">
        <button type="button" className="btn btn--primary" disabled={!typed.trim()} onClick={check}>Check</button>
        {allowHint && <button type="button" className="btn btn--quiet" disabled={hinted} onClick={() => setHinted(true)}>First word</button>}
      </div>
    </div>
  )
}
