import { DEFAULT_JAPANESE } from './index'
import { bungoNotes } from './notes'
import { analysisBreaks, verseText } from './store'

export interface JapaneseChunk {
  ja: string
  say: string
  en?: string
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
  for (const [end, say] of breaks) {
    const ja = text.slice(start, end).trim()
    if (ja) chunks.push({ ja, say, origin: 'machine' })
    start = end
  }
  return chunks
}
