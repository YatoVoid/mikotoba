import { Link } from 'react-router-dom'
import { useSettings } from '../../app/settings'
import { DictionaryWords, MachineNotice } from '../../components/MachineNotes'
import { RubyText } from '../../components/RubyText'
import { SpeakButton } from '../../components/SpeakButton'
import { formatRef, parseVerseKey, curatedPassages, passageVerseKeys, rangePassageId, translations, verseText } from '../../content/bible'
import { japaneseChunks } from '../../content/bible/chunks'
import { bungoNotes } from '../../content/bible/notes'
import { DEFAULT_JAPANESE } from '../../content/bible'
import { useBookData, useScriptureData } from '../../content/bible/store'
import { kanaToRomaji } from '../../domain/romaji'

interface Props {
  verseKey: string
  onClose: () => void
}

export function VerseDetail({ verseKey, onClose }: Props) {
  const { settings } = useSettings()
  const ref = parseVerseKey(verseKey)
  const label = formatRef(ref)
  const data = useScriptureData([[DEFAULT_JAPANESE, ref.book]], [ref.book])
  const others = useBookData(translations.filter((t) => t.id !== DEFAULT_JAPANESE).map((t) => [t.id, ref.book] as const))
  const notes = bungoNotes[verseKey]
  const chunks = data.status === 'ready' ? japaneseChunks(verseKey) : undefined
  const containing = curatedPassages.filter((p) => passageVerseKeys(p).includes(verseKey))
  const single = rangePassageId({ book: ref.book, chapter: ref.chapter, from: ref.verse, to: ref.verse })
  const machine = chunks?.some((c) => c.origin === 'machine') ?? false
  const showsDictionary = machine && (chunks?.some((c) => c.words) ?? false)

  return (
    <aside className="detail" aria-label={`Details for ${label}`}>
      <div className="section-head">
        <h2>{label}</h2>
        <button type="button" className="btn btn--quiet" onClick={onClose}>Close</button>
      </div>

      {data.status === 'loading' && <p className="muted small" role="status">Loading</p>}
      {data.status === 'error' && (
        <div className="notice small" role="alert">
          <p>The Japanese breakdown for this book is not available offline yet. Save the Japanese text and pronunciations in Settings while you are online.</p>
          <div className="btn-row"><button type="button" className="btn" onClick={data.retry}>Try again</button></div>
        </div>
      )}

      {chunks && chunks.length > 0 && (
        <section className="stack stack--tight">
          <h3>Sentence breakdown</h3>
          <table className="chunks">
            <thead><tr><th scope="col">Text</th><th scope="col">Say</th>{!machine && <th scope="col">Meaning</th>}{showsDictionary && <th scope="col">Dictionary</th>}</tr></thead>
            <tbody>
              {chunks.map((chunk, i) => (
                <tr key={i}>
                  <td className="jp"><RubyText source={chunk.ja} furigana={settings.furigana} /></td>
                  <td>
                    <span className="jp-ui" lang="ja">{chunk.say}</span>
                    {settings.showRomaji && <span className="muted small chunks__romaji">{kanaToRomaji(chunk.say)}</span>}
                  </td>
                  {!machine && <td className="muted">{chunk.en}</td>}
                  {showsDictionary && <td><DictionaryWords words={chunk.words} /></td>}
                </tr>
              ))}
            </tbody>
          </table>
          {machine && <MachineNotice showsDictionary={showsDictionary} />}
          <SpeakButton text={chunks.map((c) => c.say).join('')} label="Listen to the verse" />
        </section>
      )}

      {notes && (
        <>
          <section className="stack stack--tight">
            <h3>Vocabulary</h3>
            <ul className="wordlist" role="list">
              {notes.words.map((w) => (
                <li key={w.ja} className="wordlist__row">
                  <span className="jp wordlist__ja"><RubyText source={w.ja} furigana /></span>
                  <span className="muted">{w.en}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="stack stack--tight">
            <h3>Grammar</h3>
            <dl className="notes">
              {notes.grammar.map((g) => (
                <div key={g.point}><dt>{g.point}</dt><dd>{g.text}</dd></div>
              ))}
            </dl>
          </section>

          <section className="stack stack--tight">
            <h3>Natural Japanese</h3>
            <p className="jp" lang="ja">{notes.modern}</p>
            <p className="small muted">A modern rendering written for this app to show the contrast with the literary text. It is not a published translation.</p>
          </section>
        </>
      )}

      <section className="stack stack--tight">
        <h3>Compare translations</h3>
        <dl className="notes">
          {translations.map((t) => {
            const text = verseText(t.id, verseKey)
            if ((t.id === DEFAULT_JAPANESE ? data : others).status !== 'ready') return null
            return (
              <div key={t.id}>
                <dt>{t.name}</dt>
                {text ? (
                  <dd className={t.language === 'ja' ? 'jp' : 'scripture--en'}>
                    {t.language === 'ja' ? <RubyText source={text} furigana={settings.furigana} /> : text}
                  </dd>
                ) : (
                  <dd className="muted small">Not in this translation.</dd>
                )}
              </div>
            )
          })}
        </dl>
        {others.status === 'error' && (
          <div className="notice small" role="alert">
            <p>The other translations of this book are not saved for offline use yet. Save them in Settings, under Offline reading.</p>
            <div className="btn-row"><button type="button" className="btn" onClick={others.retry}>Try again</button></div>
          </div>
        )}
      </section>

      <section className="stack stack--tight">
        <h3>Memorize</h3>
        {containing.map((p) => (
          <div key={p.id} className="btn-row btn-row--wrap">
            <Link className="btn" to={`/memorize/${p.id}/en`}>{p.title}: English</Link>
            <Link className="btn" to={`/memorize/${p.id}/ja`}>{p.title}: 日本語</Link>
          </div>
        ))}
        <div className="btn-row btn-row--wrap">
          <Link className="btn" to={`/memorize/${single}/en`}>This verse: English</Link>
          <Link className="btn" to={`/memorize/${single}/ja`}>This verse: 日本語</Link>
        </div>
      </section>
    </aside>
  )
}
