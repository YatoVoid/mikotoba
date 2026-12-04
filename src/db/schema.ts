import Dexie, { type Table } from 'dexie'
import type { CardRecord, ReviewLogRecord } from '../domain/types'

export interface LessonRecord {
  id: string
  completedAt: number
}

export interface SettingRecord {
  key: string
  value: unknown
}

export interface BackupRecord {
  id?: number
  createdAt: number
  payload: string
}

export class MikotobaDb extends Dexie {
  cards!: Table<CardRecord, string>
  logs!: Table<ReviewLogRecord, number>
  lessons!: Table<LessonRecord, string>
  settings!: Table<SettingRecord, string>
  backups!: Table<BackupRecord, number>

  constructor(name = 'mikotoba') {
    super(name)
    this.version(1).stores({
      cards: 'id, track, due, [track+due]',
      logs: '++id, cardId, track, reviewedAt',
      lessons: 'id',
      settings: 'key',
      backups: '++id, createdAt',
    })
  }
}

export const db = new MikotobaDb()
