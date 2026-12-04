import { describe, expect, it } from 'vitest'
import { answerMode, characterSimilarity, chooseOptions, diffWords, memoryLevel, normalizeWord, pickBlanks, wordSimilarity } from './recall'

describe('memoryLevel', () => {
  it('starts at level 1 and rises with stability', () => {
    expect(memoryLevel(0, 0)).toBe(1)
    expect(memoryLevel(1, 1)).toBe(1)
    expect(memoryLevel(3, 2)).toBe(2)
    expect(memoryLevel(10, 3)).toBe(3)
    expect(memoryLevel(20, 4)).toBe(4)
    expect(memoryLevel(60, 6)).toBe(5)
  })
  it('uses multiple choice early and typing later', () => {
    expect(answerMode(2)).toBe('choose')
    expect(answerMode(3)).toBe('type')
  })
})

describe('pickBlanks', () => {
  const words = 'In the beginning God created the heavens and the earth.'.split(' ')
  it('is deterministic for a seed', () => {
    expect(pickBlanks(words, 2, 'a')).toEqual(pickBlanks(words, 2, 'a'))
  })
  it('blanks more as the level rises', () => {
    const counts = ([1, 2, 3, 4] as const).map((l) => pickBlanks(words, l, 'seed').length)
    expect(counts).toEqual([...counts].sort((a, b) => a - b))
    expect(counts[0]).toBeGreaterThanOrEqual(1)
  })
  it('blanks everything at level 5', () => {
    expect(pickBlanks(words, 5, 'x')).toHaveLength(words.length)
  })
  it('never blanks pure punctuation', () => {
    const picked = pickBlanks(['one', '—', 'two'], 5, 's')
    expect(picked).toEqual([0, 2])
  })
})

describe('chooseOptions', () => {
  it('includes the answer once and no duplicates of it', () => {
    const options = chooseOptions('cat', ['cat', 'dog', 'bird', 'fish', 'cow'], 's')
    expect(options).toHaveLength(4)
    expect(options.filter((o) => o === 'cat')).toHaveLength(1)
  })
})

describe('similarity', () => {
  it('ignores case and punctuation', () => {
    expect(normalizeWord('“World,”')).toBe('world')
    expect(wordSimilarity('in the beginning god created', 'In the beginning, God created')).toBe(1)
  })
  it('penalizes missing words', () => {
    expect(wordSimilarity('in the beginning', 'in the beginning god created')).toBeCloseTo(0.6)
  })
  it('compares Japanese by character ignoring spaces', () => {
    expect(characterSimilarity('かみ てんち', 'かみてんち')).toBe(1)
    expect(characterSimilarity('かみ', 'かみてんち')).toBeCloseTo(0.4)
  })
})

describe('diffWords', () => {
  it('marks missing and extra words', () => {
    const diff = diffWords('in the big beginning', 'in the beginning God')
    expect(diff).toEqual([
      { word: 'in', status: 'match' },
      { word: 'the', status: 'match' },
      { word: 'big', status: 'extra' },
      { word: 'beginning', status: 'match' },
      { word: 'God', status: 'missing' },
    ])
  })
})
