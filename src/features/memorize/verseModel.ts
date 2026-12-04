import { DEFAULT_ENGLISH, DEFAULT_JAPANESE, chapterKeys, translationById, verseText } from '../../content/bible'
import { japaneseChunks, type ChunkWord } from '../../content/bible/chunks'
import { characterSimilarity, normalizeWord, splitWords, wordSimilarity } from '../../domain/recall'
import { normalizeKanaAnswer, sameReading } from '../../domain/romaji'
import { plainText, writtenReading } from '../../domain/ruby'
import { sample, shuffle } from '../../domain/random'

export type VerseLanguage = 'en' | 'ja'

export interface VerseUnit {
  label: string
  plain: string
  say?: string
  gloss?: string
  machine?: boolean
  words?: ChunkWord[]
  accepted: string[]
}

export interface VerseModel {
  key: string
  language: VerseLanguage
  translationId: string
  units: VerseUnit[]
  fullText: string
  speakText: string
}

export interface TranslationChoice {
  englishTranslation: string
  japaneseTranslation: string
}

export function verseModel(key: string, language: VerseLanguage, choice: TranslationChoice): VerseModel | null {
  if (language === 'en') {
    const translationId = translationById.get(choice.englishTranslation)?.language === 'en' ? choice.englishTranslation : DEFAULT_ENGLISH
    const text = verseText(translationId, key)
    if (!text) return null
    const units = splitWords(text).map((word): VerseUnit => ({ label: word, plain: word, accepted: [word] }))
    return { key, language, translationId, units, fullText: text, speakText: text }
  }
  const chunks = japaneseChunks(key)
  if (!chunks || chunks.length === 0) return null
  const units = chunks.map((chunk): VerseUnit => ({
    label: chunk.ja,
    plain: plainText(chunk.ja),
    say: chunk.say,
    gloss: chunk.en,
    machine: chunk.origin === 'machine',
    words: chunk.words,
    accepted: [chunk.say, writtenReading(chunk.ja), plainText(chunk.ja)],
  }))
  return {
    key,
    language,
    translationId: translationById.has(choice.japaneseTranslation) ? choice.japaneseTranslation : DEFAULT_JAPANESE,
    units,
    fullText: units.map((u) => u.plain).join(''),
    speakText: units.map((u) => u.say).join(''),
  }
}

export function isTypedUnitCorrect(unit: VerseUnit, typed: string, language: VerseLanguage): boolean {
  if (language === 'en') return normalizeWord(typed) === normalizeWord(unit.plain) && normalizeWord(typed).length > 0
  return sameReading(typed, ...unit.accepted)
}

export const isTileCorrect = (unit: VerseUnit, tile: VerseUnit, language: VerseLanguage) =>
  language === 'en' ? normalizeWord(unit.plain) === normalizeWord(tile.plain) : unit.plain === tile.plain

export function recallScore(model: VerseModel, typed: string): number {
  if (model.language === 'en') return wordSimilarity(typed, model.fullText)
  return characterSimilarity(normalizeKanaAnswer(typed), model.speakText.replace(/[、。]/g, ''))
}

export function distractorTiles(model: VerseModel, blanks: VerseUnit[], count: number, choice: TranslationChoice): VerseUnit[] {
  const own = new Set(model.units.map((u) => normalizeWord(u.plain)))
  const pool = chapterKeys(model.key)
    .filter((k) => k !== model.key)
    .flatMap((k) => verseModel(k, model.language, choice)?.units ?? [])
    .filter((u) => normalizeWord(u.plain).length > 0 && !own.has(normalizeWord(u.plain)))
  const unique = [...new Map(pool.map((u) => [normalizeWord(u.plain), u])).values()]
  return sample(unique, count, `${model.key}:tiles`).filter((u) => !blanks.includes(u))
}

export function arrangeUnits(model: VerseModel): VerseUnit[] {
  if (model.language === 'ja' || model.units.length <= 10) return model.units
  const size = Math.ceil(model.units.length / 8)
  const groups: VerseUnit[] = []
  for (let i = 0; i < model.units.length; i += size) {
    const slice = model.units.slice(i, i + size)
    const label = slice.map((u) => u.label).join(' ')
    groups.push({ label, plain: label, accepted: [label] })
  }
  return groups
}

export const shuffledTiles = (units: VerseUnit[], seed: string): VerseUnit[] => {
  const order = shuffle(units.map((_, i) => i), seed)
  if (order.length > 1 && order.every((v, i) => v === i)) order.push(order.shift()!)
  return order.map((i) => units[i]!)
}
