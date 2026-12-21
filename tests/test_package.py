"""Dependency-free regression tests for the distributed library."""

from collections import Counter
from itertools import product
from math import isqrt
import unittest

import burnkit as bk


def canonical_tree(tree):
    """Compare all rootings independently of the enumeration algorithm."""
    def shape(vertex, parent):
        return tuple(sorted(shape(w, vertex) for w in tree.adjacency[vertex]
                            if w != parent))

    return min(shape(v, None) for v in range(tree.order))


def brute_rounds(tree):
    """BFS over burned sets. Each choice ignites one vertex, with simultaneous spread."""
    target = frozenset(range(tree.order))
    states = {frozenset()}
    for k in range(1, tree.order + 1):
        following = set()
        for burned in states:
            spread = burned.union(*(tree.adjacency[i] for i in burned))
            for source in target - burned:
                next_state = spread | {source}
                if next_state == target:
                    return k
                following.add(next_state)
        states = following
    raise AssertionError("tree not burnable")


class PackageTests(unittest.TestCase):
    def test_enumeration(self):
        for n, total in enumerate([1, 1, 1, 2, 3, 6, 11, 23, 47, 106, 235, 551], 1):
            trees = list(bk.enumerate_trees(n))
            self.assertEqual(len(trees), total)
            self.assertEqual(len({canonical_tree(t) for t in trees}), total)
            if n <= 10:
                for leaves, count in Counter(len(t.leaves) for t in trees).items():
                    self.assertEqual(bk.count_trees(n, leaves=leaves), count)

    def test_rounds_and_optima(self):
        for n in range(1, 10):
            for tree in bk.enumerate_trees(n):
                k = brute_rounds(tree)
                sources = bk.burning_sequence(tree, engine="python")
                self.assertEqual(len(sources), k)
                self.assertTrue(bk.check_cover(tree, reversed(range(k)), sources))
                layers = bk.simulate(tree, sources)
                self.assertEqual(sorted(v for row in layers for v in row), list(range(n)))
                for i, source in enumerate(sources):
                    self.assertIn(source, layers[i])

    def test_spread_semantics(self):
        tree = bk.Tree(5, [(i, i+1) for i in range(4)])
        self.assertEqual(bk.simulate(tree, []), ())
        # Vertex 1 may also ignite by spread in round 2.
        self.assertEqual(bk.simulate(tree, [0, 1]), ((0,), (1,)))
        self.assertEqual(bk.simulate(tree, [0, 4, 2]), ((0,), (1, 4), (2, 3)))
        for sources in ([0, 0], [0, 4, 1], [-1], [True], [5]):
            with self.assertRaises(ValueError):
                bk.simulate(tree, sources)

    def test_path(self):
        for n in [1, 2, 9, 10, 15, 25, 26, 49, 99, 144, 225, 321]:
            tree = bk.Tree(n, [(i, i+1) for i in range(n-1)])
            self.assertEqual(bk.b(tree, engine="python"), isqrt(n-1)+1)

    def test_arbitrary_radii(self):
        for n in range(1, 8):
            for tree in bk.enumerate_trees(n):
                for radii in [(), (0,), (1,), (0, 2), (1, 1), (1, 0, 1), (2, 0, 0)]:
                    exists = any(bk.check_cover(tree, radii, row)
                                 for row in product(range(n), repeat=len(radii)))
                    actual = bk.find_cover(tree, radii, engine="python")
                    self.assertEqual(exists, actual is not None)
                    if exists:
                        self.assertTrue(bk.check_cover(tree, radii, actual))

    def test_optimal_covers(self):
        for n in range(1, 8):
            for tree in bk.enumerate_trees(n):
                k = bk.b(tree)
                expected = {row for row in product(range(n), repeat=k)
                            if bk.check_cover(tree, range(k), row)}
                actual = list(bk.all_optimal_covers(tree))
                self.assertEqual(len(actual), len(expected))
                self.assertEqual(set(actual), expected)
                self.assertEqual(bk.forced_structure(tree)["count"], len(expected))

    def test_invalid(self):
        for args in ((0, []), (2, [(0, 0)]), (2, [(0, True)]), (2**60, [])):
            with self.assertRaises(ValueError):
                bk.Tree(*args)
        for value in (None, [], {}, {"format": "burnkit-cover-v1", "tree": None}):
            self.assertFalse(bk.check_certificate(value))
        for radii in ([True], [-1], [0.5]):
            with self.assertRaises(ValueError):
                bk.find_cover(bk.Tree(1, []), radii)


if __name__ == "__main__":
    unittest.main()
