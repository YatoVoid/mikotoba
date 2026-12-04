import { useEffect, useState } from 'react'
import type { ChoiceQuestion } from '../../domain/prompts'
import { RubyText } from '../RubyText'
import { useSettings } from '../../app/settings'
import { PromptView } from './PromptView'
import { SpeakButton } from '../SpeakButton'

interface Props {
  question: ChoiceQuestion
  onAnswer: (picked: string) => void
  feedback: { picked: string } | null
  onContinue: () => void
}

export function ChoiceView({ question, onAnswer, feedback, onContinue }: Props) {
  const { settings } = useSettings()
  const [armed, setArmed] = useState(false)

  useEffect(() => {
    const timer = window.setTimeout(() => setArmed(true), 0)
    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!armed || (event.target as HTMLElement | null)?.closest('button')) return
      if (feedback) {
        if (event.key === 'Enter') onContinue()
        return
      }
      const index = Number(event.key) - 1
      const option = question.options[index]
      if (option !== undefined) onAnswer(option)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [armed, feedback, onAnswer, onContinue, question.options])

  return (
    <div className="question">
      <PromptView prompt={question.prompt} style={question.promptStyle} hint={question.hint} />
      {question.listen && <div className="btn-row"><SpeakButton text={question.listen} label="Play audio" /></div>}
      <ul className="choices" role="list">
        {question.options.map((option, i) => {
          const state = feedback
            ? option === question.answer ? 'is-correct' : option === feedback.picked ? 'is-wrong' : ''
            : ''
          return (
            <li key={option}>
              <button
                type="button"
                className={`choice ${state} ${question.optionStyle === 'japanese' ? 'choice--ja jp-ui' : ''}`}
                disabled={feedback !== null}
                onClick={() => onAnswer(option)}
              >
                <span className="choice__key" aria-hidden="true">{i + 1}</span>
                {question.optionStyle === 'japanese' ? <RubyText source={option} furigana={settings.furigana} /> : option}
              </button>
            </li>
          )
        })}
      </ul>
      {feedback && (
        <div className={`feedback ${feedback.picked === question.answer ? 'feedback--good' : 'feedback--bad'}`} role="status">
          <p>
            {feedback.picked === question.answer ? 'Correct.' : <>Answer: <strong>{question.answer}</strong></>}
            {question.why && <span className="muted"> {question.why}</span>}
          </p>
          <div className="btn-row">
            {question.speak && <SpeakButton text={question.speak} />}
            <button type="button" className="btn btn--primary" onClick={onContinue}>Continue</button>
          </div>
        </div>
      )}
    </div>
  )
}
