"""Dictionary glosses from JMdict (EDRDG, CC BY-SA 4.0).

A gloss is attached to a word only when a JMdict entry matches the word's kanji form,
its part of speech and the reading printed in the edition. Anything else gets no gloss.
"""
import gzip
import json
import xml.etree.ElementTree as ET
from collections import defaultdict
from dataclasses import dataclass
from pathlib import Path

from kana import phonemes, to_hiragana

COMMON_TAGS = {"news1", "ichi1", "spec1", "spec2", "gai1"}
CATEGORY = {
    "名詞": "n", "代名詞": "pn", "動詞": "v", "形容詞": "a", "形状詞": "an",
    "副詞": "adv", "連体詞": "adn", "接続詞": "conj", "感動詞": "int",
}
MAX_GLOSSES = 2
MAX_LENGTH = 70


@dataclass(frozen=True)
class Sense:
    pos: tuple[str, ...]
    glosses: tuple[str, ...]


@dataclass(frozen=True)
class Entry:
    seq: int
    kanji: tuple[str, ...]
    readings: tuple[str, ...]
    senses: tuple[Sense, ...]
    common: bool


def parse(source) -> dict[str, list[Entry]]:
    index: dict[str, list[Entry]] = defaultdict(list)
    for _, element in ET.iterparse(source):
        if element.tag != "entry":
            continue
        priorities = {p.text for p in element.iter() if p.tag in ("ke_pri", "re_pri")}
        senses: list[Sense] = []
        pos: tuple[str, ...] = ()
        for sense in element.findall("sense"):
            pos = tuple(p.text or "" for p in sense.findall("pos")) or pos
            glosses = tuple(g.text or "" for g in sense.findall("gloss") if g.get("g_type") in (None, "lit", "expl"))
            if glosses:
                senses.append(Sense(pos, glosses))
        entry = Entry(
            seq=int(element.findtext("ent_seq") or 0),
            kanji=tuple(k.findtext("keb") or "" for k in element.findall("k_ele")),
            readings=tuple(r.findtext("reb") or "" for r in element.findall("r_ele")),
            senses=tuple(senses),
            common=bool(priorities & COMMON_TAGS),
        )
        for form in entry.kanji:
            index[form].append(entry)
        element.clear()
    return index


def load(path: Path) -> dict[str, list[Entry]]:
    with gzip.open(path) as handle:
        return parse(handle)


def category(pos: str, pos2: str) -> str | None:
    if pos2 in ("非自立可能", "固有名詞", "数詞"):
        return None
    return CATEGORY.get(pos)


def pos_matches(cat: str, descriptions: tuple[str, ...]) -> bool:
    for text in descriptions:
        d = text.lower()
        if cat == "n" and (d.startswith("noun") or "numeric" in d or "counter" in d or "suru verb" in d):
            return True
        if cat == "pn" and "pronoun" in d:
            return True
        if cat == "v" and "verb" in d:
            return True
        if cat == "a" and d.startswith("adjective (keiyoushi)"):
            return True
        if cat == "an" and "adjectival nouns" in d:
            return True
        if cat == "adv" and d.startswith("adverb"):
            return True
        if cat == "adn" and "pre-noun" in d:
            return True
        if cat == "conj" and "conjunction" in d:
            return True
        if cat == "int" and "interjection" in d:
            return True
    return False


def reading_matches(cat: str, printed: str, dictionary_reading: str) -> bool:
    printed_sounds = phonemes(printed)
    entry = to_hiragana(dictionary_reading)
    if cat in ("v", "a"):
        base = entry[:-1]
        return base != "" and printed_sounds.startswith(phonemes(base))
    return printed_sounds == phonemes(entry)


def lookup(index: dict[str, list[Entry]], forms: list[str], cat: str, printed_reading: str) -> Entry | None:
    """The one entry that fits every spelling in `forms`, the part of speech and the printed reading.

    Several matching entries with different meanings (homographs, or a kanji variant that
    UniDic normalised) are ambiguous, so the word gets no gloss.
    """
    seen: dict[int, Entry] = {}
    for form in forms:
        for e in index.get(form, []):
            if any(pos_matches(cat, s.pos) for s in e.senses) and any(reading_matches(cat, printed_reading, r) for r in e.readings):
                seen[e.seq] = e
    candidates = list(seen.values())
    if not candidates:
        return None
    pool = [c for c in candidates if c.common] or candidates
    if len(pool) > 1 and len({gloss_text(c, cat) for c in pool}) > 1:
        return None
    return min(pool, key=lambda e: e.seq)


def gloss_text(entry: Entry, cat: str) -> str | None:
    sense = next((s for s in entry.senses if pos_matches(cat, s.pos)), None)
    if sense is None:
        return None
    chosen: list[str] = []
    for gloss in sense.glosses[:MAX_GLOSSES]:
        if len("; ".join([*chosen, gloss])) > MAX_LENGTH and chosen:
            break
        chosen.append(gloss)
    return "; ".join(chosen)


def headword(entry: Entry) -> str:
    return entry.kanji[0] if entry.kanji else entry.readings[0]


def key_for(entry: Entry, cat: str) -> str:
    return f"{entry.seq}:{cat}"


def build_table(keys, index: dict[str, list[Entry]]) -> tuple[dict[str, list[str]], list[str]]:
    by_seq: dict[int, Entry] = {}
    for entries in index.values():
        for e in entries:
            by_seq[e.seq] = e
    table: dict[str, list[str]] = {}
    missing: list[str] = []
    for key in sorted(set(keys)):
        seq, cat = key.split(":")
        entry = by_seq.get(int(seq))
        text = gloss_text(entry, cat) if entry else None
        if entry is None or text is None:
            missing.append(key)
            continue
        table[key] = [headword(entry), text]
    return table, missing


def dump_table(path: Path, table: dict[str, list[str]], meta: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps({"meta": meta, "entries": table}, ensure_ascii=False, separators=(",", ":"), sort_keys=True) + "\n")
