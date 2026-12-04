import webData from './web.json' with { type: 'json' }
import kjvData from './kjv.json' with { type: 'json' }
import bungoData from './bungo.json' with { type: 'json' }
import { bookOrder, books } from './books'

export interface Translation {
  id: string
  language: 'en' | 'ja'
  name: string
  license: string
  source: string
  verses: Record<string, string>
}

export interface Passage {
  id: string
  title: string
  book: string
  chapter: number
  from: number
  to: number
}

export interface VerseRef {
  book: string
  chapter: number
  verse: number
}

export const translations = [webData, kjvData, bungoData] as Translation[]
export const translationById = new Map(translations.map((t) => [t.id, t]))
export const englishTranslations = translations.filter((t) => t.language === 'en')
export const japaneseTranslations = translations.filter((t) => t.language === 'ja')

export const passages: Passage[] = [
  { id: 'gen-1-1-5', title: 'The first day', book: 'GEN', chapter: 1, from: 1, to: 5 },
  { id: 'jhn-1-1-5', title: 'The Word', book: 'JHN', chapter: 1, from: 1, to: 5 },
  { id: 'jhn-3-16', title: 'God so loved the world', book: 'JHN', chapter: 3, from: 16, to: 16 },
  { id: 'psa-23-1-4', title: 'The shepherd', book: 'PSA', chapter: 23, from: 1, to: 4 },
]

export const passageById = new Map(passages.map((p) => [p.id, p]))

export const verseKey = ({ book, chapter, verse }: VerseRef) => `${book}.${chapter}.${verse}`

export function parseVerseKey(key: string): VerseRef {
  const [book = '', chapter = '0', verse = '0'] = key.split('.')
  return { book, chapter: Number(chapter), verse: Number(verse) }
}

export const passageVerseKeys = (p: Passage): string[] =>
  Array.from({ length: p.to - p.from + 1 }, (_, i) => verseKey({ book: p.book, chapter: p.chapter, verse: p.from + i }))

export const formatRef = (ref: VerseRef) => `${books[ref.book]?.en ?? ref.book} ${ref.chapter}:${ref.verse}`

export const formatPassageRef = (p: Passage) =>
  `${books[p.book]?.en ?? p.book} ${p.chapter}:${p.from}${p.to > p.from ? `-${p.to}` : ''}`

export const verseText = (translationId: string, key: string): string | undefined =>
  translationById.get(translationId)?.verses[key]

const allKeys = () => Object.keys(bungoData.verses)

export const availableBooks = () => bookOrder.filter((id) => allKeys().some((k) => k.startsWith(`${id}.`)))

export const chaptersOf = (book: string): number[] =>
  [...new Set(allKeys().filter((k) => k.startsWith(`${book}.`)).map((k) => parseVerseKey(k).chapter))].sort((a, b) => a - b)

export const versesOf = (book: string, chapter: number): number[] =>
  allKeys()
    .map(parseVerseKey)
    .filter((r) => r.book === book && r.chapter === chapter)
    .map((r) => r.verse)
    .sort((a, b) => a - b)

export const passagesIn = (book: string, chapter: number) => passages.filter((p) => p.book === book && p.chapter === chapter)

const BOOK_ALIASES = new Map<string, string>(
  Object.values(books).flatMap((b) => [[b.id.toLowerCase(), b.id], [b.en.toLowerCase(), b.id]] as Array<[string, string]>),
)
BOOK_ALIASES.set('psalm', 'PSA')
BOOK_ALIASES.set('jn', 'JHN')
BOOK_ALIASES.set('gn', 'GEN')

export function parseReference(input: string): { book: string; chapter: number; verse?: number } | null {
  const match = input.trim().toLowerCase().match(/^([a-z]+)\s*(\d+)(?:\s*[: ]\s*(\d+))?$/)
  if (!match) return null
  const book = BOOK_ALIASES.get(match[1]!)
  if (!book) return null
  const chapter = Number(match[2])
  if (!chaptersOf(book).includes(chapter)) return null
  return { book, chapter, verse: match[3] ? Number(match[3]) : undefined }
}
