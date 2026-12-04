import { Link } from 'react-router-dom'
import { useSettings } from '../../app/settings'
import { RubyText } from '../../components/RubyText'
import { SpeakButton } from '../../components/SpeakButton'
import { formatRef, parseVerseKey, passages, passageVerseKeys, translations } from '../../content/bible'
import { bungoNotes } from '../../content/bible/notes'
import { kanaToRomaji } from '../../domain/romaji'

interface Props {
  verseKey: string
  onClose: () => void
}

export function VerseDetail({ verseKey, onClose }: Props) {
  const { settings } = useSettings()
  const notes = bungoNotes[verseKey]
  const ref = formatRef(parseVerseKey(verseKey))
  const containing = passages.filter((p) => passageVerseKeys(p).includes(verseKey))

  return (
    <aside className="detail" aria-label={`Details for ${ref}`}>
      <div className="section-head">
        <h2>{ref}</h2>
        <button type="button" className="btn btn--quiet" onClick={onClose}>Close</button>
      </div>

      {notes && (
        <>
          <section className="stack stack--tight">
            <h3>Sentence breakdown</h3>
            <table className="chunks">
              <thead><tr><th scope="col">Text</th><th scope="col">Say</th><th scope="col">Meaning</th></tr></thead>
              <tbody>
                {notes.chunks.map((chunk, i) => (
                  <tr key={i}>
                    <td className="jp"><RubyText source={chunk.ja} furigana={settings.furigana} /></td>
                    <td>
                      <span className="jp-ui" lang="ja">{chunk.say}</span>
                      {settings.showRomaji && <span className="muted small chunks__romaji">{kanaToRomaji(chunk.say)}</span>}
                    </td>
                    <td className="muted">{chunk.en}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <SpeakButton text={notes.chunks.map((c) => c.say).join('')} label="Listen to the verse" />
          </section>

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
            const text = t.verses[verseKey]
            if (!text) return null
            return (
              <div key={t.id}>
                <dt>{t.name}</dt>
                <dd className={t.language === 'ja' ? 'jp' : 'scripture--en'}>
                  {t.language === 'ja' ? <RubyText source={text} furigana={settings.furigana} /> : text}
                </dd>
              </div>
            )
          })}
        </dl>
      </section>

      {containing.length > 0 && (
        <section className="stack stack--tight">
          <h3>Memorize</h3>
          {containing.map((p) => (
            <div key={p.id} className="btn-row btn-row--wrap">
              <Link className="btn" to={`/memorize/${p.id}/en`}>{p.title}: English</Link>
              <Link className="btn" to={`/memorize/${p.id}/ja`}>{p.title}: 日本語</Link>
            </div>
          ))}
        </section>
      )}
    </aside>
  )
}
