import { Rating, type Grade } from './scheduler'

export interface Attempt {
  correct: boolean
  hintsUsed?: number
  slow?: boolean
}

export function ratingForAttempt({ correct, hintsUsed = 0, slow = false }: Attempt): Grade {
  if (!correct) return Rating.Again
  if (hintsUsed > 0 || slow) return Rating.Hard
  return Rating.Good
}

export function ratingForScore(score: number): Grade {
  if (score >= 0.95) return Rating.Good
  if (score >= 0.75) return Rating.Hard
  return Rating.Again
}

export const SLOW_ANSWER_MS = 12_000
