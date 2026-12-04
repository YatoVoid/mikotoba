import gzip
from pathlib import Path


def gzip_bytes(directory: Path) -> int:
    return sum(len(gzip.compress(f.read_bytes(), 9, mtime=0)) for f in sorted(directory.glob("*.json")))
