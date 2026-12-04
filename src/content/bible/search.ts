import { parseRuby, plainText } from '../../domain/ruby'

export type SearchLanguage = 'en' | 'ja'

export interface SearchEntry {
  key: string
  text: string
}

export interface SearchIndex {
  language: SearchLanguage
  items: Array<{ key: string; text: string; source: string; norms: string[] }>
}

export interface Hit {
  key: string
  text: string
  source: string
}

export interface SearchOptions {
  wholeWords?: boolean
}

interface Part {
  text: string
  start: number
  end: number
  whole: boolean
}

interface Mapped {
  norm: string
  starts: number[]
  ends: number[]
}

const QUOTES: Record<string, string> = { '‘': "'", '’': "'", '‛': "'", '“': '"', '”': '"' }
const WORD_CHAR = /[\p{L}\p{N}']/u
const KATAKANA = /[ァ-ヶ]/

const foldKana = (ch: string) => (KATAKANA.test(ch) ? String.fromCharCode(ch.charCodeAt(0) - 0x60) : ch)

function normalizeChar(ch: string, language: SearchLanguage): string {
  if (language === 'en') {
    const piece = (QUOTES[ch] ?? ch).normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()
    return [...piece].map((c) => (WORD_CHAR.test(c) ? c : ' ')).join('')
  }
  return [...ch.normalize('NFKC')].map((c) => (/\s/u.test(c) ? ' ' : foldKana(c))).join('')
}

function mapParts(parts: readonly Part[], language: SearchLanguage): Mapped {
  let norm = ''
  const starts: number[] = []
  const ends: number[] = []
  for (const part of parts) {
    let offset = 0
    for (const ch of part.text) {
      const from = part.whole ? part.start : part.start + offset
      const to = part.whole ? part.end : part.start + offset + ch.length
      offset += ch.length
      for (const out of normalizeChar(ch, language)) {
        if (out === ' ' && (norm === '' || norm.endsWith(' '))) continue
        norm += out
        starts.push(from)
        ends.push(to)
      }
    }
  }
  while (norm.endsWith(' ')) {
    norm = norm.slice(0, -1)
    starts.pop()
    ends.pop()
  }
  return { norm, starts, ends }
}

export function displayText(text: string, language: SearchLanguage): string {
  return language === 'ja' ? plainText(text) : text
}

function variants(text: string, language: SearchLanguage): Mapped[] {
  if (language === 'en') return [mapParts([{ text, start: 0, end: text.length, whole: false }], 'en')]
  const segments = parseRuby(text)
  const plainParts: Part[] = []
  const readingParts: Part[] = []
  let position = 0
  for (const segment of segments) {
    const end = position + segment.text.length
    plainParts.push({ text: segment.text, start: position, end, whole: false })
    readingParts.push(
      segment.reading
        ? { text: segment.reading, start: position, end, whole: true }
        : { text: segment.text, start: position, end, whole: false },
    )
    position = end
  }
  return [mapParts(plainParts, 'ja'), mapParts(readingParts, 'ja')]
}

export function parseQuery(query: string, language: SearchLanguage): string[] {
  const terms: string[] = []
  for (const match of query.matchAll(/"([^"]+)"|(\S+)/g)) {
    const term = mapParts([{ text: match[1] ?? match[2] ?? '', start: 0, end: 0, whole: false }], language).norm
    if (term !== '') terms.push(term)
  }
  return [...new Set(terms)]
}

export function buildIndex(entries: Iterable<SearchEntry>, language: SearchLanguage): SearchIndex {
  const items = []
  for (const entry of entries) {
    if (entry.text === '') continue
    items.push({ key: entry.key, text: displayText(entry.text, language), source: entry.text, norms: variants(entry.text, language).map((v) => v.norm) })
  }
  return { language, items }
}

const isWordChar = (ch: string | undefined) => ch !== undefined && WORD_CHAR.test(ch)

function occurrences(haystack: string, term: string, wholeWords: boolean): number[] {
  const found: number[] = []
  for (let at = haystack.indexOf(term); at !== -1; at = haystack.indexOf(term, at + 1)) {
    if (wholeWords && (isWordChar(haystack[at - 1]) || isWordChar(haystack[at + term.length]))) continue
    found.push(at)
  }
  return found
}

export function searchIndex(index: SearchIndex, query: string, { wholeWords = false }: SearchOptions = {}): Hit[] {
  const terms = parseQuery(query, index.language)
  if (terms.length === 0) return []
  const whole = wholeWords && index.language === 'en'
  const hits: Hit[] = []
  for (const item of index.items) {
    if (terms.every((term) => item.norms.some((norm) => occurrences(norm, term, whole).length > 0))) {
      hits.push({ key: item.key, text: item.text, source: item.source })
    }
  }
  return hits
}

export function highlightRanges(text: string, language: SearchLanguage, query: string, { wholeWords = false }: SearchOptions = {}): Array<[number, number]> {
  const terms = parseQuery(query, language)
  const whole = wholeWords && language === 'en'
  const ranges: Array<[number, number]> = []
  for (const mapped of variants(text, language)) {
    for (const term of terms) {
      for (const at of occurrences(mapped.norm, term, whole)) {
        ranges.push([mapped.starts[at]!, mapped.ends[at + term.length - 1]!])
      }
    }
  }
  ranges.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const merged: Array<[number, number]> = []
  for (const range of ranges) {
    const last = merged.at(-1)
    if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1])
    else merged.push([range[0], range[1]])
  }
  return merged
}

export function splitByRanges(text: string, ranges: ReadonlyArray<readonly [number, number]>): Array<{ text: string; match: boolean }> {
  const pieces: Array<{ text: string; match: boolean }> = []
  let at = 0
  for (const [start, end] of ranges) {
    if (start > at) pieces.push({ text: text.slice(at, start), match: false })
    pieces.push({ text: text.slice(start, end), match: true })
    at = end
  }
  if (at < text.length) pieces.push({ text: text.slice(at), match: false })
  return pieces
}
