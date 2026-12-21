"""Build or independently check BurnKit's complete atlas of small trees.

Run 'python scripts/atlas.py --check' with the standard library only.
Rebuilding requires an installed copy of burnkit with tree enumeration.
"""

import argparse
from collections import Counter, deque
from contextlib import closing
import hashlib
import json
from pathlib import Path
import sqlite3
import tempfile

DATA = Path(__file__).resolve().parents[1] / "data"
MAX_ORDER = 16
FIELDS = "n edges b sources leaves branches diameter family".split()
FAMILIES = ("path", "spider", "bispider", "other")


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def adjacency(n, edges):
    """Validate a simple tree without relying on burnkit."""
    require(type(n) is int and 1 <= n <= MAX_ORDER, "invalid order")
    require(len(edges) == n - 1, "wrong edge count")
    neighbors = [[] for _ in range(n)]
    for a, b in edges:
        require(all(type(x) is int and 0 <= x < n for x in (a, b)), "bad endpoint")
        require(a != b and b not in neighbors[a], "loop or duplicate edge")
        neighbors[a].append(b)
        neighbors[b].append(a)
    require(-1 not in distances(neighbors, 0), "disconnected graph")
    return neighbors


def distances(neighbors, start):
    dist = [-1] * len(neighbors)
    dist[start] = 0
    queue = deque([start])
    while queue:
        x = queue.popleft()
        for y in neighbors[x]:
            if dist[y] == -1:
                dist[y] = dist[x] + 1
                queue.append(y)
    return dist


def features(neighbors):
    nleaves = sum(len(v) == 1 for v in neighbors)
    nbranches = sum(len(v) >= 3 for v in neighbors)
    dist = distances(neighbors, 0)
    diameter = max(distances(neighbors, dist.index(max(dist))))
    return [nleaves, nbranches, diameter, FAMILIES[min(3, nbranches)]]


def canonical(neighbors):
    """AHU parenthesis encoding, choosing the smaller rooting at a bicentre."""
    def encode(x, parent):
        children = sorted(encode(y, x) for y in neighbors[x] if y != parent)
        return "(" + "".join(children) + ")"

    degree = list(map(len, neighbors))
    tips = [i for i, d in enumerate(degree) if d < 2]
    remaining = len(degree)
    while remaining > 2:
        remaining -= len(tips)
        following = []
        for x in tips:
            for y in neighbors[x]:
                degree[y] -= 1
                if degree[y] == 1:
                    following.append(y)
        tips = following
    return min(encode(root, -1) for root in tips)


def preorder(code):
    stack, edges = [], []
    count = 0
    for char in code:
        if char == "(":
            if stack:
                edges.append([stack[-1], count])
            stack.append(count)
            count += 1
        else:
            stack.pop()
    return edges


def extend(previous):
    """All n-trees arise by adding one leaf to an (n-1)-tree."""
    result = set()
    for graph in previous:
        n = len(graph)
        for vertex in range(n):
            enlarged = graph + [[vertex]]
            enlarged[vertex] = graph[vertex] + [n]
            result.add(canonical(enlarged))
    return result


def minimum_sequence(neighbors):
    """Shortest legal ignition sequence via BFS over subsets, no ball solver.

    Only the burning subset matters to the next round. Keeping the first
    path to a subset yields the lexicographically least shortest witness.
    """
    n = len(neighbors)
    full = (1 << n) - 1
    masks = [sum(1 << y for y in row) for row in neighbors]
    queue = deque([(0, [])])
    seen = {0}
    while queue:
        old, sources = queue.popleft()
        spread = old
        bits = old
        while bits:
            bit = bits & -bits
            spread |= masks[bit.bit_length() - 1]
            bits ^= bit
        choices = full ^ old  # Pick from vertices unburned before this round.
        while choices:
            bit = choices & -choices
            choices ^= bit
            new = spread | bit
            if new not in seen:
                path = sources + [bit.bit_length() - 1]
                if new == full:
                    return path
                queue.append((new, path))
                seen.add(new)
    raise RuntimeError("finite tree has no burning sequence")


def replay(neighbors, sources):
    burned = set()
    for x in sources:
        require(type(x) is int and 0 <= x < len(neighbors), "bad source")
        require(x not in burned, "source was already burning")
        burned = burned | {x} | {y for v in burned for y in neighbors[v]}
    require(len(burned) == len(neighbors), "unburned vertices remain")


def generate():
    from burnkit import Tree, b, enumerate_trees

    for n in range(1, MAX_ORDER + 1):
        codes = sorted(canonical(tree.adjacency) for tree in enumerate_trees(n))
        for code in codes:
            edges = preorder(code)
            t = Tree(n, edges)
            sources = minimum_sequence(t.adjacency)
            # The package uses minimum ball covers, independent of legal BFS.
            require(b(t) == len(sources), f"solver disagrees on {code}")
            yield [n, edges, len(sources), sources, *features(t.adjacency)]


