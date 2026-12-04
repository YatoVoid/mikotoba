export interface VocabEntry {
  id: string
  ja: string
  reading: string
  en: string
}

export interface Example {
  ja: string
  en: string
}

export interface ChoiceExercise {
  kind: 'choice'
  prompt: string
  hint?: string
  options: string[]
  answer: number
  why: string
}

export interface TypedExercise {
  kind: 'typed'
  prompt: string
  hint?: string
  accepted: string[]
  why: string
}

export type GrammarExercise = ChoiceExercise | TypedExercise

export interface Unit {
  id: string
  title: string
  summary: string
  explanation: Array<{ heading: string; body: string }>
  vocab: VocabEntry[]
  examples: Example[]
  exercises: GrammarExercise[]
}

export interface KanjiEntry {
  char: string
  meaning: string
  on: string[]
  kun: string[]
  examples: Array<{ ja: string; reading: string; en: string }>
  seenIn: string
  note?: string
}

export interface KanjiLesson {
  id: string
  title: string
  chars: string[]
}

export interface DrillWord {
  kana: string
  en: string
}
