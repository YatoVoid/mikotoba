import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import japanese as ja


class SplitRaw(unittest.TestCase):
    def test_ruby_words_and_plain_text(self):
        raw = 'それ<w gloss="かみ">神</w>は<w gloss="ひとりご">獨子</w>を'
        segments, titles = ja.split_raw(raw)
        self.assertEqual(ja.to_notation(segments), "それ{神|かみ}は{獨子|ひとりご}を")
        self.assertEqual(titles, [])

    def test_titles_become_headings_not_verse_text(self):
        raw = '<title canonical="true" type="psalm">ダビデのうた</title> ヱホバは<w gloss="わ">我</w>が'
        segments, titles = ja.split_raw(raw)
        self.assertEqual(ja.to_notation(segments), "ヱホバは{我|わ}が")
        self.assertEqual(titles, ["ダビデのうた"])

    def test_milestones_are_dropped(self):
        raw = '<div type="x-milestone" subType="x-preverse" sID="pv1"/>あり <chapter eID="x" osisID="Gen.1"/>'
        segments, _ = ja.split_raw(raw)
        self.assertEqual(ja.to_notation(segments), "あり")

    def test_unknown_markup_is_an_error(self):
        with self.assertRaises(ValueError):
            ja.split_raw("あ<unknown>い</unknown>")


class Anomalies(unittest.TestCase):
    def test_stray_backtick_is_flagged(self):
        self.assertEqual(ja.reading_anomalies("{族|`ぞく}")[0][0], "bad-reading")

    def test_katakana_reading_is_allowed(self):
        self.assertEqual(ja.reading_anomalies("{牛膝草|ヒソプ}"), [])

    def test_kana_inside_base_is_flagged(self):
        self.assertEqual(ja.reading_anomalies("{法と|のり}")[0][0], "kana-in-base")


class Overrides(unittest.TestCase):
    def test_override_applies_once(self):
        o = [{"key": "A.1.1", "find": "{族|`ぞく}", "replace": "{族|ぞく}", "reason": "x"}]
        text, applied = ja.apply_overrides("わが{族|`ぞく}に", "A.1.1", o)
        self.assertEqual(text, "わが{族|ぞく}に")
        self.assertEqual(len(applied), 1)

    def test_override_must_not_change_verse_text(self):
        o = [{"key": "A.1.1", "find": "{族|ぞく}", "replace": "{親|ぞく}", "reason": "x"}]
        with self.assertRaises(ValueError):
            ja.apply_overrides("{族|ぞく}", "A.1.1", o)

    def test_override_may_drop_only_declared_debris(self):
        o = [{"key": "A.1.1", "find": "行](ゆき)}", "replace": "{行|ゆき}", "removesText": "](ゆき)}", "reason": "x"}]
        text, _ = ja.apply_overrides("{六|む}行](ゆき)}たる", "A.1.1", o)
        self.assertEqual(text, "{六|む}{行|ゆき}たる")
        bad = [{"key": "A.1.1", "find": "行](ゆき)}", "replace": "{行|ゆき}", "removesText": "zz", "reason": "x"}]
        with self.assertRaises(ValueError):
            ja.apply_overrides("{六|む}行](ゆき)}たる", "A.1.1", bad)

    def test_override_that_matches_nothing_fails(self):
        o = [{"key": "A.1.1", "find": "zzz", "replace": "y", "reason": "x"}]
        with self.assertRaises(ValueError):
            ja.apply_overrides("abc", "A.1.1", o)


if __name__ == "__main__":
    unittest.main()
