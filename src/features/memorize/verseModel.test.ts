import { beforeAll, describe, expect, it } from 'vitest'
import { loadScripture } from '../../test-helpers'
import { arrangeUnits, isTileCorrect, isTypedUnitCorrect, recallScore, shuffledTiles, verseModel } from './verseModel'

beforeAll(() => loadScripture(['GEN', 'PSA'], { analysis: true }))

const choice = { englishTranslation: 'web', japaneseTranslation: 'bungo' }

describe('verseModel', () => {
  it('splits English into words and rebuilds the verse', () => {
    const model = verseModel('GEN.1.1', 'en', choice)!
    expect(model.units.map((u) => u.label).join(' ')).toBe(model.fullText)
    expect(model.units[0]!.label).toBe('In')
  })

  it('builds Japanese units from annotated chunks with pronunciation', () => {
    const model = verseModel('GEN.1.1', 'ja', choice)!
    expect(model.units).toHaveLength(4)
    expect(model.fullText).toBe('元始に神天地を創造たまへり')
    expect(model.speakText).toBe('はじめにかみてんちをつくりたまえり')
  })

  it('returns null for verses with no data', () => {
    expect(verseModel('GEN.99.99', 'en', choice)).toBeNull()
    expect(verseModel('GEN.99.99', 'ja', choice)).toBeNull()
  })

  it('falls back to a known translation for unknown ids', () => {
    expect(verseModel('GEN.1.1', 'en', { ...choice, englishTranslation: 'bungo' })!.translationId).toBe('web')
    expect(verseModel('GEN.1.1', 'en', { ...choice, englishTranslation: 'kjv' })!.translationId).toBe('kjv')
  })
})

describe('typed unit checks', () => {
  it('ignores case and punctuation for English words', () => {
    const unit = verseModel('GEN.1.1', 'en', choice)!.units[2]!
    expect(unit.label).toBe('beginning,')
    expect(isTypedUnitCorrect(unit, 'Beginning', 'en')).toBe(true)
    expect(isTypedUnitCorrect(unit, 'begining', 'en')).toBe(false)
    expect(isTypedUnitCorrect(unit, '', 'en')).toBe(false)
  })

  it('accepts modern pronunciation, historical spelling or kanji for Japanese', () => {
    const unit = verseModel('GEN.1.1', 'ja', choice)!.units[3]!
    expect(isTypedUnitCorrect(unit, 'tsukuritamaeri', 'ja')).toBe(true)
    expect(isTypedUnitCorrect(unit, 'tukuritamaheri', 'ja')).toBe(true)
    expect(isTypedUnitCorrect(unit, 'つくりたまえり', 'ja')).toBe(true)
    expect(isTypedUnitCorrect(unit, '創造たまへり', 'ja')).toBe(true)
    expect(isTypedUnitCorrect(unit, 'tsukuritamau', 'ja')).toBe(false)
  })

  it('matches tiles by plain text', () => {
    const [a, b] = verseModel('GEN.1.1', 'ja', choice)!.units
    expect(isTileCorrect(a!, a!, 'ja')).toBe(true)
    expect(isTileCorrect(a!, b!, 'ja')).toBe(false)
  })
})

describe('recallScore', () => {
  it('scores English by word overlap', () => {
    const model = verseModel('GEN.1.1', 'en', choice)!
    expect(recallScore(model, 'in the beginning god created the heavens and the earth')).toBe(1)
    expect(recallScore(model, 'in the beginning god created')).toBeLessThan(0.75)
  })

  it('scores Japanese typed as romaji against the pronunciation', () => {
    const model = verseModel('GEN.1.1', 'ja', choice)!
    expect(recallScore(model, 'hajimeni kami tenchi wo tsukuritamaeri')).toBe(1)
    expect(recallScore(model, 'hajimeni kami')).toBeLessThan(0.5)
  })
})

describe('arrangeUnits', () => {
  it('keeps Japanese chunks and groups long English verses into phrases', () => {
    expect(arrangeUnits(verseModel('GEN.1.1', 'ja', choice)!)).toHaveLength(4)
    const long = verseModel('PSA.23.4', 'en', choice)!
    const groups = arrangeUnits(long)
    expect(groups.length).toBeLessThanOrEqual(10)
    expect(groups.map((g) => g.label).join(' ')).toBe(long.fullText)
  })

  it('never returns tiles in the correct order', () => {
    const units = arrangeUnits(verseModel('GEN.1.5', 'ja', choice)!)
    for (const seed of ['a', 'b', 'c', 'd', 'e']) {
      expect(shuffledTiles(units, seed).map((u) => u.label)).not.toEqual(units.map((u) => u.label))
    }
  })
})
