# Adding content

## A new passage

1. Add the range to `ranges` in `scripts/passages.json`.
2. If the Japanese book has no ruby edition on Wikisource, add readings for each verse to `scripts/annotations/<book>.txt`, one verse per line: `3:16 それ{神|かみ}は...`. Add the book to `japaneseSources` if it is new.
3. Run `npm run content`. It fails if a verse is missing or if annotated text does not match the source.
4. Add the passage to `passages` in `src/content/bible/index.ts`.
5. Add the book to `src/content/bible/books.ts` if it is new.
6. Add an entry per verse to `src/content/bible/notes.ts`: chunks (ruby text, modern pronunciation, gloss), vocabulary, grammar points, modern rendering.
7. Run `npm test`. The content tests check that chunks reproduce each verse exactly and that every pronunciation is kana.

## A new English translation

Add an entry to `english` in `scripts/passages.json` with an eBible USFM zip URL, license and source, run `npm run content`, then import the JSON in `src/content/bible/index.ts` and add it to the `translations` array. Confirm the license permits redistribution first.

## Kana words, vocabulary, kanji

- Kana reading drills: `src/content/drillWords.ts`. A word appears in a lesson only if every character has been taught.
- Vocabulary and grammar: `src/content/foundations.ts`. Each unit needs at least three exercises (enforced by tests).
- Kanji: `src/content/kanji.ts`, then add the character to `kanji` in `scripts/passages.json` and run `npm run content` for stroke data.
