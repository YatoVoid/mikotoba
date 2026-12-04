import { RubyText } from '../RubyText'
import { useSettings } from '../../app/settings'

interface Props {
  prompt: string
  style: 'glyph' | 'japanese' | 'text'
  hint?: string
}

export function PromptView({ prompt, style, hint }: Props) {
  const { settings } = useSettings()
  return (
    <div className="prompt">
      {style === 'glyph' && <p className="prompt__glyph jp-ui" lang="ja">{prompt}</p>}
      {style === 'japanese' && (
        <p className="prompt__japanese jp">
          <RubyText source={prompt} furigana={settings.furigana} />
        </p>
      )}
      {style === 'text' && <p className="prompt__text">{prompt}</p>}
      {hint && <p className="prompt__hint muted">{hint}</p>}
    </div>
  )
}
