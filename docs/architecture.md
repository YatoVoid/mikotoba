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

English units are words. Japanese units are phrases. The 15 curated verses use hand-authored chunks (`content/bible/notes.ts`) with ruby, a pronunciation and a gloss. Every other verse uses machine chunks from `public/data/bungo-analysis` (`content/bible/chunks.ts`), which have a pronunciation and, for about 47% of chunks, up to three JMdict entry ids. `store.ts` loads `jmdict/glosses.json` alongside the analysis and `chunks.ts` resolves ids into `words`. The UI shows them in a separate Dictionary column with JMdict attribution (`components/MachineNotes.tsx`) and labels everything as unchecked. Typed Japanese answers are romaji or kana and are converted with `domain/romaji.ts`. A chunk accepts its modern pronunciation, its written historical spelling, or its kanji.

`domain/passageProgress.ts` holds the planning logic: `planSession` returns the due reviews plus at most `newVersesPerSession` unstarted verses in passage order, `passageProgress` counts started, known (young or mature, the same rule as the Progress page) and due verses, and `nextRange` picks the following range in a chapter. Cards are created only for the verses in a session, so starting a 30-verse range does not create 30 cards.

Passage ids are either curated (`gen-1-1-5`) or ad hoc ranges (`ROM-8-28-30`, at most 30 verses). Card ids are `verse-<lang>:<BOOK.chapter.verse>:recite`, so progress made on the curated passages carries over unchanged.

## Scripture data

`pipeline/` (Python) downloads, hash-checks and converts the sources into `public/data/<translation>/<BOOK>.json` and `public/data/bungo-analysis/<BOOK>.json`, and writes `src/content/bible/manifest.json` (books, chapter lengths, license, source and hash per translation). See `pipeline/README.md`. Japanese verses use `{base|reading}` notation for ruby.

The app loads one book per translation on demand (`content/bible/store.ts`) through an injectable loader, so tests and Node can read from disk. Hooks `useBookData` and `useScriptureData` expose loading and error state. The manifest is bundled because it is small and needed for navigation.

Translations are registered through the manifest. Adding one means adding it to `pipeline/sources.json`, running the pipeline and confirming the license permits redistribution.

## Search

`content/bible/search.ts` is pure: `buildIndex` stores one normalized string per verse (two for Japanese: the text, and the text with ruby replaced by its reading, katakana folded to hiragana), `searchIndex` requires every term in at least one variant, and `highlightRanges` rebuilds a per-character offset map only for the verses being displayed, so the index does not hold offset arrays for 31,000 verses. English normalization lowercases, strips accents and treats curly and straight apostrophes alike. Queries are matched as literal substrings, never as regular expressions. `features/search/SearchPage.tsx` keeps the query, translation, scope and whole-words flag in the URL and loads only the books in scope.

## Persistence

Dexie tables: `cards`, `logs` (every review), `lessons`, `settings`, `backups`. Settings are validated with Zod on read and write, and invalid stored values fall back to defaults. Import validates the whole file with Zod before it clears anything.

## Offline

`vite-plugin-pwa` generates a service worker that precaches the app shell, all font slices (about 7.5 MB) and the WEB and 文語訳 text. KJV, ASV and the analysis files are cached at runtime (stale-while-revalidate) the first time a book is opened, or in bulk from Settings (`content/bible/offline.ts`, which writes to the same `scripture-data` cache). Sizes shown there come from `gzipBytes` in the manifest. Saved status is checked with `caches.match` ignoring the query string, because Workbox precache keys carry a revision parameter. Japanese fonts are split by unicode range, so the browser only fetches slices it renders, but all are cached so any glyph works offline.

## Testing

- Unit: scheduling, grading, romaji, cloze, queue, curriculum gating, card generation, question generation, verse model, persistence, export/import, backups, content integrity.
- Browser (`e2e/`): lessons driven through the UI, persistence across reload, review scheduling with a mocked date, every memorization level in both languages, Bible reader, import/export, backups, offline operation, keyboard use, layout overflow on phone and desktop, axe checks in both themes.
