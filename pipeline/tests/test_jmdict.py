import io
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import jmdict as jm

XML = """<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE JMdict [
<!ENTITY n "noun (common) (futsuumeishi)">
<!ENTITY v5u "Godan verb with 'u' ending">
<!ENTITY v5s "Godan verb with 'su' ending">
<!ENTITY adj-i "adjective (keiyoushi)">
<!ENTITY adj-na "adjectival nouns or quasi-adjectives (keiyodoshi)">
<!ENTITY adv "adverb (fukushi)">
<!ENTITY v5k "Godan verb with 'ku' ending">
]>
<JMdict>
<entry><ent_seq>1</ent_seq><k_ele><keb>覆う</keb><ke_pri>news1</ke_pri></k_ele><r_ele><reb>おおう</reb></r_ele>
<sense><pos>&v5u;</pos><gloss>to cover</gloss><gloss>to hide</gloss><gloss>to wrap</gloss></sense></entry>
<entry><ent_seq>2</ent_seq><k_ele><keb>覆す</keb></k_ele><r_ele><reb>くつがえす</reb></r_ele>
<sense><pos>&v5s;</pos><gloss>to overturn</gloss></sense></entry>
<entry><ent_seq>3</ent_seq><k_ele><keb>神</keb><ke_pri>ichi1</ke_pri></k_ele><r_ele><reb>かみ</reb></r_ele>
<sense><pos>&n;</pos><gloss>god</gloss><gloss>deity</gloss></sense><sense><gloss>spirit</gloss></sense></entry>
<entry><ent_seq>4</ent_seq><k_ele><keb>神</keb></k_ele><r_ele><reb>しん</reb></r_ele>
<sense><pos>&n;</pos><gloss>mind</gloss></sense></entry>
<entry><ent_seq>5</ent_seq><k_ele><keb>空しい</keb></k_ele><r_ele><reb>むなしい</reb></r_ele>
<sense><pos>&adj-i;</pos><gloss>vain</gloss></sense></entry>
<entry><ent_seq>7</ent_seq><k_ele><keb>彼</keb></k_ele><r_ele><reb>かれ</reb></r_ele>
<sense><pos>&n;</pos><gloss>he</gloss></sense></entry>
<entry><ent_seq>8</ent_seq><k_ele><keb>彼</keb></k_ele><r_ele><reb>かれ</reb></r_ele>
<sense><pos>&n;</pos><gloss>that</gloss></sense></entry>
<entry><ent_seq>9</ent_seq><k_ele><keb>家</keb><ke_pri>ichi1</ke_pri></k_ele><r_ele><reb>いえ</reb></r_ele>
<sense><pos>&n;</pos><gloss>house</gloss></sense></entry>
<entry><ent_seq>10</ent_seq><k_ele><keb>家</keb></k_ele><r_ele><reb>いえ</reb></r_ele>
<sense><pos>&n;</pos><gloss>family</gloss></sense></entry>
<entry><ent_seq>11</ent_seq><k_ele><keb>里</keb></k_ele><r_ele><reb>さと</reb></r_ele>
<sense><pos>&n;</pos><gloss>village</gloss></sense></entry>
<entry><ent_seq>12</ent_seq><k_ele><keb>里</keb></k_ele><r_ele><reb>さと</reb></r_ele>
<sense><pos>&n;</pos><gloss>village</gloss></sense></entry>
<entry><ent_seq>13</ent_seq><k_ele><keb>乾く</keb></k_ele><r_ele><reb>かわく</reb></r_ele>
<sense><pos>&v5k;</pos><gloss>to get dry</gloss></sense></entry>
<entry><ent_seq>14</ent_seq><k_ele><keb>渇く</keb></k_ele><r_ele><reb>かわく</reb></r_ele>
<sense><pos>&v5k;</pos><gloss>to be thirsty</gloss></sense></entry>
<entry><ent_seq>6</ent_seq><k_ele><keb>神</keb></k_ele><r_ele><reb>かみ</reb></r_ele>
<sense><pos>&adj-na;</pos><gloss>divine</gloss></sense></entry>
</JMdict>
"""


