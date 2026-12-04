import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import kana


class HistToModern(unittest.TestCase):
    def check(self, historical, modern, **kw):
        self.assertEqual(kana.hist_to_modern(historical, **kw), modern, historical)

    def test_medial_ha_row(self):
        self.check("すなはち", "すなわち")
        self.check("いへ", "いえ")
        self.check("あひだ", "あいだ")
        self.check("わざはひ", "わざわい")
        self.check("おほひ", "おおい")

    def test_initial_kana_are_kept(self):
        self.check("はじめ", "はじめ")
        self.check("ひとり", "ひとり")
        self.check("へや", "へや")

    def test_archaic_kana(self):
        self.check("みづ", "みず")
        self.check("なんぢ", "なんじ")
        self.check("ゐど", "いど")
        self.check("こうずゐ", "こうずい")
        self.check("つひに", "ついに")

    def test_long_vowels(self):
        self.check("わう", "おう")
        self.check("さう", "そう")
        self.check("かうべ", "こうべ")
        self.check("きやうだい", "きょうだい")
        self.check("しゆじん", "しゅじん")
        self.check("てう", "ちょう")
        self.check("ゆふべ", "ゆうべ")

    def test_i_plus_fu_is_the_verb_iu(self):
        self.check("いふ", "いう")
        self.check("いふべき", "いうべき")
        self.check("いひ", "いい")

    def test_sino_japanese_kyu_shu(self):
        self.check("きふ", "きゅう")
        self.check("しふ", "しゅう")
        self.check("りふ", "りゅう")

    def test_verb_ending_fu_stays_au(self):
        self.check("かふ", "かう")
        self.check("くらふ", "くらう")


class Phonemes(unittest.TestCase):
    def test_spelling_variants_compare_equal(self):
        self.assertEqual(kana.phonemes("そうぞう"), kana.phonemes("ソーゾー"))
        self.assertEqual(kana.phonemes("ちょうど"), kana.phonemes("チョード"))
        self.assertEqual(kana.phonemes("れい"), kana.phonemes("レー"))

    def test_different_sounds_stay_different(self):
        self.assertNotEqual(kana.phonemes("かみ"), kana.phonemes("しん"))


class ExpandLongMarks(unittest.TestCase):
    def test_written_kana_decides_the_vowel(self):
        self.assertEqual(kana.expand_long_marks("ソーゾー", "ソウゾウ"), "そうぞう")
        self.assertEqual(kana.expand_long_marks("オーキー", "オホキイ"), "おおきい")
        self.assertEqual(kana.expand_long_marks("テーケー", "テイケイ"), "ていけい")

    def test_katakana_names_keep_the_mark(self):
        self.assertEqual(kana.expand_long_marks("カーメル", "カーメル"), "かーめる")

    def test_unaligned_input_falls_back_to_the_vowel(self):
        self.assertEqual(kana.expand_long_marks("チョー", "テウ"), "ちょう")

    def test_without_marks_only_converts_script(self):
        self.assertEqual(kana.expand_long_marks("タマエ", "タマヘ"), "たまえ")


if __name__ == "__main__":
    unittest.main()
