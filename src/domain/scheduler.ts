import { createEmptyCard, fsrs, generatorParameters, Rating, State, type Card, type FSRS, type Grade } from 'ts-fsrs'
import type { FsrsState } from './types'

export { Rating, State }
export type { Grade }

export const createScheduler = (options: { fuzz: boolean } = { fuzz: true }): FSRS =>
  fsrs(generatorParameters({ enable_fuzz: options.fuzz, request_retention: 0.9, maximum_interval: 365 }))

const defaultScheduler = createScheduler()

const toCard = (s: FsrsState): Card => ({
  due: new Date(s.due),
  stability: s.stability,
  difficulty: s.difficulty,
  scheduled_days: s.scheduled_days,
  learning_steps: s.learning_steps,
  reps: s.reps,
  lapses: s.lapses,
  state: s.state as State,
  last_review: s.last_review === undefined ? undefined : new Date(s.last_review),
})

const fromCard = (c: Card): FsrsState => ({
  due: c.due.getTime(),
  stability: c.stability,
  difficulty: c.difficulty,
  scheduled_days: c.scheduled_days,
  learning_steps: c.learning_steps,
  reps: c.reps,
  lapses: c.lapses,
  state: c.state,
  last_review: c.last_review?.getTime(),
})

export const newFsrsState = (now: number): FsrsState => fromCard(createEmptyCard(new Date(now)))

export function applyReview(state: FsrsState, rating: Grade, now: number, scheduler: FSRS = defaultScheduler) {
  const { card, log } = scheduler.next(toCard(state), new Date(now), rating)
  return { next: fromCard(card), log }
}

export function intervalLabels(state: FsrsState, now: number, scheduler: FSRS = defaultScheduler): Record<Grade, string> {
  const preview = scheduler.repeat(toCard(state), new Date(now))
  const label = (grade: Grade) => formatInterval(preview[grade].card.due.getTime() - now)
  return { [Rating.Again]: label(Rating.Again), [Rating.Hard]: label(Rating.Hard), [Rating.Good]: label(Rating.Good), [Rating.Easy]: label(Rating.Easy) }
}

export function formatInterval(ms: number): string {
  if (ms < 60_000) return '<1m'
  const minutes = Math.round(ms / 60_000)
  if (minutes < 60) return `${minutes}m`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours}h`
  const days = Math.round(hours / 24)
  if (days < 30) return `${days}d`
  const months = Math.round(days / 30)
  return months < 12 ? `${months}mo` : `${(days / 365).toFixed(1)}y`
}

export const isDue = (state: FsrsState, now: number) => state.due <= now

export type MemoryStage = 'new' | 'learning' | 'young' | 'mature'

export function memoryStage(state: FsrsState): MemoryStage {
  if (state.state === State.New || state.reps === 0) return 'new'
  if (state.state !== State.Review) return 'learning'
  return state.stability >= 21 ? 'mature' : 'young'
}
