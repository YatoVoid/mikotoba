import { useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useSettings, useVoiceAvailable } from '../../app/settings'
import { SpeakButton } from '../../components/SpeakButton'
import { englishTranslations, japaneseTranslations, translations } from '../../content/bible'
import { glossaryInfo } from '../../content/bible/manifest'
import { db } from '../../db/schema'
import { createBackup, exportSnapshot, importSnapshot, restoreBackup } from '../../db/transfer'

import { OfflineSection } from './OfflineSection'

const DATE = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' })

export function SettingsPage() {
  const { settings, update } = useSettings()
  const jaVoice = useVoiceAvailable('ja-JP')
  const backups = useLiveQuery(() => db.backups.orderBy('createdAt').reverse().toArray(), []) ?? []
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const download = async () => {
    const snapshot = await exportSnapshot(Date.now())
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `mikotoba-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(link.href)
    setMessage({ text: 'Backup file downloaded.', error: false })
  }

  const upload = async (file: File | undefined) => {
    if (!file) return
    if (!window.confirm('Importing replaces all progress on this device. Continue?')) return
    const result = await importSnapshot(await file.text())
    setMessage(result.ok ? { text: `Imported ${result.cards} cards and ${result.lessons} lessons.`, error: false } : { text: result.error, error: true })
    if (fileInput.current) fileInput.current.value = ''
  }

  const restore = async (id: number) => {
    if (!window.confirm('Restoring replaces current progress with this backup. Continue?')) return
    const result = await restoreBackup(id)
    setMessage(result.ok ? { text: 'Backup restored.', error: false } : { text: result.error, error: true })
  }

  return (
    <div className="page">
      <div className="page__head"><h1>Settings</h1></div>

      <section className="stack stack--tight">
        <h2>Reading</h2>
        <label className="check"><input type="checkbox" checked={settings.furigana} onChange={(e) => void update('furigana', e.target.checked)} /> Show furigana above kanji</label>
        <label className="check"><input type="checkbox" checked={settings.showRomaji} onChange={(e) => void update('showRomaji', e.target.checked)} /> Show romaji next to pronunciations</label>
        <label className="field">
          <span>English translation</span>
          <select value={settings.englishTranslation} onChange={(e) => void update('englishTranslation', e.target.value)}>
            {englishTranslations.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Japanese translation</span>
          <select value={settings.japaneseTranslation} onChange={(e) => void update('japaneseTranslation', e.target.value)}>
            {japaneseTranslations.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Theme</span>
          <select value={settings.theme} onChange={(e) => void update('theme', e.target.value as typeof settings.theme)}>
            <option value="system">Match device</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </label>
      </section>

      <section className="stack stack--tight">
        <h2>Audio</h2>
        <p className="muted small">Speech comes from your browser. {jaVoice ? 'A Japanese voice is available.' : 'No Japanese voice was found, so Japanese audio is disabled.'}</p>
        <label className="field">
          <span>Speed: {settings.speechRate.toFixed(2)}x</span>
          <input type="range" min={0.5} max={1.5} step={0.05} value={settings.speechRate} onChange={(e) => void update('speechRate', Number(e.target.value))} />
        </label>
        <div className="btn-row"><SpeakButton text="はじめに かみ てんちを つくりたまえり" label="Test Japanese voice" /></div>
      </section>

      <section className="stack stack--tight">
        <h2>Sessions</h2>
        <label className="field">
          <span>Reviews per session: {settings.sessionSize}</span>
          <input type="range" min={5} max={100} step={5} value={settings.sessionSize} onChange={(e) => void update('sessionSize', Number(e.target.value))} />
        </label>
        <label className="field">
          <span>New verses per memorization session: {settings.newVersesPerSession}</span>
          <input type="range" min={1} max={10} step={1} value={settings.newVersesPerSession} onChange={(e) => void update('newVersesPerSession', Number(e.target.value))} />
        </label>
      </section>

      <OfflineSection />

      <section className="stack stack--tight">
        <h2>Your data</h2>
        <p className="muted small">Everything is stored on this device. Nothing is sent anywhere. Export a file to move to another device or keep a copy.</p>
        <div className="btn-row btn-row--wrap">
          <button type="button" className="btn" onClick={download}>Export JSON</button>
          <button type="button" className="btn" onClick={() => fileInput.current?.click()}>Import JSON</button>
          <button type="button" className="btn" onClick={async () => { await createBackup(Date.now()); setMessage({ text: 'Local backup saved.', error: false }) }}>Save local backup</button>
          <input ref={fileInput} type="file" accept="application/json,.json" className="visually-hidden" tabIndex={-1} onChange={(e) => void upload(e.target.files?.[0])} aria-label="Choose a backup file" />
        </div>
        {message && <p className={message.error ? 'error small' : 'small'} role="status">{message.text}</p>}
        <h3>Local backups</h3>
        <p className="muted small">A copy is saved automatically once a day when you open the app. The latest seven are kept in the browser.</p>
        {backups.length === 0 ? <p className="muted small">None yet.</p> : (
          <ul className="list" role="list">
            {backups.map((b) => (
              <li key={b.id} className="list__row">
                <span>{DATE.format(b.createdAt)}</span>
                <button type="button" className="btn btn--quiet" onClick={() => void restore(b.id!)}>Restore</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="stack stack--tight">
        <h2>Texts and credits</h2>
        <ul className="stack stack--tight" role="list">
          {translations.map((t) => (
            <li key={t.id}>
              <p><strong>{t.name}</strong></p>
              <p className="small muted">{t.license} <a href={t.source} target="_blank" rel="noreferrer">Source</a></p>
            </li>
          ))}
          <li>
            <p><strong>Pronunciations and word breaks</strong></p>
            <p className="small muted">Generated by software with MeCab and UniDic for Modern Literary Japanese (近代文語UniDic, NINJAL), licensed CC BY-NC-SA 4.0, and not checked by a person. <a href="https://clrd.ninjal.ac.jp/unidic/en/download_all_en.html" target="_blank" rel="noreferrer">Source</a></p>
          </li>
          <li>
            <p><strong>Dictionary meanings</strong></p>
            <p className="small muted">
              JMdict, copyright the Electronic Dictionary Research and Development Group, licensed{' '}
              <a href={glossaryInfo.licenceUrl} target="_blank" rel="noreferrer">{glossaryInfo.licence}</a>. Dictionary dated {glossaryInfo.jmdictDate}, {glossaryInfo.entries.toLocaleString('en')} entries used.
              Shown as the base word's meaning only, and not checked by a person. <a href={glossaryInfo.source} target="_blank" rel="noreferrer">JMdict project</a>
            </p>
          </li>
          <li>
            <p><strong>Stroke order</strong></p>
            <p className="small muted">KanjiVG, copyright Ulrich Apel, licensed CC BY-SA 3.0. <a href="https://kanjivg.tagaini.net" target="_blank" rel="noreferrer">kanjivg.tagaini.net</a></p>
          </li>
          <li>
            <p><strong>Spaced repetition</strong></p>
            <p className="small muted">FSRS via the open-source ts-fsrs library.</p>
          </li>
        </ul>
      </section>
    </div>
  )
}
