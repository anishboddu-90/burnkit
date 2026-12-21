"""Exercise the atlas from any working directory, using only Python's stdlib."""

from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
from collections import Counter
import hashlib
import json
import unittest


spec = spec_from_file_location("atlas", Path(__file__).resolve().parents[1] / "scripts/atlas.py")
atlas = module_from_spec(spec)
spec.loader.exec_module(atlas)


class AtlasTests(unittest.TestCase):
    def test_full_audit(self):
        atlas.verify(atlas.DATA)

    def test_ids_and_extended_orders(self):
        rows = json.loads((atlas.DATA / "trees.json").read_bytes())
        self.assertEqual(len(rows), 32508)
        old = (atlas.compact(rows[:5447]) + "\n").encode()
        self.assertEqual(hashlib.sha256(old).hexdigest(),
                         "287ca4ef43b6fcaacad9c548a8c2b7e9772c29218e978bb3e134be8e2bef6a7f")
        self.assertEqual(Counter(row[0] for row in rows[5447:]), {15: 7741, 16: 19320})
        self.assertEqual(Counter(row[2] for row in rows), {1: 1, 2: 28, 3: 10654, 4: 21825})
        self.assertEqual(rows[13189 - 1][2:], [4, [0, 6, 13, 15], 2, 0, 15, "path"])

    def test_same_round_spread(self):
        # A vertex may be ignited in the same round it receives a wave.
        graph = atlas.adjacency(2, [(0, 1)])
        self.assertEqual(atlas.minimum_sequence(graph), [0, 1])
        atlas.replay(graph, [0, 1])
        with self.assertRaisesRegex(ValueError, "already burning"):
            atlas.replay(graph, [0, 0])

    def test_counterfeit_sequences(self):
        graph = atlas.adjacency(4, [(0, 1), (1, 2), (2, 3)])
        with self.assertRaisesRegex(ValueError, "unburned"):
            atlas.replay(graph, [0, 3])
        with self.assertRaisesRegex(ValueError, "first shortest"):
            atlas.audit([[4, [[0, 1], [1, 2], [2, 3]], 3, [0, 1, 3], 2, 0, 3, "path"]])

    def test_relabelled_tree(self):
        a = atlas.adjacency(5, [(0, 1), (1, 2), (1, 3), (3, 4)])
        b = atlas.adjacency(5, [(0, 2), (0, 3), (0, 4), (1, 4)])
        self.assertEqual(atlas.canonical(a), atlas.canonical(b))

    def test_missing_and_duplicate_rows(self):
        one = [1, [], 1, [0], 0, 0, 0, "path"]
        with self.assertRaisesRegex(ValueError, "duplicate"):
            atlas.audit([one, one])
        with self.assertRaisesRegex(ValueError, "incomplete order 2"):
            atlas.audit([one])


if __name__ == "__main__":
    unittest.main()