def index():
    return jm.parse(io.BytesIO(XML.encode()))


class Parsing(unittest.TestCase):
    def test_entities_and_priority(self):
        idx = index()
        cover = idx["覆う"][0]
        self.assertTrue(cover.common)
        self.assertEqual(cover.senses[0].pos, ("Godan verb with 'u' ending",))
        self.assertFalse(idx["覆す"][0].common)

    def test_pos_is_inherited_by_later_senses(self):
        senses = index()["神"][0].senses
        self.assertEqual(len(senses), 2)
        self.assertEqual(senses[1].pos, senses[0].pos)


class Lookup(unittest.TestCase):
    def test_reading_rejects_the_wrong_verb(self):
        idx = index()
        self.assertIsNone(jm.lookup(idx, ["覆す"], "v", "おおい"))
        self.assertEqual(jm.lookup(idx, ["覆う"], "v", "おおい").seq, 1)

    def test_homograph_is_resolved_by_printed_reading(self):
        idx = index()
        self.assertEqual(jm.lookup(idx, ["神"], "n", "かみ").seq, 3)
        self.assertEqual(jm.lookup(idx, ["神"], "n", "しん").seq, 4)
        self.assertIsNone(jm.lookup(idx, ["神"], "n", "じん"))

    def test_part_of_speech_must_match(self):
        idx = index()
        self.assertEqual(jm.lookup(idx, ["神"], "an", "かみ").seq, 6)
        self.assertIsNone(jm.lookup(idx, ["神"], "v", "かみ"))

    def test_printed_reading_must_already_be_modern_kana(self):
        idx = index()
        self.assertIsNone(jm.lookup(idx, ["覆う"], "v", "おほひ"))
        self.assertEqual(jm.lookup(idx, ["覆う"], "v", "おおう").seq, 1)
        self.assertEqual(jm.lookup(idx, ["空しい"], "a", "むなしく").seq, 5)

    def test_unresolvable_homographs_get_no_gloss(self):
        self.assertIsNone(jm.lookup(index(), ["彼"], "n", "かれ"))

    def test_one_common_entry_wins_over_uncommon_ones(self):
        self.assertEqual(jm.lookup(index(), ["家"], "n", "いえ").seq, 9)

    def test_identical_glosses_are_not_ambiguous(self):
        self.assertEqual(jm.lookup(index(), ["里"], "n", "さと").seq, 11)

    def test_variant_spellings_that_resolve_to_different_meanings_give_no_gloss(self):
        idx = index()
        self.assertEqual(jm.lookup(idx, ["乾く"], "v", "かわか").seq, 13)
        self.assertIsNone(jm.lookup(idx, ["乾く", "渇く"], "v", "かわか"))

    def test_variant_spellings_that_agree_still_resolve(self):
        self.assertEqual(jm.lookup(index(), ["覆う", "覆う"], "v", "おおい").seq, 1)

    def test_unknown_word_has_no_gloss(self):
        self.assertIsNone(jm.lookup(index(), ["曠"], "n", "ひろし"))


class Glosses(unittest.TestCase):
    def test_caps_senses_and_uses_first_matching_sense(self):
        idx = index()
        self.assertEqual(jm.gloss_text(idx["覆う"][0], "v"), "to cover; to hide")
        self.assertEqual(jm.gloss_text(idx["神"][0], "n"), "god; deity")

    def test_long_glosses_are_cut_at_a_boundary(self):
        entry = jm.Entry(9, ("x",), ("x",), (jm.Sense(("noun (common) (futsuumeishi)",), ("a" * 50, "b" * 50)),), False)
        self.assertEqual(jm.gloss_text(entry, "n"), "a" * 50)

    def test_table_reports_ids_it_cannot_resolve(self):
        table, missing = jm.build_table(["1:v", "3:n", "999:n", "3:v"], index())
        self.assertEqual(table["1:v"], ["覆う", "to cover; to hide"])
        self.assertEqual(table["3:n"], ["神", "god; deity"])
        self.assertEqual(sorted(missing), ["3:v", "999:n"])


if __name__ == "__main__":
    unittest.main()
