import { describe, expect, it } from 'vitest'
import { buildReviewQueue, dueCount, forecast, interleave } from './queue'
import type { CardRecord, Track } from './types'

const NOW = new Date(2026, 5, 10, 12).getTime()
const DAY = 86_400_000

const card = (id: string, track: Track, due: number, reps = 1): CardRecord => ({
  id, track, facet: 'recall', subject: id, createdAt: 0, due, stability: 1, difficulty: 5,
  scheduled_days: 1, learning_steps: 0, reps, lapses: 0, state: 2,
})

describe('interleave', () => {
  it('alternates tracks while keeping order within a track', () => {
    const items = [
      { id: 'a1', track: 'hiragana' as const }, { id: 'a2', track: 'hiragana' as const }, { id: 'a3', track: 'hiragana' as const },
      { id: 'b1', track: 'kanji' as const }, { id: 'b2', track: 'kanji' as const },
    ]
    expect(interleave(items).map((i) => i.id)).toEqual(['a1', 'b1', 'a2', 'b2', 'a3'])
  })
})

describe('buildReviewQueue', () => {
  const cards = [
    card('late', 'kanji', NOW - 2 * DAY),
    card('soon', 'hiragana', NOW - 1000),
    card('future', 'hiragana', NOW + DAY),
    card('unseen', 'hiragana', NOW - DAY, 0),
  ]
  it('keeps only seen, due cards', () => {
    expect(buildReviewQueue(cards, NOW, 10).map((c) => c.id).sort()).toEqual(['late', 'soon'])
    expect(dueCount(cards, NOW)).toBe(2)
  })
  it('honours the limit by taking the most overdue first', () => {
    expect(buildReviewQueue(cards, NOW, 1).map((c) => c.id)).toEqual(['late'])
  })
})

describe('forecast', () => {
  it('buckets reviews per day and treats overdue as today', () => {
    const cards = [card('a', 'kanji', NOW - 5 * DAY), card('b', 'kanji', NOW + DAY), card('c', 'kanji', NOW + 40 * DAY)]
    const buckets = forecast(cards, NOW, 7)
    expect(buckets[0]).toBe(1)
    expect(buckets[1]).toBe(1)
    expect(buckets.reduce((a, b) => a + b, 0)).toBe(2)
  })
})
