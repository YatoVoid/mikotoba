import { parseRuby } from '../domain/ruby'

interface Props {
  source: string
  furigana: boolean
  className?: string
}

export function RubyText({ source, furigana, className }: Props) {
  return (
    <span className={className} lang="ja">
      {parseRuby(source).map((segment, i) =>
        segment.reading && furigana ? (
          <ruby key={i}>
            {segment.text}
            <rp>(</rp>
            <rt>{segment.reading}</rt>
            <rp>)</rp>
          </ruby>
        ) : (
          <span key={i}>{segment.text}</span>
        ),
      )}
    </span>
  )
}
