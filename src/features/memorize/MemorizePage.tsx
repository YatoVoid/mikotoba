import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useCardState, useCompleted } from '../../app/data'
import { useSettings, useVoiceAvailable } from '../../app/settings'
import { DrillRunner } from '../../components/drill/DrillRunner'
import { ensureCards, reviewCard } from '../../db/repo'
import { cardsForVerses } from '../../domain/cards'
import { canMemorizeJapanese } from '../../domain/curriculum'
import { memoryLevel } from '../../domain/recall'
import { formatInterval, memoryStage } from '../../domain/scheduler'
import type { VerseQuestion } from '../../domain/prompts'
import { DEFAULT_JAPANESE, formatPassageRef, formatRef, parseVerseKey, passageFromId, passageVerseKeys } from '../../content/bible'
import { useScriptureData } from '../../content/bible/store'
import { ReadVerse } from './ReadVerse'
import { PRACTICE_LABEL, PracticeSession, type PracticeMode } from './PracticeSession'
import { VerseExercise } from './VerseExercise'
import { verseModel, type VerseLanguage } from './verseModel'

type View = { name: 'overview' } | { name: 'session' } | { name: 'practice'; mode: PracticeMode } | { name: 'summary'; count: number }

export function MemorizePage() {
  const { passageId = '', lang = 'en' } = useParams()
  const passage = useMemo(() => passageFromId(passageId), [passageId])
  const language: VerseLanguage = lang === 'ja' ? 'ja' : 'en'
  const { cards, loaded } = useCardState()
  const completed = useCompleted()
  const { settings } = useSettings()
  const hasJapaneseVoice = useVoiceAvailable('ja-JP')
  const [view, setView] = useState<View>({ name: 'overview' })
  const [sessionKeys, setSessionKeys] = useState<string[]>([])
  const data = useScriptureData(
    passage ? [[settings.englishTranslation, passage.book], [DEFAULT_JAPANESE, passage.book]] : [],
    passage && language === 'ja' ? [passage.book] : [],
  )
  const choice = { englishTranslation: settings.englishTranslation, japaneseTranslation: settings.japaneseTranslation }

  const allKeys = useMemo(() => (passage ? passageVerseKeys(passage) : []), [passage])
  const keys = useMemo(
    () => (data.status === 'ready' ? allKeys.filter((key) => verseModel(key, language, choice) !== null) : []),
    [data.status, allKeys, language, settings.englishTranslation, settings.japaneseTranslation],
  )

  if (!passage) return <div className="page"><h1>Passage not found</h1><Link to="/bible">Back to the Bible</Link></div>
  if (language === 'ja' && !canMemorizeJapanese(completed)) {
    return (
      <div className="page">
        <h1>{passage.title}</h1>
        <p className="muted">Japanese memorization unlocks after the first ten hiragana lessons, so you can read what you are memorizing.</p>
        <div className="btn-row"><Link className="btn btn--primary" to="/learn">Go to Learn</Link></div>
      </div>
    )
  }
  if (data.status === 'error') {
    return (
      <div className="page">
        <h1>{passage.title}</h1>
        <div className="notice" role="alert">
          <p>The text for this passage could not be loaded. If you are offline, open the book in the Bible reader once while connected.</p>
          <div className="btn-row"><button type="button" className="btn" onClick={data.retry}>Try again</button></div>
        </div>
      </div>
    )
  }
  if (!loaded || data.status === 'loading') return <div className="page" aria-busy="true" />

  const now = Date.now()
  const specs = cardsForVerses(keys, language)
  const cardById = new Map(cards.map((c) => [c.id, c]))
  const rows = keys.map((key, i) => ({ key, card: cardById.get(specs[i]!.id) }))
  const skipped = allKeys.filter((key) => !keys.includes(key))
  const dueKeys = rows.filter(({ card }) => !card || card.reps === 0 || card.due <= now).map((r) => r.key)
  const other = language === 'en' ? 'ja' : 'en'
  const practiceModes: PracticeMode[] = language === 'ja'
    ? ['listen', 'comprehension', 'production', 'shadow', 'recite']
    : ['listen', 'shadow', 'recite']

  const startSession = async () => {
    await ensureCards(specs, Date.now())
    setSessionKeys(dueKeys)
    setView({ name: 'session' })
  }

  const header = (
    <div className="page__head">
      <Link to={`/bible/${passage.book}/${passage.chapter}?v=${passage.from}`} className="small">Bible</Link>
      <h1>{passage.title}</h1>
      <p className="muted">
        {formatPassageRef(passage)} · {language === 'en' ? `English (${settings.englishTranslation.toUpperCase()})` : '日本語 (文語訳)'}
        {' · '}<Link to={`/memorize/${passage.id}/${other}`}>{other === 'en' ? 'Switch to English' : 'Switch to 日本語'}</Link>
      </p>
    </div>
  )

  if (keys.length === 0) {
    return (
      <div className="page">
        {header}
        <p className="notice">None of these verses have text in this translation, so there is nothing to memorize here.</p>
      </div>
    )
  }

  if (view.name === 'session') {
    const questions: VerseQuestion[] = sessionKeys.map((key) => ({ kind: 'verse', cardId: specs[keys.indexOf(key)]!.id, verseKey: key, language }))
    return (
      <div className="page">
        {header}
        <DrillRunner
          title="Memorization session"
          questions={questions}
          states={Object.fromEntries(cards.map((c) => [c.id, c]))}
          onRate={({ cardId, rating }) => void reviewCard(cardId, rating, Date.now())}
          onFinish={(results) => setView({ name: 'summary', count: results.length })}
          renderVerse={(q, done) => (
            <VerseExercise key={q.cardId} verseKey={q.verseKey} language={q.language} state={cardById.get(q.cardId)} onDone={done} />
          )}
        />
      </div>
    )
  }

  if (view.name === 'summary') {
    return (
      <div className="page">
        {header}
        <p>{view.count} {view.count === 1 ? 'verse' : 'verses'} practised. Each comes back when it is about to fade.</p>
        <div className="btn-row"><button type="button" className="btn btn--primary" onClick={() => setView({ name: 'overview' })}>Back to the passage</button></div>
      </div>
    )
  }

  if (view.name === 'practice') {
    return (
      <div className="page">
        {header}
        <PracticeSession keys={keys} language={language} mode={view.mode} onExit={() => setView({ name: 'overview' })} />
      </div>
    )
  }

  return (
    <div className="page">
      {header}

      {skipped.length > 0 && (
        <p className="notice small">
          {skipped.map((k) => formatRef(parseVerseKey(k))).join(', ')} {skipped.length === 1 ? 'has' : 'have'} no text in this translation and {skipped.length === 1 ? 'is' : 'are'} left out.
        </p>
      )}

      <section className="stack">
        {rows.map(({ key, card }) => {
          const model = verseModel(key, language, choice)
          const stage = card ? memoryStage(card) : 'new'
          return (
            <article key={key} className="verse-block stack stack--tight">
              <div className="section-head">
                <h2>{formatRef(parseVerseKey(key))}</h2>
                <span className="small muted">
                  {stage === 'new' ? 'New' : `Level ${memoryLevel(card!.stability, card!.reps)} of 5 · ${card!.due <= now ? 'due now' : `due in ${formatInterval(card!.due - now)}`}`}
                </span>
              </div>
              {model && <ReadVerse model={model} />}
            </article>
          )
        })}
      </section>

      <section className="panel stack stack--tight">
        <h2>{dueKeys.length > 0 ? `${dueKeys.length} of ${keys.length} verses ready` : 'Nothing due in this passage'}</h2>
        <p className="muted">
          {cards.some((c) => specs.some((s) => s.id === c.id && c.reps > 0))
            ? 'Exercises get harder as each verse becomes stable: gaps, reconstruction, typing, then full recall.'
            : 'Read each verse, then you will be asked to fill gaps. Each correct round makes the next one harder.'}
        </p>
        <div className="btn-row">
          <button type="button" className="btn btn--primary" disabled={dueKeys.length === 0} onClick={startSession}>
            {rows.some((r) => r.card && r.card.reps > 0) ? 'Continue memorizing' : 'Start memorizing'}
          </button>
        </div>
      </section>

      <section className="stack stack--tight">
        <h2>Practice</h2>
        <p className="small muted">Extra practice. It does not change the review schedule.</p>
        {language === 'ja' && !hasJapaneseVoice && (
          <p className="notice small">This browser has no Japanese voice installed, so audio buttons are disabled. On Windows, macOS, iOS and Android one is built in. On Linux install a Japanese speech voice for your browser.</p>
        )}
        <div className="btn-row btn-row--wrap">
          {practiceModes.map((mode) => (
            <button key={mode} type="button" className="btn" onClick={() => setView({ name: 'practice', mode })}>{PRACTICE_LABEL[mode]}</button>
          ))}
        </div>
      </section>
    </div>
  )
}
