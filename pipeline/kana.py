import re

I_ROW = "きしちにひみりぎじぢびぴ"
SMALL = {"や": "ゃ", "ゆ": "ゅ", "よ": "ょ"}
A_TO_O = dict(zip("あかがさざただなはばぱまやらわ", "おこごそぞとどのほぼぽもよろお"))
E_TO_YO = {"て": "ちょ", "け": "きょ", "め": "みょ", "せ": "しょ", "れ": "りょ", "へ": "ひょ", "べ": "びょ", "ぺ": "ぴょ", "ね": "にょ", "げ": "ぎょ", "で": "ぢょ", "ぜ": "じょ", "え": "よ"}
I_TO_YU = {"き": "きゅ", "し": "しゅ", "ち": "ちゅ", "に": "にゅ", "ひ": "ひゅ", "み": "みゅ", "り": "りゅ", "ぎ": "ぎゅ", "じ": "じゅ", "ぢ": "ぢゅ", "び": "びゅ", "ぴ": "ぴゅ"}
VOWELS = {**{c: "a" for c in "ぁあかがさざただなはばぱまやゃらわ"}, **{c: "i" for c in "ぃいきぎしじちぢにひびぴみり"}, **{c: "u" for c in "ぅうくぐすずつづぬふぶぷむゆゅる"}, **{c: "e" for c in "ぇえけげせぜてでねへべぺめれ"}, **{c: "o" for c in "ぉおこごそぞとどのほぼぽもよょろをを"}}
VOWEL_KANA = {"a": "あ", "i": "い", "u": "う", "e": "え", "o": "お"}
LONG_FROM_WRITTEN = {**{c: "お" for c in "ほおをホオヲ"}, **{c: "う" for c in "うふぅウフゥ"}, **{c: "い" for c in "いひゐイヒヰ"}, **{c: "え" for c in "えへゑエヘヱ"}, **{c: "あ" for c in "あはアハ"}}


def to_hiragana(text: str) -> str:
    return "".join(chr(ord(c) - 0x60) if "ァ" <= c <= "ヶ" else c for c in text)


def hist_to_modern(reading: str, word_final: bool = True) -> str:
    """Historical kana reading of one word to its modern spelling by sound.

    Rule based. Where the written form is ambiguous (a final ふ may be a verb ending or
    part of a long vowel) the choice is documented in the tests.
    """
    s = to_hiragana(reading)
    s = s.replace("ぐわ", "が").replace("くわ", "か")
    s = re.sub(rf"([{I_ROW}])やう", r"\1ょう", s)
    s = re.sub(rf"([{I_ROW}])やふ", r"\1ょう", s)

    def e_u(m):
        return E_TO_YO.get(m.group(1), m.group(1) + "う") + "う"

    s = re.sub(r"([てけめせれへべぺねげでぜえ])[うふ]", lambda m: E_TO_YO[m.group(1)] + "う", s)
    s = re.sub(rf"([{I_ROW}])[うふ]", lambda m: I_TO_YU[m.group(1)] + "う", s)
    s = re.sub(r"([あかがさざただなはばぱまやらわ])う", lambda m: A_TO_O[m.group(1)] + "う", s)
    s = re.sub(r"([あかがさざただなはばぱまやらわ])ふ(?!$)", lambda m: A_TO_O[m.group(1)] + "う", s)
    s = re.sub(r"([おこごそぞとどのほぼぽもよろを])ふ", lambda m: m.group(1) + "う", s)
    s = s.replace("ゐ", "い").replace("ゑ", "え").replace("ぢ", "じ").replace("づ", "ず").replace("を", "お")
    out = []
    for i, ch in enumerate(s):
        if i > 0 and ch in "はひふへほ" and s[i - 1] != "っ":
            ch = {"は": "わ", "ひ": "い", "ふ": "う", "へ": "え", "ほ": "お"}[ch]
        out.append(ch)
    s = "".join(out)
    s = re.sub(rf"([{I_ROW}])([やゆよ])", lambda m: m.group(1) + SMALL[m.group(2)], s)
    return s


def expand_long_marks(pron: str, written: str) -> str:
    """Turns a UniDic pronunciation (katakana with chouon) into modern hiragana spelling.

    The written historical kana decides whether a chouon after o is お or う, and so on.
    """
    p = to_hiragana(pron)
    if "ー" not in p:
        return p
    w = to_hiragana(written)
    aligned = len(w) == len(p)
    out = []
    for i, ch in enumerate(p):
        if ch != "ー":
            out.append(ch)
            continue
        written_char = w[i] if aligned else ""
        previous_vowel = VOWELS.get(out[-1] if out else "", "")
        if written_char == "ー":
            out.append("ー")
        elif written_char in LONG_FROM_WRITTEN:
            out.append(LONG_FROM_WRITTEN[written_char])
        elif previous_vowel == "o":
            out.append("う")
        elif previous_vowel == "e":
            out.append("い")
        elif previous_vowel:
            out.append(VOWEL_KANA[previous_vowel])
        else:
            out.append("ー")
    return "".join(out)


_ROMAJI = {
    "あ": "a", "い": "i", "う": "u", "え": "e", "お": "o", "か": "ka", "き": "ki", "く": "ku", "け": "ke", "こ": "ko",
    "さ": "sa", "し": "si", "す": "su", "せ": "se", "そ": "so", "た": "ta", "ち": "ti", "つ": "tu", "て": "te", "と": "to",
    "な": "na", "に": "ni", "ぬ": "nu", "ね": "ne", "の": "no", "は": "ha", "ひ": "hi", "ふ": "hu", "へ": "he", "ほ": "ho",
    "ま": "ma", "み": "mi", "む": "mu", "め": "me", "も": "mo", "や": "ya", "ゆ": "yu", "よ": "yo", "ら": "ra", "り": "ri",
    "る": "ru", "れ": "re", "ろ": "ro", "わ": "wa", "ゐ": "i", "ゑ": "e", "を": "o", "ん": "n", "が": "ga", "ぎ": "gi",
    "ぐ": "gu", "げ": "ge", "ご": "go", "ざ": "za", "じ": "zi", "ず": "zu", "ぜ": "ze", "ぞ": "zo", "だ": "da", "ぢ": "zi",
    "づ": "zu", "で": "de", "ど": "do", "ば": "ba", "び": "bi", "ぶ": "bu", "べ": "be", "ぼ": "bo", "ぱ": "pa", "ぴ": "pi",
    "ぷ": "pu", "ぺ": "pe", "ぽ": "po", "ぁ": "a", "ぃ": "i", "ぅ": "u", "ぇ": "e", "ぉ": "o", "ゔ": "vu",
}
_SMALL_Y = {"ゃ": "a", "ゅ": "u", "ょ": "o"}


def phonemes(kana: str) -> str:
    """Spelling independent comparison form: romaji with long vowels folded."""
    k = to_hiragana(kana)
    out: list[str] = []
    i = 0
    while i < len(k):
        ch = k[i]
        if ch in _SMALL_Y and out:
            base = out.pop()
            out.append(base[:-1] + "y" + _SMALL_Y[ch] if base[-1] in "iu" else base + "y" + _SMALL_Y[ch])
        elif ch == "っ":
            out.append("Q")
        elif ch == "ー":
            out.append(out[-1][-1] if out and out[-1] else "")
        else:
            out.append(_ROMAJI.get(ch, ch))
        i += 1
    text = "".join(out)
    text = re.sub(r"Q(.)", r"\1\1", text)
    return text.replace("ou", "oo").replace("ei", "ee").replace("hy", "h")
