import { sample, shuffle } from './random'

export type MemoryLevel = 1 | 2 | 3 | 4 | 5

const BLANK_FRACTION: Record<MemoryLevel, number> = { 1: 0.2, 2: 0.35, 3: 0.55, 4: 0.8, 5: 1 }
const LEVEL_STABILITY_DAYS = [2, 6, 14, 30]

export function memoryLevel(stability: number, reps: number): MemoryLevel {
  if (reps === 0) return 1
  const crossed = LEVEL_STABILITY_DAYS.filter((days) => stability >= days).length
  return (crossed + 1) as MemoryLevel
}

export const answerMode = (level: MemoryLevel): 'choose' | 'type' => (level <= 2 ? 'choose' : 'type')

export const splitWords = (text: string) => text.split(/\s+/).filter(Boolean)

export const normalizeWord = (word: string) =>
  word
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\p{L}\p{N}]/gu, '')

const hasContent = (unit: string) => normalizeWord(unit).length > 0

export function pickBlanks(units: readonly string[], level: MemoryLevel, seed: string): number[] {
  const candidates = units.map((unit, index) => ({ unit, index })).filter(({ unit }) => hasContent(unit))
  if (level === 5) return candidates.map((c) => c.index)
  const count = Math.max(1, Math.round(candidates.length * BLANK_FRACTION[level]))
  return sample(candidates, count, seed)
    .map((c) => c.index)
    .sort((a, b) => a - b)
}

export function chooseOptions(correct: string, pool: readonly string[], seed: string, count = 4): string[] {
  const distractors = sample(
    [...new Set(pool.filter((p) => normalizeWord(p) !== normalizeWord(correct)))],
    count - 1,
    `${seed}:distractors`,
  )
  return shuffle([correct, ...distractors], `${seed}:order`)
}

export function sequenceSimilarity(typed: readonly string[], expected: readonly string[]): number {
  if (expected.length === 0) return typed.length === 0 ? 1 : 0
  const rows = typed.length + 1
  const cols = expected.length + 1
  const table = Array.from({ length: rows }, () => new Array<number>(cols).fill(0))
  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      table[i]![j] =
        typed[i - 1] === expected[j - 1]
          ? table[i - 1]![j - 1]! + 1
          : Math.max(table[i - 1]![j]!, table[i]![j - 1]!)
    }
  }
  const matched = table[rows - 1]![cols - 1]!
  return matched / Math.max(typed.length, expected.length)
}

export const wordSimilarity = (typed: string, expected: string) =>
  sequenceSimilarity(splitWords(typed).map(normalizeWord).filter(Boolean), splitWords(expected).map(normalizeWord).filter(Boolean))

export const characterSimilarity = (typed: string, expected: string) =>
  sequenceSimilarity([...typed.replace(/[\s　、。,.]/g, '')], [...expected.replace(/[\s　、。,.]/g, '')])

export interface WordDiff {
  word: string
  status: 'match' | 'missing' | 'extra'
}

export function diffWords(typed: string, expected: string): WordDiff[] {
  const typedWords = splitWords(typed)
  const expectedWords = splitWords(expected)
  const t = typedWords.map(normalizeWord)
  const e = expectedWords.map(normalizeWord)
  const table = Array.from({ length: t.length + 1 }, () => new Array<number>(e.length + 1).fill(0))
  for (let i = t.length - 1; i >= 0; i--) {
    for (let j = e.length - 1; j >= 0; j--) {
      table[i]![j] = t[i] === e[j] ? table[i + 1]![j + 1]! + 1 : Math.max(table[i + 1]![j]!, table[i]![j + 1]!)
    }
  }
  const out: WordDiff[] = []
  let i = 0
  let j = 0
  while (i < t.length || j < e.length) {
    if (i < t.length && j < e.length && t[i] === e[j]) {
      out.push({ word: expectedWords[j]!, status: 'match' })
      i++
      j++
    } else if (j < e.length && (i === t.length || table[i]![j + 1]! >= table[i + 1]![j]!)) {
      out.push({ word: expectedWords[j]!, status: 'missing' })
      j++
    } else {
      out.push({ word: typedWords[i]!, status: 'extra' })
      i++
    }
  }
  return out
}
