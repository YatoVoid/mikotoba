import { describe, expect, it } from 'vitest'
import { cardsForLesson, cardsForPassage } from './cards'
import { path } from './curriculum'
import { isCorrectChoice, isCorrectTyped, questionForCard, type ChoiceQuestion, type TypedQuestion } from './prompts'
import { passages } from '../content/bible'

const ctx = { introduced: () => [] as string[] }

describe('questionForCard', () => {
  it('builds a question for every card in the curriculum', () => {
    for (const node of path) {
      for (const card of cardsForLesson(node.id)) {
        expect(questionForCard(card, ctx, 's'), card.id).not.toBeNull()
      }
    }
    for (const passage of passages) {
      for (const language of ['en', 'ja'] as const) {
        for (const card of cardsForPassage(passage, language)) expect(questionForCard(card, ctx, 's')?.kind).toBe('verse')
      }
    }
  })

  it('always includes the answer among exactly the offered options', () => {
    for (const node of path) {
      for (const card of cardsForLesson(node.id)) {
        const q = questionForCard(card, ctx, 'seed')
        if (q?.kind === 'choice') {
          expect(q.options, card.id).toContain(q.answer)
          expect(new Set(q.options).size, card.id).toBe(q.options.length)
        }
      }
    }
  })

  it('scores a kana choice and a typed romaji answer', () => {
    const [read, type] = cardsForLesson('hira-2')
    const choice = questionForCard(read!, ctx, 's') as ChoiceQuestion
    expect(isCorrectChoice(choice, 'ka')).toBe(true)
    expect(isCorrectChoice(choice, 'ki')).toBe(false)
    const typed = questionForCard(type!, ctx, 's') as TypedQuestion
    expect(isCorrectTyped(typed, 'ka')).toBe(true)
    expect(isCorrectTyped(typed, 'か')).toBe(true)
    expect(isCorrectTyped(typed, 'ki')).toBe(false)
  })

  it('accepts katakana input for katakana cards', () => {
    const typed = questionForCard(cardsForLesson('kata-2')[1]!, ctx, 's') as TypedQuestion
    expect(isCorrectTyped(typed, 'ka')).toBe(true)
    expect(isCorrectTyped(typed, 'カ')).toBe(true)
  })

  it('accepts either spelling of the particle in typed grammar answers', () => {
    const card = cardsForLesson('copula').find((c) => c.id.endsWith('copula-3:exercise'))!
    const typed = questionForCard(card, ctx, 's') as TypedQuestion
    expect(isCorrectTyped(typed, 'watashiwa gakusei desu')).toBe(true)
    expect(isCorrectTyped(typed, 'watashiha gakusei desu')).toBe(true)
    expect(isCorrectTyped(typed, 'watashi wa sensei desu')).toBe(false)
  })

  it('is deterministic for a seed', () => {
    const card = cardsForLesson('hira-3')[0]!
    expect(questionForCard(card, ctx, 'x')).toEqual(questionForCard(card, ctx, 'x'))
  })
})
