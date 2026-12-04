import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useCompleted } from '../../app/data'
import { isUnlocked, nextNode, nodeById } from '../../domain/curriculum'
import { KanaLesson } from './KanaLesson'
import { UnitLesson } from './UnitLesson'
import { KanjiLesson } from './KanjiLesson'
import { useLessonFinish } from './useLessonFinish'

export function LessonPage() {
  const { id = '' } = useParams()
  const node = nodeById.get(id)
  const completed = useCompleted()
  const [finished, setFinished] = useState(false)
  const [alreadyCompleted] = useState(() => completed.has(id))
  const finish = useLessonFinish(id, completed.has(id) && alreadyCompleted)

  if (!node) {
    return <div className="page"><h1>Lesson not found</h1><Link to="/learn">Back to Learn</Link></div>
  }
  if (!isUnlocked(id, completed) && !completed.has(id)) {
    return (
      <div className="page">
        <h1>{node.title}</h1>
        <p className="muted">This lesson is locked. Finish the earlier lessons in this strand first.</p>
        <Link to="/learn">Back to Learn</Link>
      </div>
    )
  }

  if (finished) {
    const next = nextNode(completed)
    return (
      <div className="page">
        <h1>Lesson complete</h1>
        <p className="muted">{node.title}. The items from this lesson now appear in your reviews.</p>
        <div className="btn-row">
          {next && <Link className="btn btn--primary" to={`/learn/${next.id}`}>Next: {next.title}</Link>}
          <Link className="btn" to="/learn">Back to Learn</Link>
        </div>
      </div>
    )
  }

  const onComplete = async (results: Parameters<typeof finish>[0]) => {
    await finish(results)
    setFinished(true)
  }

  return (
    <div className="page">
      <div className="page__head">
        <Link to="/learn" className="small">Learn</Link>
        <h1>{node.title}</h1>
        {completed.has(id) && <p className="muted small">Already completed. This run is practice and does not change your schedule.</p>}
      </div>
      {(node.kind === 'hiragana' || node.kind === 'katakana') && <KanaLesson lessonId={id} script={node.kind} onComplete={onComplete} />}
      {node.kind === 'unit' && <UnitLesson unitId={id} onComplete={onComplete} />}
      {node.kind === 'kanji' && <KanjiLesson lessonId={id} onComplete={onComplete} />}
    </div>
  )
}
