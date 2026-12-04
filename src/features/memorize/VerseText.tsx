import { RubyText } from '../../components/RubyText'
import { useSettings } from '../../app/settings'
import type { VerseModel, VerseUnit } from './verseModel'

interface Props {
  model: VerseModel
  mark?: (unit: VerseUnit, index: number) => string | undefined
}

export function VerseText({ model, mark }: Props) {
  const { settings } = useSettings()
  if (model.language === 'en') {
    return (
      <p className="scripture scripture--en">
        {model.units.map((unit, i) => (
          <span key={i} className={mark?.(unit, i)}>{unit.label} </span>
        ))}
      </p>
    )
  }
  return (
    <p className="scripture scripture--ja jp">
      {model.units.map((unit, i) => (
        <span key={i} className={mark?.(unit, i)}>
          <RubyText source={unit.label} furigana={settings.furigana} />
        </span>
      ))}
    </p>
  )
}