def audit(rows):
    actual = {n: {} for n in range(1, MAX_ORDER + 1)}
    last = (0, "")
    for i, row in enumerate(rows, 1):
        try:
            n, edges, k, sources, *summary = row
            graph = adjacency(n, edges)
            require(type(k) is int and k == len(sources), "wrong sequence length")
            require(all(type(x) is int for x in summary[:3]) and
                    features(graph) == summary, "incorrect graph properties")
            replay(graph, sources)
            require(minimum_sequence(graph) == sources, "not the first shortest witness")
            key = canonical(graph)
            require(key not in actual[n], "isomorphic duplicate")
            require(last < (n, key), "noncanonical row order")
            require(edges == preorder(key), "noncanonical labels")
            actual[n][key] = graph
            last = (n, key)
        except (TypeError, ValueError) as exc:
            raise ValueError(f"tree #{i}: {exc}") from exc
    for n in actual:
        expected = {"()"} if n == 1 else extend(actual[n - 1].values())
        require(actual[n].keys() == expected, f"incomplete order {n}")


def compact(obj):
    return json.dumps(obj, separators=(",", ":"))


def metadata(rows, raw):
    return {
        "format": "burnkit.tree-atlas.v1",
        "max_order": str(MAX_ORDER),
        "trees": str(len(rows)),
        "fields": compact(FIELDS),
        "tree_id": "One-based row number of trees.json",
        "labels": "0 to n-1 in canonical preorder",
        "sources": "Lexicographically first minimum sequence in chronological order",
        "family": "0,1,2,3+ branch vertices = path,spider,bispider,other",
        "coverage": "All unlabelled trees, certified by leaf extension from order 1",
        "optimality": "BurnKit ball-cover minimum cross-checked by subset BFS",
        "trees_json_sha256": hashlib.sha256(raw).hexdigest(),
    }


def sql_rows(rows):
    for i, (n, edges, k, sources, *summary) in enumerate(rows, 1):
        yield i, n, compact(edges), k, compact(sources), *summary


def write_db(path, rows, raw):
    with closing(sqlite3.connect(path)) as db, db:
        db.executescript("""
            CREATE TABLE metadata(key TEXT PRIMARY KEY, value TEXT NOT NULL);
            CREATE TABLE trees(
                id INTEGER PRIMARY KEY, n INTEGER NOT NULL, edges TEXT NOT NULL,
                b INTEGER NOT NULL, sources TEXT NOT NULL, leaves INTEGER NOT NULL,
                branches INTEGER NOT NULL, diameter INTEGER NOT NULL, family TEXT NOT NULL
            );
            CREATE INDEX orders ON trees(n, b);
            CREATE INDEX families ON trees(family, n);
        """)
        db.executemany("INSERT INTO metadata VALUES (?,?)", metadata(rows, raw).items())
        db.executemany("INSERT INTO trees VALUES (?,?,?,?,?,?,?,?,?)", sql_rows(rows))


def verify(directory):
    raw = (directory / "trees.json").read_bytes()
    rows = json.loads(raw)
    audit(rows)
    path = (directory / "trees.sqlite3").resolve()
    with closing(sqlite3.connect(path.as_uri() + "?mode=ro", uri=True)) as db:
        require(db.execute("PRAGMA integrity_check").fetchall() == [("ok",)], "broken DB")
        require(dict(db.execute("SELECT * FROM metadata")) == metadata(rows, raw),
                "metadata mismatch")
        require(db.execute("SELECT * FROM trees ORDER BY id").fetchall() == list(sql_rows(rows)),
                "SQLite differs from JSON")
    print(f"Verified {len(rows):,} distinct trees through order {MAX_ORDER}.")
    print("Count by burning number:", dict(sorted(Counter(r[2] for r in rows).items())))
    print("trees.json SHA-256:", hashlib.sha256(raw).hexdigest())


def build(directory):
    directory.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=directory) as tmp:
        stage = Path(tmp)
        rows = list(generate())
        raw = (compact(rows) + "\n").encode()
        (stage / "trees.json").write_bytes(raw)
        write_db(stage / "trees.sqlite3", rows, raw)
        verify(stage)
        for name in ("trees.json", "trees.sqlite3"):
            (stage / name).replace(directory / name)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="audit existing files only")
    parser.add_argument("--output", type=Path, default=DATA, help="atlas directory")
    args = parser.parse_args()
    (verify if args.check else build)(args.output)
