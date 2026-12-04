import { beforeEach, describe, expect, it } from 'vitest'
import { MikotobaDb } from './schema'
import { completeLesson, completedLessonIds, ensureCards, reviewCard } from './repo'
import { defaultSettings, loadSettings, saveSetting } from './settings'
import { autoBackupIfNeeded, createBackup, exportSnapshot, importSnapshot, restoreBackup } from './transfer'
import { cardsForLesson } from '../domain/cards'
import { Rating } from '../domain/scheduler'

let counter = 0
let database: MikotobaDb
const NOW = Date.UTC(2026, 5, 1, 9)
const DAY = 86_400_000

beforeEach(() => {
  database = new MikotobaDb(`test-${counter++}`)
})

describe('repo', () => {
  it('creates cards once and leaves existing progress alone', async () => {
    const specs = cardsForLesson('hira-1')
    expect(await ensureCards(specs, NOW, database)).toBe(15)
    await reviewCard(specs[0]!.id, Rating.Good, NOW, database)
    expect(await ensureCards(specs, NOW + 1, database)).toBe(0)
    expect((await database.cards.get(specs[0]!.id))!.reps).toBe(1)
  })

  it('reviewing updates the schedule and writes a log', async () => {
    const [spec] = cardsForLesson('hira-1')
    await ensureCards([spec!], NOW, database)
    const updated = await reviewCard(spec!.id, Rating.Good, NOW, database)
    expect(updated.due).toBeGreaterThan(NOW)
    expect(await database.logs.count()).toBe(1)
    const log = (await database.logs.toArray())[0]!
    expect(log).toMatchObject({ cardId: spec!.id, rating: Rating.Good, track: 'hiragana', facet: 'recognition' })
  })

  it('rejects reviews of unknown cards', async () => {
    await expect(reviewCard('nope', Rating.Good, NOW, database)).rejects.toThrow('Unknown card')
  })

  it('completing a lesson records it and creates its cards', async () => {
    await completeLesson('hira-1', NOW, database)
    expect(await completedLessonIds(database)).toEqual(new Set(['hira-1']))
    expect(await database.cards.count()).toBe(15)
  })

  it('persists across a fresh connection to the same database', async () => {
    const name = database.name
    await completeLesson('hira-1', NOW, database)
    database.close()
    const reopened = new MikotobaDb(name)
    expect(await completedLessonIds(reopened)).toEqual(new Set(['hira-1']))
    expect(await reopened.cards.count()).toBe(15)
  })
})

describe('settings', () => {
  it('returns defaults when nothing is stored', async () => {
    expect(await loadSettings(database)).toEqual(defaultSettings)
  })
  it('stores and reloads a valid value', async () => {
    await saveSetting(database, 'furigana', false)
    expect((await loadSettings(database)).furigana).toBe(false)
  })
  it('refuses invalid values and ignores corrupt stored ones', async () => {
    await expect(saveSetting(database, 'speechRate', 9)).rejects.toThrow()
    await database.settings.put({ key: 'theme', value: 'neon' })
    await database.settings.put({ key: 'furigana', value: false })
    const loaded = await loadSettings(database)
    expect(loaded.theme).toBe('system')
    expect(loaded.furigana).toBe(false)
  })
})

describe('export and import', () => {
  it('round-trips all data into an empty database', async () => {
    await completeLesson('hira-1', NOW, database)
    const specs = cardsForLesson('hira-1')
    await reviewCard(specs[0]!.id, Rating.Good, NOW, database)
    await saveSetting(database, 'theme', 'dark')
    const snapshot = JSON.stringify(await exportSnapshot(NOW, database))

    const target = new MikotobaDb(`test-${counter++}`)
    const result = await importSnapshot(snapshot, target)
    expect(result).toEqual({ ok: true, cards: 15, lessons: 1 })
    expect(await target.cards.get(specs[0]!.id)).toEqual(await database.cards.get(specs[0]!.id))
    expect(await target.logs.count()).toBe(1)
    expect((await loadSettings(target)).theme).toBe('dark')
  })

  it('replaces existing data on import', async () => {
    await completeLesson('hira-1', NOW, database)
    const snapshot = JSON.stringify(await exportSnapshot(NOW, database))
    await completeLesson('hira-2', NOW, database)
    await importSnapshot(snapshot, database)
    expect(await completedLessonIds(database)).toEqual(new Set(['hira-1']))
  })

  it('rejects malformed files without touching existing data', async () => {
    await completeLesson('hira-1', NOW, database)
    expect(await importSnapshot('not json', database)).toMatchObject({ ok: false })
    expect(await importSnapshot('{"app":"other"}', database)).toMatchObject({ ok: false })
    const bad = JSON.stringify({ ...(await exportSnapshot(NOW, database)), cards: [{ id: 1 }] })
    expect(await importSnapshot(bad, database)).toMatchObject({ ok: false })
    expect(await database.cards.count()).toBe(15)
  })
})

describe('backups', () => {
  it('skips backup when there is no data', async () => {
    expect(await autoBackupIfNeeded(NOW, database)).toBe(false)
  })
  it('backs up at most once per day', async () => {
    await completeLesson('hira-1', NOW, database)
    expect(await autoBackupIfNeeded(NOW, database)).toBe(true)
    expect(await autoBackupIfNeeded(NOW + 1000, database)).toBe(false)
    expect(await autoBackupIfNeeded(NOW + DAY + 1, database)).toBe(true)
  })
  it('keeps only the most recent seven', async () => {
    await completeLesson('hira-1', NOW, database)
    for (let i = 0; i < 10; i++) await createBackup(NOW + i, database)
    expect(await database.backups.count()).toBe(7)
    const oldest = await database.backups.orderBy('createdAt').first()
    expect(oldest!.createdAt).toBe(NOW + 3)
  })
  it('restores a backup', async () => {
    await completeLesson('hira-1', NOW, database)
    await createBackup(NOW, database)
    const id = (await database.backups.toArray())[0]!.id!
    await completeLesson('hira-2', NOW, database)
    expect(await restoreBackup(id, database)).toMatchObject({ ok: true })
    expect(await completedLessonIds(database)).toEqual(new Set(['hira-1']))
    expect(await database.backups.count()).toBe(1)
  })
})
