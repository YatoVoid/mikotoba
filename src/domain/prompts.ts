import { kanaByChar, allKana, type KanaScript } from '../content/kana'
import { allVocab } from '../content/foundations'
import { kanjiByChar, kanjiEntries } from '../content/kanji'
import { unitById } from '../content/foundations'
import { plainText } from './ruby'
import { chooseOptions } from './recall'
import { shuffle } from './random'
import { cardKind } from './cards'
import { sameReading } from './romaji'
import type { Track } from './types'

export interface CardRef {
  id: string
  track: Track
  subject: string
}

interface Base {
  cardId: string
}

export interface ChoiceQuestion extends Base {
  kind: 'choice'
  prompt: string
  promptStyle: 'glyph' | 'japanese' | 'text'
  hint?: string
  options: string[]
  optionStyle: 'japanese' | 'text'
  answer: string
  why?: string
  speak?: string
  listen?: string
}

export interface TypedQuestion extends Base {
  kind: 'typed'
  prompt: string
  promptStyle: 'glyph' | 'japanese' | 'text'
  hint?: string
  accepted: string[]
  reveal: string
  why?: string
  speak?: string
}

export interface DrawQuestion extends Base {
  kind: 'draw'
  glyph: string
  prompt: string
}

export interface VerseQuestion extends Base {
  kind: 'verse'
  verseKey: string
  language: 'en' | 'ja'
}

export type Question = ChoiceQuestion | TypedQuestion | DrawQuestion | VerseQuestion

export interface QuestionContext {
  introduced: (track: Track) => string[]
}

const MIN_POOL = 4

export const isCorrectChoice = (q: ChoiceQuestion, picked: string) => picked === q.answer
export const isCorrectTyped = (q: TypedQuestion, input: string) => sameReading(input, ...q.accepted)

function kanaScriptOf(track: Track): KanaScript {
  return track === 'katakana' ? 'katakana' : 'hiragana'
}

function kanaQuestion(card: CardRef, kind: string, ctx: QuestionContext, seed: string): Question | null {
  const entry = kanaByChar.get(card.subject)
  if (!entry) return null
  const script = kanaScriptOf(card.track)
  if (kind === 'read') {
    const known = ctx.introduced(card.track).map((s) => kanaByChar.get(s)?.romaji ?? '')
    const pool = known.length >= MIN_POOL ? known : allKana(script).map((k) => k.romaji)
    return {
      kind: 'choice', cardId: card.id, prompt: card.subject, promptStyle: 'glyph',
      options: chooseOptions(entry.romaji, pool, seed), optionStyle: 'text', answer: entry.romaji, speak: entry.hiragana,
    }
  }
  if (kind === 'type') {
    return {
      kind: 'typed', cardId: card.id, prompt: card.subject, promptStyle: 'glyph', hint: 'Type the sound in romaji',
      accepted: [entry.hiragana], reveal: entry.romaji, speak: entry.hiragana,
    }
  }
  return { kind: 'draw', cardId: card.id, glyph: card.subject, prompt: entry.romaji }
}

function vocabQuestion(card: CardRef, kind: string, seed: string): Question | null {
  const word = allVocab.find((v) => v.id === card.subject)
  if (!word) return null
  if (kind === 'meaning') {
    return {
      kind: 'choice', cardId: card.id, prompt: word.ja, promptStyle: 'japanese',
      options: chooseOptions(word.en, allVocab.map((v) => v.en), seed), optionStyle: 'text', answer: word.en, speak: word.reading,
    }
  }
  return {
    kind: 'typed', cardId: card.id, prompt: plainText(word.ja), promptStyle: 'japanese',
    hint: `${word.en}. Type the reading in romaji or kana`, accepted: [word.reading], reveal: word.reading, speak: word.reading,
  }
}

function kanjiQuestion(card: CardRef, kind: string, seed: string): Question | null {
  const kanji = kanjiByChar.get(card.subject)
  if (!kanji) return null
  if (kind === 'meaning') {
    return {
      kind: 'choice', cardId: card.id, prompt: kanji.char, promptStyle: 'glyph',
      options: chooseOptions(kanji.meaning, kanjiEntries.map((k) => k.meaning), seed), optionStyle: 'text', answer: kanji.meaning,
    }
  }
  if (kind === 'reading') {
    const example = shuffle(kanji.examples, seed)[0]!
    return {
      kind: 'typed', cardId: card.id, prompt: example.ja, promptStyle: 'japanese',
      hint: `${example.en}. Type the reading in romaji or kana`, accepted: [example.reading], reveal: example.reading, speak: example.reading,
    }
  }
  return { kind: 'draw', cardId: card.id, glyph: kanji.char, prompt: kanji.meaning }
}

function grammarQuestion(card: CardRef, seed: string): Question | null {
  const split = card.subject.lastIndexOf('-')
  const unit = unitById.get(card.subject.slice(0, split))
  const exercise = unit?.exercises[Number(card.subject.slice(split + 1))]
  if (!exercise) return null
  if (exercise.kind === 'typed') {
    return { kind: 'typed', cardId: card.id, prompt: exercise.prompt, promptStyle: 'text', accepted: exercise.accepted, reveal: exercise.accepted[0]!, why: exercise.why }
  }
  const answer = exercise.options[exercise.answer]!
  return {
    kind: 'choice', cardId: card.id, prompt: exercise.prompt, promptStyle: 'japanese', hint: exercise.hint,
    options: shuffle(exercise.options, seed), optionStyle: exercise.options.every((o) => /[　-鿿]/.test(o)) ? 'japanese' : 'text',
    answer, why: exercise.why,
  }
}

export function questionForCard(card: CardRef, ctx: QuestionContext, seed: string): Question | null {
  const kind = cardKind(card.id)
  switch (card.track) {
    case 'hiragana':
    case 'katakana':
      return kanaQuestion(card, kind, ctx, seed)
    case 'vocabulary':
      return vocabQuestion(card, kind, seed)
    case 'kanji':
      return kanjiQuestion(card, kind, seed)
    case 'grammar':
      return grammarQuestion(card, seed)
    case 'verse-en':
    case 'verse-ja':
      return { kind: 'verse', cardId: card.id, verseKey: card.subject, language: card.track === 'verse-en' ? 'en' : 'ja' }
  }
}
