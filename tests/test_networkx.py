"""Integration checks for the optional NetworkX adapter."""

from importlib.util import find_spec
import json
import sys
import unittest
from unittest.mock import patch

import burnkit as bk
from burnkit import networkx as bnx


HAS_NX = find_spec("networkx") is not None
if HAS_NX:
    import networkx as nx


class OptionalDependency(unittest.TestCase):
    def test_missing_dependency(self):
        with patch.dict(sys.modules, {"networkx": None}):
            self.assertEqual(bk.b(bk.Tree(1, ())), 1)
            with self.assertRaisesRegex(ImportError, "pip install networkx"):
                bnx.burning_number(object())


@unittest.skipUnless(HAS_NX, "install networkx for integration tests")
class NetworkXAdapter(unittest.TestCase):
    def test_original_labels_and_json_round_trip(self):
        token = object()
        nodes = ["east", 50, ("branch", 3), token, "west"]
        graph = nx.path_graph(nodes)
        graph["east"][50].update(weight=1.0, color="red")
        tree, labels = bnx.from_networkx(graph)
        self.assertEqual(labels, tuple(nodes))
        self.assertEqual(tree.order, 5)
        sequence = bnx.burning_sequence(graph)
        self.assertEqual(len(sequence), bnx.burning_number(graph))
        self.assertEqual(len(sequence), 3)
        record = json.loads(json.dumps(bnx.certificate(graph, sequence)))
        self.assertEqual(record["radii"], [2, 1, 0])
        self.assertEqual(tuple(labels[i] for i in record["centres"]), sequence)
        self.assertTrue(bk.check_certificate(record, tree=tree))
        self.assertTrue(bnx.check_certificate(graph, record, radii=[2, 1, 0]))
        self.assertFalse(bnx.check_certificate(graph, record, radii=[0, 1, 2]))
        self.assertEqual(graph["east"][50], {"weight": 1.0, "color": "red"})

    def test_pin_indices(self):
        graph = nx.Graph()
        graph.add_nodes_from([1, 0, 2, 3])
        graph.add_edges_from([(0, 1), (1, 2), (2, 3)])
        order = range(4)
        record = bnx.certificate(graph, nodelist=order)
        self.assertTrue(bnx.check_certificate(nx.path_graph(4), record))
        self.assertFalse(bnx.check_certificate(graph, record))
        self.assertTrue(bnx.check_certificate(graph, record, nodelist=order))
        self.assertFalse(bnx.check_certificate(nx.star_graph(3), record))
        record["centres"] = [0, 0]
        self.assertFalse(bnx.check_certificate(graph, record, nodelist=order))

    def test_supplied_schedule(self):
        graph = nx.path_graph(["a", "b", "c", "d", "e"])
        valid = bnx.certificate(graph, iter(["a", "d", "e"]))
        self.assertEqual(valid["centres"], (0, 3, 4))
        # A repeated centre covers the path here but is not a legal ignition.
        for sources in (["c", "c", "c"], ["a"], [], ["missing"], [["a"]]):
            with self.assertRaises(ValueError):
                bnx.certificate(graph, sources)
        with self.assertRaises(TypeError):
            bnx.certificate(graph, {"a", "d", "e"})

    def test_invalid_graphs_and_orders(self):
        with self.assertRaises(TypeError):
            bnx.from_networkx([(0, 1)])
        loop = nx.Graph()
        loop.add_edge(0, 0)
        weighted = nx.path_graph(2)
        weighted[0][1]["weight"] = 2
        for graph in (nx.Graph(), nx.empty_graph(2), nx.cycle_graph(4), loop,
                      nx.DiGraph([(0, 1)]), nx.MultiGraph([(0, 1)]), weighted):
            with self.assertRaises(ValueError):
                bnx.burning_number(graph)
        graph = nx.path_graph(3)
        for order in ([0, 1], [0, 1, 1], [0, 1, 2, 2], [0, 1, 3]):
            with self.assertRaises(ValueError):
                bnx.from_networkx(graph, nodelist=order)
        with self.assertRaises(TypeError):
            bnx.from_networkx(graph, nodelist={0, 1, 2})

    def test_singleton_and_equal_aliases(self):
        graph = nx.empty_graph([1])
        sources = bnx.burning_sequence(graph, nodelist=[1.0])
        self.assertEqual(sources, (1,))
        self.assertIs(type(sources[0]), int)
        self.assertTrue(bnx.check_certificate(graph, bnx.certificate(graph)))

    def test_spread_on_networkx_graphs(self):
        total = 0
        for n in range(2, 10):
            for tree in nx.nonisomorphic_trees(n):
                graph = nx.relabel_nodes(tree, {v: ("node", v) for v in tree})
                sources = bnx.burning_sequence(graph, engine="python")
                burned = set()
                for source in sources:
                    self.assertNotIn(source, burned)
                    burned = burned | {source} | {v for u in burned for v in graph[u]}
                self.assertEqual(burned, set(graph))
                self.assertEqual(len(sources), bnx.burning_number(graph))
                total += 1
        self.assertEqual(total, 94)


if __name__ == "__main__":
    unittest.main()
