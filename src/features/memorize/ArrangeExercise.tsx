import { useMemo, useState } from 'react'
import { useSettings } from '../../app/settings'
import { RubyText } from '../../components/RubyText'
import { ratingForScore } from '../../domain/grading'
import type { Grade } from '../../domain/scheduler'
import { Feedback } from './Feedback'
import { arrangeUnits, isTileCorrect, shuffledTiles, type VerseModel, type VerseUnit } from './verseModel'

interface Props {
  model: VerseModel
  onDone: (rating: Grade) => void
}

export function ArrangeExercise({ model, onDone }: Props) {
  const { settings } = useSettings()
  const target = useMemo(() => arrangeUnits(model), [model])
  const tiles = useMemo(
    () => shuffledTiles(target, `${model.key}:${model.language}:arrange`).map((unit, id) => ({ unit, id })),
    [target, model],
  )
  const [order, setOrder] = useState<number[]>([])
  const [result, setResult] = useState<{ score: number; rating: Grade } | null>(null)

  const show = (unit: VerseUnit) => (model.language === 'ja' ? <RubyText source={unit.label} furigana={settings.furigana} /> : unit.label)

  if (result) return <Feedback model={model} score={result.score} rating={result.rating} onContinue={() => onDone(result.rating)} />

  const check = () => {
    const correct = order.filter((tileId, position) => isTileCorrect(target[position]!, tiles.find((t) => t.id === tileId)!.unit, model.language)).length
    const score = correct / target.length
    setResult({ score, rating: ratingForScore(score) })
  }

  return (
    <div className="stack">
      <p className="muted small">Put the pieces in order. Tap a placed piece to take it back.</p>
      <ol className="arranged" aria-label="Your order">
        {order.length === 0 && <li className="arranged__empty muted small">Nothing placed yet</li>}
        {order.map((tileId) => (
          <li key={tileId}>
            <button type="button" className="tile tile--placed" onClick={() => setOrder(order.filter((id) => id !== tileId))}>
              {show(tiles.find((t) => t.id === tileId)!.unit)}
            </button>
          </li>
        ))}
      </ol>
      <ul className="bank" role="list" aria-label="Pieces">
        {tiles.map((t) => (
          <li key={t.id}>
            <button type="button" className="tile" disabled={order.includes(t.id)} onClick={() => setOrder([...order, t.id])}>{show(t.unit)}</button>
          </li>
        ))}
      </ul>
      <div className="btn-row">
        <button type="button" className="btn btn--primary" disabled={order.length !== tiles.length} onClick={check}>Check</button>
      </div>
    </div>
  )
}
