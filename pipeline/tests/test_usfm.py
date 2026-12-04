import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import usfm


class ParseBook(unittest.TestCase):
    def test_verse_text_and_footnotes(self):
        src = "\\c 1\n\\p\n\\v 1 In the \\w beginning|strong=\"H7225\"\\w*, God \\add made\\add* it.\\f + \\fr 1:1 \\ft note\\f*\n"
        verses, _, _ = usfm.parse_book(src)
        self.assertEqual(verses["1.1"], "In the beginning, God made it.")

    def test_poetry_lines_join_the_current_verse(self):
        src = "\\c 23\n\\q1\n\\v 1 The LORD is my shepherd;\n\\q2 I shall lack nothing.\n\\v 2 He makes me lie down.\n"
        verses, _, _ = usfm.parse_book(src)
        self.assertEqual(verses["23.1"], "The LORD is my shepherd; I shall lack nothing.")
        self.assertEqual(verses["23.2"], "He makes me lie down.")

    def test_headings_are_kept_apart_from_verse_text(self):
        src = "\\c 3\n\\d A Psalm by David.\n\\q1\n\\v 1 LORD, how many.\n\\s1 A section\n\\p\n\\v 2 Next verse.\n"
        verses, headings, _ = usfm.parse_book(src)
        self.assertEqual(verses["3.1"], "LORD, how many.")
        self.assertEqual(headings["3.1"], ["A Psalm by David."])
        self.assertEqual(headings["3.2"], ["A section"])

    def test_selah_marker_text_stays(self):
        src = "\\c 3\n\\q1\n\\v 2 No help for him. \\qs Selah.\\qs*\n"
        verses, _, _ = usfm.parse_book(src)
        self.assertEqual(verses["3.2"], "No help for him. Selah.")

    def test_verse_without_text_is_kept_empty(self):
        src = "\\c 8\n\\p\n\\v 36 \\f + \\fr 8:36 \\ft Some manuscripts add more.\\f*\n\\v 37 Text.\n"
        verses, _, _ = usfm.parse_book(src)
        self.assertEqual(verses["8.36"], "")

    def test_bridge_is_recorded_not_dropped(self):
        src = "\\c 1\n\\p\n\\v 3-4 Joined text.\n"
        verses, _, bridges = usfm.parse_book(src)
        self.assertEqual(verses["1.3"], "Joined text.")
        self.assertEqual(bridges, {"1.4": "1.3"})

    def test_duplicate_verse_is_an_error(self):
        with self.assertRaises(ValueError):
            usfm.parse_book("\\c 1\n\\v 1 a\n\\v 1 b\n")


if __name__ == "__main__":
    unittest.main()
