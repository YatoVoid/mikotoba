import { expect, test, type Page } from '@playwright/test'
import { arrangeUnits, verseModel, isTileCorrect } from '../src/features/memorize/verseModel'
import { pickBlanks, normalizeWord } from '../src/domain/recall'
import { romajiToHiragana, kanaToRomaji } from '../src/domain/romaji'
import { loadVerseData, seed, tilePlain, verseCard } from './helpers'

test.beforeAll(() => loadVerseData(['GEN', 'JHN', 'PSA', 'ROM']))

const choice = { englishTranslation: 'web', japaneseTranslation: 'bungo' }
const hiraganaBasics = Array.from({ length: 10 }, (_, i) => `hira-${i + 1}`)

async function clickTileWithText(page: Page, container: string, plain: string, language: 'en' | 'ja') {
  const tiles = page.locator(`${container} button.tile:not([disabled])`)
  const count = await tiles.count()
  for (let i = 0; i < count; i++) {
    const text = await tiles.nth(i).evaluate(tilePlain)
    const same = language === 'en' ? normalizeWord(text) === normalizeWord(plain) : text === plain
    if (same) {
      await tiles.nth(i).click()
      return
    }
  }
  throw new Error(`No tile for ${plain}`)
}

async function answerFeedback(page: Page, expected: RegExp) {
  await expect(page.getByRole('status')).toContainText(expected)
  await page.getByRole('button', { name: 'Continue' }).click()
}

test.describe('English memorization', () => {
  test('first session reads then fills gaps for every verse, and saves progress', async ({ page }) => {
    await page.goto('/#/memorize/gen-1-1-5/en')
    await page.getByRole('button', { name: 'Start memorizing' }).click()
    for (let n = 1; n <= 5; n++) {
      const key = `GEN.1.${n}`
      await expect(page.getByText('Read it carefully first')).toBeVisible()
      await page.getByRole('button', { name: 'Cover it and try' }).click()
      await expect(page.getByText('Level 1 of 5: Fill the gaps')).toBeVisible()
      const model = verseModel(key, 'en', choice)!
      for (const index of pickBlanks(model.units.map((u) => u.plain), 1, `${key}:en:1`)) {
        await clickTileWithText(page, '.bank', model.units[index]!.plain, 'en')
      }
      await page.getByRole('button', { name: 'Check' }).click()
      await answerFeedback(page, /Correct\./)
    }
    await expect(page.getByText('5 verses practised')).toBeVisible()
    await page.goto('/#/progress')
    await expect(page.getByRole('heading', { name: 'English verses' })).toBeVisible()
    await expect(page.locator('.track', { hasText: 'English verses' })).toContainText('5 verses started')
    await page.reload()
    await expect(page.locator('.track', { hasText: 'English verses' })).toContainText('5 verses started')
  })

  test('a wrong answer is graded as failed and shown with the right verse', async ({ page }) => {
    await page.goto('/#/memorize/jhn-3-16/en')
    await page.getByRole('button', { name: 'Start memorizing' }).click()
    await page.getByRole('button', { name: 'Cover it and try' }).click()
    const tiles = page.locator('.bank button.tile')
    const total = await tiles.count()
    for (let i = 0; i < total; i++) {
      const tile = tiles.nth(i)
      if (await tile.isEnabled()) await tile.click()
      if (await page.getByRole('button', { name: 'Check' }).isEnabled()) break
    }
    await page.getByRole('button', { name: 'Check' }).click()
    const status = page.getByRole('status')
    await expect(status).toContainText(/\d+%/)
    await expect(status).toContainText('For God so loved the world')
  })

  test('level 2 reconstruct accepts the correct order', async ({ page }) => {
    await seed(page, { cards: [verseCard('GEN.1.1', 'en', 3, 2)] })
    await page.goto('/#/memorize/gen-1-1-5/en')
    await page.getByRole('button', { name: 'Continue memorizing' }).click()
    await expect(page.getByText('Level 2 of 5: Reconstruct')).toBeVisible()
    const model = verseModel('GEN.1.1', 'en', choice)!
    for (const unit of arrangeUnits(model)) {
      const tiles = page.locator('ul[aria-label="Pieces"] button.tile:not([disabled])')
      const count = await tiles.count()
      for (let i = 0; i < count; i++) {
        const text = await tiles.nth(i).evaluate(tilePlain)
        if (isTileCorrect(unit, { label: text, plain: text, accepted: [] }, 'en')) { await tiles.nth(i).click(); break }
      }
    }
    await page.getByRole('button', { name: 'Check' }).click()
    await answerFeedback(page, /Correct\./)
  })

  test('level 3 typed gaps and level 5 full recitation', async ({ page }) => {
    await seed(page, { cards: [verseCard('GEN.1.1', 'en', 10, 3), verseCard('GEN.1.2', 'en', 60, 6)] })
    await page.goto('/#/memorize/gen-1-1-5/en')
    await page.getByRole('button', { name: 'Continue memorizing' }).click()

    await expect(page.getByText('Level 3 of 5: Type the gaps')).toBeVisible()
    const first = verseModel('GEN.1.1', 'en', choice)!
    const blanks = pickBlanks(first.units.map((u) => u.plain), 3, 'GEN.1.1:en:3')
    for (const [n, index] of blanks.entries()) await page.getByLabel(`Gap ${n + 1}`).fill(first.units[index]!.plain)
    await page.getByRole('button', { name: 'Check' }).click()
    await answerFeedback(page, /Correct\./)

    await expect(page.getByText('Level 5 of 5: Recite')).toBeVisible()
    const second = verseModel('GEN.1.2', 'en', choice)!
    await page.getByLabel('The verse').fill(second.fullText.toLowerCase())
    await page.getByRole('button', { name: 'Check' }).click()
    await answerFeedback(page, /Correct\./)
  })
})

