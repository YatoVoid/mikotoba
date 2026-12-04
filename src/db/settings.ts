import { z } from 'zod'
import type { MikotobaDb } from './schema'

export const settingsSchema = z.object({
  furigana: z.boolean().default(true),
  showRomaji: z.boolean().default(true),
  theme: z.enum(['system', 'light', 'dark']).default('system'),
  englishTranslation: z.string().default('web'),
  japaneseTranslation: z.string().default('bungo'),
  speechRate: z.number().min(0.5).max(1.5).default(0.85),
  sessionSize: z.number().int().min(5).max(100).default(20),
  newVersesPerSession: z.number().int().min(1).max(10).default(5),
})

export type Settings = z.infer<typeof settingsSchema>
export const defaultSettings: Settings = settingsSchema.parse({})

export async function loadSettings(database: MikotobaDb): Promise<Settings> {
  const rows = await database.settings.toArray()
  const stored = Object.fromEntries(rows.map((r) => [r.key, r.value]))
  const result = settingsSchema.safeParse(stored)
  if (result.success) return result.data
  const valid = Object.fromEntries(
    Object.entries(stored).filter(([key, value]) => {
      const field = settingsSchema.shape[key as keyof Settings]
      return field !== undefined && field.safeParse(value).success
    }),
  )
  return settingsSchema.parse(valid)
}

export async function saveSetting<K extends keyof Settings>(database: MikotobaDb, key: K, value: Settings[K]) {
  if (!settingsSchema.shape[key].safeParse(value).success) throw new Error(`Invalid value for setting ${key}`)
  await database.settings.put({ key, value })
}
