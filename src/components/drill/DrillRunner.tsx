import { useCallback, useRef, useState, type ReactNode } from 'react'
import type { ChoiceQuestion, Question, TypedQuestion, VerseQuestion } from '../../domain/prompts'
import { isCorrectChoice, isCorrectTyped } from '../../domain/prompts'
import { ratingForAttempt, SLOW_ANSWER_MS } from '../../domain/grading'
import { Rating, type Grade } from '../../domain/scheduler'
import type { FsrsState } from '../../domain/types'
import { ChoiceView } from './ChoiceView'
import { TypedView } from './TypedView'
import { DrawView } from './DrawView'

export interface DrillResult {
  cardId: string
  rating: Grade
}

interface Props {
  questions: Question[]
  states?: Record<string, FsrsState>
  onFinish: (results: DrillResult[]) => void
  onRate?: (result: DrillResult) => void
  renderVerse?: (question: VerseQuestion, done: (rating: Grade) => void) => ReactNode
  title?: string
}

interface Queued {
  question: Question
  retry: boolean
}

export function DrillRunner({ questions, states, onFinish, onRate, renderVerse, title }: Props) {
  const [queue, setQueue] = useState<Queued[]>(() => questions.map((question) => ({ question, retry: false })))
  const [index, setIndex] = useState(0)
  const [finished, setFinished] = useState(false)
  const [feedback, setFeedback] = useState<{ picked?: string; input?: string; correct: boolean } | null>(null)
  const results = useRef(new Map<string, Grade>())
  const shownAt = useRef(Date.now())

  const current = queue[index]
  const total = queue.length

  const record = useCallback(
    (question: Question, rating: Grade, retry: boolean) => {
      if (!retry && !results.current.has(question.cardId)) {
        results.current.set(question.cardId, rating)
        onRate?.({ cardId: question.cardId, rating })
      }
    },
    [onRate],
  )

  const advance = useCallback(
    (failed: boolean) => {
      if (!current) return
      let nextQueue = queue
      if (failed && !current.retry) {
        nextQueue = [...queue, { question: current.question, retry: true }]
        setQueue(nextQueue)
      }
      setFeedback(null)
      shownAt.current = Date.now()
      if (index + 1 >= nextQueue.length) {
        setFinished(true)
        onFinish([...results.current].map(([cardId, rating]) => ({ cardId, rating })))
      } else {
        setIndex(index + 1)
      }
    },
    [current, index, onFinish, queue],
  )

  if (!current) {
    return <p className="muted">Nothing to practise.</p>
  }
  if (finished) {
    return <p className="muted" role="status">Saving progress...</p>
  }

  const answerChoice = (question: ChoiceQuestion) => (picked: string) => {
    const correct = isCorrectChoice(question, picked)
    const slow = Date.now() - shownAt.current > SLOW_ANSWER_MS
    record(question, ratingForAttempt({ correct, slow }), current.retry)
    setFeedback({ picked, correct })
  }

  const answerTyped = (question: TypedQuestion) => (input: string) => {
    const correct = isCorrectTyped(question, input)
    const slow = Date.now() - shownAt.current > SLOW_ANSWER_MS
    record(question, ratingForAttempt({ correct, slow }), current.retry)
    setFeedback({ input, correct })
  }

  const { question } = current
  return (
    <section className="drill" aria-label={title ?? 'Practice'}>
      <div className="drill__progress">
        <div className="meter" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={index}>
          <div className="meter__fill" style={{ width: `${(index / total) * 100}%` }} />
        </div>
        <span className="small muted">{index + 1} / {total}</span>
      </div>
      {question.kind === 'choice' && (
        <ChoiceView
          key={`${index}-${question.cardId}`}
          question={question}
          onAnswer={answerChoice(question)}
          feedback={feedback && feedback.picked !== undefined ? { picked: feedback.picked } : null}
          onContinue={() => advance(feedback?.correct === false)}
        />
      )}
      {question.kind === 'typed' && (
        <TypedView
          key={`${index}-${question.cardId}`}
          question={question}
          onAnswer={answerTyped(question)}
          feedback={feedback && feedback.input !== undefined ? { input: feedback.input } : null}
          onContinue={() => advance(feedback?.correct === false)}
        />
      )}
      {question.kind === 'draw' && (
        <DrawView
          key={`${index}-${question.cardId}`}
          question={question}
          state={states?.[question.cardId]}
          onGrade={(rating) => {
            record(question, rating, current.retry)
            advance(rating === Rating.Again)
          }}
        />
      )}
      {question.kind === 'verse' &&
        renderVerse?.(question, (rating) => {
          record(question, rating, current.retry)
          advance(rating === Rating.Again)
        })}
    </section>
  )
}
