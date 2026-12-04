import re

from books import BOOKS, BOOK_IDS

W_TAG = re.compile(r'<w gloss="([^"]*)">(.*?)</w>', re.S)
TITLE = re.compile(r"<title[^>]*>(.*?)</title>", re.S)
SELF_CLOSING = re.compile(r"<(?:div|chapter)\b[^>]*/>")
READING_OK = re.compile(r"^[ぁ-ゖァ-ヺーー・]+$")
KANJI = re.compile(r"[㐀-䶿一-鿿豈-﫿々〆ヶ]")


def normalize_name(name: str) -> str:
    name = re.sub(r"^(III|II|I) ", lambda m: str(len(m.group(1))) + " ", name)
    return name.replace("Revelation of John", "Revelation").lower().replace(" ", "")


def read_sword(module_dir: str, module: str):
    from pysword.modules import SwordModules

    modules = SwordModules(module_dir)
    modules.parse_modules()
    bible = modules.get_bible_from_module(module)
    structure = bible.get_structure()
    sword_books = structure.get_books()["ot"] + structure.get_books()["nt"]
    if len(sword_books) != 66:
        raise ValueError(f"{module}: expected 66 books, found {len(sword_books)}")
    out = {}
    for (book_id, english, _), sb in zip(BOOKS, sword_books):
        if normalize_name(sb.name) != normalize_name(english):
            raise ValueError(f"book order mismatch: {book_id} {english} vs {sb.name}")
        chapters = {}
        for chapter, length in enumerate(sb.chapter_lengths, start=1):
            for verse in range(1, length + 1):
                chapters[f"{chapter}.{verse}"] = bible.get(books=[sb.name], chapters=[chapter], verses=[verse], clean=False)
        out[book_id] = chapters
    return out


def split_raw(raw: str):
    """Returns (segments, headings). segments is a list of (text, reading or None)."""
    headings = [re.sub(r"<[^>]+>", "", m).strip() for m in TITLE.findall(raw)]
    raw = TITLE.sub("", raw)
    raw = SELF_CLOSING.sub("", raw)
    segments = []
    pos = 0
    for m in W_TAG.finditer(raw):
        if m.start() > pos:
            segments.append((raw[pos:m.start()], None))
        segments.append((m.group(2), m.group(1)))
        pos = m.end()
    if pos < len(raw):
        segments.append((raw[pos:], None))
    leftover = [t for t, _ in segments if "<" in t or ">" in t]
    if leftover:
        raise ValueError(f"unhandled markup: {leftover[0][:60]}")
    return segments, [h for h in headings if h]


def to_notation(segments) -> str:
    return "".join(f"{{{text}|{reading}}}" if reading else text for text, reading in segments).strip()


def plain(notation: str) -> str:
    return re.sub(r"\{([^|}]+)\|[^}]+\}", r"\1", notation)


def apply_overrides(notation: str, key: str, overrides: list[dict]):
    applied = []
    for o in overrides:
        if o["key"] != key:
            continue
        if notation.count(o["find"]) != 1:
            raise ValueError(f"override for {key} does not match exactly once: {o['find']}")
        replaced = notation.replace(o["find"], o["replace"])
        expected = plain(notation)
        if o.get("removesText"):
            if expected.count(o["removesText"]) != 1:
                raise ValueError(f"removesText for {key} does not match exactly once")
            expected = expected.replace(o["removesText"], "")
        if plain(replaced) != expected:
            raise ValueError(f"override for {key} changes verse text")
        notation = replaced
        applied.append(o)
    return notation, applied


def reading_anomalies(notation: str):
    found = []
    for m in re.finditer(r"\{([^|}]+)\|([^}]+)\}", notation):
        base, reading = m.groups()
        if not READING_OK.match(reading):
            found.append(("bad-reading", m.group(0)))
        elif not KANJI.search(base):
            found.append(("base-without-kanji", m.group(0)))
        elif re.search(r"[ぁ-ゖ]", base):
            found.append(("kana-in-base", m.group(0)))
    return found
