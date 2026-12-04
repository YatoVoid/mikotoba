# Mikotoba

A study app for learning Japanese from zero while memorizing scripture in English and Japanese. It runs entirely in the browser. Progress is stored in IndexedDB on the device, and the app works offline once loaded.

Live: https://yatovoid.github.io/mikotoba/

## What is in it

| Area | Content |
| --- | --- |
| Hiragana, katakana | All 104 characters per script in 16 lessons each: learn, recognize, type, write, read real words. Stroke order animation from KanjiVG. |
| Foundations | Six grammar units (A is B, this and that, verbs, adjectives, existence, connecting) with 47 words and graded exercises, plus a primer on the literary style the Japanese Bible uses. |
| Kanji | 12 kanji taken from the included passages: meaning, readings, stroke order, example words. |
| Bible reader | The whole Bible in WEB, KJV, ASV and the Japanese 文語訳, side by side with furigana from the printed edition, and a per-phrase pronunciation for every Japanese verse. 15 verses also have hand-written vocabulary and grammar notes. |
| Search | Full-text search of any translation, whole Bible or one testament or book. Every word must match, quotes match a phrase, optional whole words. Japanese search matches the text and the printed furigana. |
| Memorization | Any verse or range of up to 30 verses (for example Romans 8:28-30), five difficulty levels, English and Japanese tracked separately. New verses come in batches (5 per session by default, 1 to 10 in Settings). Long ranges collapse into per-verse sections, the app offers the next batch and then the next range in the chapter, and the reader shows chapter progress and a state on each started verse. |
| Scheduling | FSRS through `ts-fsrs`, target retention 0.9. |
| Data | JSON export and import, automatic daily local backups (last seven kept). |

Memorization levels, chosen from each verse's FSRS stability: fill gaps from a bank, reconstruct the order, type the gaps, type most of it, recite. Extra practice modes (listening, Japanese to English, English to Japanese, pronunciation, sequential recitation) do not change the schedule.

Progress separates recognition (picking an answer) from recall (typing or writing it), and separates Japanese comprehension from scripture memorization.

## Limits

These are real gaps, not roadmap items dressed up.

- **Dictionary meanings are machine-matched and unchecked.** About 47% of word chunks outside the 15 curated verses show a JMdict entry for the base word, only when the printed reading matches the entry. In a 100-word review across all books by someone who does not read Japanese natively, roughly 6 to 8 entries were misleading, mostly verbs, rare words and polysemous nouns (for example 殿 as "feudal lord", 書 as "letter; note"). The app says the entry is not a translation of the verse. JMdict is refreshed monthly by `.github/workflows/jmdict-refresh.yml`, which commits to main and redeploys when entries change.
- **Japanese word breaks and pronunciations are machine-generated and unchecked** for all but 15 verses. They come from MeCab with UniDic for Modern Literary Japanese plus kana rules, and the app labels them as such. Nobody who reads Japanese has reviewed them. `docs/pipeline-evaluation.md` has the measurements.
- **Furigana comes from the printed edition's ruby**, not from software. The CrossWire module carries it for the whole Bible. It was compared in full only against the Wikisource transcription of Genesis 1 to 25, which shares its lineage. Checks against page scans of a 1937 printing then found 52 wrong readings. 60 fixes are logged in `pipeline/overrides.json`. Most of the text has not been compared with paper. A random sample of five pages suggests about 0.5% of ruby is still wrong (roughly 500 to 3,600 readings), and some common spellings (是故, 齡) are known to disagree with the print. See `docs/ruby-scan-check.md`.
- **Only the 15 curated verses have an English gloss per phrase**, plus vocabulary and grammar notes. Those notes, including readings I wrote for John 1 and Psalm 23, were never reviewed by a native speaker.
- **The Japanese Bible is the classical 文語訳 only.** The 口語訳 (1955) is not included. The Japan Bible Society says moral rights remain and some revised wording is still protected, and the CrossWire module of it has revised wording and empty verses. The 新共同訳 and 聖書協会共同訳 are in copyright. The literary text is harder than modern Japanese, which is why the Foundations course teaches modern Japanese separately.
- **Search builds its index in the browser** the first time you search a translation, from the book files it has to load (1.4 to 1.9 MB compressed for the whole Bible). Indexing took about 0.8 s per translation on the development machine and will be slower on a phone. Japanese search uses the printed furigana, which is in historical spelling, so a modern-spelling reading may not match. English search does no stemming, so "loved" does not find "love" unless you search "lov".
- **Three Japanese verses are empty in the source** (Exodus 7:25, 2 Samuel 19:25, 2 Chronicles 2:13). They stay empty.
- **Offline:** the app shell, WEB and 文語訳 text are cached on install (about 7.5 MB of fonts and code, plus 3.3 MB of text). KJV, ASV and the pronunciation files are saved from Settings, under Offline reading, with a size shown for each (1.4 to 2.2 MB). Anything you open is also cached as you read. There is no button to remove saved books; clearing site data does it.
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

