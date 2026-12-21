# Graph burning on trees with Python

For a finite, nonempty tree T, `b(T)` is the least number of rounds needed to burn every vertex. The Python package computes this number, constructs an optimal sequence and enumerates trees up to isomorphism. The default solver runs on Python 3.10 or later using the standard library.

AI assisted with the implementation, testing and documentation. All solvers run locally. The included tests cover finite cases.

## Installation

From the extracted project folder, run these commands in a Python environment.

```sh
python -m pip install --no-index dist/burnkit-1.1.0-py3-none-any.whl
burnkit --version
burnkit --help
```

For NetworkX node labels, run `python -m pip install networkx` and import `from burnkit import networkx as bnx`. Use `bnx.burning_sequence(G)` on a nonempty, undirected, unweighted tree.

You can also install from source with `python -m pip install .` or run straight from the checkout with `PYTHONPATH=src python -m burnkit --help` on macOS or Linux.

```python
import burnkit as bk

tree = bk.bispider([2, 3], [1, 4], distance=2)
sources = bk.burning_sequence(tree)
print(f"{tree.order} vertices, {len(sources)} rounds")
for i, layer in enumerate(bk.simulate(tree, sources), 1):
    print(f"Round {i} · ignite {sources[i-1]} · newly burned {layer}")

assert len(sources) == bk.b(tree) == 4
assert not bk.coverable(tree, range(3))
```

In round *i*, choose a vertex unburned at the start of the round. Fire spreads one edge from each vertex that was burning then. Your choice is legal even if fire reaches it in the same round. By round *k*, fire from the chosen vertex has spread a distance of *k* − *i* edges.

## Ball covers and ignition sequences

The distinction matters even on the path 0–1–2–3–4. The single ball of radius two about vertex 2 covers the path. Burning the path takes three rounds. In two rounds the radii would be one and zero, so at most four vertices could burn.

A cover certifies an upper bound of *k* rounds when its radii are 0, …, *k* − 1. Its centres need not form a legal schedule in the supplied order. The following example asks a different question. Can two radius-one balls and a singleton cover this path?

```python
import burnkit as bk

tree = bk.Tree(5, [(0, 1), (1, 2), (2, 3), (3, 4)])
radii = [1, 0, 1]
centres = bk.find_cover(tree, radii)
if centres is not None:
    cert = bk.emit_certificate(tree, radii, centres)
    assert bk.check_certificate(cert, tree=tree, radii=radii)
```

- `Tree(order, edges)` accepts one connected simple tree with labels from 0 through order − 1. Edge direction and input order are immaterial. The singleton has zero leaves. Branch vertices have degree at least three.
- `find_cover` places one centre per slot in the supplied order, allowing equal radii and repeated centres. It returns `None` when no cover exists. The corresponding Boolean query is `coverable`.
- `b(tree)` searches for the minimum k such that the radii 0 through k − 1 cover the tree. For k > 1, ruling out a cover by radii 0 through k − 2 proves the matching lower bound.
- `burning_sequence` returns sources in **chronological** order. A cover may assign a source that already burned earlier. In that case the earlier fires will cover that source’s whole final ball, so the algorithm moves the redundant ignition to a still-unburned vertex. `simulate` accepts legal partial or complete schedules and returns newly burned labels per round.
- `all_optimal_covers` yields every labelled centre tuple in **increasing radius** order. This includes redundant placements and symmetric copies. `forced_structure` reports counts, possible and forced centres, and the union and intersection of covered vertices by slot. These queries can have exponentially many answers.
- `check_certificate` replays unit-edge spread independently of the solver. It checks the cover, ignoring extra fields such as an asserted minimum or an author's notes. Bind an expected tree and radius list when checking a specific instance.

Use a JSON file for an equivalent shell workflow.

```sh
echo '{"order":5,"edges":[[0,1],[1,2],[2,3],[3,4]]}' > tree.json
burnkit schedule --tree tree.json
burnkit cover --tree tree.json > optimum.json
burnkit check-certificate optimum.json
burnkit cover --tree tree.json --radii 1 0 1 > custom.json
burnkit check-certificate custom.json
```

Certificate objects contain `format` set to `burnkit-cover-v1`, a `tree` object, and arrays `radii` and `centres` paired by index.

## Enumerate trees

```python
from burnkit import b, enumerate_trees, count_trees

for tree in enumerate_trees(8, leaves=4, family="bispider"):
    print(tree.edges, b(tree))

print(count_trees(12, leaves=5))
```

