# Adding content

## A new passage

Any verse or range of up to 30 verses already works at `#/memorize/<BOOK>-<chapter>-<from>-<to>` with machine pronunciations. To give a passage a name on the home screen, add it to `passages` in `src/content/bible/index.ts`.

To upgrade a passage to hand-written notes, add an entry per verse to `src/content/bible/notes.ts`: chunks (ruby text, modern pronunciation, gloss), vocabulary, grammar points, modern rendering. `npm test` checks that chunks reproduce each verse exactly, ruby included, and that every pronunciation is kana. Notes take precedence over machine chunks for that verse. Also add the kanji to `scripts/kanji.json` ranges if you want stroke data for them.

## A new translation

Add it to `pipeline/sources.json` (an eBible USFM zip for English) with its license and source, run `python3 pipeline/build.py --update-lock` and review the hash it records, then adjust `EXPECTED_VERSES` in `pipeline/build.py` and the translation list in the tests. Confirm the license permits redistribution first. See `pipeline/README.md`.

## Kana words, vocabulary, kanji

- Kana reading drills: `src/content/drillWords.ts`. A word appears in a lesson only if every character has been taught.
- Vocabulary and grammar: `src/content/foundations.ts`. Each unit needs at least three exercises (enforced by tests).
- Kanji: `src/content/kanji.ts`, then add the character to `kanji` in `scripts/kanji.json` and run `node scripts/build-strokes.mjs` for stroke data.
