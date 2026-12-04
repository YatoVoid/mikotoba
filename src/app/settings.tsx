import { createContext, useCallback, useContext, useEffect, useSyncExternalStore, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/schema'
import { defaultSettings, loadSettings, saveSetting, type Settings } from '../db/settings'
import { hasVoiceFor, onVoicesChanged, type SpeechLang } from '../lib/speech'

interface SettingsContextValue {
  settings: Settings
  update: <K extends keyof Settings>(key: K, value: Settings[K]) => Promise<void>
}

const SettingsContext = createContext<SettingsContextValue | null>(null)

export function SettingsProvider({ children }: { children: ReactNode }) {
  const stored = useLiveQuery(() => loadSettings(db), [])
  const settings = stored ?? defaultSettings
  const update = useCallback(<K extends keyof Settings>(key: K, value: Settings[K]) => saveSetting(db, key, value), [])

  useEffect(() => {
    const dark = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const resolved = settings.theme === 'system' ? (dark.matches ? 'dark' : 'light') : settings.theme
      document.documentElement.dataset.theme = resolved
    }
    apply()
    dark.addEventListener('change', apply)
    return () => dark.removeEventListener('change', apply)
  }, [settings.theme])

  return <SettingsContext.Provider value={{ settings, update }}>{children}</SettingsContext.Provider>
}

export function useSettings(): SettingsContextValue {
  const value = useContext(SettingsContext)
  if (!value) throw new Error('useSettings must be used inside SettingsProvider')
  return value
}

export function useVoiceAvailable(lang: SpeechLang): boolean {
  return useSyncExternalStore(onVoicesChanged, () => hasVoiceFor(lang), () => false)
}
