import { useState, type FormEvent } from 'react'
import { isCorrectTyped, type TypedQuestion } from '../../domain/prompts'
import { romajiToHiragana } from '../../domain/romaji'
import { PromptView } from './PromptView'
import { SpeakButton } from '../SpeakButton'

interface Props {
  question: TypedQuestion
  onAnswer: (input: string) => void
  feedback: { input: string } | null
  onContinue: () => void
}

export function TypedView({ question, onAnswer, feedback, onContinue }: Props) {
  const [value, setValue] = useState('')
  const correct = feedback ? isCorrectTyped(question, feedback.input) : false

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (feedback) return onContinue()
    if (value.trim()) onAnswer(value)
  }

  return (
    <form className="question" onSubmit={submit}>
      <PromptView prompt={question.prompt} style={question.promptStyle} hint={question.hint} />
      <label className="visually-hidden" htmlFor="typed-answer">Your answer</label>
      <input
        id="typed-answer"
        className="typed"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        readOnly={feedback !== null}
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        autoFocus
        lang="ja"
      />
      {value && !feedback && <p className="muted small jp-ui" aria-live="off">{romajiToHiragana(value)}</p>}
      {feedback ? (
        <div className={`feedback ${correct ? 'feedback--good' : 'feedback--bad'}`} role="status">
          <p>
            {correct ? 'Correct.' : <>Answer: <strong className="jp-ui">{question.reveal}</strong></>}
            {question.why && <span className="muted"> {question.why}</span>}
          </p>
          <div className="btn-row">
            {question.speak && <SpeakButton text={question.speak} />}
            <button type="button" className="btn btn--primary" onClick={onContinue}>Continue</button>
          </div>
        </div>
      ) : (
        <button type="submit" className="btn btn--primary" disabled={!value.trim()}>Check</button>
      )}
    </form>
  )
}
