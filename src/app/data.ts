import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/schema'
import { completedLessonIds } from '../db/repo'
import type { CardRecord } from '../domain/types'

const EMPTY_CARDS: CardRecord[] = []
const EMPTY_SET: ReadonlySet<string> = new Set()

export function useCardState(): { cards: CardRecord[]; loaded: boolean } {
  const rows = useLiveQuery(() => db.cards.toArray(), [])
  return { cards: rows ?? EMPTY_CARDS, loaded: rows !== undefined }
}

export const useCards = (): CardRecord[] => useCardState().cards

export const useCompleted = (): ReadonlySet<string> => useLiveQuery(() => completedLessonIds(db), []) ?? EMPTY_SET
