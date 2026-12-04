import { beforeAll, describe, expect, it } from 'vitest'
import overrides from '../../../pipeline/overrides.json'
import { books, bookOrder } from './books'
import { japaneseChunks } from './chunks'
import {
  DEFAULT_JAPANESE, MAX_RANGE_VERSES, chapterKeys, chaptersOf, curatedPassages, formatPassageRef, headingsBefore,
  parseReference, passageFromId, passageVerseKeys, translations, verseText, versesOf,
} from './index'
import { bungoNotes } from './notes'
import { glossaryInfo } from './manifest'
import { analysisBreaks, glossFor, loadAnalysis, loadBook, loadGlossary, type BookData } from './store'

const strip = (s: string) => s.replace(/[\s　]/g, '')
const KANA_ONLY = /^[ぁ-ゖァ-ヺー、。・]+$/
const WELL_FORMED_RUBY = /^(?:[^{}|]|\{[^{}|]+\|[^{}|]+\})*$/
const READING = /^[ぁ-ゖァ-ヺー・]+$/

const data = new Map<string, BookData>()
const key = (translation: string, book: string) => `${translation}/${book}`

beforeAll(async () => {
  await Promise.all(
    bookOrder.flatMap((book) =>
      translations.map(async (t) => {
        data.set(key(t.id, book), await loadBook(t.id, book))
      }),
    ),
  )
  await Promise.all([...bookOrder.map((book) => loadAnalysis(book)), loadGlossary()])
}, 120_000)

const allVerses = (translation: string) =>
  bookOrder.flatMap((book) => Object.entries(data.get(key(translation, book))!.verses).map(([local, text]) => [`${book}.${local}`, text] as const))

describe('manifest', () => {
  it('lists the 66 books with their chapter counts', () => {
    expect(bookOrder).toHaveLength(66)
    expect(books.GEN?.chapters).toHaveLength(50)
    expect(books.PSA?.chapters).toHaveLength(150)
    expect(books.REV?.chapters).toHaveLength(22)
    expect(books.PSA?.chapters[118]).toBe(176)
  })

  it('records license and source for every translation', () => {
    expect(translations.map((t) => t.id)).toEqual(['web', 'kjv', 'asv', 'bungo'])
    for (const t of translations) {
      expect(t.license.length, t.id).toBeGreaterThan(10)
      expect(t.source, t.id).toMatch(/^https?:\/\//)
    }
  })

  it('documents every ruby override the build applied', () => {
    const bungo = translations.find((t) => t.id === DEFAULT_JAPANESE) as unknown as { rubyOverrides: Array<{ key: string; reason: string }> }
    expect(bungo.rubyOverrides.map((o) => o.key).sort()).toEqual(overrides.map((o) => o.key).sort())
    for (const o of bungo.rubyOverrides) expect(o.reason.length, o.key).toBeGreaterThan(10)
  })
})

describe('scripture text', () => {
  it('has the verse totals each source publishes', () => {
    expect(allVerses('kjv')).toHaveLength(31102)
    expect(allVerses('asv')).toHaveLength(31102)
    expect(allVerses('bungo')).toHaveLength(31102)
    expect(allVerses('web')).toHaveLength(31103)
  })

  it('keeps every verse inside the manifest chapter and verse counts', () => {
    for (const t of translations) {
      for (const [verseKey] of allVerses(t.id)) {
        const [book, chapter, verse] = verseKey.split('.')
        const count = books[book!]?.chapters[Number(chapter) - 1]
        expect(count, `${t.id} ${verseKey}`).toBeDefined()
        expect(Number(verse), `${t.id} ${verseKey}`).toBeLessThanOrEqual(count!)
      }
    }
  })

  it('aligns KJV, ASV and the Japanese text on the same verse numbering', () => {
    const keys = (id: string) => new Set(allVerses(id).map(([k]) => k))
    expect(keys('asv')).toEqual(keys('kjv'))
    expect(keys('bungo')).toEqual(keys('kjv'))
  })

  it('differs for WEB only in the Romans doxology placement', () => {
    const web = new Set(allVerses('web').map(([k]) => k))
    const kjv = new Set(allVerses('kjv').map(([k]) => k))
    expect([...web].filter((k) => !kjv.has(k)).sort()).toEqual(['ROM.14.24', 'ROM.14.25', 'ROM.14.26'])
    expect([...kjv].filter((k) => !web.has(k)).sort()).toEqual(['ROM.16.26', 'ROM.16.27'])
  })

  it('leaves no markup or edge whitespace in English verses', () => {
    for (const id of ['web', 'kjv', 'asv']) {
      for (const [verseKey, text] of allVerses(id)) {
        expect(text, `${id} ${verseKey}`).not.toMatch(/[\\|{}<>]/)
        expect(text, `${id} ${verseKey}`).toBe(text.trim())
        expect(text, `${id} ${verseKey}`).not.toMatch(/\s{2,}/)
      }
    }
  })

  it('records verses that a translation leaves empty, and no others are empty', () => {
    const emptyJa = allVerses('bungo').filter(([, text]) => text === '').map(([k]) => k)
    const bungo = translations.find((t) => t.id === 'bungo')!
    expect(emptyJa.sort()).toEqual([...(bungo.emptyVerses ?? [])].sort())
    expect(emptyJa).toEqual(expect.arrayContaining(['EXO.7.25']))
    expect(allVerses('kjv').filter(([, text]) => text === '')).toHaveLength(0)
  })

  it('keeps psalm titles as headings, not verse text', () => {
    expect(headingsBefore('web', 'PSA.23.1')).toEqual(['A Psalm by David.'])
    expect(verseText('web', 'PSA.23.1')).toBe('The LORD is my shepherd; I shall lack nothing.')
    expect(headingsBefore('bungo', 'PSA.23.1')).toEqual(['ダビデのうた'])
    expect(verseText('bungo', 'PSA.23.1')).not.toContain('ダビデのうた')
  })

  it('keeps Selah as part of the verse', () => {
    expect(verseText('web', 'PSA.3.2')).toMatch(/Selah\.$/)
  })
})

describe('Japanese ruby', () => {
  it('is well formed in every verse and every reading is kana', () => {
    for (const [verseKey, text] of allVerses('bungo')) {
      expect(text, verseKey).toMatch(WELL_FORMED_RUBY)
      for (const m of text.matchAll(/\{[^|}]+\|([^}]+)\}/g)) expect(m[1], verseKey).toMatch(READING)
    }
  })

  it('preserves the published text of the corrected verses', () => {
    expect(verseText('bungo', 'GEN.24.38')).toContain('{族|ぞく}')
    expect(verseText('bungo', '1SA.31.4')).toContain('肯ぜざれば')
    expect(verseText('bungo', '1KI.11.33')).toContain('{法|のり}ととわが')
  })

  it('keeps the okurigana that the print places inside the reading', () => {
    expect(verseText('bungo', 'PSA.41.11')).toContain('{勝|かち}て')
    expect(verseText('bungo', 'PSA.41.11')).toContain('{愛|めで}いつくしみ')
  })
})

