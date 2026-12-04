import { useMemo, useState } from 'react'
import { useSettings } from '../../app/settings'
import { RubyText } from '../../components/RubyText'
import { Rating, type Grade } from '../../domain/scheduler'
import { ratingForScore } from '../../domain/grading'
import { pickBlanks, type MemoryLevel } from '../../domain/recall'
import { shuffle } from '../../domain/random'
import { passages, passageVerseKeys } from '../../content/bible'
import { Feedback } from './Feedback'
import { distractorTiles, isTileCorrect, isTypedUnitCorrect, type VerseModel, type VerseUnit } from './verseModel'

interface Props {
  model: VerseModel
  level: MemoryLevel
  mode: 'choose' | 'type'
  onDone: (rating: Grade) => void
}

const allKeys = passages.flatMap(passageVerseKeys)

function capForHints(rating: Grade, hints: number): Grade {
  return hints > 0 && rating === Rating.Good ? Rating.Hard : rating
}

export function ClozeExercise({ model, level, mode, onDone }: Props) {
  const { settings } = useSettings()
  const choice = { englishTranslation: settings.englishTranslation, japaneseTranslation: settings.japaneseTranslation }
  const seed = `${model.key}:${model.language}:${level}`
  const blanks = useMemo(() => pickBlanks(model.units.map((u) => u.plain), level, seed), [model, level, seed])
  const tiles = useMemo(() => {
    if (mode !== 'choose') return []
    const answers = blanks.map((i) => model.units[i]!)
    const extra = distractorTiles(model, answers, 3, allKeys, choice)
    return shuffle([...answers, ...extra].map((unit, id) => ({ unit, id })), `${seed}:bank`)
  }, [model, blanks, mode, seed])

  const [typed, setTyped] = useState<Record<number, string>>({})
  const [placed, setPlaced] = useState<Record<number, number>>({})
  const [hinted, setHinted] = useState<Set<number>>(new Set())
  const [result, setResult] = useState<{ score: number; rating: Grade } | null>(null)

  const unitAt = (index: number): VerseUnit => model.units[index]!
  const isCorrect = (index: number): boolean => {
    if (hinted.has(index)) return false
    if (mode === 'type') return isTypedUnitCorrect(unitAt(index), typed[index] ?? '', model.language)
    const tileId = placed[index]
    const tile = tiles.find((t) => t.id === tileId)
    return tile ? isTileCorrect(unitAt(index), tile.unit, model.language) : false
  }

  const filled = blanks.every((i) => (mode === 'type' ? (typed[i] ?? '').trim() !== '' || hinted.has(i) : placed[i] !== undefined || hinted.has(i)))

  const check = () => {
    const correct = blanks.filter(isCorrect).length
    const score = correct / blanks.length
    setResult({ score, rating: capForHints(ratingForScore(score), hinted.size) })
  }

  const hint = () => {
    const target = blanks.find((i) => !hinted.has(i) && !isCorrect(i))
    if (target === undefined) return
    setHinted(new Set([...hinted, target]))
    setPlaced((p) => { const { [target]: _, ...rest } = p; return rest })
  }

  const placeTile = (tileId: number) => {
    const slot = blanks.find((i) => placed[i] === undefined && !hinted.has(i))
    if (slot !== undefined) setPlaced({ ...placed, [slot]: tileId })
  }

  const usedTiles = new Set(Object.values(placed))

  if (result) {
    return <Feedback model={model} score={result.score} rating={result.rating} onContinue={() => onDone(result.rating)} />
  }

  const shown = (unit: VerseUnit) =>
    model.language === 'ja' ? <RubyText source={unit.label} furigana={settings.furigana} /> : unit.label

  return (
    <div className="stack">
      <p className="muted small">{mode === 'choose' ? 'Fill each gap from the bank.' : model.language === 'ja' ? 'Type the missing parts in romaji or kana.' : 'Type the missing words.'}</p>
      <p className={model.language === 'ja' ? 'scripture scripture--ja jp' : 'scripture scripture--en'}>
        {model.units.map((unit, i) => {
          if (!blanks.includes(i)) return <span key={i}>{model.language === 'ja' ? shown(unit) : `${unit.label} `}</span>
          if (hinted.has(i)) return <span key={i} className="blank blank--hint">{shown(unit)}{model.language === 'en' ? ' ' : ''}</span>
          if (mode === 'type') {
            return (
              <span key={i}>
                <input
                  className="blank blank--input"
                  aria-label={`Gap ${blanks.indexOf(i) + 1}`}
                  value={typed[i] ?? ''}
                  size={Math.max(4, Math.min(16, (model.language === 'ja' ? (unit.say?.length ?? 4) * 1.6 : unit.plain.length) + 1))}
                  onChange={(e) => setTyped({ ...typed, [i]: e.target.value })}
                  autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false}
                />{model.language === 'en' ? ' ' : ''}
              </span>
            )
          }
          const tile = tiles.find((t) => t.id === placed[i])
          return (
            <span key={i}>
              <button
                type="button"
                className={`blank blank--slot ${tile ? 'is-filled' : ''}`}
                aria-label={tile ? `Gap ${blanks.indexOf(i) + 1}: ${tile.unit.plain}. Remove` : `Gap ${blanks.indexOf(i) + 1}, empty`}
                onClick={() => tile && setPlaced((p) => { const { [i]: _, ...rest } = p; return rest })}
              >
                {tile ? shown(tile.unit) : '    '}
              </button>{model.language === 'en' ? ' ' : ''}
            </span>
          )
        })}
      </p>
      {mode === 'choose' && (
        <ul className="bank" role="list" aria-label="Word bank">
          {tiles.map((t) => (
            <li key={t.id}>
              <button type="button" className="tile" disabled={usedTiles.has(t.id)} onClick={() => placeTile(t.id)}>{shown(t.unit)}</button>
            </li>
          ))}
        </ul>
      )}
      <div className="btn-row">
        <button type="button" className="btn btn--primary" disabled={!filled} onClick={check}>Check</button>
        <button type="button" className="btn btn--quiet" onClick={hint} disabled={hinted.size >= blanks.length}>Reveal one gap</button>
      </div>
    </div>
  )
}

