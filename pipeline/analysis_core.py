import re
from dataclasses import dataclass

RUBY = re.compile(r"\{([^|}]+)\|([^}]+)\}")
KANJI = re.compile(r"[㐀-䶿一-鿿豈-﫿々〆ヶ]")


@dataclass(frozen=True)
class Segment:
    text: str
    reading: str | None
    notation_start: int
    notation_end: int
    plain_start: int
    plain_end: int


@dataclass
class Token:
    surface: str
    start: int
    end: int
    features: tuple
    unknown: bool

    def field(self, index: int) -> str:
        return self.features[index] if index < len(self.features) else ""

    @property
    def pos(self) -> str:
        return self.field(0)

    @property
    def pos2(self) -> str:
        return self.field(1)

    @property
    def pron(self) -> str:
        return self.field(9)

    @property
    def kana(self) -> str:
        return self.field(10)


def parse_notation(notation: str) -> list[Segment]:
    segments, pos, plain_pos = [], 0, 0

    def add(text, reading, n_start, n_end):
        nonlocal plain_pos
        segments.append(Segment(text, reading, n_start, n_end, plain_pos, plain_pos + len(text)))
        plain_pos += len(text)

    for m in RUBY.finditer(notation):
        if m.start() > pos:
            add(notation[pos:m.start()], None, pos, m.start())
        add(m.group(1), m.group(2), m.start(), m.end())
        pos = m.end()
    if pos < len(notation):
        add(notation[pos:], None, pos, len(notation))
    return segments


def make_tagger(dictionary_dir: str):
    import fugashi

    return fugashi.GenericTagger(f"-d {dictionary_dir} -r /dev/null")


def tokenize(tagger, text: str) -> list[Token]:
    tokens, pos = [], 0
    for node in tagger(text):
        end = pos + len(node.surface)
        if text[pos:end] != node.surface:
            raise ValueError(f"token does not align with text at {pos}: {node.surface!r}")
        tokens.append(Token(node.surface, pos, end, tuple(node.feature), bool(node.is_unk)))
        pos = end
    if pos != len(text):
        raise ValueError("tokens do not cover the whole text")
    return tokens


def to_hiragana(text: str) -> str:
    return "".join(chr(ord(c) - 0x60) if "ァ" <= c <= "ヶ" else c for c in text)
