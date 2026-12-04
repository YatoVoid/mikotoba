import { describe, expect, it } from 'vitest'
import { applyReview, createScheduler, formatInterval, isDue, memoryStage, newFsrsState, Rating } from './scheduler'

const scheduler = createScheduler({ fuzz: false })
const T0 = Date.UTC(2026, 0, 1)
const DAY = 86_400_000

describe('scheduler', () => {
  it('starts new cards due immediately', () => {
    const state = newFsrsState(T0)
    expect(isDue(state, T0)).toBe(true)
    expect(memoryStage(state)).toBe('new')
  })

  it('moves a good answer out of the new state and into the future', () => {
    const { next } = applyReview(newFsrsState(T0), Rating.Good, T0, scheduler)
    expect(next.reps).toBe(1)
    expect(next.due).toBeGreaterThan(T0)
    expect(memoryStage(next)).toBe('learning')
  })

  it('grows the interval across successful reviews', () => {
    let state = newFsrsState(T0)
    let now = T0
    const gaps: number[] = []
    for (let i = 0; i < 6; i++) {
      state = applyReview(state, Rating.Good, now, scheduler).next
      gaps.push(state.due - now)
      now = state.due
    }
    expect(gaps[5]!).toBeGreaterThan(gaps[3]!)
    expect(gaps[5]!).toBeGreaterThan(DAY)
  })

  it('counts a lapse and shortens the interval after a failure', () => {
    let state = newFsrsState(T0)
    let now = T0
    for (let i = 0; i < 4; i++) {
      state = applyReview(state, Rating.Good, now, scheduler).next
      now = state.due
    }
    const before = state.stability
    const lapsed = applyReview(state, Rating.Again, now, scheduler).next
    expect(lapsed.lapses).toBe(1)
    expect(lapsed.stability).toBeLessThan(before)
  })

  it('reports a review log with the rating', () => {
    const { log } = applyReview(newFsrsState(T0), Rating.Easy, T0, scheduler)
    expect(log.rating).toBe(Rating.Easy)
  })
})

describe('formatInterval', () => {
  it.each([
    [30_000, '<1m'],
    [10 * 60_000, '10m'],
    [3 * 3_600_000, '3h'],
    [5 * DAY, '5d'],
    [90 * DAY, '3mo'],
    [400 * DAY, '1.1y'],
  ])('%d ms -> %s', (ms, label) => expect(formatInterval(ms)).toBe(label))
})