describe('curated passages', () => {
  it('have text in every translation', () => {
    for (const passage of curatedPassages) {
      for (const verseKey of passageVerseKeys(passage)) {
        for (const t of translations) expect(verseText(t.id, verseKey), `${t.id} ${verseKey}`).toBeTruthy()
      }
    }
  })

  it('have notes whose chunks reproduce the Japanese verse exactly, ruby included', () => {
    for (const passage of curatedPassages) {
      for (const verseKey of passageVerseKeys(passage)) {
        const notes = bungoNotes[verseKey]
        expect(notes, verseKey).toBeDefined()
        expect(strip(notes!.chunks.map((c) => c.ja).join('')), verseKey).toBe(strip(verseText('bungo', verseKey)!))
      }
    }
  })

  it('have a kana pronunciation and meaning for every chunk', () => {
    for (const [verseKey, notes] of Object.entries(bungoNotes)) {
      for (const chunk of notes.chunks) {
        expect(chunk.say, `${verseKey} ${chunk.ja}`).toMatch(KANA_ONLY)
        expect(chunk.en.length).toBeGreaterThan(0)
      }
    }
  })
})

describe('machine analysis', () => {
  const japanese = () => allVerses('bungo').filter(([, text]) => text !== '')

  it('covers every Japanese verse', () => {
    for (const [verseKey] of japanese()) expect(analysisBreaks(verseKey), verseKey).toBeDefined()
  })

  it('splits each verse into chunks that reproduce it exactly, ruby included', () => {
    for (const [verseKey, text] of japanese()) {
      const chunks = japaneseChunks(verseKey)
      expect(chunks, verseKey).toBeDefined()
      const joined = chunks!.map((c) => c.ja).join('')
      expect(strip(joined), verseKey).toBe(strip(text))
      for (const c of chunks!) expect(c.ja, verseKey).toMatch(WELL_FORMED_RUBY)
    }
  })

  it('gives every chunk a kana pronunciation', () => {
    for (const [verseKey] of japanese()) {
      for (const chunk of japaneseChunks(verseKey)!) expect(chunk.say, `${verseKey} ${chunk.ja}`).toMatch(KANA_ONLY)
    }
  })

  it('never cuts inside a ruby span', () => {
    for (const [verseKey, text] of japanese()) {
      for (const [end] of analysisBreaks(verseKey)!) {
        const before = text.slice(0, end)
        expect(before.split('{').length, `${verseKey} @${end}`).toBe(before.split('}').length)
      }
    }
  })
})

