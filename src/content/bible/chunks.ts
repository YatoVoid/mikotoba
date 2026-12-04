import { DEFAULT_JAPANESE } from './index'
import { bungoNotes } from './notes'
import { analysisBreaks, glossFor, verseText } from './store'

export interface ChunkWord {
  word: string
  meaning: string
}

export interface JapaneseChunk {
  ja: string
  say: string
  en?: string
  words?: ChunkWord[]
  origin: 'curated' | 'machine'
}

export function japaneseChunks(key: string): JapaneseChunk[] | undefined {
  const curated = bungoNotes[key]
  if (curated) return curated.chunks.map((c) => ({ ...c, origin: 'curated' as const }))
  const text = verseText(DEFAULT_JAPANESE, key)
  const breaks = analysisBreaks(key)
  if (!text || !breaks) return undefined
  const chunks: JapaneseChunk[] = []
  let start = 0
  for (const [end, say, glossKeys] of breaks) {
    const ja = text.slice(start, end).trim()
    const words = (glossKeys ?? []).flatMap((k) => {
      const entry = glossFor(k)
      return entry ? [{ word: entry[0], meaning: entry[1] }] : []
    })
    if (ja) chunks.push({ ja, say, origin: 'machine', ...(words.length > 0 ? { words } : {}) })
    start = end
  }
  return chunks
}
