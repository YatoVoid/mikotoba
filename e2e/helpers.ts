import { expect, type Page } from '@playwright/test'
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
