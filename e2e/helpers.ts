import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, type Page } from '@playwright/test'
import { setDataLoader } from '../src/content/bible/store'
import { loadScripture } from '../src/test-helpers'
import { kanaByChar } from '../src/content/kana'
import { kanaToRomaji } from '../src/domain/romaji'

export const romajiOfGlyph = (glyph: string) => kanaByChar.get(glyph)?.romaji ?? kanaToRomaji(glyph)

async function clickIfVisible(page: Page, name: string | RegExp): Promise<boolean> {
  const button = page.getByRole('button', { name, exact: typeof name === 'string' }).first()
  if (!(await button.isVisible().catch(() => false))) return false
  return button.click({ timeout: 1500 }).then(() => true, () => false)
}

export async function completeLesson(page: Page, id: string) {
  await page.goto(`/#/learn/${id}`)
  for (let guard = 0; guard < 400; guard++) {
    if (await page.getByRole('heading', { name: 'Lesson complete' }).isVisible()) return
    if (await clickIfVisible(page, 'Continue')) continue
    if (await clickIfVisible(page, 'Start practice')) continue
    if (await clickIfVisible(page, 'Next')) continue
    if (await clickIfVisible(page, 'Show answer')) {
      await page.getByRole('button', { name: /^Good/ }).click()
      continue
    }
    const glyph = page.locator('.prompt__glyph')
    const japanese = page.locator('.prompt__japanese')
    const typed = page.locator('#typed-answer')
    if (await typed.isVisible().catch(() => false)) {
      if (await typed.evaluate((el) => (el as HTMLInputElement).readOnly).catch(() => true)) {
        await clickIfVisible(page, 'Continue')
        continue
      }
      const prompt = (await (await glyph.isVisible() ? glyph : japanese).textContent()) ?? ''
      await typed.fill(romajiOfGlyph(prompt.trim()))
      await typed.press('Enter')
      continue
    }
    if (await glyph.isVisible().catch(() => false)) {
      const romaji = romajiOfGlyph(((await glyph.textContent()) ?? '').trim())
      await page.getByRole('button', { name: romaji, exact: true }).click()
      continue
    }
    await page.waitForTimeout(25)
  }
  throw new Error(`Lesson ${id} did not finish`)
}

export const hiraganaBasics = Array.from({ length: 10 }, (_, i) => `hira-${i + 1}`)

export async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow).toBeLessThanOrEqual(1)
}

interface SeedCard {
  id: string
  track: string
  facet: 'recognition' | 'recall'
  subject: string
  stability: number
  reps: number
}

export async function seed(page: Page, options: { lessons?: string[]; cards?: SeedCard[] }) {
  const now = Date.now()
  const snapshot = {
    app: 'mikotoba',
    schemaVersion: 1,
    exportedAt: now,
    cards: (options.cards ?? []).map((c) => ({
      ...c, createdAt: now - 1e9, due: now - 1000, difficulty: 5, scheduled_days: Math.round(c.stability),
      learning_steps: 0, lapses: 0, state: 2, last_review: now - 1e8,
    })),
    logs: [],
    lessons: (options.lessons ?? []).map((id) => ({ id, completedAt: now - 1e9 })),
    settings: [],
  }
  page.once('dialog', (d) => void d.accept())
  await page.goto('/#/settings')
  await page.locator('input[type=file]').setInputFiles({
    name: 'seed.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(snapshot)),
  })
  await expect(page.getByText(/Imported \d+ cards/)).toBeVisible()
}

export const verseCard = (key: string, language: 'en' | 'ja', stability: number, reps: number): SeedCard => ({
  id: `verse-${language}:${key}:recite`, track: `verse-${language}`, facet: 'recall', subject: key, stability, reps,
})

export const tilePlain = (el: Element) => {
  const clone = el.cloneNode(true) as Element
  clone.querySelectorAll('rt, rp').forEach((n) => n.remove())
  return clone.textContent?.trim() ?? ''
}

export async function loadVerseData(books: string[]) {
  setDataLoader(async (path) => JSON.parse(await readFile(join(process.cwd(), 'public', 'data', `${path}.json`), 'utf8')))
  await loadScripture(books)
}
