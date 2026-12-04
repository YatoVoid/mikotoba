import { useState } from 'react'
import type { DrawQuestion } from '../../domain/prompts'
import { Rating, intervalLabels, type Grade } from '../../domain/scheduler'
import type { FsrsState } from '../../domain/types'
import { DrawPad } from '../DrawPad'
import { StrokeOrder } from '../StrokeOrder'

interface Props {
  question: DrawQuestion
  state?: FsrsState
  onGrade: (rating: Grade) => void
}

const BUTTONS: Array<{ rating: Grade; label: string }> = [
  { rating: Rating.Again, label: 'Again' },
  { rating: Rating.Hard, label: 'Hard' },
  { rating: Rating.Good, label: 'Good' },
  { rating: Rating.Easy, label: 'Easy' },
]

export function DrawView({ question, state, onGrade }: Props) {
  const [revealed, setRevealed] = useState(false)
  const labels = state ? intervalLabels(state, Date.now()) : null
  return (
    <div className="question">
      <div className="prompt">
        <p className="prompt__text">Write: <strong>{question.prompt}</strong></p>
        <p className="prompt__hint muted">Draw it from memory, then compare with the stroke order.</p>
      </div>
      <DrawPad />
      {revealed ? (
        <>
          <StrokeOrder text={question.glyph} size={140} />
          <p className="muted small">How close was it?</p>
          <div className="grade-row">
            {BUTTONS.map(({ rating, label }) => (
              <button key={rating} type="button" className="btn grade" onClick={() => onGrade(rating)}>
                <span>{label}</span>
                {labels && <span className="grade__interval muted">{labels[rating]}</span>}
              </button>
            ))}
          </div>
        </>
      ) : (
        <button type="button" className="btn btn--primary" onClick={() => setRevealed(true)}>Show answer</button>
      )}
    </div>
  )
}
