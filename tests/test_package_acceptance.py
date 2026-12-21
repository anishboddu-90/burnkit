"""Opt-in tests against nauty, SAT and brute force. See PYTHON.md."""

import os

from collections import defaultdict
from functools import cache
from itertools import combinations_with_replacement, product
import random
from shutil import which
from subprocess import check_output
import unittest
from unittest.mock import patch

import burnkit as bk

ENABLED = os.getenv("BURNKIT_ACCEPTANCE") == "1"
if ENABLED:
    import networkx as nx


@cache
def nauty_rows():
    gentreeg = next((p for command in ("gentreeg", "nauty-gentreeg")
                    if (p := which(command))), None)
    if gentreeg is None:
        raise RuntimeError("the frozen acceptance suite requires nauty's gentreeg")
    rows = defaultdict(list)
    for line in check_output([gentreeg, "-q", "1:11"]).splitlines():
        graph = nx.from_sparse6_bytes(line)
        rows[len(graph)].append(graph)
    return rows


@cache
def graph_key(graph):
    # A minimum over all rootings is invariant under every relabelling.
    return min(nx.to_nested_tuple(graph, root, canonical_form=True) for root in graph)


def key(tree):
    return graph_key(nx.from_edgelist(tree.edges)) if tree.order > 1 else ()


def verify_stream(test, stream, expected):
    keys = [key(tree) for tree in stream]
    test.assertEqual(len(keys), len(set(keys)), "duplicate isomorphism class")
    test.assertEqual(set(keys), {graph_key(graph) for graph in expected})


def segment_maximum(graph):
    ends = [v for v in graph if graph.degree(v) != 2]
    lengths = []
    for i, a in enumerate(ends):
        for b in ends[i + 1:]:
            path = nx.shortest_path(graph, a, b)
            if all(graph.degree(v) == 2 for v in path[1:-1]):
                lengths.append(len(path) - 2)
    return max(lengths, default=0)


def path_distance(graph):
    # Try all possible spines with literal shortest paths, without leaf peeling.
    distances = dict(nx.all_pairs_shortest_path_length(graph))
    return min(max((distances[a][v] + distances[b][v] - distances[a][b]) // 2
                   for v in graph)
               for a, b in combinations_with_replacement(graph, 2))


