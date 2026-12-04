import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useCards } from '../../app/data'
import { useSettings } from '../../app/settings'
import { RubyText } from '../../components/RubyText'
import {
  DEFAULT_JAPANESE, availableBooks, chaptersOf, englishTranslations, headingsBefore, MAX_RANGE_VERSES, parseReference,
  rangePassageId, verseKey, versesOf, verseText,
} from '../../content/bible'
import { books } from '../../content/bible/books'
import { passageProgress, verseStates, type VerseState } from '../../domain/passageProgress'
import { useBookData } from '../../content/bible/store'
import { VerseDetail } from './VerseDetail'

export function BiblePage() {
  const { book = '', chapter = '' } = useParams()
  const navigate = useNavigate()
  const [search, setSearch] = useSearchParams()
  const { settings, update } = useSettings()
  const [reference, setReference] = useState('')
  const [referenceError, setReferenceError] = useState(false)
  const cards = useCards()
  const chapterNumber = Number(chapter)
  const valid = book in books && chaptersOf(book).includes(chapterNumber)
  const data = useBookData(valid ? [[settings.englishTranslation, book], [DEFAULT_JAPANESE, book]] : [])

  if (!valid) return <Navigate to="/bible/GEN/1" replace />

  const verses = versesOf(book, chapterNumber)
  const chapterKeys = verses.map((verse) => verseKey({ book, chapter: chapterNumber, verse }))
  const now = Date.now()
  const states = { en: verseStates(cards, 'en', chapterKeys, now), ja: verseStates(cards, 'ja', chapterKeys, now) }
  const chapterProgress = { en: passageProgress(cards, 'en', chapterKeys, now), ja: passageProgress(cards, 'ja', chapterKeys, now) }
  const selected = search.get('v')
  const selectedKey = selected && verses.includes(Number(selected)) ? verseKey({ book, chapter: chapterNumber, verse: Number(selected) }) : null

  const go = (event: FormEvent) => {
    event.preventDefault()
    const parsed = parseReference(reference)
    if (!parsed) return setReferenceError(true)
    setReferenceError(false)
    navigate(`/bible/${parsed.book}/${parsed.chapter}${parsed.verse ? `?v=${parsed.verse}` : ''}`)
    setReference('')
  }

  const select = (verse: number) => setSearch({ v: String(verse) }, { replace: true })
  const previous = chapterNumber > 1 ? `/bible/${book}/${chapterNumber - 1}` : null
  const next = chapterNumber < chaptersOf(book).length ? `/bible/${book}/${chapterNumber + 1}` : null

  return (
    <div className="page page--wide">
      <div className="page__head">
        <h1>Bible</h1>
        <p className="muted">English and Japanese side by side. Select a verse for its breakdown.</p>
      </div>

      <div className="toolbar">
        <form onSubmit={go} className="toolbar__go">
          <label htmlFor="go-to" className="visually-hidden">Go to a passage</label>
          <input
            id="go-to" className="typed typed--compact" placeholder="Go to, e.g. John 3:16"
            value={reference} onChange={(e) => { setReference(e.target.value); setReferenceError(false) }}
            aria-invalid={referenceError} aria-describedby={referenceError ? 'go-error' : undefined}
          />
          <button type="submit" className="btn">Go</button>
          <Link className="btn btn--quiet" to="/search">Search the text</Link>
        </form>
        {referenceError && <p id="go-error" className="small error" role="alert">That reference does not exist.</p>}
        <label className="field">
          <span className="small muted">Book</span>
          <select value={book} onChange={(e) => navigate(`/bible/${e.target.value}/1`)}>
            {availableBooks().map((id) => <option key={id} value={id}>{books[id]?.en}</option>)}
          </select>
        </label>
        <label className="field">
          <span className="small muted">Chapter</span>
          <select value={chapterNumber} onChange={(e) => navigate(`/bible/${book}/${e.target.value}`)}>
            {chaptersOf(book).map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        <label className="field">
          <span className="small muted">English</span>
          <select value={settings.englishTranslation} onChange={(e) => void update('englishTranslation', e.target.value)}>
            {englishTranslations.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </label>
        <label className="check"><input type="checkbox" checked={settings.furigana} onChange={(e) => void update('furigana', e.target.checked)} /> Furigana</label>
      </div>

      {data.status === 'loading' && <p className="muted" role="status" aria-busy="true">Loading {books[book]?.en}</p>}
      {data.status === 'error' && (
        <div className="notice" role="alert">
          <p>This book could not be loaded. If you are offline, open it once while connected and it will be kept for later.</p>
          <div className="btn-row"><button type="button" className="btn" onClick={data.retry}>Try again</button></div>
        </div>
      )}
      {data.status === 'ready' && (
        <div className={`reader ${selectedKey ? 'reader--with-detail' : ''}`}>
          <div className="reader__text">
            <div className="chapter-nav">
              <h2>{books[book]?.en} {chapterNumber}</h2>
              <nav aria-label="Chapter" className="btn-row">
                {previous ? <Link className="btn btn--quiet" to={previous}>Previous</Link> : <span />}
                {next ? <Link className="btn btn--quiet" to={next}>Next</Link> : <span />}
              </nav>
            </div>
            {(chapterProgress.en.started > 0 || chapterProgress.ja.started > 0) && (
              <p className="small muted chapter-progress">
                Memorizing in this chapter:{' '}
                {([['English', chapterProgress.en], ['日本語', chapterProgress.ja]] as const)
                  .filter(([, p]) => p.started > 0)
                  .map(([name, p]) => `${name} ${p.started} of ${p.total} verses started, ${p.known} known`)
                  .join('. ')}
              </p>
            )}
            <ol className="verses" role="list">
              {verses.map((verse) => {
                const key = verseKey({ book, chapter: chapterNumber, verse })
                const ja = verseText(DEFAULT_JAPANESE, key)
                const en = verseText(settings.englishTranslation, key)
                const titles = [...headingsBefore(settings.englishTranslation, key), ...headingsBefore(DEFAULT_JAPANESE, key)]
                return (
                  <li key={key}>
                    {titles.length > 0 && <p className="verse-heading small muted">{titles.join(' · ')}</p>}
                    <button type="button" className="verse" aria-pressed={selectedKey === key} onClick={() => select(verse)}>
                      <span className="verse__num" aria-hidden="true">{verse}</span>
                      <span className="visually-hidden">Verse {verse}.</span>
                      {en ? <span className="verse__en scripture--en">{en}</span> : <span className="verse__en muted small">Not in this translation.</span>}
                      {ja ? <span className="verse__ja jp"><RubyText source={ja} furigana={settings.furigana} /></span> : <span className="verse__ja muted small">Not in the Japanese text.</span>}
                      <MemorizeMarks english={states.en.get(key)} japanese={states.ja.get(key)} />
                    </button>
                  </li>
                )
              })}
            </ol>
            <RangePicker book={book} chapter={chapterNumber} verseCount={verses.length} />
          </div>
          {selectedKey && <VerseDetail verseKey={selectedKey} onClose={() => setSearch({}, { replace: true })} />}
        </div>
      )}
    </div>
  )
}

function MemorizeMarks({ english, japanese }: { english?: VerseState; japanese?: VerseState }) {
  const describe = (state: VerseState | undefined) => (!state?.started ? null : state.known ? 'known' : 'learning')
  const marks = ([['English', describe(english)], ['Japanese', describe(japanese)]] as const).filter(([, value]) => value !== null)
  if (marks.length === 0) return null
  return (
    <span className="verse__state">
      {marks.map(([name, value]) => (
        <span key={name}><span className={`swatch swatch--${value === 'known' ? 'mature' : 'learning'}`} aria-hidden="true" />{name}: {value}</span>
      ))}
    </span>
  )
}

function RangePicker({ book, chapter, verseCount }: { book: string; chapter: number; verseCount: number }) {
  const [from, setFrom] = useState(1)
  const [to, setTo] = useState(Math.min(verseCount, 5))
  const last = Math.min(verseCount, from + MAX_RANGE_VERSES - 1)
  const clampedTo = Math.min(Math.max(to, from), last)
  const id = rangePassageId({ book, chapter, from, to: clampedTo })
  const options = Array.from({ length: verseCount }, (_, i) => i + 1)
  return (
    <section className="panel stack stack--tight" aria-labelledby="memorize-heading">
      <h2 id="memorize-heading">Memorize from this chapter</h2>
      <div className="toolbar">
        <label className="field">
          <span className="small muted">From verse</span>
          <select value={from} onChange={(e) => { const v = Number(e.target.value); setFrom(v); if (to < v) setTo(v) }}>
            {options.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
        </label>
        <label className="field">
          <span className="small muted">To verse</span>
          <select value={clampedTo} onChange={(e) => setTo(Number(e.target.value))}>
            {options.filter((v) => v >= from && v <= last).map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
        </label>
      </div>
      <p className="small muted">Up to {MAX_RANGE_VERSES} verses at a time.</p>
      <div className="btn-row btn-row--wrap">
        <Link className="btn" to={`/memorize/${id}/en`}>Memorize in English</Link>
        <Link className="btn" to={`/memorize/${id}/ja`}>Memorize in 日本語</Link>
      </div>
    </section>
  )
}
