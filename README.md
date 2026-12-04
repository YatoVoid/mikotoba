# Mikotoba

A study app for learning Japanese from zero while memorizing scripture in English and Japanese. It runs entirely in the browser. Progress is stored in IndexedDB on the device, and the app works offline once loaded.

Live: https://yatovoid.github.io/mikotoba/

## What is in it

| Area | Content |
| --- | --- |
| Hiragana, katakana | All 104 characters per script in 16 lessons each: learn, recognize, type, write, read real words. Stroke order animation from KanjiVG. |
| Foundations | Six grammar units (A is B, this and that, verbs, adjectives, existence, connecting) with 47 words and graded exercises, plus a primer on the literary style the Japanese Bible uses. |
| Kanji | 12 kanji taken from the included passages: meaning, readings, stroke order, example words. |
| Bible reader | English and Japanese side by side, furigana, sentence breakdown with pronunciation, vocabulary, grammar notes, translation comparison. |
| Memorization | Per-verse cards, five difficulty levels, English and Japanese tracked separately. |
| Scheduling | FSRS through `ts-fsrs`, target retention 0.9. |
| Data | JSON export and import, automatic daily local backups (last seven kept). |

Memorization levels, chosen from each verse's FSRS stability: fill gaps from a bank, reconstruct the order, type the gaps, type most of it, recite. Extra practice modes (listening, Japanese to English, English to Japanese, pronunciation, sequential recitation) do not change the schedule.

Progress separates recognition (picking an answer) from recall (typing or writing it), and separates Japanese comprehension from scripture memorization.

## Limits

These are real gaps, not roadmap items dressed up.

- **Only 15 verses are included**: Genesis 1:1-5, John 1:1-5, John 3:16, Psalm 23:1-4. The pipeline is built to add more (see `docs/adding-content.md`), but each Japanese verse needs hand-written chunk notes.
- **The Japanese Bible is the classical 文語訳 only.** It is the one Japanese translation I could confirm is public domain. The modern 口語訳 (1955) and 新共同訳 are not included because their copyright status is unclear or they are in copyright. The literary text is harder than modern Japanese, which is why the Foundations course teaches modern Japanese separately and has a unit on the literary differences.
- **Furigana and notes were written without a native speaker's review.** Genesis furigana comes from the Wikisource ruby edition. John and Psalm furigana, all pronunciations, glosses and grammar notes were written for this app. The build checks that annotated text matches the source exactly, but not that the readings are right. Treat them as unreviewed.
- **The "natural Japanese" lines under each verse are my own paraphrases**, labeled as such in the app. They are not a published translation.
- **No downloadable audio packs.** Audio uses the browser's speech synthesis. If the browser has no Japanese voice (common on Linux), audio buttons are disabled and the app says so.
- **Pronunciation practice is listen and self-rate.** There is no speech recognition.
- **Kana lessons use romaji for typed answers.** The app converts romaji and accepts kana input too, but there is no on-screen kana keyboard.
- **Stroke-order practice is self-graded.** The drawing is not analyzed.
- **Extended katakana** (ティ, ファ and similar) is not covered.
- Verified in headless Chromium only. Firefox and Safari have not been tested.

## Development

Requires Node 22 or newer.

```
npm install
npm run dev        # dev server
npm test           # unit tests (vitest)
npm run e2e        # browser tests (builds and serves the app; needs a Chromium: npx playwright install chromium)
npm run build      # typecheck and production build to dist/
```

`npm run content` re-downloads and rebuilds the scripture and stroke data. It needs network access and `unzip`.

Source layout, data flow and design decisions are in `docs/architecture.md`. The product research behind the interface is in `docs/design-research.md`.

## Deployment

`.github/workflows/deploy.yml` runs typecheck, unit tests and browser tests, then builds with `BASE_PATH=/<repo name>/` and publishes to GitHub Pages. In the repository settings, Pages must use "GitHub Actions" as its source. The app uses hash routing, so no server rewrite rules are needed.

## Texts and licenses

| Material | License | Source |
| --- | --- | --- |
| World English Bible | Public domain (name is an eBible.org trademark for unmodified text) | https://ebible.org |
| King James Version | Public domain | https://ebible.org |
| 文語訳聖書 | Public domain, via Japanese Wikisource | https://ja.wikisource.org/wiki/聖書 |
| Stroke order | CC BY-SA 3.0, KanjiVG, Ulrich Apel | https://kanjivg.tagaini.net |
| App icon | Derived from KanjiVG, so CC BY-SA 3.0 | |

The app code is not yet licensed. Add a license before accepting contributions.
