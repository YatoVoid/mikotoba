import { useRef, useState, type ReactNode } from 'react'
import type { DrillResult } from '../../components/drill/DrillRunner'

export interface Step {
  id: string
  label: string
  render: (api: { next: () => void; collect: (results: DrillResult[]) => void }) => ReactNode
}

interface Props {
  steps: Step[]
  onComplete: (results: DrillResult[]) => void
}

export function StepFlow({ steps, onComplete }: Props) {
  const [index, setIndex] = useState(0)
  const collected = useRef(new Map<string, DrillResult>())
  const step = steps[index]

  const collect = (results: DrillResult[]) => {
    for (const result of results) collected.current.set(result.cardId, result)
  }
  const next = () => {
    if (index + 1 >= steps.length) onComplete([...collected.current.values()])
    else setIndex(index + 1)
  }

  if (!step) return null
  return (
    <div className="stack">
      <ol className="steps" aria-label="Lesson steps">
        {steps.map((s, i) => (
          <li key={s.id} className="steps__item" aria-current={i === index ? 'step' : undefined} data-done={i < index}>
            {s.label}
          </li>
        ))}
      </ol>
      <div key={step.id}>{step.render({ next, collect })}</div>
    </div>
  )
}
