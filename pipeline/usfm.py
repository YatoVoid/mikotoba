import re
import zipfile

HEADING_MARKERS = re.compile(r"^\\(?:s\d?|ms\d?|mt\d?|mr|r|d|sp|qa|cl|cd|sr|imt\d?|is\d?|ip|ib|ili\d?|im|ie|toc\d|h|id|ide|rem)\b")
BODY_MARKER = re.compile(r"^\\(?:q\d?|qm\d?|qr|qc|qs|p|m|mi|pi\d?|ph\d?|li\d?|nb|b|pc|pr|pm\w*)\b")
VERSE = re.compile(r"\\v\s+(\d+)(?:[-,](\d+))?\s*")
CHAPTER = re.compile(r"^\\c\s+(\d+)")


def clean_inline(text: str) -> str:
    text = re.sub(r"\\f\s.*?\\f\*", "", text, flags=re.S)
    text = re.sub(r"\\fe\s.*?\\fe\*", "", text, flags=re.S)
    text = re.sub(r"\\x\s.*?\\x\*", "", text, flags=re.S)
    text = re.sub(r"\\\+?w\s+([^|\\]*)\|[^\\]*\\\+?w\*", r"\1", text)
    text = re.sub(r"\\\+?[a-z]+\d*\*?", "", text)
    text = text.replace("¶", "")
    return re.sub(r"\s+", " ", text).strip()


def parse_book(usfm: str):
    """Returns (verses, headings, bridges).

    verses: {"c.v": text}. A verse bridge such as \\v 3-4 stores the text under the
    first number and records the other numbers in bridges ({"c.4": "c.3"}).
    headings: {"c.v": [text, ...]} for section and psalm titles that precede a verse.
    """
    verses: dict[str, list[str]] = {}
    headings: dict[str, list[str]] = {}
    bridges: dict[str, str] = {}
    chapter = 0
    current: str | None = None
    pending: list[str] = []

    for raw in usfm.splitlines():
        line = raw.strip()
        if not line:
            continue
        m = CHAPTER.match(line)
        if m:
            chapter = int(m.group(1))
            current = None
            continue
        if HEADING_MARKERS.match(line):
            if chapter > 0:
                text = clean_inline(re.sub(r"^\\\S+\s*", "", line))
                if text:
                    pending.append(text)
            continue
        if chapter == 0:
            continue
        line = re.sub(r"^\\\S+\s*", "", line) if BODY_MARKER.match(line) else line
        parts = VERSE.split(line)
        lead = parts[0]
        if lead.strip() and current is not None:
            verses[current].append(lead)
        i = 1
        while i < len(parts):
            first, last, body = parts[i], parts[i + 1], parts[i + 2]
            key = f"{chapter}.{first}"
            if key in verses:
                raise ValueError(f"duplicate verse {key}")
            verses[key] = [body]
            current = key
            if pending:
                headings[key] = pending
                pending = []
            if last:
                for n in range(int(first) + 1, int(last) + 1):
                    bridges[f"{chapter}.{n}"] = key
            i += 3

    cleaned = {k: clean_inline(" ".join(v)) for k, v in verses.items()}
    return cleaned, headings, bridges


def find_member(names: list[str], book_id: str) -> str | None:
    pattern = re.compile(rf"^\d+-{re.escape(book_id)}.*\.usfm$", re.I)
    found = [n for n in names if pattern.match(n)]
    return found[0] if found else None


def read_translation(zip_path: str, book_ids: list[str]):
    out = {}
    with zipfile.ZipFile(zip_path) as z:
        names = z.namelist()
        for book in book_ids:
            member = find_member(names, book)
            if member is None:
                raise FileNotFoundError(f"{zip_path}: no USFM file for {book}")
            out[book] = parse_book(z.read(member).decode("utf-8-sig"))
    return out
