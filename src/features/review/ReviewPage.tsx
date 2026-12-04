import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useCardState } from '../../app/data'
import { useSettings } from '../../app/settings'
import { DrillRunner, type DrillResult } from '../../components/drill/DrillRunner'
import { reviewCard } from '../../db/repo'
import { buildReviewQueue } from '../../domain/queue'
import { questionForCard, type Question } from '../../domain/prompts'
import { Rating } from '../../domain/scheduler'
import type { CardRecord, FsrsState } from '../../domain/types'
import { VerseExercise } from '../memorize/VerseExercise'

function ReviewSession({ cards, sessionSize }: { cards: CardRecord[]; sessionSize: number }) {
  const [summary, setSummary] = useState<DrillResult[] | null>(null)
  const startedAt = useRef(Date.now())

  const { questions, states } = useMemo(() => {
    const now = startedAt.current
    const queue = buildReviewQueue(cards, now, sessionSize)
    const ctx = { introduced: (track: CardRecord['track']) => cards.filter((c) => c.track === track && c.reps > 0).map((c) => c.subject) }
    const built = queue
      .map((card) => questionForCard(card, ctx, `${card.id}:${card.reps}`))
      .filter((q): q is Question => q !== null)
    return { questions: built, states: Object.fromEntries(queue.map((c) => [c.id, c as FsrsState])) }
  }, [cards, sessionSize])

  if (summary) {
    const missed = summary.filter((r) => r.rating === Rating.Again).length
    return (
      <div className="page">
        <h1>Session complete</h1>
        <p className="muted">{summary.length} reviewed, {missed} missed on the first try.</p>
        <div className="btn-row"><Link className="btn btn--primary" to="/">Back to Today</Link></div>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="page__head"><h1>Review</h1></div>
      <DrillRunner
        title="Review"
        questions={questions}
        states={states}
        onRate={({ cardId, rating }) => void reviewCard(cardId, rating, Date.now())}
        onFinish={setSummary}
        renderVerse={(question, done) => (
          <VerseExercise
            key={question.cardId}
            verseKey={question.verseKey}
            language={question.language}
            state={states[question.cardId]}
            onDone={done}
          />
        )}
      />
    </div>
  )
}

export function ReviewPage() {
  const { cards, loaded } = useCardState()
  const { settings } = useSettings()
  const [frozen, setFrozen] = useState<CardRecord[] | null>(null)

  useEffect(() => {
    if (loaded && frozen === null) setFrozen(cards)
  }, [loaded, frozen, cards])

  if (frozen === null) return <div className="page" aria-busy="true" />
  if (buildReviewQueue(frozen, Date.now(), 1).length === 0) {
    return (
      <div className="page">
        <h1>Review</h1>
        <p className="muted">Nothing is due right now.</p>
        <div className="btn-row"><Link className="btn" to="/">Back to Today</Link></div>
      </div>
    )
  }
  return <ReviewSession cards={frozen} sessionSize={settings.sessionSize} />
}
