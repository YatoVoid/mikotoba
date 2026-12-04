import { useSettings } from '../../app/settings'
import { DictionaryWords, MachineNotice } from '../../components/MachineNotes'
import { RubyText } from '../../components/RubyText'
import { SpeakButton } from '../../components/SpeakButton'
import { kanaToRomaji } from '../../domain/romaji'
import { VerseText } from './VerseText'
import type { VerseModel } from './verseModel'

interface Props {
  model: VerseModel
  onContinue?: () => void
  continueLabel?: string
}

export function ReadVerse({ model, onContinue, continueLabel = 'Cover it and try' }: Props) {
  const { settings } = useSettings()
  const machine = model.units.some((u) => u.machine)
  const showsDictionary = machine && model.units.some((u) => u.words)
  return (
    <div className="stack">
      <VerseText model={model} />
      <div className="btn-row">
        <SpeakButton text={model.speakText} lang={model.language === 'ja' ? 'ja-JP' : 'en-US'} />
      </div>
      {model.language === 'ja' && (
        <table className="chunks">
          <thead>
            <tr><th scope="col">Text</th><th scope="col">Say</th>{!machine && <th scope="col">Meaning</th>}{showsDictionary && <th scope="col">Dictionary</th>}</tr>
          </thead>
          <tbody>
            {model.units.map((unit, i) => (
              <tr key={i}>
                <td className="jp"><RubyText source={unit.label} furigana={settings.furigana} /></td>
                <td>
                  <span className="jp-ui" lang="ja">{unit.say}</span>
                  {settings.showRomaji && <span className="muted small chunks__romaji">{kanaToRomaji(unit.say ?? '')}</span>}
                </td>
                {!machine && <td className="muted">{unit.gloss}</td>}
                {showsDictionary && <td><DictionaryWords words={unit.words} /></td>}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {machine && <MachineNotice showsDictionary={showsDictionary} />}
      {onContinue && <div className="btn-row"><button type="button" className="btn btn--primary" onClick={onContinue}>{continueLabel}</button></div>}
    </div>
  )
}
