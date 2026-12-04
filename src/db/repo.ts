import type { Grade } from '../domain/scheduler'
import { applyReview, newFsrsState } from '../domain/scheduler'
import type { CardSpec } from '../domain/cards'
import { cardsForLesson } from '../domain/cards'
import type { CardRecord } from '../domain/types'
import { db as defaultDb, type MikotobaDb } from './schema'

export async function ensureCards(specs: readonly CardSpec[], now: number, database: MikotobaDb = defaultDb) {
  const existing = await database.cards.bulkGet(specs.map((s) => s.id))
  const missing = specs.filter((_, i) => !existing[i])
  const records: CardRecord[] = missing.map((s) => ({ ...s, createdAt: now, ...newFsrsState(now) }))
  if (records.length > 0) await database.cards.bulkAdd(records)
  return records.length
}

export async function reviewCard(cardId: string, rating: Grade, now: number, database: MikotobaDb = defaultDb) {
  return database.transaction('rw', database.cards, database.logs, async () => {
    const card = await database.cards.get(cardId)
    if (!card) throw new Error(`Unknown card ${cardId}`)
    const { next } = applyReview(card, rating, now)
    const updated: CardRecord = { ...card, ...next }
    await database.cards.put(updated)
    await database.logs.add({
      cardId,
      track: card.track,
      facet: card.facet,
      rating,
      reviewedAt: now,
      state: card.state,
      stability: next.stability,
      difficulty: next.difficulty,
      scheduledDays: next.scheduled_days,
    })
    return updated
  })
}

export async function completeLesson(lessonId: string, now: number, database: MikotobaDb = defaultDb) {
  await ensureCards(cardsForLesson(lessonId), now, database)
  await database.lessons.put({ id: lessonId, completedAt: now })
}

export async function completedLessonIds(database: MikotobaDb = defaultDb): Promise<Set<string>> {
  return new Set((await database.lessons.toArray()).map((l) => l.id))
}

export async function cardsOfTrack(track: CardRecord['track'], database: MikotobaDb = defaultDb) {
  return database.cards.where('track').equals(track).toArray()
}
