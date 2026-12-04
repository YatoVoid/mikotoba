import { expect, test } from '@playwright/test'
import { completeLesson, expectNoHorizontalOverflow } from './helpers'

test('completing a hiragana lesson persists across a reload and creates reviews', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-03-01T09:00:00'))
  await page.goto('/')
  await expect(page.getByText('0 of 42 lessons completed')).toBeVisible()

  await completeLesson(page, 'hira-1')
  await expect(page.getByText('The items from this lesson now appear in your reviews.')).toBeVisible()

  await page.reload()
  await page.goto('/#/')
  await expect(page.getByText('1 of 42 lessons completed')).toBeVisible()
  await expect(page.getByText('No reviews due')).toBeVisible()

  await page.clock.setFixedTime(new Date('2026-03-01T11:00:00'))
  await page.goto('/#/')
  await page.reload()
  await expect(page.getByRole('heading', { name: /\d+ reviews due/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /Today/ })).toContainText(/\d+/)
})

test('the review session scores answers and schedules cards', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-03-01T09:00:00'))
  await page.goto('/')
  await completeLesson(page, 'hira-1')
  await page.clock.setFixedTime(new Date('2026-03-01T11:00:00'))
  await page.goto('/#/review')
  await page.reload()
  await expect(page.getByRole('progressbar')).toBeVisible()

  for (let i = 0; i < 40; i++) {
    if (await page.getByRole('heading', { name: 'Session complete' }).isVisible()) break
    const draw = page.getByRole('button', { name: 'Show answer' })
    if (await draw.isVisible().catch(() => false)) {
      await draw.click()
      await expect(page.getByRole('button', { name: /^Good/ })).toContainText(/\d+(m|h|d)/)
      await page.getByRole('button', { name: /^Good/ }).click()
      continue
    }
    const cont = page.getByRole('button', { name: 'Continue' })
    if (await cont.isVisible().catch(() => false)) { await cont.click(); continue }
    const typed = page.locator('#typed-answer')
    if (await typed.isVisible().catch(() => false)) {
      const glyph = ((await page.locator('.prompt__glyph').textContent()) ?? '').trim()
      const { romajiOfGlyph } = await import('./helpers')
      await typed.fill(romajiOfGlyph(glyph))
      await typed.press('Enter')
      continue
    }
    const glyph = page.locator('.prompt__glyph')
    if (await glyph.isVisible().catch(() => false)) {
      const { romajiOfGlyph } = await import('./helpers')
      await page.getByRole('button', { name: romajiOfGlyph(((await glyph.textContent()) ?? '').trim()), exact: true }).click()
    }
  }
  await expect(page.getByRole('heading', { name: 'Session complete' })).toBeVisible()
  await page.goto('/#/')
  await expect(page.getByText('No reviews due')).toBeVisible()
})

test('keyboard: number keys answer a multiple-choice question and Enter continues', async ({ page }) => {
  await page.goto('/#/learn/hira-1')
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Start practice' }).click()
  await expect(page.locator('.choice').first()).toBeVisible()
  await page.keyboard.press('1')
  await expect(page.getByRole('status')).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page.getByText(/^2 \/ /)).toBeVisible()
})

test('locked lessons stay locked', async ({ page }) => {
  await page.goto('/#/learn/hira-3')
  await expect(page.getByText('This lesson is locked')).toBeVisible()
  await page.goto('/#/learn/kata-1')
  await expect(page.getByText('This lesson is locked')).toBeVisible()
})

test('layout does not overflow on any main screen', async ({ page }) => {
  for (const route of ['/', '/learn', '/bible/GEN/1', '/progress', '/settings', '/learn/hira-1']) {
    await page.goto(`/#${route}`)
    await expectNoHorizontalOverflow(page)
  }
})
