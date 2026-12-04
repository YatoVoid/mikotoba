"""Machine analysis of the Japanese text: phrase boundaries and modern pronunciation.

Everything written here is software output and is labelled as unchecked in the app.
Furigana is never generated. It comes from the printed edition's ruby only.
"""
import argparse
import json
import re
import sys
from pathlib import Path

from analysis_core import KANJI, Segment, make_tagger, parse_notation, tokenize
import jmdict as jm
from books import BOOK_IDS
from glossary import write_glossary
from sizes import gzip_bytes
from kana import expand_long_marks, hist_to_modern, to_hiragana

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "public" / "data"
MANIFEST = ROOT / "src" / "content" / "bible" / "manifest.json"
DEFAULT_DICTIONARY = ROOT / ".cache" / "sources" / "UniDic-kindai_1603"
DEFAULT_JMDICT = ROOT / ".cache" / "jmdict" / "JMdict_e.gz"
MAX_KEYS_PER_CHUNK = 3

INDEPENDENT = {"名詞", "代名詞", "動詞", "形容詞", "形状詞", "副詞", "連体詞", "接続詞", "感動詞", "接頭辞"}
KATAKANA_TO_PLAIN = str.maketrans({"ヱ": "エ", "ヰ": "イ", "ヲ": "オ"})


def utf16_offset(text: str, index: int) -> int:
    return len(text[:index].encode("utf-16-le")) // 2


def analysis_text(plain: str) -> str:
    return "".join("、" if c.isspace() else c for c in plain)


def phrase_starts(tokens) -> list[int]:
    starts = [0]
    previous = None
    for t in tokens:
        if previous is None:
            previous = t
            continue
        new = False
        if t.unknown or t.pos in INDEPENDENT:
            new = True
            auxiliary = t.pos in ("動詞", "形容詞") and t.pos2 == "非自立可能" and previous.pos not in ("助詞", "補助記号")
            if auxiliary or previous.pos == "接頭辞" or (previous.pos == "補助記号" and previous.pos2 == "括弧開"):
                new = False
        elif t.pos == "補助記号" and t.pos2 == "括弧開":
            new = True
        if new:
            starts.append(t.start)
        previous = t
    return starts


def valid_boundaries(starts: list[int], segments: list[Segment]) -> list[int]:
    inside_ruby = [(s.plain_start, s.plain_end) for s in segments if s.reading]
    return [p for p in starts if not any(a < p < b for a, b in inside_ruby)]


def notation_offset(plain_index: int, segments: list[Segment]) -> int:
    for s in segments:
        if s.plain_start <= plain_index < s.plain_end:
            return s.notation_start if s.reading else s.notation_start + (plain_index - s.plain_start)
    return segments[-1].notation_end


PARTICLES = {"は", "へ", "を"}
KATAKANA_RUN = re.compile(r"[\u30a1-\u30faー]+|[^\u30a1-\u30faー]+")


def modernize(word: str) -> str:
    runs = KATAKANA_RUN.findall(word)
    parts = []
    for index, run in enumerate(runs):
        final = index == len(runs) - 1
        if re.match(r"^[\u30a1-\u30faー]+$", run):
            parts.append(to_hiragana(run.translate(KATAKANA_TO_PLAIN)))
        elif index == 0:
            parts.append(hist_to_modern(run, word_final=final))
        else:
            parts.append(hist_to_modern("あ" + run, word_final=final)[1:])
    return "".join(parts)


def say_for_range(chunk_start: int, chunk_end: int, segments: list[Segment], tokens) -> str:
    """Modern kana for the chunk, built from the printed readings.

    Every token start and every ruby span starts a new word, so a leading ha-row kana is
    never rewritten. Particles は, へ, を keep their spelling. Kanji without printed ruby
    (numerals) fall back to the dictionary pronunciation of the whole token.
    """

    def has_bare_kanji(t) -> bool:
        return any(
            KANJI.match(c) and not any(s.reading and s.plain_start <= t.start + i < s.plain_end for s in segments)
            for i, c in enumerate(t.surface)
        )

    words: list[tuple[str, bool]] = []
    pos = chunk_start
    while pos < chunk_end:
        token = next(t for t in tokens if t.start <= pos < t.end)
        if has_bare_kanji(token):
            words.append((expand_long_marks(token.pron or token.surface, token.kana or token.surface), False))
            pos = token.end
            continue
        segment = next(s for s in segments if s.plain_start <= pos < s.plain_end)
        if segment.reading:
            words.append((segment.reading, True))
            pos = segment.plain_end
            continue
        char = segment.text[pos - segment.plain_start]
        if token.pos == "助詞" and token.surface == char and char in PARTICLES:
            words.append((char, False))
        elif pos != token.start and words and words[-1][1]:
            words[-1] = (words[-1][0] + char, True)
        else:
            words.append((char, True))
        pos += 1
    return "".join(modernize(text) if convert else text for text, convert in words)


