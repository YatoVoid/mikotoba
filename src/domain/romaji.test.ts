import { describe, expect, it } from 'vitest'
import { expandLongVowels, kanaToRomaji, normalizeKanaAnswer, romajiToHiragana, sameReading } from './romaji'

describe('kanaToRomaji', () => {
  it.each([
    ['あい', 'ai'],
    ['しゃしん', 'shashin'],
    ['がっこう', 'gakkou'],
    ['まっちゃ', 'matcha'],
    ['ほん', 'hon'],
    ['こんいん', "kon'in"],
    ['コーヒー', 'koohii'],
    ['きょう', 'kyou'],
  ])('%s -> %s', (kana, romaji) => expect(kanaToRomaji(kana)).toBe(romaji))
})

describe('romajiToHiragana', () => {
  it.each([
    ['ai', 'あい'],
    ['shashin', 'しゃしん'],
    ['sya', 'しゃ'],
    ['gakkou', 'がっこう'],
    ['matcha', 'まっちゃ'],
    ['hon', 'ほん'],
    ['konnichiha', 'こんにちは'],
    ['kon\'in', 'こんいん'],
    ['tamaeri', 'たまえり'],
    ['tu', 'つ'],
    ['ji', 'じ'],
    ['zu', 'ず'],
    ['di', 'ぢ'],
    ['hajimeni', 'はじめに'],
    ['カ', 'か'],
  ])('%s -> %s', (romaji, kana) => expect(romajiToHiragana(romaji)).toBe(kana))
})

describe('sameReading', () => {
  it('accepts romaji, hiragana and katakana against either accepted form', () => {
    expect(sameReading('tamaeri', 'たまへり', 'たまえり')).toBe(true)
    expect(sameReading('たまへり', 'たまへり', 'たまえり')).toBe(true)
    expect(sameReading('タマヘリ', 'たまへり')).toBe(true)
  })
  it('rejects empty and wrong answers', () => {
    expect(sameReading('', 'あ')).toBe(false)
    expect(sameReading('i', 'あ')).toBe(false)
  })
  it('ignores spaces and punctuation', () => {
    expect(normalizeKanaAnswer('ko n ni chi wa.')).toBe('こんにちわ')
  })
})

describe('expandLongVowels', () => {
  it('replaces the long-vowel mark with the vowel being extended', () => {
    expect(expandLongVowels('コーヒー')).toBe('コオヒイ')
    expect(expandLongVowels('ケーキ')).toBe('ケエキ')
    expect(expandLongVowels('ビール')).toBe('ビイル')
    expect(expandLongVowels('パン')).toBe('パン')
  })
  it('lets learners type either form', () => {
    expect(sameReading('koohii', 'コーヒー', expandLongVowels('コーヒー'))).toBe(true)
    expect(sameReading('ko-hi-', 'コーヒー', expandLongVowels('コーヒー'))).toBe(true)
  })
})
