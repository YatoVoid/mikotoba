import { beforeAll, describe, expect, it } from 'vitest'
import { bookOrder } from './books'
import { buildIndex, highlightRanges, parseQuery, searchIndex, splitByRanges, type SearchEntry } from './search'
import { loadBook } from './store'

const english: SearchEntry[] = [
  { key: 'A.1.1', text: 'In the beginning, God created the heavens and the earth.' },
  { key: 'A.1.2', text: 'The earth was formless and void; and darkness was on the surface of the deep.' },
  { key: 'A.1.3', text: 'God’s Spirit moved. Beloved, let us love one another.' },
  { key: 'A.1.4', text: 'Café of Zoë: naïve résumé.' },
  { key: 'A.1.5', text: '' },
]
const enIndex = buildIndex(english, 'en')
const keys = (query: string, options = {}) => searchIndex(enIndex, query, options).map((h) => h.key)

describe('parseQuery', () => {
  it('splits words, keeps quoted phrases whole, drops punctuation and duplicates', () => {
    expect(parseQuery('God, "the earth" God', 'en')).toEqual(['god', 'the earth'])
    expect(parseQuery('   ', 'en')).toEqual([])
    expect(parseQuery('"" ,,', 'en')).toEqual([])
  })
})

describe('English search', () => {
  it('requires every word, in any order, ignoring case and punctuation', () => {
    expect(keys('EARTH god')).toEqual(['A.1.1'])
    expect(keys('earth')).toEqual(['A.1.1', 'A.1.2'])
    expect(keys('beginning god')).toEqual(['A.1.1'])
  })

  it('matches quoted phrases across punctuation and nothing else', () => {
    expect(keys('"in the beginning god"')).toEqual(['A.1.1'])
    expect(keys('"god the beginning"')).toEqual([])
  })

  it('matches substrings unless whole words are requested', () => {
    expect(keys('love')).toEqual(['A.1.3'])
    expect(keys('love', { wholeWords: true })).toEqual(['A.1.3'])
    expect(keys('lov', { wholeWords: true })).toEqual([])
    expect(keys('bel', { wholeWords: false })).toEqual(['A.1.3'])
    expect(keys('he', { wholeWords: true })).toEqual([])
  })

  it('treats curly and straight apostrophes alike and ignores accents', () => {
    expect(keys("God's")).toEqual(['A.1.3'])
    expect(keys('cafe zoe naive resume')).toEqual(['A.1.4'])
    expect(keys('café')).toEqual(['A.1.4'])
  })

  it('returns nothing for an empty query and skips empty verses', () => {
    expect(keys('')).toEqual([])
    expect(keys('a')).not.toContain('A.1.5')
  })

  it('does not treat regex characters specially', () => {
    expect(keys('.*')).toEqual([])
    expect(keys('(earth')).toEqual(['A.1.1', 'A.1.2'])
  })
})

describe('highlight ranges', () => {
  it('points at the original text, accents and curly quotes included', () => {
    const text = english[2]!.text
    const [range] = highlightRanges(text, 'en', "God's")
    expect(text.slice(range![0], range![1])).toBe('God’s')
    const cafe = english[3]!.text
    const [r] = highlightRanges(cafe, 'en', 'cafe')
    expect(cafe.slice(r![0], r![1])).toBe('Café')
  })

  it('merges overlapping matches and respects whole words', () => {
    const text = 'the earth, the earthly earth'
    expect(splitByRanges(text, highlightRanges(text, 'en', 'earth', { wholeWords: true })).filter((p) => p.match).map((p) => p.text)).toEqual(['earth', 'earth'])
    expect(highlightRanges(text, 'en', 'earth the')).toEqual([[0, 3], [4, 9], [11, 14], [15, 20], [23, 28]])
  })

  it('splits text into matching and plain pieces that rebuild the text', () => {
    const text = english[0]!.text
    const pieces = splitByRanges(text, highlightRanges(text, 'en', 'god earth'))
    expect(pieces.map((p) => p.text).join('')).toBe(text)
    expect(pieces.filter((p) => p.match).map((p) => p.text)).toEqual(['God', 'earth'])
  })
})

