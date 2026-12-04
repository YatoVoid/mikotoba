export type SpeechLang = 'ja-JP' | 'en-US'

const supported = () => typeof window !== 'undefined' && 'speechSynthesis' in window

export function hasVoiceFor(lang: SpeechLang): boolean {
  if (!supported()) return false
  const prefix = lang.slice(0, 2)
  return window.speechSynthesis.getVoices().some((v) => v.lang.toLowerCase().startsWith(prefix))
}

export function onVoicesChanged(listener: () => void): () => void {
  if (!supported()) return () => {}
  window.speechSynthesis.addEventListener('voiceschanged', listener)
  return () => window.speechSynthesis.removeEventListener('voiceschanged', listener)
}

export function speak(text: string, lang: SpeechLang, rate: number) {
  if (!supported() || !text) return
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = lang
  utterance.rate = rate
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang.replace('_', '-').toLowerCase() === lang.toLowerCase())
    ?? window.speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2)))
  if (voice) utterance.voice = voice
  window.speechSynthesis.speak(utterance)
}
