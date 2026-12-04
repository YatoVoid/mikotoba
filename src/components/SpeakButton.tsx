import { useSettings, useVoiceAvailable } from '../app/settings'
import { speak, type SpeechLang } from '../lib/speech'

interface Props {
  text: string
  lang?: SpeechLang
  label?: string
}

export function SpeakButton({ text, lang = 'ja-JP', label = 'Listen' }: Props) {
  const { settings } = useSettings()
  const available = useVoiceAvailable(lang)
  return (
    <button
      type="button"
      className="btn btn--quiet"
      disabled={!available}
      title={available ? undefined : `This browser has no ${lang === 'ja-JP' ? 'Japanese' : 'English'} voice installed`}
      onClick={() => speak(text, lang, settings.speechRate)}
    >
      {label}
    </button>
  )
}
