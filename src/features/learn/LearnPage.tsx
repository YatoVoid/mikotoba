import { Link } from 'react-router-dom'
import { useCompleted } from '../../app/data'
import { isUnlocked, nextNode, path, type LessonKind } from '../../domain/curriculum'

const STRANDS: Array<{ kind: LessonKind; title: string; note: string }> = [
  { kind: 'hiragana', title: 'Hiragana', note: 'The first writing system. Everything else depends on it.' },
  { kind: 'katakana', title: 'Katakana', note: 'For foreign words. Unlocks after the first ten hiragana lessons.' },
  { kind: 'unit', title: 'Foundations', note: 'Sentences, particles, verbs and adjectives, then how the Bible text differs.' },
  { kind: 'kanji', title: 'Kanji', note: 'Taken from the scripture passages. Unlocks after the first Foundations unit.' },
]

export function LearnPage() {
  const completed = useCompleted()
  const next = nextNode(completed)
  return (
    <div className="page">
      <div className="page__head">
        <h1>Learn</h1>
        <p className="muted">Work through each strand in order. The marked lesson is the suggested next step.</p>
      </div>
      {STRANDS.map(({ kind, title, note }) => {
        const nodes = path.filter((n) => n.kind === kind)
        const done = nodes.filter((n) => completed.has(n.id)).length
        return (
          <section key={kind} className="stack stack--tight">
            <div className="section-head">
              <h2>{title}</h2>
              <span className="small muted">{done} / {nodes.length}</span>
            </div>
            <p className="small muted">{note}</p>
            <ol className="list" role="list">
              {nodes.map((n) => {
                const isDone = completed.has(n.id)
                const unlocked = isUnlocked(n.id, completed)
                const suggested = next?.id === n.id
                return (
                  <li key={n.id} className="list__row" data-state={isDone ? 'done' : unlocked ? 'open' : 'locked'}>
                    {unlocked || isDone ? (
                      <Link to={`/learn/${n.id}`} className="list__link">{n.title}</Link>
                    ) : (
                      <span className="muted">{n.title}</span>
                    )}
                    <span className="small muted">
                      {isDone ? 'Done' : suggested ? 'Next' : unlocked ? '' : 'Locked'}
                    </span>
                  </li>
                )
              })}
            </ol>
          </section>
        )
      })}
    </div>
  )
}