async function fillGapsForVerse(page: Page, key: string) {
  await expect(page.getByText('Read it carefully first')).toBeVisible()
  await page.getByRole('button', { name: 'Cover it and try' }).click()
  const model = verseModel(key, 'en', choice)!
  for (const index of pickBlanks(model.units.map((u) => u.plain), 1, `${key}:en:1`)) {
    await clickTileWithText(page, '.bank', model.units[index]!.plain, 'en')
  }
  await page.getByRole('button', { name: 'Check' }).click()
  await answerFeedback(page, /Correct\./)
}

test.describe('Long passages', () => {
  const keys = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => `ROM.8.${from + i}`)

  test('new verses come in small batches, then the next range is offered', async ({ page }) => {
    await page.goto('/#/memorize/ROM-8-28-34/en')
    await expect(page.getByTestId('passage-progress')).toHaveText('0 of 7 verses started, 0 known')
    await expect(page.locator('details.verse-block--compact')).toHaveCount(7)
    await expect(page.getByText('2 new verses are held back')).toBeVisible()
    await page.getByRole('button', { name: 'Start memorizing' }).click()
    for (const key of keys(28, 32)) await fillGapsForVerse(page, key)
    await expect(page.getByText('5 verses practised')).toBeVisible()
    await expect(page.getByText('5 of 7 verses in this passage started')).toBeVisible()
    await page.getByRole('button', { name: 'Learn the next 2 verses' }).click()
    for (const key of keys(33, 34)) await fillGapsForVerse(page, key)
    await expect(page.getByText('2 verses practised')).toBeVisible()
    await expect(page.getByRole('button', { name: /Learn the next/ })).toHaveCount(0)
    await page.getByRole('link', { name: 'Next: Romans 8:35-39' }).click()
    await expect(page).toHaveURL(/#\/memorize\/ROM-8-35-39\/en$/)
    await expect(page.getByTestId('passage-progress')).toHaveText('0 of 5 verses started, 0 known')
  })

  test('the reader shows chapter progress and a state on each started verse', async ({ page }) => {
    await seed(page, { cards: [verseCard('ROM.8.28', 'en', 40, 4), verseCard('ROM.8.29', 'en', 1, 1), verseCard('ROM.8.35', 'ja', 40, 4)] })
    await page.goto('/#/bible/ROM/8')
    await expect(page.locator('.chapter-progress')).toContainText('English 2 of 39 verses started, 2 known')
    await expect(page.locator('.chapter-progress')).toContainText('日本語 1 of 39 verses started, 1 known')
    await expect(page.getByRole('button', { name: /^Verse 28\./ })).toContainText('English: known')
    await expect(page.getByRole('button', { name: /^Verse 35\./ })).toContainText('Japanese: known')
    await expect(page.getByRole('button', { name: /^Verse 35\./ })).not.toContainText('English:')
    await expect(page.getByRole('button', { name: /^Verse 30\./ })).not.toContainText('English:')
  })

  test('the new-verses setting limits a session', async ({ page }) => {
    await page.goto('/#/settings')
    await page.getByLabel(/New verses per memorization session/).fill('2')
    await page.goto('/#/memorize/ROM-8-28-34/en')
    await expect(page.getByText('5 new verses are held back')).toBeVisible()
    await page.getByRole('button', { name: 'Start memorizing' }).click()
    for (const key of keys(28, 29)) await fillGapsForVerse(page, key)
    await expect(page.getByText('2 verses practised')).toBeVisible()
  })
})

