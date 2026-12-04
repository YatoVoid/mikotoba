import { useMemo, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useSettings } from '../../app/settings'
import { formatRef, parseReference, parseVerseKey, translationById, translations } from '../../content/bible'
import { bookOrder, books } from '../../content/bible/books'
import { buildIndex, highlightRanges, searchIndex, splitByRanges, type SearchIndex } from '../../content/bible/search'
import { bookVerses, useBookData } from '../../content/bible/store'

const PAGE_SIZE = 100
const OLD_TESTAMENT = bookOrder.slice(0, 39)
const NEW_TESTAMENT = bookOrder.slice(39)
const indexCache = new Map<string, SearchIndex>()

function scopeBooks(scope: string): string[] {
  if (scope === 'ot') return OLD_TESTAMENT
  if (scope === 'nt') return NEW_TESTAMENT
  return bookOrder.includes(scope) ? [scope] : bookOrder
}

function indexFor(translationId: string, scope: string): SearchIndex {
  const cacheKey = `${translationId}|${scope}`
  const cached = indexCache.get(cacheKey)
  if (cached) return cached
  const language = translationById.get(translationId)?.language ?? 'en'
  const entries = scopeBooks(scope).flatMap((book) =>
    Object.entries(bookVerses(translationId, book) ?? {}).map(([local, text]) => ({ key: `${book}.${local}`, text })),
  )
  const index = buildIndex(entries, language)
  indexCache.set(cacheKey, index)
  return index
}

export function SearchPage() {
  const [params, setParams] = useSearchParams()
  const { settings } = useSettings()
  const query = params.get('q') ?? ''
  const requested = params.get('t')
  const translationId = requested && translationById.has(requested) ? requested : settings.englishTranslation
  const language = translationById.get(translationId)?.language ?? 'en'
  const scopeParam = params.get('s') ?? 'all'
  const scope = ['all', 'ot', 'nt'].includes(scopeParam) || bookOrder.includes(scopeParam) ? scopeParam : 'all'
  const wholeWords = params.get('w') === '1' && language === 'en'
  const [draft, setDraft] = useState(query)
  const [shown, setShown] = useState(PAGE_SIZE)

  const data = useBookData(query ? scopeBooks(scope).map((book) => [translationId, book] as const) : [])
  const index = useMemo(() => (query && data.status === 'ready' ? indexFor(translationId, scope) : null), [query, data.status, translationId, scope])
  const hits = useMemo(() => (index ? searchIndex(index, query, { wholeWords }) : []), [index, query, wholeWords])
  const reference = parseReference(query)

  const commit = (next: Partial<{ q: string; t: string; s: string; w: boolean }>) => {
    const values = { q: draft.trim(), t: translationId, s: scope, w: wholeWords, ...next }
    const out: Record<string, string> = { t: values.t, s: values.s }
    if (values.q) out.q = values.q
    if (values.w) out.w = '1'
    setParams(out, { replace: true })
    setShown(PAGE_SIZE)
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    commit({})
  }

  const status = !query
    ? null
    : data.status === 'error'
      ? 'The text could not be loaded.'
      : data.status === 'loading'
        ? 'Loading the text.'
        : hits.length === 0
          ? 'No verses match.'
          : `${hits.length.toLocaleString('en')} ${hits.length === 1 ? 'verse matches' : 'verses match'}.`

  return (
    <div className="page">
      <div className="page__head">
        <h1>Search</h1>
        <p className="muted">Search the text of a translation. Every word you type must appear in the verse. Put words in quotes to match them as a phrase.</p>
      </div>

      <form onSubmit={submit} className="stack stack--tight" role="search">
        <div className="toolbar toolbar--search">
          <label htmlFor="search-query" className="visually-hidden">Search text</label>
          <input
            id="search-query" type="search" className="typed" placeholder="For example: only begotten, or 神" autoComplete="off"
            value={draft} onChange={(e) => setDraft(e.target.value)}
          />
          <button type="submit" className="btn btn--primary">Search</button>
        </div>
        <div className="toolbar">
          <label className="field">
            <span className="small muted">Translation</span>
            <select value={translationId} onChange={(e) => commit({ t: e.target.value })}>
              {translations.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </label>
          <label className="field">
            <span className="small muted">Where</span>
            <select value={scope} onChange={(e) => commit({ s: e.target.value })}>
              <option value="all">Whole Bible</option>
              <option value="ot">Old Testament</option>
              <option value="nt">New Testament</option>
              <optgroup label="One book">
                {bookOrder.map((id) => <option key={id} value={id}>{books[id]?.en}</option>)}
              </optgroup>
            </select>
          </label>
          <label className="check">
            <input type="checkbox" checked={wholeWords} disabled={language !== 'en'} onChange={(e) => commit({ w: e.target.checked })} /> Whole words
          </label>
        </div>
        {language === 'ja' && (
          <p className="small muted">Japanese search matches the text and the printed furigana, in hiragana or katakana. Furigana uses the historical spelling of the print, so search ひ and ふ, not い and う, where the print has them.</p>
        )}
      </form>

      {reference && (
        <p>
          <Link to={`/bible/${reference.book}/${reference.chapter}${reference.verse ? `?v=${reference.verse}` : ''}`}>
            Go to {books[reference.book]?.en} {reference.chapter}{reference.verse ? `:${reference.verse}` : ''}
          </Link>
        </p>
      )}

      <p className="small" role="status" aria-live="polite">{status}</p>
      {data.status === 'error' && <div className="btn-row"><button type="button" className="btn" onClick={data.retry}>Try again</button></div>}

      {hits.length > 0 && (
        <ol className="results" role="list">
          {hits.slice(0, shown).map((hit) => {
            const { book, chapter, verse } = parseVerseKey(hit.key)
            const pieces = splitByRanges(hit.text, highlightRanges(hit.source, language, query, { wholeWords }))
            return (
              <li key={hit.key}>
                <Link className="result" to={`/bible/${book}/${chapter}?v=${verse}`}>
                  <span className="result__ref">{formatRef({ book, chapter, verse })}</span>
                  <span className={language === 'ja' ? 'result__text jp' : 'result__text scripture--en'} lang={language === 'ja' ? 'ja' : undefined}>
                    {pieces.map((piece, i) => (piece.match ? <mark key={i}>{piece.text}</mark> : <span key={i}>{piece.text}</span>))}
                  </span>
                </Link>
              </li>
            )
          })}
        </ol>
      )}
      {hits.length > shown && (
        <div className="btn-row">
          <button type="button" className="btn" onClick={() => setShown((n) => n + PAGE_SIZE)}>Show {Math.min(PAGE_SIZE, hits.length - shown)} more</button>
        </div>
      )}
    </div>
  )
}
