# Checking the ruby against page scans

## Witnesses

Both are National Diet Library scans marked public domain, from Japan Bible Society printings of 1937. They are independent of the CrossWire transcription.

| Testament | NDL pid | Notes |
| --- | --- | --- |
| Old | [3456426](https://dl.ndl.go.jp/pid/3456426) | 舊新約聖書 |
| New | [1030419](https://dl.ndl.go.jp/pid/1030419) | 引照附 (reference edition) |

The app's text comes from the 1953 and 1950 printings. The 1937 printings differ in places in punctuation and in which words are set in kanji, so only the reading over a kanji present in both can be compared. Corrections follow the 1937 print. The 1953 and 1950 printings were not consulted.

## Method

Two searches produced suspects among rare readings of a kanji that almost always has another one:

- readings that differ from the common one by one character
- modern kana spellings and readings with a dropped kana

Each suspect was looked up on its page. Every difference was confirmed on an enlarged crop before it was changed. Matches were not all enlarged. The reading was done by the AI model that wrote this pipeline, not by a person who reads Japanese.

## Results

| | First search | Second search |
| --- | --- | --- |
| Suspects | 13 | 40 |
| Print differs, corrected | 11 | 31 |
| Print matches our text | 2 | 6 |
| No ruby in print (LEV.23.5) | 0 | 1 |
| Same word, split differently between ruby and text (JOB.39.4, SNG.7.13) | 0 | 2 |

Three more verses with errors turned up while reading those pages (GEN.5.5, GEN.5.8, GEN.18.12). GEN.16.8 and GEN.19.20 each had the wrong reading twice. These searches corrected 47 readings in 45 verses. With the five from the random sample below, `pipeline/overrides.json` corrects 52 readings in 50 verses.

These hit rates apply to hand-picked suspects. They say nothing about the error rate of the whole text.

## Random sample

100 verses with ruby were drawn at random (seed 20261204). The pages holding five of the first eight were read in full: every ruby was transcribed from the scan without looking at the app's text, then the two were compared by script. Each difference counted below was confirmed on an enlarged crop.

| Page holds | Ruby spans | New errors |
| --- | --- | --- |
| GEN.10.12 to 11.9 | 219 | GEN.11.6 得 (う, print え) |
| EXO.40.7 to 40.33 | 236 | none |
| JDG.8.18 to 8.34 | 191 | none |
| DEU.28.35 to 28.54 | 263 | DEU.28.41 擧 (もう, print まう), 28.43 中間 (うち, print なか), 28.45 聽 (きく, print きき) |
| MAT.23.25 to 23.39 | 156 | MAT.23.27 美 (うるわ, print うつく) |
| Total | 1065 | 5, all corrected |

That is 0.47% of spans. The text has 332,709 ruby spans, so the point estimate is about 1,600 wrong readings left. The uncertainty is large: a 95% Poisson interval on five errors is 0.15% to 1.1% (about 500 to 3,600), and it is too narrow if errors cluster by page, which three on one page suggests.

Not in the five:

- GEN.11.9 是故, one of the known spellings below.
- GEN.10.15 冢子 (うひご in the app) and 全地 (ぜんち) on the same page: the scan is too faint to decide.
- Differences only in where the ruby ends and the okurigana starts, or in which words are set in kanji.

The rate is more likely low than high. The transcriber is a language model and can type the expected reading where the print has something else. Dakuten are often faint. Only one page is New Testament.

JDG.8.32 prints 高齡 in 1937 where the app has 妙齡, with the same ruby. This is verse text, not ruby, and was not changed.

## Known and not fixed: common spellings that disagree with the print

The searches assume the common reading is right. That is false for at least two words:

| Word | CrossWire, common | 1937 print where checked | Left in the app |
| --- | --- | --- | --- |
| 是故 | このゆえ | このゆゑ (GEN.18.12) | 56 このゆえ, 4 このゆゑ |
| 齡 | よはい | よはひ (GEN.5.4, 5.5, 5.8) | 17 よはい, 7 よはひ |

The remaining occurrences were not changed, because each page has not been read. Other words probably have the same problem. There are 114 kanji and reading groups in the text that differ only by kana spelling, with 269 occurrences in the less common forms (counted before these corrections). Some of that variation may be in the print itself.

## Not done

- A larger random sample, and a check by a person who reads Japanese.
- The occurrences in the table above.
- The other spelling groups.
