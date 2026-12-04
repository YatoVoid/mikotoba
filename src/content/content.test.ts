import { describe, expect, it } from 'vitest'
import { allVocab, units } from './foundations'
import { kanjiEntries, kanjiLessons } from './kanji'
import { allKana, kanaLessons } from './kana'
import strokes from './strokes.json' with { type: 'json' }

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
