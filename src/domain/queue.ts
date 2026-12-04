import { TRACKS, type CardRecord, type Track } from './types'

export function interleave<T extends { track: Track }>(items: readonly T[]): T[] {
  const lanes = new Map<Track, T[]>()
  for (const item of items) lanes.set(item.track, [...(lanes.get(item.track) ?? []), item])
  const ordered = TRACKS.filter((t) => lanes.has(t)).map((t) => lanes.get(t)!)
  const out: T[] = []
  for (let round = 0; out.length < items.length; round++) {
    for (const lane of ordered) {
      const item = lane[round]
      if (item) out.push(item)
    }
  }
  return out
}

export function buildReviewQueue(cards: readonly CardRecord[], now: number, limit: number): CardRecord[] {
  const due = cards.filter((c) => c.reps > 0 && c.due <= now).sort((a, b) => a.due - b.due)
  return interleave(due.slice(0, limit))
}

export const dueCount = (cards: readonly CardRecord[], now: number) => cards.filter((c) => c.reps > 0 && c.due <= now).length

export function forecast(cards: readonly CardRecord[], now: number, days: number): number[] {
  const startOfToday = new Date(now)
  startOfToday.setHours(0, 0, 0, 0)
  const dayMs = 86_400_000
  const buckets = new Array<number>(days).fill(0)
  for (const card of cards) {
    if (card.reps === 0) continue
    const offset = Math.max(0, Math.floor((card.due - startOfToday.getTime()) / dayMs))
    if (offset < days) buckets[offset] = (buckets[offset] ?? 0) + 1
  }
  return buckets
}