describe('dictionary glosses', () => {
  const japanese = () => allVerses('bungo').filter(([, text]) => text !== '')
  const machineChunks = () => japanese().flatMap(([verseKey]) => (bungoNotes[verseKey] ? [] : japaneseChunks(verseKey)!.map((chunk) => ({ verseKey, chunk }))))

  it('resolves every referenced dictionary id to a headword and a meaning', () => {
    let referenced = 0
    for (const [verseKey] of japanese()) {
      for (const [, , glossKeys] of analysisBreaks(verseKey)!) {
        for (const k of glossKeys ?? []) {
          referenced += 1
          const entry = glossFor(k)
          expect(entry, `${verseKey} ${k}`).toBeDefined()
          expect(entry![0].length, k).toBeGreaterThan(0)
          expect(entry![1].length, k).toBeGreaterThan(0)
        }
      }
    }
    expect(referenced).toBeGreaterThan(100_000)
  })

  it('records the dictionary licence and counts the entries it ships', () => {
    expect(glossaryInfo.licence).toBe('CC BY-SA 4.0')
    expect(glossaryInfo.source).toMatch(/^https:\/\/www\.edrdg\.org\//)
    expect(glossaryInfo.jmdictDate).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    const keys = new Set<string>()
    for (const [verseKey] of japanese()) for (const [, , glossKeys] of analysisBreaks(verseKey)!) for (const k of glossKeys ?? []) keys.add(k)
    expect(keys.size).toBe(glossaryInfo.entries)
  })

  it('only glosses chunks that carry printed furigana', () => {
    for (const { verseKey, chunk } of machineChunks()) {
      if (chunk.words) expect(chunk.ja, `${verseKey} ${chunk.ja}`).toContain('{')
    }
  })

  it('glosses a plain noun and never shows more than three words per chunk', () => {
    const earth = japaneseChunks('GEN.1.10')!.find((c) => c.ja.startsWith('{地|ち}'))
    expect(earth?.words).toEqual([{ word: '地', meaning: 'earth; ground' }])
    for (const { verseKey, chunk } of machineChunks()) expect(chunk.words?.length ?? 0, verseKey).toBeLessThanOrEqual(3)
  })

  it('leaves out words the checks reject', () => {
    const words = (verseKey: string) => japaneseChunks(verseKey)!.flatMap((c) => c.words ?? [])
    expect(words('GEN.6.12').map((w) => w.meaning).join('|')).not.toContain('age of the gods')
    expect(japaneseChunks('GEN.46.16')!.find((c) => c.ja.startsWith('アレ'))?.words).toBeUndefined()
    expect(words('JHN.4.13').map((w) => w.meaning)).not.toContain('to get dry')
  })

  it('keeps curated verses on their hand-written meanings', () => {
    for (const chunk of japaneseChunks('JHN.3.16')!) {
      expect(chunk.origin).toBe('curated')
      expect(chunk.words).toBeUndefined()
    }
  })
})

describe('references and passages', () => {
  it('parses references', () => {
    expect(parseReference('John 3:16')).toEqual({ book: 'JHN', chapter: 3, verse: 16 })
    expect(parseReference('gen 1')).toEqual({ book: 'GEN', chapter: 1, verse: undefined })
    expect(parseReference('Psalm 23')?.book).toBe('PSA')
    expect(parseReference('1 John 3:16')).toEqual({ book: '1JN', chapter: 3, verse: 16 })
    expect(parseReference('2 Kings 5:1')?.book).toBe('2KI')
    expect(parseReference('Song of Solomon 2:1')?.book).toBe('SNG')
    expect(parseReference('romans 8 28')).toEqual({ book: 'ROM', chapter: 8, verse: 28 })
    expect(parseReference('John 99')).toBeNull()
    expect(parseReference('John 3:99')).toBeNull()
    expect(parseReference('nonsense')).toBeNull()
  })

  it('reads chapters and verses from the manifest', () => {
    expect(chaptersOf('JHN')).toHaveLength(21)
    expect(versesOf('JHN', 3)).toHaveLength(36)
    expect(versesOf('JHN', 99)).toEqual([])
    expect(chapterKeys('JHN.3.16')).toHaveLength(36)
  })

  it('resolves curated and ad hoc passage ids and rejects invalid ranges', () => {
    expect(passageFromId('jhn-3-16')?.title).toBe('God so loved the world')
    const range = passageFromId('ROM-8-28-30')!
    expect(range).toMatchObject({ book: 'ROM', chapter: 8, from: 28, to: 30 })
    expect(formatPassageRef(range)).toBe('Romans 8:28-30')
    expect(passageFromId('ROM-8-30-28')).toBeNull()
    expect(passageFromId('ROM-8-1-99')).toBeNull()
    expect(passageFromId('XXX-1-1-1')).toBeNull()
    expect(passageFromId(`PSA-119-1-${MAX_RANGE_VERSES + 1}`)).toBeNull()
    expect(passageFromId('PSA-119-1-30')).not.toBeNull()
  })
})
