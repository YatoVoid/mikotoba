import { describe, expect, it } from 'vitest'
import { cardsForLesson, cardsForPassage } from './cards'
import { passages } from '../content/bible'
import { path } from './curriculum'

describe('cardsForLesson', () => {
  it('creates three cards per kana, two facets', () => {
    const cards = cardsForLesson('hira-1')
    expect(cards).toHaveLength(15)
    expect(cards.filter((c) => c.facet === 'recognition')).toHaveLength(5)
    expect(cards[0]!.id).toBe('hiragana:あ:read')
  })
  it('creates vocabulary and grammar cards for a unit', () => {
    const cards = cardsForLesson('copula')
    expect(cards.filter((c) => c.track === 'vocabulary')).toHaveLength(14)
    expect(cards.filter((c) => c.track === 'grammar')).toHaveLength(4)
    expect(cards.find((c) => c.id === 'grammar:copula-3:exercise')!.facet).toBe('recall')
  })
  it('creates three cards per kanji', () => {
    expect(cardsForLesson('kanji-1')).toHaveLength(12)
  })
  it('never produces duplicate ids across the whole path', () => {
    const ids = path.flatMap((n) => cardsForLesson(n.id)).map((c) => c.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('produces no cards for unknown ids', () => {
    expect(cardsForLesson('nope')).toEqual([])
  })
})

describe('cardsForPassage', () => {
  it('creates one recall card per verse in the chosen language', () => {
    const gen = passages.find((p) => p.id === 'gen-1-1-5')!
    expect(cardsForPassage(gen, 'en').map((c) => c.id)).toContain('verse-en:GEN.1.3:recite')
    expect(cardsForPassage(gen, 'ja')).toHaveLength(5)
    expect(cardsForPassage(gen, 'ja').every((c) => c.track === 'verse-ja')).toBe(true)
  })
})
