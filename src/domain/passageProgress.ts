import { memoryStage } from './scheduler'
import type { CardRecord } from './types'

type Language = 'en' | 'ja'

export const verseCardId = (language: Language, key: string) => `verse-${language}:${key}:recite`

export interface VerseState {
  started: boolean
  known: boolean
  due: boolean
}

export interface PassageProgress {
  total: number
  started: number
  known: number
  due: number
}

function stateOf(card: CardRecord | undefined, now: number): VerseState {
  if (!card || card.reps === 0) return { started: false, known: false, due: false }
  const stage = memoryStage(card)
  return { started: true, known: stage === 'young' || stage === 'mature', due: card.due <= now }
}

export function verseStates(cards: readonly CardRecord[], language: Language, keys: readonly string[], now: number): Map<string, VerseState> {
  const byId = new Map(cards.map((c) => [c.id, c]))
  return new Map(keys.map((key) => [key, stateOf(byId.get(verseCardId(language, key)), now)]))
}

export function passageProgress(cards: readonly CardRecord[], language: Language, keys: readonly string[], now: number): PassageProgress {
  const states = [...verseStates(cards, language, keys, now).values()]
  return {
    total: keys.length,
    started: states.filter((s) => s.started).length,
    known: states.filter((s) => s.known).length,
    due: states.filter((s) => s.due).length,
  }
}

export interface SessionPlan {
  keys: string[]
  newCount: number
  newRemaining: number
}

export function planSession(cards: readonly CardRecord[], language: Language, keys: readonly string[], now: number, newLimit: number): SessionPlan {
  const states = verseStates(cards, language, keys, now)
  const review = new Set(keys.filter((k) => states.get(k)!.due))
  const unstarted = keys.filter((k) => !states.get(k)!.started)
  const fresh = new Set(unstarted.slice(0, Math.max(0, newLimit)))
  return {
    keys: keys.filter((k) => review.has(k) || fresh.has(k)),
    newCount: fresh.size,
    newRemaining: unstarted.length - fresh.size,
  }
}

export function nextRange(chapterVerseCount: number, to: number, size: number, maxSize: number): { from: number; to: number } | null {
  if (to >= chapterVerseCount) return null
  const length = Math.min(Math.max(size, 1), maxSize)
  return { from: to + 1, to: Math.min(chapterVerseCount, to + length) }
}
