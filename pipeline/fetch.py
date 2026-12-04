import hashlib
import json
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / ".cache" / "sources"
LOCK = Path(__file__).resolve().parent / "sources.lock.json"
USER_AGENT = "mikotoba-content-pipeline/0.1"


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()


def download(url: str, dest: Path) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_suffix(dest.suffix + ".part")
    request = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(request, timeout=120) as response, tmp.open("wb") as out:
        while block := response.read(1 << 20):
            out.write(block)
    tmp.replace(dest)


def fetch(name: str, url: str, update_lock: bool = False) -> Path:
    dest = CACHE / name
    lock = json.loads(LOCK.read_text()) if LOCK.exists() else {}
    if not dest.exists():
        download(url, dest)
    digest = sha256(dest)
    if update_lock or name not in lock:
        lock[name] = {"url": url, "sha256": digest}
        LOCK.write_text(json.dumps(lock, indent=2, sort_keys=True) + "\n")
    elif lock[name]["sha256"] != digest:
        raise SystemExit(
            f"{name}: checksum differs from sources.lock.json.\n"
            f"  locked {lock[name]['sha256']}\n  actual {digest}\n"
            "The upstream file changed. Review the change, then rerun with --update-lock."
        )
    return dest


if __name__ == "__main__":
    sources = json.loads((Path(__file__).parent / "sources.json").read_text())
    update = "--update-lock" in sys.argv
    for tr in sources["english"]:
        print(tr["id"], fetch(f"{tr['ebibleId']}_usfm.zip", tr["url"], update))
    print(sources["japanese"]["id"], fetch("JapBungo.zip", sources["japanese"]["url"], update))
