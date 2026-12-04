# Architecture

## Layers

```
content/   static data: kana, vocabulary, grammar units, kanji, scripture, stroke paths
domain/    pure logic: scheduling, grading, cloze, queue, curriculum, progress, romaji
db/        Dexie schema, repository functions, export/import, backups, settings
features/  one folder per screen, React components only
components shared UI: drill runner, ruby text, stroke order, draw pad
```

`domain/` and `content/` have no React or browser dependencies, so they run under plain Vitest. Anything that touches IndexedDB takes the database as a parameter, so tests use a fresh `fake-indexeddb` instance per test.

## Cards and scheduling

A card is one thing to remember, with its own FSRS state. Its id is `track:subject:kind`, for example `hiragana:か:type` or `verse-ja:GEN.1.1:recite`.

- `track` is one of hiragana, katakana, vocabulary, kanji, grammar, verse-en, verse-ja.
- `facet` is `recognition` (choose from options) or `recall` (type or write). Progress reports them separately.
- Cards are created when a lesson is completed or a passage session starts. Lesson drills give each card its first review.
- `domain/scheduler.ts` wraps `ts-fsrs` and stores states as plain numbers (dates as epoch milliseconds) so they serialize to IndexedDB and JSON without conversion.
- A wrong answer is requeued once in the same session. Only the first attempt is rated.

Rating rules are in `domain/grading.ts`: a wrong answer is Again, a correct answer after a hint or a slow answer is Hard, otherwise Good. Self-graded drawing cards use the four FSRS buttons with the next interval shown.

## Verse memorization

`memoryLevel` in `domain/recall.ts` maps a verse card's stability to a level from 1 to 5. The level selects the exercise:

1. Fill gaps from a word bank (about 20% blanked)
2. Reconstruct the order of pieces
3. Type the gaps (about 55% blanked)
4. Type the gaps (about 80% blanked)
5. Recite the whole verse

Blanks are chosen with a seeded shuffle keyed on verse, language and level, so a retry shows the same gaps.

English units are words. Japanese units are hand-authored chunks (`content/bible/notes.ts`), each with ruby text, a modern pronunciation in kana and an English gloss. Typed Japanese answers are romaji or kana and are converted with `domain/romaji.ts`. A chunk accepts its modern pronunciation, its written historical spelling, or its kanji.

## Scripture data

`scripts/build-bible.mjs` downloads source texts and writes `src/content/bible/{web,kjv,bungo}.json`. Japanese verses use `{base|reading}` notation for ruby. For books without a ruby edition, readings come from `scripts/annotations/*.txt`, and the script refuses to build if the annotated text differs from the Wikisource text.

Translations are registered in `src/content/bible/index.ts`. The reader and memorization code take translation ids from settings, so adding an English translation needs only a JSON file and a registry line.

## Persistence

Dexie tables: `cards`, `logs` (every review), `lessons`, `settings`, `backups`. Settings are validated with Zod on read and write, and invalid stored values fall back to defaults. Import validates the whole file with Zod before it clears anything.

## Offline

`vite-plugin-pwa` generates a service worker that precaches the app shell and all font slices, about 7.5 MB. Japanese fonts are split by unicode range, so the browser only fetches slices it renders, but all are cached so any glyph works offline.

## Testing

- Unit: scheduling, grading, romaji, cloze, queue, curriculum gating, card generation, question generation, verse model, persistence, export/import, backups, content integrity.
- Browser (`e2e/`): lessons driven through the UI, persistence across reload, review scheduling with a mocked date, every memorization level in both languages, Bible reader, import/export, backups, offline operation, keyboard use, layout overflow on phone and desktop, axe checks in both themes.
