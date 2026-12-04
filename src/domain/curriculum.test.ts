import { describe, expect, it } from 'vitest'
import { canMemorizeJapanese, isUnlocked, nextNode, path } from './curriculum'

const done = (...ids: string[]) => new Set(ids)
const firstTen = Array.from({ length: 10 }, (_, i) => `hira-${i + 1}`)

describe('curriculum', () => {
  it('starts at the first hiragana lesson', () => {
    expect(nextNode(done())?.id).toBe('hira-1')
    expect(isUnlocked('hira-2', done())).toBe(false)
    expect(isUnlocked('hira-2', done('hira-1'))).toBe(true)
  })

  it('keeps katakana, grammar and kanji locked until basic hiragana is done', () => {
    const nine = done(...firstTen.slice(0, 9))
    for (const id of ['kata-1', 'copula', 'kanji-1']) expect(isUnlocked(id, nine)).toBe(false)
    const ten = done(...firstTen)
    expect(isUnlocked('kata-1', ten)).toBe(true)
    expect(isUnlocked('copula', ten)).toBe(true)
    expect(isUnlocked('kanji-1', ten)).toBe(false)
    expect(isUnlocked('kanji-1', done(...firstTen, 'copula'))).toBe(true)
  })

  it('gates Japanese memorization on basic hiragana', () => {
    expect(canMemorizeJapanese(done(...firstTen.slice(0, 9)))).toBe(false)
    expect(canMemorizeJapanese(done(...firstTen))).toBe(true)
  })

  it('recommends the next unlocked step in path order', () => {
    expect(nextNode(done(...firstTen))?.id).toBe('copula')
    expect(nextNode(done(...firstTen, 'copula'))?.id).toBe('hira-11')
  })

  it('has unique ids and covers every lesson', () => {
    const ids = path.map((n) => n.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toContain('literary')
    expect(ids.filter((i) => i.startsWith('kata-'))).toHaveLength(16)
  })

  it('can be completed by following nextNode', () => {
    const completed = new Set<string>()
    for (let guard = 0; guard < 100; guard++) {
      const node = nextNode(completed)
      if (!node) break
      completed.add(node.id)
    }
    expect(completed.size).toBe(path.length)
  })
})
