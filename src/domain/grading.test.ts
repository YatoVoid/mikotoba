import { describe, expect, it } from 'vitest'
import { ratingForAttempt, ratingForScore } from './grading'
import { Rating } from './scheduler'

describe('ratingForAttempt', () => {
  it('fails wrong answers regardless of hints', () => {
    expect(ratingForAttempt({ correct: false, hintsUsed: 2 })).toBe(Rating.Again)
  })
  it('marks hinted or slow correct answers as hard', () => {
    expect(ratingForAttempt({ correct: true, hintsUsed: 1 })).toBe(Rating.Hard)
    expect(ratingForAttempt({ correct: true, slow: true })).toBe(Rating.Hard)
  })
  it('marks clean correct answers as good', () => {
    expect(ratingForAttempt({ correct: true })).toBe(Rating.Good)
  })
})

describe('ratingForScore', () => {
  it.each([
    [1, Rating.Good],
    [0.95, Rating.Good],
    [0.8, Rating.Hard],
    [0.5, Rating.Again],
  ])('score %d -> %d', (score, rating) => expect(ratingForScore(score)).toBe(rating))
})
