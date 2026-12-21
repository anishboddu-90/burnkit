# NetworkX trees

Install BurnKit and then run `python -m pip install networkx`. The adapter uses NetworkX only when called. The rest of BurnKit works without it.

## Solve with your own node labels

```python
import networkx as nx
from burnkit import networkx as bnx

nodes = ["Oak", "Ash", "Elm", "Pine", "Fir"]
graph = nx.path_graph(nodes)
sources = bnx.burning_sequence(graph, nodelist=nodes)
assert len(sources) == bnx.burning_number(graph) == 3
print(sources)
```

The sequence contains original node labels in chronological order. Labels can mix strings, numbers, tuples and other valid NetworkX nodes. Use `engine="python"`, `"c"` or `"sat"` for a specific solver. The default is `"auto"`.

Use a nonempty, undirected simple tree. The adapter rejects multigraphs, loops, cycles, disconnected graphs and edge weights other than one. An absent `weight` means one. Other attributes are ignored. Each call reads the current graph without changing it.

## Export and replay a cover

```python
import json
import burnkit as bk

tree, labels = bnx.from_networkx(graph, nodelist=nodes)
record = bnx.certificate(graph, sources, nodelist=nodes)
restored = json.loads(json.dumps(record))

assert bk.check_certificate(restored, tree=tree)
assert bnx.check_certificate(graph, restored, nodelist=nodes, radii=[2, 1, 0])
assert tuple(labels[i] for i in restored["centres"]) == sources
```

`from_networkx` assigns integers 0 through n − 1. The tuple `labels` maps each integer back to its node. By default this follows `tuple(graph)`, so rebuilding a graph in a different insertion order may change the indices. To reproduce them, supply every node exactly once in the same `nodelist` on each call. For graphs already labelled 0 through n − 1, use `nodelist=range(len(graph))` to preserve the numbers.

A `burnkit-cover-v1` record stores the numbered tree, radii and centres. Keep the node order separately if the original labels matter. Arbitrary node objects need never enter JSON. The checker compares the numbered tree and verifies coverage. It cannot authenticate the original labels. The optional `radii` argument binds the exact slot order.

`certificate(graph, sources)` accepts a complete legal schedule, even when a shorter one exists. Omit the sources to compute an optimal schedule. The resulting radii descend from k − 1 to zero. A positive cover check establishes an upper bound of k rounds for these radii. It does not check chronological legality or optimality of a supplied record.

Run `python -m unittest discover -s tests -p test_networkx.py -v` from the project root with BurnKit installed to exercise the adapter.
