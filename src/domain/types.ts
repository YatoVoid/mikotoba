export const TRACKS = ['hiragana', 'katakana', 'vocabulary', 'kanji', 'grammar', 'verse-en', 'verse-ja'] as const
export type Track = (typeof TRACKS)[number]

export type Facet = 'recognition' | 'recall'

export interface FsrsState {
  due: number
  stability: number
  difficulty: number
  scheduled_days: number
  learning_steps: number
  reps: number
  lapses: number
  state: number
  last_review?: number
}

export interface CardRecord extends FsrsState {
  id: string
  track: Track
  facet: Facet
  subject: string
  createdAt: number
}

export interface ReviewLogRecord {
  id?: number
  cardId: string
  track: Track
  facet: Facet
  rating: number
  reviewedAt: number
  state: number
  stability: number
  difficulty: number
  scheduledDays: number
}

export const TRACK_LABEL: Record<Track, string> = {
  hiragana: 'Hiragana',
  katakana: 'Katakana',
  vocabulary: 'Vocabulary',
  kanji: 'Kanji',
  grammar: 'Grammar',
  'verse-en': 'English verses',
  'verse-ja': 'Japanese verses',
}
