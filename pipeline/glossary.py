"""Writes public/data/jmdict/glosses.json from JMdict and the ids the analysis files reference.

This needs neither UniDic nor MeCab, so it can run on its own to refresh the dictionary text.
JMdict is copyright the Electronic Dictionary Research and Development Group, CC BY-SA 4.0.
https://www.edrdg.org/edrdg/license.html
"""
import argparse
import gzip
import hashlib
import json
import re
import sys
import urllib.request
from pathlib import Path

import jmdict as jm
from sizes import gzip_bytes

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "public" / "data"
MANIFEST = ROOT / "src" / "content" / "bible" / "manifest.json"
CACHE = ROOT / ".cache" / "jmdict" / "JMdict_e.gz"
GLOSS_FILE = DATA / "jmdict" / "glosses.json"
URL = "http://ftp.edrdg.org/pub/Nihongo/JMdict_e.gz"
PROJECT = "https://www.edrdg.org/wiki/index.php/JMdict-EDICT_Dictionary_Project"
LICENSE_URL = "https://www.edrdg.org/edrdg/license.html"
TIMEOUT_SECONDS = 120
MAX_BYTES = 60_000_000


def download(dest: Path) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    with urllib.request.urlopen(URL, timeout=TIMEOUT_SECONDS) as response:
        data = response.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        sys.exit("JMdict download is larger than expected, refusing it.")
    dest.write_bytes(data)


def created_date(path: Path) -> str:
    with gzip.open(path, "rt", encoding="utf-8") as handle:
        for line in handle:
            match = re.search(r"JMdict created: (\d{4}-\d{2}-\d{2})", line)
            if match:
                return match.group(1)
    return "unknown"


def referenced_keys() -> set[str]:
    keys: set[str] = set()
    for file in sorted((DATA / "bungo-analysis").glob("*.json")):
        for chunks in json.loads(file.read_text())["verses"].values():
            for chunk in chunks:
                if len(chunk) > 2:
                    keys.update(chunk[2])
    return keys


def write_glossary(table: dict[str, list[str]], jmdict_path: Path) -> None:
    meta = {
        "name": "JMdict",
        "source": PROJECT,
        "licence": "CC BY-SA 4.0",
        "licenceUrl": LICENSE_URL,
        "copyright": "Electronic Dictionary Research and Development Group",
        "jmdictDate": created_date(jmdict_path),
        "sha256": hashlib.sha256(jmdict_path.read_bytes()).hexdigest(),
        "status": "dictionary entries for the base words, not a translation, not checked by a person",
    }
    jm.dump_table(GLOSS_FILE, table, meta)
    manifest = json.loads(MANIFEST.read_text())
    manifest["glossary"] = {**{k: meta[k] for k in ("name", "source", "licence", "licenceUrl", "jmdictDate")}, "entries": len(table), "gzipBytes": gzip_bytes(GLOSS_FILE.parent)}
    MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--download", action="store_true", help="fetch the current JMdict into the cache and stop")
    parser.add_argument("--jmdict", default=str(CACHE))
    parser.add_argument("--strict", action="store_true", help="write nothing and fail if any referenced id is missing from this JMdict")
    args = parser.parse_args()
    if args.download:
        download(Path(args.jmdict))
        print("saved", args.jmdict, "dated", created_date(Path(args.jmdict)))
        sys.exit(0)
    path = Path(args.jmdict)
    if not path.exists():
        sys.exit(f"JMdict not found at {path}. Run with --download first.")
    keys = referenced_keys()
    table, missing = jm.build_table(keys, jm.load(path))
    if missing and args.strict:
        sys.exit(f"{len(missing)} referenced ids are missing from this JMdict, nothing written: {sorted(missing)[:20]}")
    write_glossary(table, path)
    print("wrote", len(table), "entries for", len(keys), "referenced ids, JMdict dated", created_date(path))
    if missing:
        print("WARNING: ids no longer resolvable in this JMdict:", sorted(missing)[:20], file=sys.stderr)
