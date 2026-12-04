import { describe, expect, it } from 'vitest'
import { passages, passageVerseKeys, translations, verseText, parseReference } from './bible'
import { bungoNotes } from './bible/notes'
import { plainText } from '../domain/ruby'
import { allVocab, units } from './foundations'
import { kanjiEntries, kanjiLessons } from './kanji'
import { allKana, kanaLessons } from './kana'
import strokes from './strokes.json' with { type: 'json' }

const strip = (s: string) => s.replace(/[\s　]/g, '')

describe('bible content', () => {
  it('has every passage verse in every translation', () => {
    for (const passage of passages) {
      for (const key of passageVerseKeys(passage)) {
        for (const tr of translations) expect(verseText(tr.id, key), `${tr.id} ${key}`).toBeTruthy()
      }
    }
  })

  it('has notes whose chunks reproduce each Japanese verse exactly', () => {
    for (const passage of passages) {
      for (const key of passageVerseKeys(passage)) {
        const notes = bungoNotes[key]
        expect(notes, key).toBeDefined()
        const joined = notes!.chunks.map((c) => c.ja).join('')
        expect(strip(joined), key).toBe(strip(verseText('bungo', key)!))
      }
    }
  })

  it('has a pronunciation for every chunk and no stray kanji in it', () => {
    for (const [key, notes] of Object.entries(bungoNotes)) {
      for (const chunk of notes.chunks) {
        expect(chunk.say, `${key} ${chunk.ja}`).toMatch(/^[぀-ゟ゠-ヿー、。]+$/)
        expect(chunk.en.length).toBeGreaterThan(0)
      }
    }
  })

  it('keeps ruby readings inside the verse text', () => {
    for (const tr of translations.filter((t) => t.language === 'ja')) {
      for (const text of Object.values(tr.verses)) expect(plainText(text)).not.toMatch(/[{}|]/)
    }
  })

  it('parses references', () => {
    expect(parseReference('John 3:16')).toEqual({ book: 'JHN', chapter: 3, verse: 16 })
    expect(parseReference('gen 1')).toEqual({ book: 'GEN', chapter: 1, verse: undefined })
    expect(parseReference('Psalm 23')?.book).toBe('PSA')
    expect(parseReference('John 99')).toBeNull()
    expect(parseReference('nonsense')).toBeNull()
  })
})

describe('curriculum content', () => {
  it('has unique vocabulary ids', () => {
    const ids = allVocab.map((v) => v.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('has valid exercises', () => {
    for (const unit of units) {
      expect(unit.exercises.length).toBeGreaterThanOrEqual(3)
      for (const ex of unit.exercises) {
        if (ex.kind === 'choice') {
          expect(ex.answer).toBeGreaterThanOrEqual(0)
          expect(ex.answer).toBeLessThan(ex.options.length)
        } else {
          expect(ex.accepted.length).toBeGreaterThan(0)
        }
      }
    }
  })

  it('has stroke data for every kana and kanji', () => {
    const data = strokes as Record<string, string[]>
    for (const script of ['hiragana', 'katakana'] as const) {
      for (const kana of allKana(script)) for (const char of kana[script]) expect(data[char], char).toBeDefined()
    }
    for (const kanji of kanjiEntries) expect(data[kanji.char], kanji.char).toBeDefined()
  })

  it('covers every kana exactly once per script', () => {
    for (const script of ['hiragana', 'katakana'] as const) {
      const chars = kanaLessons(script).flatMap((l) => l.chars.map((c) => c[script]))
      expect(new Set(chars).size).toBe(chars.length)
    }
    expect(allKana('hiragana').length).toBe(104)
  })

  it('assigns every kanji to a lesson', () => {
    const inLessons = kanjiLessons.flatMap((l) => l.chars)
    expect(new Set(inLessons)).toEqual(new Set(kanjiEntries.map((k) => k.char)))
  })
})
