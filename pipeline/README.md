# Scripture pipeline

Builds every file under `public/data/` and `src/content/bible/manifest.json` from upstream sources. Nothing in those files is typed by hand.

## Run

```
python3 -m venv .venv && .venv/bin/pip install pysword fugashi
.venv/bin/python pipeline/build.py                  # text for all translations
.venv/bin/python pipeline/analyze.py --dictionary <dir>   # Japanese word breaks and pronunciation
python3 -m unittest discover -s pipeline/tests      # or: npm run content:test
```

`build.py` downloads each source into `.cache/sources`, checks it against the sha256 in `sources.lock.json`, and fails on a mismatch. `build.py --update-lock` records new hashes after you have reviewed a changed upstream file.

`analyze.py` needs the UniDic for Modern Literary Japanese (近代文語UniDic) dictionary directory, which is not in the repo and not redistributed here. Download it from https://clrd.ninjal.ac.jp/unidic/en/download_all_en.html (CC BY-NC-SA 4.0) and pass the folder that contains `dicrc`. The generated analysis files are committed, so CI and normal development do not need the dictionary.

`analyze.py` also needs JMdict (CC BY-SA 4.0, EDRDG). Fetch it with `python3 pipeline/glossary.py --download`, which saves `.cache/jmdict/JMdict_e.gz` (60 MB cap, 120 s timeout). Analysis files then carry JMdict entry ids, and `glossary.py` writes `public/data/jmdict/glosses.json` from the referenced ids only. Output is byte-identical for the same JMdict file. JMdict changes monthly and its licence expects users to keep up with updates, so `.github/workflows/jmdict-refresh.yml` reruns `glossary.py --download` and `glossary.py --strict` monthly, runs the tests, and pushes to main if the output changed. Entry ids already in the analysis files are kept. If a refreshed JMdict drops one, the run fails and writes nothing. It does not rerun `analyze.py`, which needs UniDic.

`evaluate.py <dictionary> --out file.json` reruns the Genesis comparison described in `docs/pipeline-evaluation.md`.

## Steps

| File | Does |
| --- | --- |
| `fetch.py` | Download and hash-check sources listed in `sources.json`. |
| `usfm.py` | Parse eBible USFM into plain verses. Keeps Selah and psalm titles apart, drops notes, records verse bridges, fails on duplicate verses. |
| `japanese.py` | Read the SWORD module, convert OSIS ruby to `{base\|reading}`, apply `overrides.json`, flag anomalous readings. |
| `build.py` | Write `public/data/<translation>/<BOOK>.json` and the manifest. Checks verse counts per translation. |
| `analyze.py` | Segment each Japanese verse into phrases and compute a modern kana pronunciation per phrase. |
| `jmdict.py` | Parse JMdict, map UniDic parts of speech to JMdict categories, pick the one entry that matches lemma, part of speech and printed reading. Ambiguous words get no gloss. |
| `glossary.py` | Download JMdict and write `jmdict/glosses.json` plus the manifest entry. |
| `kana.py` | Historical-to-modern kana rules and a spelling-independent comparison form. |

## Rules the pipeline holds to

- Verse text is never changed. `overrides.json` may fix ruby markup only, and `build.py` fails if an override alters the plain text, except for characters the entry lists in `removesText` (markup debris).
- Every override has a reason and must match exactly once. An override that matches nothing fails the build.
- Furigana is never generated. It comes from the printed ruby in the source. Pronunciation and phrase boundaries are generated and labelled as unchecked in the app.
- Phrase boundaries never fall inside a ruby span.

## Known source defects (fixed in `overrides.json`)

55 ruby transcription errors in the CrossWire module. 47 are wrong readings confirmed against page scans (`docs/ruby-scan-check.md`). The other eight are markup defects: five stray backticks (GEN.24.38, LEV.21.10, 1SA.28.8, NEH.6.6, NEH.12.37), one corrupt reading (1SA.31.4, the mark is dropped, not guessed), one span that swallows a following kana (1KI.11.33) and one with broken bracket markup (2SA.6.13). Three verses are empty in the source (EXO.7.25, 2SA.19.25, 2CH.2.13) and stay empty.
