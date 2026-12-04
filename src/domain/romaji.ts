import { allKana } from '../content/kana'

const SMALL_Y = new Set(['ゃ', 'ゅ', 'ょ'])

const katakanaToHiragana = (text: string) =>
  text.replace(/[ァ-ヶ]/g, (c) => String.fromCodePoint(c.codePointAt(0)! - 0x60))

const romajiByKana = new Map(allKana('hiragana').map((k) => [k.hiragana, k.romaji]))

export function kanaToRomaji(text: string): string {
  const kana = [...katakanaToHiragana(text)]
  let out = ''
  for (let i = 0; i < kana.length; i++) {
    const current = kana[i]!
    if (current === 'っ') {
      const next = romajiAt(kana, i + 1)
      out += next.startsWith('ch') ? 't' : (next[0] ?? '')
      continue
    }
    if (current === 'ー') {
      out += out.slice(-1)
      continue
    }
    const pair = SMALL_Y.has(kana[i + 1] ?? '') ? current + kana[i + 1] : null
    if (pair && romajiByKana.has(pair)) {
      out += romajiByKana.get(pair)
      i++
      continue
    }
    if (current === 'ん') {
      const next = romajiAt(kana, i + 1)
      out += /^[aiueoy]/.test(next) ? "n'" : 'n'
      continue
    }
    out += romajiByKana.get(current) ?? current
  }
  return out
}

function romajiAt(kana: string[], index: number): string {
  const current = kana[index]
  if (!current) return ''
  const pair = SMALL_Y.has(kana[index + 1] ?? '') ? current + kana[index + 1] : current
  return romajiByKana.get(pair) ?? romajiByKana.get(current) ?? current
}

const INPUT_VARIANTS: Record<string, string> = {
  si: 'し', ti: 'ち', tu: 'つ', hu: 'ふ', zi: 'じ', di: 'ぢ', du: 'づ',
  sya: 'しゃ', syu: 'しゅ', syo: 'しょ', tya: 'ちゃ', tyu: 'ちゅ', tyo: 'ちょ',
  zya: 'じゃ', zyu: 'じゅ', zyo: 'じょ', jya: 'じゃ', jyu: 'じゅ', jyo: 'じょ',
  cha: 'ちゃ', chu: 'ちゅ', cho: 'ちょ', wi: 'うぃ', xtu: 'っ', ltu: 'っ',
  la: 'ぁ', xa: 'ぁ', xya: 'ゃ', xyu: 'ゅ', xyo: 'ょ',
}

const inputTable = new Map<string, string>(Object.entries(INPUT_VARIANTS))
for (const { romaji, hiragana } of allKana('hiragana')) if (!inputTable.has(romaji)) inputTable.set(romaji, hiragana)
const longestKey = Math.max(...[...inputTable.keys()].map((k) => k.length))

export function romajiToHiragana(input: string): string {
  const text = katakanaToHiragana(input.toLowerCase().replace(/ー/g, '-'))
  let out = ''
  let i = 0
  while (i < text.length) {
    const rest = text.slice(i)
    if (rest.startsWith('nn')) {
      out += 'ん'
      i += /^nn[aiueoy]/.test(rest) ? 1 : 2
      continue
    }
    const doubled = /^[bcdfghjklmpqrstvwxyz]{2}/.test(rest) && rest[0] === rest[1] && rest[0] !== 'n'
    if (doubled || rest.startsWith('tch')) {
      out += 'っ'
      i++
      continue
    }
    let matched = false
    for (let len = Math.min(longestKey, rest.length); len > 0; len--) {
      const kana = inputTable.get(rest.slice(0, len))
      if (kana) {
        out += kana
        i += len
        matched = true
        break
      }
    }
    if (matched) continue
    if (rest[0] === 'n' && (rest.length === 1 || !/^n[aiueoy]/.test(rest))) {
      out += 'ん'
      i += rest[1] === "'" ? 2 : 1
      continue
    }
    if (rest[0] === '-') out += 'ー'
    else if (!/[\s'.]/.test(rest[0]!)) out += rest[0]
    i++
  }
  return out
}

const stripSeparators = (s: string) => s.replace(/[\s　、。,.・'「」『』]/g, '')

export const normalizeKanaAnswer = (input: string) => stripSeparators(romajiToHiragana(input.trim()))

export const sameReading = (typed: string, ...accepted: string[]) => {
  const answer = normalizeKanaAnswer(typed)
  return answer.length > 0 && accepted.some((a) => normalizeKanaAnswer(katakanaToHiragana(a)) === answer)
}

const VOWEL_KANA: Record<string, string> = { a: 'あ', i: 'い', u: 'う', e: 'え', o: 'お' }

export function expandLongVowels(word: string): string {
  let out = ''
  for (const char of word) {
    const vowel = VOWEL_KANA[kanaToRomaji(out).slice(-1)]
    if (char !== 'ー' || !vowel) out += char
    else out += /[\u30a1-\u30f6]$/.test(out) ? String.fromCodePoint(vowel.codePointAt(0)! + 0x60) : vowel
  }
  return out
}
