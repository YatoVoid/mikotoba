import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useSettings } from '../../app/settings'
import { RubyText } from '../../components/RubyText'
import { availableBooks, chaptersOf, englishTranslations, parseReference, verseKey, versesOf, verseText } from '../../content/bible'
import { books } from '../../content/bible/books'
import { VerseDetail } from './VerseDetail'

export function BiblePage() {
  const { book, chapter } = useParams()
  const navigate = useNavigate()
  const [search, setSearch] = useSearchParams()
  const { settings, update } = useSettings()
  const [reference, setReference] = useState('')
  const [referenceError, setReferenceError] = useState(false)

  if (!book || !chapter) return <Navigate to="/bible/GEN/1" replace />
  const chapterNumber = Number(chapter)
  const verses = versesOf(book, chapterNumber)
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
        </form>
        {referenceError && <p id="go-error" className="small error" role="alert">That reference is not in this edition.</p>}
        <label className="field">
          <span className="small muted">Book</span>
          <select value={book} onChange={(e) => navigate(`/bible/${e.target.value}/${chaptersOf(e.target.value)[0]}`)}>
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

      {verses.length === 0 ? (
        <p className="muted">This chapter is not included in the current edition.</p>
      ) : (
        <div className={`reader ${selectedKey ? 'reader--with-detail' : ''}`}>
          <div className="reader__text">
            <p className="notice small">
              This edition includes only part of the Bible: verses {verses[0]}{verses.length > 1 ? `-${verses.at(-1)}` : ''} of {books[book]?.en} {chapterNumber}.
              More text can be added without code changes.
            </p>
            <ol className="verses" role="list">
              {verses.map((verse) => {
                const key = verseKey({ book, chapter: chapterNumber, verse })
                const ja = verseText('bungo', key)
                return (
                  <li key={key}>
                    <button type="button" className="verse" aria-pressed={selectedKey === key} onClick={() => select(verse)}>
                      <span className="verse__num" aria-hidden="true">{verse}</span>
                      <span className="visually-hidden">Verse {verse}.</span>
                      <span className="verse__en scripture--en">{verseText(settings.englishTranslation, key)}</span>
                      {ja && <span className="verse__ja jp"><RubyText source={ja} furigana={settings.furigana} /></span>}
                    </button>
                  </li>
                )
              })}
            </ol>
          </div>
          {selectedKey && (
            <VerseDetail verseKey={selectedKey} onClose={() => setSearch({}, { replace: true })} />
          )}
        </div>
      )}
    </div>
  )
}