def strip_marks(say: str) -> str:
    say = say.replace("−", "ー")
    return re.sub(r"[^ぁ-ゖァ-ヺー、。・]", "", say)


def covered_by_ruby(token, segments: list[Segment]) -> bool:
    for offset, char in enumerate(token.surface):
        if KANJI.match(char) and not any(s.reading and s.plain_start <= token.start + offset < s.plain_end for s in segments):
            return False
    return True


def lemma_forms(token, cat: str) -> list[str]:
    forms = [token.features[7].split("-")[0]]
    if cat == "v":
        base = token.features[12]
        if base.endswith("ふ"):
            base = base[:-1] + "う"
        if base and base not in forms:
            forms.append(base)
    return forms


def chunk_gloss_keys(start: int, end: int, segments: list[Segment], tokens, index) -> list[str]:
    """JMdict ids for the content words of a chunk.

    A word is skipped unless the dictionary entry agrees with the printed reading, the token
    overlaps exactly one printed ruby span, and every kanji in it has printed ruby. A token with
    no ruby has no independent reading to check, so it never gets a gloss.
    """
    keys: list[str] = []
    for token in tokens:
        if not start <= token.start < end:
            continue
        cat = jm.category(token.pos, token.pos2)
        if cat is None or token.unknown or not covered_by_ruby(token, segments):
            continue
        spans = [s for s in segments if s.reading and s.plain_start < token.end and s.plain_end > token.start]
        if len(spans) != 1:
            continue
        entry = jm.lookup(index, lemma_forms(token, cat), cat, say_for_range(token.start, token.end, segments, tokens))
        if entry is not None and jm.key_for(entry, cat) not in keys:
            keys.append(jm.key_for(entry, cat))
    return keys[:MAX_KEYS_PER_CHUNK]


def analyze_verse(notation: str, tagger, index=None):
    segments = parse_notation(notation)
    plain = "".join(s.text for s in segments)
    tokens = tokenize(tagger, analysis_text(plain))
    starts = valid_boundaries(phrase_starts(tokens), segments)
    ends = starts[1:] + [len(plain)]
    chunks = []
    for start, end in zip(starts, ends):
        say = strip_marks(say_for_range(start, end, segments, tokens))
        if not say:
            continue
        keys = chunk_gloss_keys(start, end, segments, tokens, index) if index is not None else []
        chunks.append((notation_offset(end, segments) if end < len(plain) else len(notation), say, keys))
    if chunks and chunks[-1][0] != len(notation):
        chunks[-1] = (len(notation), chunks[-1][1], chunks[-1][2])
    return [[utf16_offset(notation, end), say, *([keys] if keys else [])] for end, say, keys in chunks]


def run(dictionary: Path, jmdict_path: Path):
    tagger = make_tagger(str(dictionary))
    index = jm.load(jmdict_path)
    keys_used: set[str] = set()
    total = 0
    out_dir = DATA / "bungo-analysis"
    out_dir.mkdir(parents=True, exist_ok=True)
    for book in BOOK_IDS:
        verses = json.loads((DATA / "bungo" / f"{book}.json").read_text())["verses"]
        result = {}
        for key, notation in verses.items():
            if notation:
                result[key] = analyze_verse(notation, tagger, index)
                keys_used.update(k for chunk in result[key] if len(chunk) > 2 for k in chunk[2])
                total += 1
        (out_dir / f"{book}.json").write_text(json.dumps({"verses": result}, ensure_ascii=False, separators=(",", ":")) + "\n")
    table, missing = jm.build_table(keys_used, index)
    if missing:
        sys.exit(f"{len(missing)} JMdict ids could not be resolved: {missing[:10]}")
    write_glossary(table, jmdict_path)
    manifest = json.loads(MANIFEST.read_text())
    manifest["analysis"] = {
        "status": "machine-generated, unchecked",
        "tool": "MeCab via fugashi",
        "dictionary": "UniDic for Modern Literary Japanese (近代文語UniDic) 1603",
        "license": "CC BY-NC-SA 4.0",
        "verses": total,
        "gzipBytes": gzip_bytes(out_dir),
    }
    MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, separators=(",", ":")) + "\n")
    print("analyzed", total, "verses;", len(table), "dictionary entries referenced")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--dictionary", default=str(DEFAULT_DICTIONARY))
    parser.add_argument("--jmdict", default=str(DEFAULT_JMDICT))
    args = parser.parse_args()
    if not Path(args.jmdict).exists():
        sys.exit(f"JMdict not found at {args.jmdict}. Run: python3 pipeline/glossary.py --download")
    if not Path(args.dictionary).exists():
        sys.exit(f"UniDic dictionary not found at {args.dictionary}. See pipeline/README.md.")
    run(Path(args.dictionary), Path(args.jmdict))