test.describe('Any passage', () => {
  test('an ad hoc range from another book can be memorized in English', async ({ page }) => {
    await page.goto('/#/memorize/ROM-8-28-30/en')
    await expect(page.getByRole('heading', { name: 'Romans 8:28-30' })).toBeVisible()
    await page.getByRole('button', { name: 'Start memorizing' }).click()
    await page.getByRole('button', { name: 'Cover it and try' }).click()
    const key = 'ROM.8.28'
    const model = verseModel(key, 'en', choice)!
    for (const index of pickBlanks(model.units.map((u) => u.plain), 1, `${key}:en:1`)) {
      await clickTileWithText(page, '.bank', model.units[index]!.plain, 'en')
    }
    await page.getByRole('button', { name: 'Check' }).click()
    await answerFeedback(page, /Correct\./)
    await page.goto('/#/progress')
    await expect(page.locator('.track', { hasText: 'English verses' })).toContainText('1 verse started')
  })

  test('an ad hoc range works in Japanese with machine readings', async ({ page }) => {
    await seed(page, { lessons: hiraganaBasics })
    await page.goto('/#/memorize/ROM-8-28-28/ja')
    await expect(page.getByText(/generated by software and have not been checked/i).first()).toBeVisible()
    await page.getByRole('button', { name: 'Start memorizing' }).click()
    await page.getByRole('button', { name: 'Cover it and try' }).click()
    const key = 'ROM.8.28'
    const model = verseModel(key, 'ja', choice)!
    for (const index of pickBlanks(model.units.map((u) => u.plain), 1, `${key}:ja:1`)) {
      await clickTileWithText(page, '.bank', model.units[index]!.plain, 'ja')
    }
    await page.getByRole('button', { name: 'Check' }).click()
    await answerFeedback(page, /Correct\./)
  })

  test('the Japanese reading step shows dictionary meanings with their attribution', async ({ page }) => {
    await seed(page, { lessons: hiraganaBasics })
    await page.goto('/#/memorize/ROM-8-28-28/ja')
    await expect(page.locator('th', { hasText: 'Dictionary' })).toHaveCount(1)
    await expect(page.getByText('god; deity').first()).toBeVisible()
    await expect(page.getByRole('link', { name: 'JMdict' })).toBeVisible()
    await expect(page.locator('th', { hasText: 'Meaning' })).toHaveCount(0)
  })

  test('rejects ranges that do not exist', async ({ page }) => {
    await page.goto('/#/memorize/ROM-8-30-28/en')
    await expect(page.getByText(/not found|does not exist|no such/i).first()).toBeVisible()
  })
})

