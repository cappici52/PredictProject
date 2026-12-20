import unittest
import json
from pathlib import Path
from search78 import search, np, METHODS

root = Path(__file__).resolve().parents[1]
extra = [n for d,n in json.loads((root/'data/archive78.json').read_text())['draws']]
archive = extra+[n for d,n in json.loads((root/'data/archive77.json').read_text())[:102]]


class NestedTest(unittest.TestCase):
    def test_prefix_and_feature_cutoff(self):
        full = search(archive, len(extra))
        # Prefix ends two draws before the target. Compare across a refit boundary.
        prefix = search(archive[:-5], len(extra))
        self.assertEqual(len(full),len(prefix)+5)
        self.assertEqual(full[:len(prefix)],prefix)
        for row in full:
            self.assertIn(row["choice"],METHODS[:5])
            self.assertTrue(np.allclose(np.sum(row["groups"],axis=-1),1))
            self.assertAlmostEqual(sum(row["weights"]),1)
            expected = np.einsum('mij,m->ij',row["groups"][:5],row["weights"])
            np.testing.assert_allclose(expected,row["groups"][5])

    def test_outer_targets_cannot_select_method_in_same_block(self):
        changed = archive[:len(extra)+70]+['000000']*32
        a = search(archive,len(extra))
        b = search(changed,len(extra))
        self.assertEqual(a[:2],b[:2])
        self.assertEqual(a[23]["weights"],b[23]["weights"])
        self.assertEqual(a[23]["choice"],b[23]["choice"])
        self.assertNotEqual(a[24]["weights"],b[24]["weights"])


if __name__ == "__main__":
    unittest.main()
