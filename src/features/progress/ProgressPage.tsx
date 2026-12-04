import { useLiveQuery } from 'dexie-react-hooks'
import { useCards } from '../../app/data'
import { db } from '../../db/schema'
import { overallProgress, summarize, type TrackSummary } from '../../domain/progress'
import { TRACK_LABEL, type Track } from '../../domain/types'

const COMPREHENSION: Track[] = ['hiragana', 'katakana', 'vocabulary', 'kanji', 'grammar']
const MEMORIZATION: Track[] = ['verse-en', 'verse-ja']

function TrackRow({ s }: { s: TrackSummary }) {
  const verses = MEMORIZATION.includes(s.track)
  const pct = (n: number) => `${s.possible === 0 ? 0 : (n / s.possible) * 100}%`
  return (
    <li className="track">
      <div className="track__head">
        <h3>{TRACK_LABEL[s.track]}</h3>
        <span className="small muted">{verses ? `${s.introduced} ${s.introduced === 1 ? 'verse' : 'verses'} started` : `${s.introduced} of ${s.possible} started`}</span>
      </div>
      <div className="stack-meter" role="img" aria-label={`${s.mature} mature, ${s.young} young, ${s.learning} learning of ${s.possible}`}>
        <span className="stack-meter__part stack-meter__part--mature" style={{ width: pct(s.mature) }} />
        <span className="stack-meter__part stack-meter__part--young" style={{ width: pct(s.young) }} />
        <span className="stack-meter__part stack-meter__part--learning" style={{ width: pct(s.learning) }} />
      </div>
      <p className="small muted">
        {verses
          ? `Recalled after a gap: ${s.knownByFacet.recall} of ${s.introduced}`
          : `Recognition ${s.knownByFacet.recognition}/${s.possibleByFacet.recognition} · Recall ${s.knownByFacet.recall}/${s.possibleByFacet.recall}`}
      </p>
    </li>
  )
}

export function ProgressPage() {
  const cards = useCards()
  const weekAgo = Date.now() - 7 * 86_400_000
  const recent = useLiveQuery(() => db.logs.where('reviewedAt').above(weekAgo).toArray(), [weekAgo]) ?? []
  const summaries = summarize(cards)
  const by = (tracks: Track[]) => summaries.filter((s) => tracks.includes(s.track))
  const correct = recent.filter((l) => l.rating > 1).length

  return (
    <div className="page">
      <div className="page__head">
        <h1>Progress</h1>
        <p className="muted">
          Overall {Math.round(overallProgress(summaries) * 100)}% of the available material is known (young or mature).
          {recent.length === 0 ? ' No reviews in the last 7 days.' : ` Last 7 days: ${recent.length} reviews, ${Math.round((correct / recent.length) * 100)}% answered correctly.`}
        </p>
      </div>
      <ul className="legend small muted" role="list">
        <li><span className="swatch swatch--learning" />Learning</li>
        <li><span className="swatch swatch--young" />Young (under 3 weeks)</li>
        <li><span className="swatch swatch--mature" />Mature</li>
      </ul>
      <section className="stack stack--tight">
        <h2>Japanese comprehension</h2>
        <ul className="stack" role="list">{by(COMPREHENSION).map((s) => <TrackRow key={s.track} s={s} />)}</ul>
      </section>
      <section className="stack stack--tight">
        <h2>Scripture memorization</h2>
        <p className="small muted">English and Japanese are tracked separately. A verse counts as known once it can be recalled after a gap.</p>
        <ul className="stack" role="list">{by(MEMORIZATION).map((s) => <TrackRow key={s.track} s={s} />)}</ul>
      </section>
      <p className="small muted">
        Recognition means choosing the right answer from options. Recall means producing it yourself by typing or writing. Recall is the harder and more useful measure.
      </p>
    </div>
  )
}