test.describe('Japanese memorization', () => {
  test('is locked until basic hiragana is done', async ({ page }) => {
    await page.goto('/#/memorize/gen-1-1-5/ja')
    await expect(page.getByText('Japanese memorization unlocks after the first ten hiragana lessons')).toBeVisible()
  })

  test('reading step shows ruby, pronunciation and meaning, then gap fill works', async ({ page }) => {
    await seed(page, { lessons: hiraganaBasics })
    await page.goto('/#/memorize/gen-1-1-5/ja')
    await expect(page.locator('ruby').first()).toBeVisible()
    await page.getByRole('button', { name: 'Start memorizing' }).click()
    await expect(page.getByRole('cell', { name: 'in the beginning' })).toBeVisible()
    await page.getByRole('button', { name: 'Cover it and try' }).click()
    const key = 'GEN.1.1'
    const model = verseModel(key, 'ja', choice)!
    for (const index of pickBlanks(model.units.map((u) => u.plain), 1, `${key}:ja:1`)) {
      await clickTileWithText(page, '.bank', model.units[index]!.plain, 'ja')
    }
    await page.getByRole('button', { name: 'Check' }).click()
    await answerFeedback(page, /Correct\./)
  })

  test('typed gaps accept romaji for modern pronunciation or historical spelling', async ({ page }) => {
    await seed(page, { lessons: hiraganaBasics, cards: [verseCard('GEN.1.1', 'ja', 10, 3)] })
    await page.goto('/#/memorize/gen-1-1-5/ja')
    await page.getByRole('button', { name: 'Continue memorizing' }).click()
    await expect(page.getByText('Level 3 of 5: Type the gaps')).toBeVisible()
    const model = verseModel('GEN.1.1', 'ja', choice)!
    const blanks = pickBlanks(model.units.map((u) => u.plain), 3, 'GEN.1.1:ja:3')
    for (const [n, index] of blanks.entries()) {
      await page.getByLabel(`Gap ${n + 1}`).fill(kanaToRomaji(model.units[index]!.say ?? ''))
    }
    await page.getByRole('button', { name: 'Check' }).click()
    await answerFeedback(page, /Correct\./)
  })

  test('full recitation in romaji is scored against the pronunciation', async ({ page }) => {
    await seed(page, { lessons: hiraganaBasics, cards: [verseCard('JHN.1.1', 'ja', 60, 6)] })
    await page.goto('/#/memorize/jhn-1-1-5/ja')
    await page.getByRole('button', { name: 'Continue memorizing' }).click()
    await expect(page.getByText('Level 5 of 5: Recite')).toBeVisible()
    const model = verseModel('JHN.1.1', 'ja', choice)!
    await page.getByLabel('The verse').fill(kanaToRomaji(model.speakText.replace(/[、。]/g, '')))
    await expect(page.locator('.jp-ui').first()).toContainText(romajiToHiragana(kanaToRomaji('はじめ')).slice(0, 2))
    await page.getByRole('button', { name: 'Check' }).click()
    await answerFeedback(page, /Correct\./)
  })

  test('practice modes run without changing the schedule', async ({ page }) => {
    await seed(page, { lessons: hiraganaBasics })
    await page.goto('/#/memorize/jhn-3-16/ja')
    await page.getByRole('button', { name: 'Japanese to English' }).click()
    await expect(page.locator('.prompt__japanese')).toBeVisible()
    await page.getByRole('button', { name: /For God so loved the world/ }).click()
    await page.getByRole('status').waitFor()
    await page.getByRole('button', { name: 'Continue' }).click()
    await expect(page.getByRole('heading', { name: 'John 3:16' }).first()).toBeVisible()
    await page.goto('/#/progress')
    await expect(page.locator('.track', { hasText: 'Japanese verses' })).toContainText('0 verses started')
  })
})
