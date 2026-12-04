import { describe, expect, it } from 'vitest'
import { nextRange, passageProgress, planSession, verseCardId } from './passageProgress'
import { cardsForVerses } from './cards'
import type { CardRecord } from './types'

const NOW = new Date(2026, 5, 10, 12).getTime()
const DAY = 86_400_000
const KEYS = ['ROM.8.28', 'ROM.8.29', 'ROM.8.30', 'ROM.8.31', 'ROM.8.32']

interface Opts { reps?: number; due?: number; stability?: number; state?: number }
const card = (key: string, o: Opts = {}): CardRecord => ({
  id: verseCardId('en', key), track: 'verse-en', facet: 'recall', subject: key, createdAt: 0,
  due: o.due ?? NOW + DAY, stability: o.stability ?? 1, difficulty: 5, scheduled_days: 1, learning_steps: 0,
  reps: o.reps ?? 1, lapses: 0, state: o.state ?? 2,
})

describe('verseCardId', () => {
  it('matches the ids the card generator creates', () => {
    for (const language of ['en', 'ja'] as const) expect(verseCardId(language, 'GEN.1.1')).toBe(cardsForVerses(['GEN.1.1'], language)[0]!.id)
  })
})

describe('passageProgress', () => {
  it('counts started, known and due verses; unstarted cards do not count', () => {
    const cards = [
      card(KEYS[0]!, { stability: 40, due: NOW + 30 * DAY }),
      card(KEYS[1]!, { stability: 5, due: NOW - DAY }),
      card(KEYS[2]!, { reps: 0, state: 0 }),
    ]
    expect(passageProgress(cards, 'en', KEYS, NOW)).toEqual({ total: 5, started: 2, known: 2, due: 1 })
  })

  it('counts a verse in the learning stage as started but not known', () => {
    expect(passageProgress([card(KEYS[0]!, { state: 1, due: NOW - 1 })], 'en', KEYS, NOW)).toEqual({ total: 5, started: 1, known: 0, due: 1 })
  })

  it('keeps languages apart', () => {
    expect(passageProgress([card(KEYS[0]!)], 'ja', KEYS, NOW).started).toBe(0)
  })
})

describe('planSession', () => {
  it('caps new verses and keeps passage order', () => {
    const plan = planSession([], 'en', KEYS, NOW, 2)
    expect(plan).toEqual({ keys: ['ROM.8.28', 'ROM.8.29'], newCount: 2, newRemaining: 3 })
  })

  it('always includes due reviews on top of the new verses', () => {
    const cards = [card(KEYS[0]!, { due: NOW - 1 }), card(KEYS[1]!, { due: NOW + DAY })]
    const plan = planSession(cards, 'en', KEYS, NOW, 1)
    expect(plan.keys).toEqual(['ROM.8.28', 'ROM.8.30'])
    expect(plan.newRemaining).toBe(2)
  })

  it('picks the next unstarted verses once earlier ones are started', () => {
    const cards = [card(KEYS[0]!), card(KEYS[1]!)]
    expect(planSession(cards, 'en', KEYS, NOW, 2).keys).toEqual(['ROM.8.30', 'ROM.8.31'])
  })

  it('is empty when nothing is due and nothing is new', () => {
    const cards = KEYS.map((k) => card(k))
    expect(planSession(cards, 'en', KEYS, NOW, 5)).toEqual({ keys: [], newCount: 0, newRemaining: 0 })
  })

  it('treats a zero or negative limit as no new verses', () => {
    expect(planSession([], 'en', KEYS, NOW, 0).keys).toEqual([])
  })
})

describe('nextRange', () => {
  it('continues after the passage with the same length, stopping at the chapter end', () => {
    expect(nextRange(39, 30, 5, 30)).toEqual({ from: 31, to: 35 })
    expect(nextRange(39, 37, 5, 30)).toEqual({ from: 38, to: 39 })
  })

  it('returns null at the end of the chapter and caps the length', () => {
    expect(nextRange(39, 39, 5, 30)).toBeNull()
    expect(nextRange(100, 1, 50, 30)).toEqual({ from: 2, to: 31 })
  })
})
