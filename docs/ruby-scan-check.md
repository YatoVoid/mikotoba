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

Three more verses with errors turned up while reading those pages (GEN.5.5, GEN.5.8, GEN.18.12). GEN.16.8 and GEN.19.20 each had the wrong reading twice. In total 47 readings in 45 verses are corrected in `pipeline/overrides.json`.

These hit rates apply to hand-picked suspects. They say nothing about the error rate of the whole text.

## Known and not fixed: common spellings that disagree with the print

The searches assume the common reading is right. That is false for at least two words:

| Word | CrossWire, common | 1937 print where checked | Left in the app |
| --- | --- | --- | --- |
| 是故 | このゆえ | このゆゑ (GEN.18.12) | 56 このゆえ, 4 このゆゑ |
| 齡 | よはい | よはひ (GEN.5.4, 5.5, 5.8) | 17 よはい, 7 よはひ |

The remaining occurrences were not changed, because each page has not been read. Other words probably have the same problem. There are 114 kanji and reading groups in the text that differ only by kana spelling, with 269 occurrences in the less common forms (counted before these corrections). Some of that variation may be in the print itself.

## Not done

- No random sample has been checked, so there is no estimate of the overall error rate.
- The occurrences in the table above.
- The other spelling groups.
