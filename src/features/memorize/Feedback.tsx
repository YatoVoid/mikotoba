import { Rating, type Grade } from '../../domain/scheduler'
import { VerseText } from './VerseText'
import type { VerseModel } from './verseModel'

interface Props {
  model: VerseModel
  score: number
  rating: Grade
  onContinue: () => void
}

const VERDICT: Record<Grade, string> = {
  [Rating.Again]: 'Not yet. This verse comes back soon.',
  [Rating.Hard]: 'Close. Counted as hard.',
  [Rating.Good]: 'Correct.',
  [Rating.Easy]: 'Correct.',
}

export function Feedback({ model, score, rating, onContinue }: Props) {
  return (
    <div className={`feedback ${rating === Rating.Again ? 'feedback--bad' : 'feedback--good'} stack stack--tight`} role="status">
      <p>{VERDICT[rating]} <span className="muted">{Math.round(score * 100)}%</span></p>
      <VerseText model={model} />
      <div className="btn-row"><button type="button" className="btn btn--primary" autoFocus onClick={onContinue}>Continue</button></div>
    </div>
  )
}
