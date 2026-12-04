export interface RubySegment {
  text: string
  reading?: string
}

const RUBY = /\{([^|}]+)\|([^}]+)\}/g

export function parseRuby(source: string): RubySegment[] {
  const segments: RubySegment[] = []
  let last = 0
  for (const match of source.matchAll(RUBY)) {
    if (match.index > last) segments.push({ text: source.slice(last, match.index) })
    segments.push({ text: match[1]!, reading: match[2]! })
    last = match.index + match[0].length
  }
  if (last < source.length) segments.push({ text: source.slice(last) })
  return segments
}

export const plainText = (source: string) => source.replace(RUBY, '$1')

export const writtenReading = (source: string) => source.replace(RUBY, '$2')
