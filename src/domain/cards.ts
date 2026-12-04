import { kanaLessons, type KanaScript } from '../content/kana'
import { unitById } from '../content/foundations'
import { kanjiByChar, kanjiLessons } from '../content/kanji'
import { passageVerseKeys, type Passage } from '../content/bible'
import type { Facet, Track } from './types'

export interface CardSpec {
  id: string
  track: Track
  facet: Facet
  subject: string
}

const spec = (track: Track, subject: string, kind: string, facet: Facet): CardSpec => ({
  id: `${track}:${subject}:${kind}`,
  track,
  facet,
  subject,
})

const kanaSpecs = (script: KanaScript, lessonId: string): CardSpec[] => {
  const lesson = kanaLessons(script).find((l) => l.id === lessonId)
  if (!lesson) return []
  return lesson.chars.flatMap((entry) => [
    spec(script, entry[script], 'read', 'recognition'),
    spec(script, entry[script], 'type', 'recall'),
    spec(script, entry[script], 'write', 'recall'),
  ])
}

const unitSpecs = (unitId: string): CardSpec[] => {
  const unit = unitById.get(unitId)
  if (!unit) return []
  const vocab = unit.vocab.flatMap((v) => [
    spec('vocabulary', v.id, 'meaning', 'recognition'),
    spec('vocabulary', v.id, 'reading', 'recall'),
  ])
  const grammar = unit.exercises.map((ex, i) =>
    spec('grammar', `${unitId}-${i}`, 'exercise', ex.kind === 'choice' ? 'recognition' : 'recall'),
  )
  return [...vocab, ...grammar]
}

const kanjiSpecs = (lessonId: string): CardSpec[] =>
  (kanjiLessons.find((l) => l.id === lessonId)?.chars ?? []).flatMap((char) =>
    kanjiByChar.has(char)
      ? [spec('kanji', char, 'meaning', 'recognition'), spec('kanji', char, 'reading', 'recall'), spec('kanji', char, 'write', 'recall')]
      : [],
  )

export function cardsForLesson(lessonId: string): CardSpec[] {
  if (lessonId.startsWith('hira-')) return kanaSpecs('hiragana', lessonId)
  if (lessonId.startsWith('kata-')) return kanaSpecs('katakana', lessonId)
  if (lessonId.startsWith('kanji-')) return kanjiSpecs(lessonId)
  return unitSpecs(lessonId)
}

export const verseTrack = (language: 'en' | 'ja'): Track => (language === 'en' ? 'verse-en' : 'verse-ja')

export const cardsForVerses = (keys: readonly string[], language: 'en' | 'ja'): CardSpec[] =>
  keys.map((key) => spec(verseTrack(language), key, 'recite', 'recall'))

export const cardsForPassage = (passage: Passage, language: 'en' | 'ja'): CardSpec[] =>
  cardsForVerses(passageVerseKeys(passage), language)

export const cardKind = (id: string) => id.split(':').at(-1) ?? ''
