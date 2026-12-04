export type KanaScript = 'hiragana' | 'katakana'

export interface KanaEntry {
  hiragana: string
  katakana: string
  romaji: string
}

export interface KanaLesson {
  id: string
  title: string
  chars: KanaEntry[]
}

const toKatakana = (hiragana: string) =>
  [...hiragana].map((c) => String.fromCodePoint(c.codePointAt(0)! + 0x60)).join('')

const entries = (pairs: string): KanaEntry[] =>
  pairs.split(' ').map((pair) => {
    const [hiragana, romaji] = pair.split(':') as [string, string]
    return { hiragana, katakana: toKatakana(hiragana), romaji }
  })

const LESSON_DEFS: Array<[string, string]> = [
  ['Vowels', 'あ:a い:i う:u え:e お:o'],
  ['K row', 'か:ka き:ki く:ku け:ke こ:ko'],
  ['S row', 'さ:sa し:shi す:su せ:se そ:so'],
  ['T row', 'た:ta ち:chi つ:tsu て:te と:to'],
  ['N row', 'な:na に:ni ぬ:nu ね:ne の:no'],
  ['H row', 'は:ha ひ:hi ふ:fu へ:he ほ:ho'],
  ['M row', 'ま:ma み:mi む:mu め:me も:mo'],
  ['Y row', 'や:ya ゆ:yu よ:yo'],
  ['R row', 'ら:ra り:ri る:ru れ:re ろ:ro'],
  ['W row and N', 'わ:wa を:wo ん:n'],
  ['G and Z', 'が:ga ぎ:gi ぐ:gu げ:ge ご:go ざ:za じ:ji ず:zu ぜ:ze ぞ:zo'],
  ['D', 'だ:da ぢ:ji づ:zu で:de ど:do'],
  ['B and P', 'ば:ba び:bi ぶ:bu べ:be ぼ:bo ぱ:pa ぴ:pi ぷ:pu ぺ:pe ぽ:po'],
  ['Combinations 1', 'きゃ:kya きゅ:kyu きょ:kyo しゃ:sha しゅ:shu しょ:sho ちゃ:cha ちゅ:chu ちょ:cho にゃ:nya にゅ:nyu にょ:nyo'],
  ['Combinations 2', 'ひゃ:hya ひゅ:hyu ひょ:hyo みゃ:mya みゅ:myu みょ:myo りゃ:rya りゅ:ryu りょ:ryo'],
  ['Combinations 3', 'ぎゃ:gya ぎゅ:gyu ぎょ:gyo じゃ:ja じゅ:ju じょ:jo びゃ:bya びゅ:byu びょ:byo ぴゃ:pya ぴゅ:pyu ぴょ:pyo'],
]

export const BASIC_KANA_LESSON_COUNT = 10

export const kanaLessons = (script: KanaScript): KanaLesson[] =>
  LESSON_DEFS.map(([label, pairs], index) => {
    const chars = entries(pairs)
    const title = chars.length <= 5 ? `${label}: ${chars.map((c) => c[script]).join(' ')}` : label
    return { id: `${script === 'hiragana' ? 'hira' : 'kata'}-${index + 1}`, title, chars }
  })

export const allKana = (script: KanaScript): KanaEntry[] => kanaLessons(script).flatMap((l) => l.chars)

export const kanaChar = (entry: KanaEntry, script: KanaScript) => entry[script]

export const kanaByChar = new Map<string, KanaEntry>(
  (['hiragana', 'katakana'] as const).flatMap((script) =>
    allKana(script).map((entry) => [entry[script], entry] as const),
  ),
)