@unittest.skipUnless(ENABLED, "set BURNKIT_ACCEPTANCE=1 to run optional checks")
class Acceptance(unittest.TestCase):
    def test_enumerators_and_burnside_against_nauty(self):
        total, capped_memberships = 0, 0
        for order, graphs in nauty_rows().items():
            metadata = [
                (g, sum(d == 1 for _, d in g.degree), sum(d > 2 for _, d in g.degree),
                 segment_maximum(g), path_distance(g)) for g in graphs
            ]
            verify_stream(self, bk.enumerate_trees(order), graphs)
            total += len(graphs)
            for family, idx, accept in (
                ("spider", 2, lambda x: x == 1), ("bispider", 2, lambda x: x == 2),
                ("caterpillar", 4, lambda x: x <= 1), ("lobster", 4, lambda x: x <= 2),
            ):
                verify_stream(self, bk.enumerate_trees(order, family=family),
                              [entry[0] for entry in metadata if accept(entry[idx])])
            for branches in range(order + 1):
                verify_stream(self, bk.enumerate_trees(order, branches=branches),
                              [g for g, _, k, _, _ in metadata if k == branches])
            for leaves in range(order + 1):
                for cap in (0, 1, 2, None):
                    expected = [g for g, n, _, c, _ in metadata
                                if n == leaves and (cap is None or c <= cap)]
                    verify_stream(self, bk.enumerate_trees(order, leaves=leaves, cap=cap), expected)
                    self.assertEqual(bk.count_trees(order, leaves=leaves, cap=cap), len(expected))
                    for family, maximum in (("caterpillar", 1), ("lobster", 2)):
                        verify_stream(self, bk.enumerate_trees(order, leaves=leaves, cap=cap,
                                                              family=family),
                                      [g for g, n, _, c, d in metadata
                                       if n == leaves and d <= maximum and (cap is None or c <= cap)])
                    for branches in range(order + 1):
                        subset = [g for g, n, k, c, _ in metadata
                                  if n == leaves and k == branches and (cap is None or c <= cap)]
                        verify_stream(self, bk.enumerate_trees(
                            order, leaves=leaves, cap=cap, branches=branches), subset)
                        self.assertEqual(bk.count_trees(
                            order, leaves=leaves, cap=cap, branches=branches), len(subset))
                    capped_memberships += len(expected)
            for distance in range(1, order + 1):
                expected = []
                for graph, _, branches, _, _ in metadata:
                    if branches == 2:
                        a, b = (v for v, d in graph.degree if d >= 3)
                        if nx.shortest_path_length(graph, a, b) == distance:
                            expected.append(graph)
                verify_stream(self, bk.bispiders(order, distance=distance), expected)
            for graph in graphs:
                if all(d != 2 for _, d in graph.degree):
                    tree = bk.Tree(order, graph.edges)
                    hit = bk.hit_from_tree(tree)
                    self.assertIn(hit, bk.hit_cores(len(tree.leaves)))
                    self.assertEqual(key(bk.subdivide(hit, [0] * len(hit.edges))), graph_key(graph))
        self.assertEqual((total, capped_memberships), (436, 1025))
        print(f"BK-Enumeration trees={total} capped_memberships={capped_memberships}", flush=True)

    def test_native_decisions_against_sat(self):
        checked = positives = 0
        radius_lists = [r for k in range(5) for r in combinations_with_replacement(range(5), k)]
        for order in range(1, 11):
            for graph in nauty_rows()[order]:
                tree = bk.Tree(order, graph.edges)
                for radii in radius_lists:
                    native = bk.find_cover(tree, radii, engine="c")
                    sat = bk.find_cover(tree, radii, engine="sat")
                    python = bk.find_cover(tree, radii, engine="python")
                    self.assertEqual(python is None, sat is None, (tree, radii))
                    self.assertEqual(native is None, sat is None, (tree, radii))
                    if native is not None:
                        self.assertTrue(bk.check_cover(tree, radii, python), (tree, radii, python))
                        self.assertTrue(bk.check_cover(tree, radii, native), (tree, radii, native))
                        self.assertTrue(bk.check_cover(tree, radii, sat), (tree, radii, sat))
                        positives += 1
                    checked += 1
        self.assertEqual((checked, positives), (25326, 22953))
        print(f"BK-Decision instances={checked} positives={positives}", flush=True)

    def test_optimal_covers_and_forced_structure_against_brute_force(self):
        tree_count = witness_count = 0
        for order in range(1, 9):
            for graph in nauty_rows()[order]:
                tree = bk.Tree(order, graph.edges)
                distances = dict(nx.all_pairs_shortest_path_length(graph))
                balls = [[{v for v in graph if distances[c][v] <= r} for c in graph]
                         for r in range(order)]
                vertices = set(graph)
                for m in range(1, order + 1):
                    witnesses = {centres for centres in product(range(order), repeat=m)
                                 if set.union(*(balls[r][c] for r, c in enumerate(centres))) == vertices}
                    if witnesses:
                        break
                self.assertEqual(bk.b(tree), m)
                actual = list(bk.all_optimal_covers(tree))
                self.assertEqual(set(actual), witnesses)
                self.assertEqual(len(actual), len(witnesses))
                possible = [set(centres) for centres in zip(*witnesses)]
                signature = bk.forced_structure(tree)
                self.assertEqual(signature["count"], len(witnesses))
                self.assertEqual(signature["burning_number"], m)
                self.assertEqual(signature["possible_centres_by_radius"],
                                 tuple(tuple(sorted(s)) for s in possible))
                self.assertEqual(signature["forced_centres_by_radius"],
                                 tuple(next(iter(s)) if len(s) == 1 else None for s in possible))
                self.assertEqual(signature["always_covered_by_radius"],
                                 tuple(tuple(sorted(set.intersection(*(balls[r][c] for c in cs))))
                                       for r, cs in enumerate(possible)))
                self.assertEqual(signature["possibly_covered_by_radius"],
                                 tuple(tuple(sorted(set.union(*(balls[r][c] for c in cs))))
                                       for r, cs in enumerate(possible)))
                self.assertEqual(signature["always_used_centres"],
                                 tuple(sorted(set.intersection(*(set(t) for t in witnesses)))))
                tree_count += 1
                witness_count += len(witnesses)
        self.assertEqual((tree_count, witness_count), (48, 3067))
        print(f"BK-Covers trees={tree_count} labelled_covers={witness_count}", flush=True)

    def test_native_doubling_across_slot_limit(self):
        for n, expected in ((256, 16), (257, 17), (289, 17), (290, 18), (320, 18)):
            with self.subTest(n=n):
                path = bk.Tree(n, [(i, i + 1) for i in range(n - 1)])
                self.assertEqual(bk.b(path, engine="c"), expected)
                sources = bk.burning_sequence(path, engine="c")
                self.assertEqual(len(sources), expected)
                self.assertEqual(sum(map(len, bk.simulate(path, sources))), n)
        # Simulate a small cap. An infeasible last budget must yield an
        # explicit error, not an assumed upper bound or an endless search.
        with patch.object(bk._native, "limits", return_value=(320, 3)):
            path = bk.Tree(10, [(i, i + 1) for i in range(9)])
            with self.assertRaisesRegex(ValueError, "exceeds the C engine limit"):
                bk.b(path, engine="c")

    def test_native_slot_and_word_boundaries(self):
        rng = random.Random(2412)
        order_limit, slot_limit = bk._native.limits()
        self.assertGreaterEqual(order_limit, 320)
        for order in (63, 64, 65, 127, 128, 129, 255, 256, 257, order_limit):
            labels = list(range(order))
            rng.shuffle(labels)
            path = bk.Tree(order, zip(labels, labels[1:]))
            self.assertFalse(bk.coverable(path, (0,) * slot_limit, engine="c"))
            for radii in (((order + 1) // 2,), ((order - 2) // 2,),
                          (0, order, 1, 1, 0), (10 ** 30,)):
                native = bk.find_cover(path, radii, engine="c")
                sat = bk.find_cover(path, radii, engine="sat")
                expected = sum(2 * r + 1 for r in radii) >= order
                self.assertEqual((native is not None, sat is not None), (expected, expected))
                if expected:
                    self.assertTrue(bk.check_cover(path, radii, native))
        star = bk.spider([1] * (order_limit - 1))
        self.assertTrue(bk.coverable(star, [1], engine="c"))
        self.assertFalse(bk.coverable(star, [0] * slot_limit, engine="c"))
        self.assertTrue(bk.coverable(star, [0] * slot_limit + [1]))
        self.assertTrue(bk.coverable(bk.spider([1] * order_limit), [1]))
        with self.assertRaises(ValueError):
            bk.coverable(star, [0] * slot_limit + [1], engine="c")


if __name__ == "__main__":
    unittest.main()
