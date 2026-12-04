import { z } from 'zod'
import type { MikotobaDb } from './schema'
import { db as defaultDb } from './schema'

const SCHEMA_VERSION = 1
const BACKUPS_KEPT = 7
const DAY_MS = 86_400_000

const fsrsFields = {
  due: z.number(),
  stability: z.number(),
  difficulty: z.number(),
  scheduled_days: z.number(),
  learning_steps: z.number(),
  reps: z.number(),
  lapses: z.number(),
  state: z.number().int().min(0).max(3),
  last_review: z.number().optional(),
}

const trackSchema = z.enum(['hiragana', 'katakana', 'vocabulary', 'kanji', 'grammar', 'verse-en', 'verse-ja'])
const facetSchema = z.enum(['recognition', 'recall'])

export const snapshotSchema = z.object({
  app: z.literal('mikotoba'),
  schemaVersion: z.literal(SCHEMA_VERSION),
  exportedAt: z.number(),
  cards: z.array(z.object({ id: z.string(), track: trackSchema, facet: facetSchema, subject: z.string(), createdAt: z.number(), ...fsrsFields })),
  logs: z.array(z.object({ cardId: z.string(), track: trackSchema, facet: facetSchema, rating: z.number(), reviewedAt: z.number(), state: z.number(), stability: z.number(), difficulty: z.number(), scheduledDays: z.number() })),
  lessons: z.array(z.object({ id: z.string(), completedAt: z.number() })),
  settings: z.array(z.object({ key: z.string(), value: z.unknown() })),
})

export type Snapshot = z.infer<typeof snapshotSchema>

export async function exportSnapshot(now: number, database: MikotobaDb = defaultDb): Promise<Snapshot> {
  const [cards, logs, lessons, settings] = await Promise.all([
    database.cards.toArray(),
    database.logs.toArray(),
    database.lessons.toArray(),
    database.settings.toArray(),
  ])
  return {
    app: 'mikotoba',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: now,
    cards,
    logs: logs.map(({ id: _id, ...rest }) => rest),
    lessons,
    settings: settings.map((s) => ({ key: s.key, value: s.value })),
  }
}

export type ImportResult = { ok: true; cards: number; lessons: number } | { ok: false; error: string }

export async function importSnapshot(raw: string, database: MikotobaDb = defaultDb): Promise<ImportResult> {
  let json: unknown
  try {
    json = JSON.parse(raw)
  } catch {
    return { ok: false, error: 'The file is not valid JSON.' }
  }
  const parsed = snapshotSchema.safeParse(json)
  if (!parsed.success) return { ok: false, error: 'The file is not a Mikotoba backup or is from an incompatible version.' }
  const data = parsed.data
  await database.transaction('rw', [database.cards, database.logs, database.lessons, database.settings], async () => {
    await Promise.all([database.cards.clear(), database.logs.clear(), database.lessons.clear(), database.settings.clear()])
    await database.cards.bulkAdd(data.cards)
    await database.logs.bulkAdd(data.logs)
    await database.lessons.bulkAdd(data.lessons)
    await database.settings.bulkAdd(data.settings)
  })
  return { ok: true, cards: data.cards.length, lessons: data.lessons.length }
}

export async function createBackup(now: number, database: MikotobaDb = defaultDb) {
  const payload = JSON.stringify(await exportSnapshot(now, database))
  await database.backups.add({ createdAt: now, payload })
  const all = await database.backups.orderBy('createdAt').primaryKeys()
  const stale = all.slice(0, Math.max(0, all.length - BACKUPS_KEPT))
  if (stale.length > 0) await database.backups.bulkDelete(stale)
}

export async function autoBackupIfNeeded(now: number, database: MikotobaDb = defaultDb): Promise<boolean> {
  const hasData = (await database.cards.count()) > 0
  if (!hasData) return false
  const latest = await database.backups.orderBy('createdAt').last()
  if (latest && now - latest.createdAt < DAY_MS) return false
  await createBackup(now, database)
  return true
}

export async function restoreBackup(id: number, database: MikotobaDb = defaultDb): Promise<ImportResult> {
  const backup = await database.backups.get(id)
  if (!backup) return { ok: false, error: 'Backup not found.' }
  const keep = await database.backups.toArray()
  const result = await importSnapshot(backup.payload, database)
  if (result.ok) {
    await database.backups.clear()
    await database.backups.bulkAdd(keep.map(({ id: _id, ...rest }) => rest))
  }
  return result
}
