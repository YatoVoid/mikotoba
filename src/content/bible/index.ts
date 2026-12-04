import { bookOrder, books } from './books'
import { translations, type TranslationInfo } from './manifest'

export { translations, type TranslationInfo }
export { verseText, headingsBefore } from './store'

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

export const translationById = new Map(translations.map((t) => [t.id, t]))
export const englishTranslations = translations.filter((t) => t.language === 'en')
export const japaneseTranslations = translations.filter((t) => t.language === 'ja')

export const DEFAULT_ENGLISH = 'web'
export const DEFAULT_JAPANESE = 'bungo'

export const curatedPassages: Passage[] = [
  { id: 'gen-1-1-5', title: 'The first day', book: 'GEN', chapter: 1, from: 1, to: 5 },
  { id: 'jhn-1-1-5', title: 'The Word', book: 'JHN', chapter: 1, from: 1, to: 5 },
  { id: 'jhn-3-16', title: 'God so loved the world', book: 'JHN', chapter: 3, from: 16, to: 16 },
  { id: 'psa-23-1-4', title: 'The shepherd', book: 'PSA', chapter: 23, from: 1, to: 4 },
]

export const passages = curatedPassages

export const verseKey = ({ book, chapter, verse }: VerseRef) => `${book}.${chapter}.${verse}`

export function parseVerseKey(key: string): VerseRef {
  const [book = '', chapter = '0', verse = '0'] = key.split('.')
  return { book, chapter: Number(chapter), verse: Number(verse) }
}

export const formatRef = (ref: VerseRef) => `${books[ref.book]?.en ?? ref.book} ${ref.chapter}:${ref.verse}`

export const formatPassageRef = (p: Pick<Passage, 'book' | 'chapter' | 'from' | 'to'>) =>
  `${books[p.book]?.en ?? p.book} ${p.chapter}:${p.from}${p.to > p.from ? `-${p.to}` : ''}`

export const passageVerseKeys = (p: Pick<Passage, 'book' | 'chapter' | 'from' | 'to'>): string[] =>
  Array.from({ length: p.to - p.from + 1 }, (_, i) => verseKey({ book: p.book, chapter: p.chapter, verse: p.from + i }))

export const chaptersOf = (book: string): number[] => (books[book]?.chapters ?? []).map((_, i) => i + 1)

export const versesOf = (book: string, chapter: number): number[] =>
  Array.from({ length: books[book]?.chapters[chapter - 1] ?? 0 }, (_, i) => i + 1)

export const availableBooks = () => bookOrder

export const chapterKeys = (key: string): string[] => {
  const { book, chapter } = parseVerseKey(key)
  return versesOf(book, chapter).map((verse) => verseKey({ book, chapter, verse }))
}

export const passagesIn = (book: string, chapter: number) => curatedPassages.filter((p) => p.book === book && p.chapter === chapter)

export const rangePassageId = (p: Pick<Passage, 'book' | 'chapter' | 'from' | 'to'>) => `${p.book}-${p.chapter}-${p.from}-${p.to}`

const RANGE_ID = /^([A-Z0-9]{3})-(\d+)-(\d+)-(\d+)$/
export const MAX_RANGE_VERSES = 30

export function passageFromId(id: string): Passage | null {
  const curated = curatedPassages.find((p) => p.id === id)
  if (curated) return curated
  const match = RANGE_ID.exec(id)
  if (!match) return null
  const [, book = '', chapter = '', from = '', to = ''] = match
  const range = { book, chapter: Number(chapter), from: Number(from), to: Number(to) }
  const last = books[book]?.chapters[range.chapter - 1]
  if (!last || range.from < 1 || range.to < range.from || range.to > last || range.to - range.from + 1 > MAX_RANGE_VERSES) return null
  return { id, title: formatPassageRef(range), ...range }
}

const BOOK_ALIASES = new Map<string, string>()
for (const b of Object.values(books)) {
  BOOK_ALIASES.set(b.id.toLowerCase(), b.id)
  BOOK_ALIASES.set(b.en.toLowerCase().replace(/\s+/g, ''), b.id)
}
for (const [alias, id] of Object.entries({
  psalm: 'PSA', ps: 'PSA', jn: 'JHN', gn: 'GEN', gen: 'GEN', ex: 'EXO', exod: 'EXO', lev: 'LEV', num: 'NUM', deut: 'DEU', dt: 'DEU',
  josh: 'JOS', judg: 'JDG', '1sam': '1SA', '2sam': '2SA', '1kgs': '1KI', '2kgs': '2KI', '1chr': '1CH', '2chr': '2CH', neh: 'NEH',
  prov: 'PRO', eccl: 'ECC', song: 'SNG', songofsongs: 'SNG', isa: 'ISA', jer: 'JER', lam: 'LAM', ezek: 'EZK', dan: 'DAN', matt: 'MAT',
  mt: 'MAT', mk: 'MRK', mark: 'MRK', lk: 'LUK', rom: 'ROM', '1cor': '1CO', '2cor': '2CO', gal: 'GAL', eph: 'EPH', phil: 'PHP',
  col: 'COL', '1thess': '1TH', '2thess': '2TH', '1tim': '1TI', '2tim': '2TI', heb: 'HEB', jas: 'JAS', '1pet': '1PE', '2pet': '2PE',
  '1jn': '1JN', '2jn': '2JN', '3jn': '3JN', rev: 'REV',
})) BOOK_ALIASES.set(alias, id)

export function parseReference(input: string): { book: string; chapter: number; verse?: number } | null {
  const match = input.trim().toLowerCase().match(/^((?:[123]\s*)?[a-z]+(?:\s+[a-z]+)*)\s*(\d+)(?:\s*[: ]\s*(\d+))?$/)
  if (!match) return null
  const book = BOOK_ALIASES.get(match[1]!.replace(/\s+/g, ''))
  if (!book) return null
  const chapter = Number(match[2])
  if (!chaptersOf(book).includes(chapter)) return null
  const verse = match[3] ? Number(match[3]) : undefined
  if (verse !== undefined && !versesOf(book, chapter).includes(verse)) return null
  return { book, chapter, verse }
}
