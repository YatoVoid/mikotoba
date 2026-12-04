import { expect, test } from '@playwright/test'

test.describe('Search', () => {
  test('finds a verse by words and opens it in the reader', async ({ page }) => {
    await page.goto('/#/search')
    await page.getByLabel('Translation').selectOption('kjv')
    await page.getByLabel('Search text').fill('only begotten everlasting')
    await page.getByRole('button', { name: 'Search', exact: true }).click()
    await expect(page.getByRole('status')).toContainText(/verses? match/, { timeout: 30_000 })
    const result = page.getByRole('link', { name: /^John 3:16/ })
    await expect(result).toBeVisible()
    await expect(result.locator('mark').first()).toBeVisible()
    await result.click()
    await expect(page).toHaveURL(/#\/bible\/JHN\/3\?v=16$/)
    await expect(page.getByLabel('Details for John 3:16')).toBeVisible()
  })

  test('quoted phrases and scope narrow the results', async ({ page }) => {
    await page.goto('/#/search?t=kjv&q=%22only%20begotten%20Son%22&s=nt')
    await expect(page.getByRole('status')).toContainText(/verses? match/, { timeout: 30_000 })
    await expect(page.getByRole('link', { name: /^John 3:16/ })).toBeVisible()
    await expect(page.getByRole('link', { name: /^Genesis/ })).toHaveCount(0)
    await page.getByLabel('Where').selectOption('GEN')
    await expect(page.getByRole('status')).toHaveText('No verses match.')
  })

  test('whole words excludes longer words', async ({ page }) => {
    await page.goto('/#/search?t=web&q=lov&s=JHN')
    await expect(page.getByRole('status')).toContainText(/verses? match/, { timeout: 30_000 })
    await page.getByLabel('Whole words').click()
    await expect(page.getByLabel('Whole words')).toBeChecked()
    await expect(page.getByRole('status')).toHaveText('No verses match.')
  })

  test('Japanese search matches kanji and the printed furigana', async ({ page }) => {
    await page.goto('/#/search?t=bungo&q=%E5%A4%A9%E5%9C%B0&s=GEN')
    await expect(page.getByRole('status')).toContainText(/verses? match/, { timeout: 30_000 })
    await expect(page.getByRole('link', { name: /^Genesis 1:1/ })).toBeVisible()
    await page.getByLabel('Search text').fill('てんち')
    await page.getByRole('button', { name: 'Search', exact: true }).click()
    const first = page.getByRole('link', { name: /^Genesis 1:1/ })
    await expect(first).toBeVisible()
    await expect(first.locator('mark').first()).toHaveText('天地')
    await expect(page.locator('.result ruby')).toHaveCount(0)
  })

  test('reports an empty result and offers a reference shortcut', async ({ page }) => {
    await page.goto('/#/search?t=web&q=xyzzyqq')
    await expect(page.getByRole('status')).toHaveText('No verses match.', { timeout: 30_000 })
    await page.getByLabel('Search text').fill('John 3:16')
    await page.getByRole('button', { name: 'Search', exact: true }).click()
    await expect(page.getByRole('link', { name: 'Go to John 3:16' })).toHaveAttribute('href', '#/bible/JHN/3?v=16')
  })

  test('the query and options survive a reload', async ({ page }) => {
    await page.goto('/#/search?t=asv&q=beloved&s=1JN')
    await expect(page.getByRole('status')).toContainText(/verses? match/, { timeout: 30_000 })
    await page.reload()
    await expect(page.getByLabel('Search text')).toHaveValue('beloved')
    await expect(page.getByLabel('Translation')).toHaveValue('asv')
    await expect(page.getByRole('status')).toContainText(/verses? match/, { timeout: 30_000 })
  })

  test('long result lists are paged', async ({ page }) => {
    await page.goto('/#/search?t=web&q=the')
    await expect(page.getByRole('status')).toContainText('verses match', { timeout: 60_000 })
    await expect(page.locator('.result')).toHaveCount(100)
    await page.getByRole('button', { name: /^Show 100 more/ }).click()
    await expect(page.locator('.result')).toHaveCount(200)
  })

  test('a book from the Bible reader links to search', async ({ page }) => {
    await page.goto('/#/bible/GEN/1')
    await page.getByRole('link', { name: 'Search the text' }).click()
    await expect(page).toHaveURL(/#\/search/)
    await expect(page.getByRole('heading', { name: 'Search' })).toBeVisible()
  })
})