`enumerate_trees(order, *, leaves=None, branches=None, family="all", cap=None, distance=None)` returns one representative per isomorphism class. Families include all trees, spiders, bispiders, caterpillars and lobsters. Bispider head distance and arm lengths are in edges. A cap bounds the number of interior degree-two vertices on each maximal segment.

General enumeration sorts the rooted components at a centroid and resolves ties when the tree has two centroids. Fixed-leaf enumeration uses homeomorphically irreducible tree cores and symmetry-reduced subdivision vectors. `count_trees` uses the independent cycle-index computation for a fixed leaf count. For a custom core, see `hit_cores`, `hit_from_tree`, `subdivision_vectors`, `subdivide` and `burnside_count`.

## Test a conjecture

Save the following code as `claim.py`. This example asks whether every tree of order at most m² in the requested range burns within m rounds.

```python
from burnkit import coverable

def predicate(tree, m):
    if tree.order > m*m:
        return None
    return coverable(tree, range(m))
```

```sh
burnkit test-statement claim.py --range order=1:12 m=3:4
burnkit test-statement claim.py --family bispider --range order=10:14 leaves=4:5 distance=3 m=4
```

Only execute **trusted predicate files**. The `test-statement` command runs the file as ordinary Python with your permissions. It records a SHA-256 digest of the file bytes. Imported code and the surrounding environment are outside that digest.

Each range is inclusive. You can use more than one `--range` flag for distinct coordinates. A repeated coordinate name is an error. The names `order`, `leaves`, `branches`, `cap` and `distance` filter the trees. Other names become predicate keyword arguments. Return `True` for a pass, `False` for a counterexample and `None` outside the hypothesis. Add `--all-failures` to continue after finding a counterexample. Output is JSON Lines. A finite `CHECKED` result applies only to the tested cases.

The unit of a check is one tree representative and one parameter choice. Two values of `cap` can include the same tree twice. For a label-dependent statement, quantify over the relevant vertices or labellings inside the predicate. A single labelling per isomorphism class is enough only for an invariant statement.

| Exit | Meaning |
| --- | --- |
| 0 | All applicable cases passed |
| 1 | At least one counterexample |
| 2 | Empty domain or error |

## Engines and verification

The `auto` setting uses simple exact shortcuts, then an available native engine within its limits, otherwise the pure Python engine. Set `engine="python"`, `"c"` or `"sat"` explicitly in Python, or pass `--engine` to `cover` or `schedule`.

- Python and C branch on the radius that covers a deepest uncovered vertex. For each radius, a centre can be moved to the corresponding ancestor without losing coverage of any uncovered vertex. Descendants are close enough by maximal depth. Paths to vertices outside the ancestor's subtree pass through that ancestor. The search prunes states using leaf and diameter bounds.
- The opt-in SAT engine encodes labelled radius slots and asks CaDiCaL for a solution. Install it with `python -m pip install '.[sat]'` from the project root. For complete cover enumeration the default uses Python. Setting the engine to SAT uses projected model enumeration instead.
- The optional native engine supports up to 320 vertices and 24 slots. Compile from source with a compatible C11 compiler using the commands below. The wheel ships C source only. The resulting library is specific to your machine.
- Enumeration and search grow rapidly. A large instance can reach time, memory or recursion limits. An interrupted search provides no negative result.

```sh
# Core tests from a checkout
PYTHONPATH=src python -m unittest discover -s tests -p 'test_package*.py' -v

# Optional native solver on macOS or Linux, from the checkout
cc -O3 -std=c11 -fPIC -shared src/burnkit/core.c -o src/burnkit/_core.so
PYTHONPATH=src python -m burnkit schedule --tree tree.json --engine c

# Optional acceptance checks also require gentreeg from nauty on PATH
python -m pip install '.[sat,networkx]'
BURNKIT_ACCEPTANCE=1 PYTHONPATH=src python -m unittest discover -s tests -p 'test_package*.py' -v
```

The acceptance suite compares enumeration to nauty through order 11, checks 25,326 decisions with Python, C and SAT through order 10, and cross-checks all 3,067 labelled optimal covers through order 8 against brute force. It also exercises native word and slot boundaries. The core tests use direct round-by-round search through order 9.

## Implementation history

This distribution adapts the earlier BurnKit project implementations, including their C search, SAT model, certificate format, family generators, HIT orbit counts, command-line predicate checks and acceptance tests. It adds a dependency-free Python search and centroid enumerator, legal schedule conversion and replay. The solver targets finite unweighted trees. General graphs and disconnected forests are outside the Python solver's domain.
