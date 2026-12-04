import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { seed, verseCard } from './helpers'

test.describe('Bible reader', () => {
  test('shows parallel text, verse breakdown and translation comparison', async ({ page }) => {
    await page.goto('/#/bible/GEN/1')
    await expect(page.locator('.verse')).toHaveCount(5)
    await expect(page.getByText('This edition includes only part of the Bible: verses 1-5 of Genesis 1')).toBeVisible()
    await page.locator('.verse').first().click()
    const detail = page.getByLabel('Details for Genesis 1:1')
    await expect(detail.getByRole('heading', { name: 'Sentence breakdown' })).toBeVisible()
    await expect(detail.getByRole('cell', { name: 'created (honorific, completed)' })).toBeVisible()
    await expect(detail.getByText('King James Version')).toBeVisible()
    await expect(detail.getByText('In the beginning God created the heaven and the earth.')).toBeVisible()
    await expect(page).toHaveURL(/\?v=1$/)
  })

  test('furigana can be switched off and stays off after reload', async ({ page }) => {
    await page.goto('/#/bible/GEN/1')
    await expect(page.locator('.verse__ja rt').first()).toBeVisible()
    await page.getByLabel('Furigana').uncheck()
    await expect(page.locator('.verse__ja rt')).toHaveCount(0)
    await page.reload()
    await expect(page.locator('.verse')).toHaveCount(5)
    await expect(page.locator('.verse__ja rt')).toHaveCount(0)
  })

  test('go-to field navigates by reference and rejects unknown ones', async ({ page }) => {
    await page.goto('/#/bible/GEN/1')
    await page.getByLabel('Go to a passage').fill('John 3:16')
    await page.getByRole('button', { name: 'Go', exact: true }).click()
    await expect(page).toHaveURL(/#\/bible\/JHN\/3\?v=16/)
    await expect(page.getByLabel('Details for John 3:16')).toBeVisible()
    await page.getByLabel('Go to a passage').fill('Revelation 22')
    await page.getByRole('button', { name: 'Go', exact: true }).click()
    await expect(page.getByRole('alert')).toHaveText('That reference is not in this edition.')
  })

  test('switching the English translation changes the displayed text', async ({ page }) => {
    await page.goto('/#/bible/JHN/3?v=16')
    await expect(page.locator('.verse__en')).toContainText('only born Son')
    await page.getByLabel('English').selectOption('kjv')
    await expect(page.locator('.verse__en')).toContainText('only begotten Son')
  })
})

test.describe('Settings and data', () => {
  test('export produces a valid file and import restores it', async ({ page }) => {
    await seed(page, { lessons: ['hira-1'], cards: [verseCard('GEN.1.1', 'en', 5, 2)] })
    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Export JSON' }).click()
    const file = await download
    expect(file.suggestedFilename()).toMatch(/^mikotoba-\d{4}-\d{2}-\d{2}\.json$/)
    const content = JSON.parse(await (await import('node:fs/promises')).readFile((await file.path())!, 'utf8'))
    expect(content).toMatchObject({ app: 'mikotoba', schemaVersion: 1 })
    expect(content.lessons).toHaveLength(1)
    expect(content.cards).toHaveLength(1)

    page.once('dialog', (d) => void d.accept())
    await page.locator('input[type=file]').setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(content)) })
    await expect(page.getByText('Imported 1 cards and 1 lessons.')).toBeVisible()
  })

  test('import rejects files that are not backups and keeps existing data', async ({ page }) => {
    await seed(page, { lessons: ['hira-1'] })
    page.once('dialog', (d) => void d.accept())
    await page.locator('input[type=file]').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"hello": 1}') })
    await expect(page.getByText('The file is not a Mikotoba backup')).toBeVisible()
    await page.goto('/#/')
    await expect(page.getByText('1 of 42 lessons completed')).toBeVisible()
  })

  test('local backup can be saved and restored', async ({ page }) => {
    await seed(page, { lessons: ['hira-1'] })
    await page.getByRole('button', { name: 'Save local backup' }).click()
    await expect(page.getByText('Local backup saved.')).toBeVisible()
    await seed(page, { lessons: ['hira-1', 'hira-2'] })
    await page.getByRole('button', { name: 'Save local backup' }).click()
    page.once('dialog', (d) => void d.accept())
    await page.getByRole('button', { name: 'Restore' }).last().click()
    await expect(page.getByText('Backup restored.')).toBeVisible()
    await page.goto('/#/')
    await expect(page.getByText('1 of 42 lessons completed')).toBeVisible()
  })

  test('theme setting applies and persists', async ({ page }) => {
    await page.goto('/#/settings')
    await page.getByLabel('Theme').selectOption('dark')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  })
})

test.describe('Offline', () => {
  test('the installed app works with no network', async ({ page, context }) => {
    await page.goto('/')
    await page.evaluate(() => navigator.serviceWorker.ready)
    await page.reload()
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
    await context.setOffline(true)
    await page.goto('/#/bible/GEN/1')
    await page.reload()
    await expect(page.locator('.verse')).toHaveCount(5)
    const fontsReady = await page.evaluate(async () => {
      await document.fonts.ready
      await document.fonts.load('24px "Noto Serif JP"', '神元始')
      return document.fonts.check('24px "Noto Serif JP"', '神元始')
    })
    expect(fontsReady).toBe(true)
    await page.goto('/#/learn/hira-1')
    await expect(page.getByRole('heading', { name: 'Vowels: あ い う え お' })).toBeVisible()
    await context.setOffline(false)
  })
})

test.describe('Accessibility', () => {
  const routes = ['/', '/learn', '/learn/hira-1', '/bible/GEN/1?v=1', '/progress', '/settings', '/memorize/gen-1-1-5/en', '/learn/copula']
  for (const theme of ['light', 'dark'] as const) {
    test(`no axe violations in ${theme} theme`, async ({ page }) => {
      await page.goto('/#/settings')
      await page.getByLabel('Theme').selectOption(theme)
      for (const route of routes) {
        await page.goto(`/#${route}`)
        await page.waitForTimeout(300)
        const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
        expect(results.violations.map((v) => `${route}: ${v.id} (${v.nodes.length}) ${v.nodes[0]?.html.slice(0, 120)}`)).toEqual([])
      }
    })
  }
})
