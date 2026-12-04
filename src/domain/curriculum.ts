import { BASIC_KANA_LESSON_COUNT, kanaLessons } from '../content/kana'
import { units } from '../content/foundations'
import { kanjiLessons } from '../content/kanji'

export type LessonKind = 'hiragana' | 'katakana' | 'unit' | 'kanji'

export interface PathNode {
  id: string
  kind: LessonKind
  title: string
}

const hira = kanaLessons('hiragana').map((l): PathNode => ({ id: l.id, kind: 'hiragana', title: l.title }))
const kata = kanaLessons('katakana').map((l): PathNode => ({ id: l.id, kind: 'katakana', title: l.title }))
const unit = (index: number): PathNode => ({ id: units[index]!.id, kind: 'unit', title: units[index]!.title })
const kanji = kanjiLessons.map((l): PathNode => ({ id: l.id, kind: 'kanji', title: l.title }))

export const path: PathNode[] = [
  ...hira.slice(0, 10),
  unit(0),
  ...hira.slice(10, 13),
  unit(1),
  ...hira.slice(13),
  ...kata.slice(0, 5),
  unit(2),
  ...kata.slice(5, 10),
  unit(3),
  kanji[0]!,
  ...kata.slice(10),
  unit(4),
  kanji[1]!,
  unit(5),
  kanji[2]!,
  unit(6),
]

export const nodeById = new Map(path.map((n) => [n.id, n]))

const lastBasicHiragana = `hira-${BASIC_KANA_LESSON_COUNT}`

function strandPredecessor(node: PathNode): string | null {
  const strand = path.filter((n) => n.kind === node.kind)
  const index = strand.findIndex((n) => n.id === node.id)
  return index > 0 ? strand[index - 1]!.id : null
}

export function isUnlocked(id: string, completed: ReadonlySet<string>): boolean {
  const node = nodeById.get(id)
  if (!node) return false
  const predecessor = strandPredecessor(node)
  if (predecessor && !completed.has(predecessor)) return false
  switch (node.kind) {
    case 'hiragana':
      return true
    case 'katakana':
    case 'unit':
      return completed.has(lastBasicHiragana)
    case 'kanji':
      return completed.has(lastBasicHiragana) && completed.has(units[0]!.id)
  }
}

export const nextNode = (completed: ReadonlySet<string>): PathNode | undefined =>
  path.find((n) => !completed.has(n.id) && isUnlocked(n.id, completed))

export const canMemorizeJapanese = (completed: ReadonlySet<string>) => completed.has(lastBasicHiragana)

export const completedCount = (completed: ReadonlySet<string>) => path.filter((n) => completed.has(n.id)).length
