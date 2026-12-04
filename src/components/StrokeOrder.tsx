import { useState } from 'react'
import strokeData from '../content/strokes.json' with { type: 'json' }

const strokes = strokeData as Record<string, string[]>

interface Props {
  text: string
  size?: number
}

function Glyph({ char, size, replayKey }: { char: string; size: number; replayKey: number }) {
  const paths = strokes[char]
  if (!paths) return null
  return (
    <svg
      key={replayKey}
      viewBox="0 0 109 109"
      width={size}
      height={size}
      role="img"
      aria-label={`Stroke order of ${char}: ${paths.length} strokes`}
      className="stroke-order__glyph"
    >
      <g fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
        {paths.map((d, i) => (
          <path key={i} d={d} pathLength={1} className="stroke-order__stroke" style={{ animationDelay: `${i * 0.6}s` }} />
        ))}
      </g>
    </svg>
  )
}

export function StrokeOrder({ text, size = 120 }: Props) {
  const [replayKey, setReplayKey] = useState(0)
  const chars = [...text].filter((c) => strokes[c])
  if (chars.length === 0) return null
  return (
    <div className="stroke-order">
      <div className="stroke-order__glyphs">
        {chars.map((char, i) => (
          <Glyph key={`${char}${i}`} char={char} size={size} replayKey={replayKey} />
        ))}
      </div>
      <button type="button" className="btn btn--quiet" onClick={() => setReplayKey((k) => k + 1)}>
        Replay stroke order
      </button>
    </div>
  )
}

export function StaticGlyph({ text, size = 120 }: Props) {
  const chars = [...text].filter((c) => strokes[c])
  return (
    <div className="stroke-order__glyphs" aria-hidden="true">
      {chars.map((char, i) => (
        <svg key={`${char}${i}`} viewBox="0 0 109 109" width={size} height={size} className="stroke-order__glyph">
          <g fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
            {strokes[char]!.map((d, j) => (
              <path key={j} d={d} />
            ))}
          </g>
        </svg>
      ))}
    </div>
  )
}