`npm run content` rebuilds the scripture data from upstream sources and the stroke data. It needs network access, `unzip`, Python with `pysword` and `fugashi`, and the UniDic dictionary described in `pipeline/README.md`. The generated data is committed, so none of that is needed to run or test the app. `npm run content:test` runs the pipeline's Python tests.

Source layout, data flow and design decisions are in `docs/architecture.md`. The scripture pipeline is in `pipeline/README.md` and its evaluation is in `docs/pipeline-evaluation.md`. The product research behind the interface is in `docs/design-research.md`.

## Deployment

`.github/workflows/deploy.yml` runs typecheck, the pipeline's Python tests, unit tests and browser tests, then builds with `BASE_PATH=/<repo name>/` and publishes to GitHub Pages. In the repository settings, Pages must use "GitHub Actions" as its source. The app uses hash routing, so no server rewrite rules are needed.

## Texts and licenses

| Material | License | Source |
| --- | --- | --- |
| World English Bible | Public domain (name is an eBible.org trademark for unmodified text) | https://ebible.org/find/details.php?id=engwebp |
| King James Version | Public domain (not in the UK, where the Crown holds letters patent) | https://ebible.org/find/details.php?id=eng-kjv |
| American Standard Version | Public domain | https://ebible.org/find/details.php?id=eng-asv |
| 文語訳聖書 (1887 OT, 1917 NT) | Public domain. Text and ruby from the CrossWire JapBungo module (1950s printings), which carries the 1953 print's ruby. | https://www.crosswire.org/sword/modules/ModInfo.jsp?modName=JapBungo |
| Japanese word breaks and pronunciations (`public/data/bungo-analysis`) | CC BY-NC-SA 4.0, derived from UniDic for Modern Literary Japanese (NINJAL). Non-commercial use only. Share any reuse under the same license. | https://clrd.ninjal.ac.jp/unidic/en/download_all_en.html |
| Dictionary meanings (`public/data/jmdict/glosses.json`) | CC BY-SA 4.0, extracted from JMdict (Electronic Dictionary Research and Development Group). Kept apart from the UniDic-derived files. Attribution is shown on every screen that displays entries and in Settings. | https://www.edrdg.org/jmdict/j_jmdict.html |
| Stroke order | CC BY-SA 3.0, KanjiVG, Ulrich Apel | https://kanjivg.tagaini.net |
| App icon | Derived from KanjiVG, so CC BY-SA 3.0 | |

The UniDic dictionary itself is not in this repository. The analysis files are output computed with it, and that output is treated as an adaptation under the dictionary's license, which is why the app is for non-commercial use.

Considered and left out: 口語訳 (see Limits), Freedom Bible and other modern Japanese Bibles (copyright).

The app code is not yet licensed. Add a license before accepting contributions.
