import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const root = new URL('..', import.meta.url).pathname
const cache = join(root, '.cache/kanjivg')
const manifest = JSON.parse(readFileSync(join(root, 'scripts/passages.json'), 'utf8'))
mkdirSync(cache, { recursive: true })

const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => String.fromCodePoint(from + i))
const chars = [...range(0x3041, 0x3093), ...range(0x30a1, 0x30f6), ...manifest.kanji]

async function svgFor(char) {
  const name = `${char.codePointAt(0).toString(16).padStart(5, '0')}.svg`
  const file = join(cache, name)
  if (!existsSync(file)) {
    const res = await fetch(`https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji/${name}`)
    if (!res.ok) throw new Error(`${char} (${name}): ${res.status}`)
    writeFileSync(file, await res.text())
  }
  return readFileSync(file, 'utf8')
}

const strokes = {}
for (const char of chars) {
  const svg = await svgFor(char)
  const paths = [...svg.matchAll(/<path id="kvg:[0-9a-f]+-s(\d+)"[^>]*\sd="([^"]+)"/g)]
    .sort((a, b) => Number(a[1]) - Number(b[1]))
    .map((m) => m[2])
  if (paths.length === 0) throw new Error(`no strokes parsed for ${char}`)
  strokes[char] = paths
}

writeFileSync(join(root, 'src/content/strokes.json'), JSON.stringify(strokes) + '\n')
console.log(`wrote ${Object.keys(strokes).length} characters`)
