import { Link } from 'react-router-dom'
import { useCardState, useCompleted } from '../../app/data'
import { canMemorizeJapanese, completedCount, nextNode, path } from '../../domain/curriculum'
import { dueCount, forecast } from '../../domain/queue'
import { passages, formatPassageRef, passageVerseKeys } from '../../content/bible'

const WEEKDAY = new Intl.DateTimeFormat('en', { weekday: 'short' })

export function TodayPage() {
  const { cards, loaded } = useCardState()
  const completed = useCompleted()
  const now = Date.now()
  const due = dueCount(cards, now)
  const next = nextNode(completed)
  const week = forecast(cards, now, 7)
  const peak = Math.max(1, ...week)
  const startedIds = new Set(cards.map((c) => c.id))
  const japaneseReady = canMemorizeJapanese(completed)

  if (!loaded) return <div className="page" aria-busy="true" />

  return (
    <div className="page">
      <div className="page__head">
        <h1>Today</h1>
        <p className="muted">{completedCount(completed)} of {path.length} lessons completed</p>
      </div>

      {due > 0 ? (
        <section className="panel stack stack--tight">
          <h2>{due} {due === 1 ? 'review' : 'reviews'} due</h2>
          <p className="muted">Reviews mix kana, words, kanji, grammar and verses so no single topic runs for long.</p>
          <div className="btn-row"><Link className="btn btn--primary" to="/review">Start reviews</Link></div>
        </section>
      ) : (
        <section className="panel stack stack--tight">
          <h2>No reviews due</h2>
          <p className="muted">{cards.some((c) => c.reps > 0) ? 'Nothing is waiting. Learn something new.' : 'Reviews appear here once you finish a lesson.'}</p>
        </section>
      )}

      {next ? (
        <section className="panel stack stack--tight">
          <p className="small muted">Next lesson</p>
          <h2>{next.title}</h2>
          <div className="btn-row"><Link className={`btn ${due > 0 ? '' : 'btn--primary'}`} to={`/learn/${next.id}`}>Start lesson</Link></div>
        </section>
      ) : (
        <section className="panel"><h2>The curriculum is complete</h2></section>
      )}

      <section className="stack stack--tight">
        <h2>Scripture</h2>
        <ul className="list" role="list">
          {passages.map((p) => {
            const firstKey = passageVerseKeys(p)[0]!
            const enStarted = startedIds.has(`verse-en:${firstKey}:recite`)
            const jaStarted = startedIds.has(`verse-ja:${firstKey}:recite`)
            return (
              <li key={p.id} className="list__row">
                <div>
                  <p>{p.title}</p>
                  <p className="small muted">{formatPassageRef(p)}</p>
                </div>
                <div className="btn-row">
                  <Link className="btn btn--quiet" to={`/memorize/${p.id}/en`}>{enStarted ? 'English' : 'Learn English'}</Link>
                  {japaneseReady
                    ? <Link className="btn btn--quiet" to={`/memorize/${p.id}/ja`}>{jaStarted ? '日本語' : 'Learn 日本語'}</Link>
                    : <span className="small muted">日本語 unlocks after hiragana</span>}
                </div>
              </li>
            )
          })}
        </ul>
      </section>

      <section className="stack stack--tight" aria-label="Reviews due in the next seven days">
        <h2>Next 7 days</h2>
        <ol className="forecast" role="list">
          {week.map((count, i) => (
            <li key={i} className="forecast__day">
              <span className="forecast__count small">{count}</span>
              <span className="forecast__bar" style={{ height: `${Math.max(2, (count / peak) * 56)}px` }} />
              <span className="small muted">{i === 0 ? 'Today' : WEEKDAY.format(new Date(now + i * 86_400_000))}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
