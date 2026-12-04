import json
import re
import shutil
import sys
import zipfile
from pathlib import Path

import fetch
import japanese as ja
import usfm
from books import BOOKS, BOOK_IDS
from sizes import gzip_bytes

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "data"
MANIFEST = ROOT / "src" / "content" / "bible" / "manifest.json"
HERE = Path(__file__).resolve().parent
EXPECTED_VERSES = {"web": 31103, "kjv": 31102, "asv": 31102, "bungo": 31102}
KNOWN_ENGLISH_DIFFERENCES = {
    "web": {"ROM.14.24", "ROM.14.25", "ROM.14.26"},
    "kjv": {"ROM.16.26", "ROM.16.27"},
    "asv": {"ROM.16.26", "ROM.16.27"},
}


def write_json(path: Path, data) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")


def sort_key(key: str):
    chapter, verse = key.split(".")
    return int(chapter), int(verse)


def build_english(sources: dict, update_lock: bool):
    result = {}
    for tr in sources["english"]:
        archive = fetch.fetch(f"{tr['ebibleId']}_usfm.zip", tr["url"], update_lock)
        parsed = usfm.read_translation(str(archive), BOOK_IDS)
        books = {}
        for book_id in BOOK_IDS:
            verses, headings, bridges = parsed[book_id]
            if bridges:
                raise ValueError(f"{tr['id']} {book_id}: verse bridges are not supported: {sorted(bridges)[:3]}")
            ordered = {k: verses[k] for k in sorted(verses, key=sort_key)}
            books[book_id] = {"verses": ordered, "headings": {k: headings[k] for k in sorted(headings, key=sort_key)}}
        total = sum(len(b["verses"]) for b in books.values())
        if total != EXPECTED_VERSES[tr["id"]]:
            raise ValueError(f"{tr['id']}: expected {EXPECTED_VERSES[tr['id']]} verses, found {total}")
        result[tr["id"]] = books
    return result


def build_japanese(sources: dict, update_lock: bool):
    jp = sources["japanese"]
    archive = fetch.fetch("JapBungo.zip", jp["url"], update_lock)
    module_dir = fetch.CACHE / "JapBungo"
    if not module_dir.exists():
        with zipfile.ZipFile(archive) as z:
            z.extractall(module_dir)
    raw = ja.read_sword(str(module_dir), jp["module"])
    overrides = json.loads((HERE / "overrides.json").read_text())
    books, applied, empty, remaining = {}, [], [], []
    for book_id in BOOK_IDS:
        verses, headings = {}, {}
        for key, text in raw[book_id].items():
            segments, titles = ja.split_raw(text)
            notation = ja.to_notation(segments)
            source_plain = re.sub(r"\s", "", "".join(t for t, _ in segments))
            if re.sub(r"\s", "", ja.plain(notation)) != source_plain:
                raise ValueError(f"{book_id}.{key}: notation changed the text")
            full_key = f"{book_id}.{key}"
            notation, used = ja.apply_overrides(notation, full_key, overrides)
            applied.extend(used)
            remaining.extend((full_key, kind, span) for kind, span in ja.reading_anomalies(notation))
            verses[key] = notation
            if not notation:
                empty.append(full_key)
            if titles:
                headings[key] = titles
        books[book_id] = {"verses": verses, "headings": headings}
    if remaining:
        raise ValueError(f"unresolved reading anomalies: {remaining[:5]}")
    unused = [o["key"] for o in overrides if o not in applied]
    if unused:
        raise ValueError(f"overrides that matched nothing: {unused}")
    total = sum(len(b["verses"]) for b in books.values())
    if total != EXPECTED_VERSES["bungo"]:
        raise ValueError(f"bungo: expected {EXPECTED_VERSES['bungo']} verses, found {total}")
    return books, applied, empty


def main(argv):
    update_lock = "--update-lock" in argv
    sources = json.loads((HERE / "sources.json").read_text())
    english = build_english(sources, update_lock)
    japanese, applied, empty = build_japanese(sources, update_lock)

    if OUT.exists():
        shutil.rmtree(OUT)
    for tr_id, books in {**english, "bungo": japanese}.items():
        for book_id, data in books.items():
            write_json(OUT / tr_id / f"{book_id}.json", data)

    lock = json.loads((HERE / "sources.lock.json").read_text())
    canonical = {}
    for tr_id, books in {**english, "bungo": japanese}.items():
        for book_id, data in books.items():
            for key in data["verses"]:
                chapter, verse = sort_key(key)
                counts = canonical.setdefault(book_id, {})
                counts[chapter] = max(counts.get(chapter, 0), verse)

    manifest = {
        "translations": [
            {
                "id": tr["id"], "language": "en", "name": tr["name"], "short": tr["short"],
                "license": tr["license"], "source": tr["source"],
                "sha256": lock[f"{tr['ebibleId']}_usfm.zip"]["sha256"],
                "gzipBytes": gzip_bytes(OUT / tr["id"]),
            }
            for tr in sources["english"]
        ] + [{
            "id": "bungo", "language": "ja", "name": sources["japanese"]["name"], "short": sources["japanese"]["short"],
            "license": sources["japanese"]["license"], "source": sources["japanese"]["source"],
            "textSource": sources["japanese"]["textSource"],
            "sha256": lock["JapBungo.zip"]["sha256"],
            "gzipBytes": gzip_bytes(OUT / "bungo"),
            "emptyVerses": empty,
            "rubyOverrides": applied,
        }],
        "books": [
            {"id": b[0], "en": b[1], "ja": b[2], "chapters": [canonical[b[0]][c] for c in sorted(canonical[b[0]])]}
            for b in BOOKS
        ],
    }
    write_json(MANIFEST, manifest)
    print("wrote", OUT, "| empty Japanese verses:", empty, "| overrides applied:", len(applied))


if __name__ == "__main__":
    main(sys.argv[1:])
