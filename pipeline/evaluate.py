"""Measures how well MeCab with UniDic for Modern Literary Japanese reproduces the printed ruby.

Reference: Genesis 1:1-25:18, where the Wikisource ruby edition (1953 print) exists.
The test text is the verse with all ruby removed, exactly what an automatic furigana
generator would see.
"""
import argparse
import collections
import json
import random
import re
import sys
from pathlib import Path

from analysis_core import KANJI, make_tagger, parse_notation, to_hiragana, tokenize
from kana import hist_to_modern, phonemes

ROOT = Path(__file__).resolve().parent.parent


def genesis_range(verses: dict):
    for key in verses:
        chapter, verse = (int(n) for n in key.split("."))
        if chapter < 25 or (chapter == 25 and verse <= 18):
            yield key


def evaluate(dictionary_dir: str, sample_size: int, seed: int):
    data = json.loads((ROOT / "public/data/bungo/GEN.json").read_text())["verses"]
    tagger = make_tagger(dictionary_dir)
    counts = collections.Counter()
    mismatches = []
    spans_total = spans_exact = 0
    for key in genesis_range(data):
        segments = parse_notation(data[key])
        plain = "".join(s.text for s in segments)
        if not plain:
            continue
        tokens = tokenize(tagger, plain)
        ruby_at = {}
        for s in segments:
            if s.reading:
                for i in range(s.plain_start, s.plain_end):
                    ruby_at[i] = s
        for t in tokens:
            if not KANJI.search(t.surface):
                continue
            covered = {ruby_at[i] for i in range(t.start, t.end) if i in ruby_at}
            partial = [s for s in covered if s.plain_start < t.start or s.plain_end > t.end]
            if partial:
                counts["span split by tokenizer"] += 1
                continue
            has_bare_kanji = any(KANJI.match(plain[i]) and i not in ruby_at for i in range(t.start, t.end))
            if has_bare_kanji:
                counts["kanji without printed ruby (numerals)"] += 1
                continue
            written, emitted = [], set()
            for i in range(t.start, t.end):
                s = ruby_at.get(i)
                if s is None:
                    written.append(plain[i])
                elif id(s) not in emitted:
                    emitted.add(id(s))
                    written.append(s.reading)
            expected = to_hiragana("".join(written))
            predicted = to_hiragana(t.kana)
            counts["compared"] += 1
            if t.unknown:
                counts["unknown word"] += 1
            if expected == predicted:
                counts["identical spelling"] += 1
            if phonemes(hist_to_modern(expected)) == phonemes(t.pron):
                counts["identical pronunciation"] += 1
            else:
                mismatches.append({
                    "key": f"GEN.{key}", "surface": t.surface, "printed": expected, "predicted": predicted,
                    "unknown": t.unknown, "pos": t.pos, "lemma": t.field(7),
                })
        for s in segments:
            if s.reading:
                spans_total += 1
    rng = random.Random(seed)
    sample = rng.sample(mismatches, min(sample_size, len(mismatches)))
    return {
        "verses": len(list(genesis_range(data))),
        "ruby spans": spans_total,
        "counts": dict(counts),
        "mismatches": len(mismatches),
        "sample": sorted(sample, key=lambda m: m["key"]),
        "all_mismatches": mismatches,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("dictionary")
    parser.add_argument("--sample", type=int, default=60)
    parser.add_argument("--seed", type=int, default=1)
    parser.add_argument("--out")
    args = parser.parse_args()
    result = evaluate(args.dictionary, args.sample, args.seed)
    c = result["counts"]
    print(json.dumps({k: v for k, v in result.items() if k not in ("sample", "all_mismatches")}, ensure_ascii=False, indent=1))
    if c.get("compared"):
        for label in ("identical spelling", "identical pronunciation"):
            print(f"{label}: {c.get(label, 0)} of {c['compared']} = {c.get(label, 0) / c['compared']:.1%}")
    if args.out:
        Path(args.out).write_text(json.dumps(result, ensure_ascii=False, indent=1))