describe('Japanese search', () => {
  const japanese: SearchEntry[] = [
    { key: 'A.1.1', text: '{元始|はじめ}に{神|かみ}{天地|てんち}を{創造|つくり}たまへり' },
    { key: 'A.1.2', text: '{地|ち}は{定形|かたち}なく{神|かみ}の{靈|れい}' },
    { key: 'A.1.3', text: 'アダム{百|ひやく}{三十|さんじゆう}{歳|さい}' },
  ]
  const jaIndex = buildIndex(japanese, 'ja')
  const jaKeys = (q: string) => searchIndex(jaIndex, q).map((h) => h.key)

  it('finds text without being confused by furigana markup', () => {
    expect(jaKeys('神')).toEqual(['A.1.1', 'A.1.2'])
    expect(jaKeys('天地')).toEqual(['A.1.1'])
    expect(jaKeys('{')).toEqual([])
    expect(jaKeys('|')).toEqual([])
  })

  it('finds a verse by its printed reading, in hiragana or katakana', () => {
    expect(jaKeys('かみ')).toEqual(['A.1.1', 'A.1.2'])
    expect(jaKeys('カミ')).toEqual(['A.1.1', 'A.1.2'])
    expect(jaKeys('てんち')).toEqual(['A.1.1'])
  })

  it('matches readings across the ruby boundary and text around it', () => {
    expect(jaKeys('かみてんち')).toEqual(['A.1.1'])
    expect(jaKeys('たまへり')).toEqual(['A.1.1'])
  })

  it('finds katakana text by hiragana and the reverse', () => {
    expect(jaKeys('あだむ')).toEqual(['A.1.3'])
    expect(jaKeys('アダム')).toEqual(['A.1.3'])
  })

  it('shows plain text in hits, with highlights on the base text for reading matches', () => {
    const hit = searchIndex(jaIndex, 'かみ')[0]!
    expect(hit.text).toBe('元始に神天地を創造たまへり')
    const ranges = highlightRanges(japanese[0]!.text, 'ja', 'かみ')
    expect(splitByRanges(hit.text, ranges).filter((p) => p.match).map((p) => p.text)).toEqual(['神'])
  })

  it('highlights a whole base word when the reading matches only part of it', () => {
    const ranges = highlightRanges(japanese[0]!.text, 'ja', 'つくり')
    expect(splitByRanges('元始に神天地を創造たまへり', ranges).filter((p) => p.match).map((p) => p.text)).toEqual(['創造'])
  })
})

describe('real text', () => {
  const books = new Map<string, Record<string, string>>()
  const entries = (id: string): SearchEntry[] =>
    bookOrder.flatMap((book) => Object.entries(books.get(`${id}/${book}`) ?? {}).map(([local, text]) => ({ key: `${book}.${local}`, text })))

  beforeAll(async () => {
    await Promise.all(['kjv', 'bungo'].flatMap((id) => bookOrder.map(async (book) => books.set(`${id}/${book}`, (await loadBook(id, book)).verses))))
  }, 120_000)

  it('finds John 3:16 by phrase and word in the KJV', () => {
    const index = buildIndex(entries('kjv'), 'en')
    expect(index.items.length).toBeGreaterThan(31_000)
    const hits = searchIndex(index, '"only begotten Son" everlasting').map((h) => h.key)
    expect(hits).toContain('JHN.3.16')
    expect(hits.length).toBeLessThan(10)
  })

  it('finds Genesis 1:1 in the Japanese text by kanji and by reading', () => {
    const index = buildIndex(entries('bungo'), 'ja')
    expect(searchIndex(index, '天地').map((h) => h.key)).toContain('GEN.1.1')
    expect(searchIndex(index, 'はじめに かみ').map((h) => h.key)).toContain('GEN.1.1')
    expect(searchIndex(index, '神').length).toBeGreaterThan(2000)
  })

  it('builds both indexes quickly enough to run on a phone-class device', () => {
    const started = performance.now()
    buildIndex(entries('kjv'), 'en')
    buildIndex(entries('bungo'), 'ja')
    expect(performance.now() - started).toBeLessThan(5000)
  })
})
