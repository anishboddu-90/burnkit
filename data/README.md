# The small-tree atlas

This release covers all **32,508 unlabelled trees on 1 through 16 vertices**. Each row records the lexicographically first optimal ignition sequence for its chosen labelling. A tree can have many optimal sequences.

| Order | Trees | Minimum b | Maximum b |
| ---: | ---: | ---: | ---: |
| 1 | 1 | 1 | 1 |
| 2 | 1 | 2 | 2 |
| 3 | 1 | 2 | 2 |
| 4 | 2 | 2 | 2 |
| 5 | 3 | 2 | 3 |
| 6 | 6 | 2 | 3 |
| 7 | 11 | 2 | 3 |
| 8 | 23 | 2 | 3 |
| 9 | 47 | 2 | 3 |
| 10 | 106 | 2 | 4 |
| 11 | 235 | 2 | 4 |
| 12 | 551 | 2 | 4 |
| 13 | 1,301 | 2 | 4 |
| 14 | 3,159 | 2 | 4 |
| 15 | 7,741 | 2 | 4 |
| 16 | 19,320 | 2 | 4 |

The 5,447 records through order 14 retain all previous IDs, labels and sequences. Order 15 occupies IDs 5,448–13,188. Order 16 occupies IDs 13,189–32,508. Across the full atlas, 1 tree burns in one round, 28 require two rounds, 10,654 require three and 21,825 require four. These counts cover only the stated finite domain.

## Look up a tree

From the project root, try this query in SQLite.

```sh
sqlite3 data/trees.sqlite3 \
  "SELECT id, n, b, diameter, sources FROM trees
   WHERE family = 'bispider' AND b = 4 ORDER BY id LIMIT 1"
```

The first match is tree 254. Its 11 vertices burn in four rounds using sources 0, 1, 2 and 4. The JSON file stores this record at index 253. A tree's ID is always its one-based position in the JSON array.

Each item in `trees.json` has eight fields in this order. SQLite's `trees` table adds a leading `id` column. In SQLite, the `edges` and `sources` columns contain JSON text.

| Field | Meaning |
| --- | --- |
| n | Number of vertices |
| edges | Pairs of integers, with vertex labels from 0 through n − 1 |
| b | Minimum number of rounds |
| sources | Ignitions in time order, ties broken lexicographically |
| leaves | Number of degree-one vertices. The singleton has zero. |
| branches | Number of vertices with degree at least three |
| diameter | Longest shortest-path distance in edges |
| family | Zero, one, two or more than two branch vertices give path, spider, bispider or other, respectively. |

The sequence uses the synchronous convention. At the start of each round, choose an unburned vertex. Ignite it and spread the previous round's fire by one edge simultaneously. The new source can coincide with a vertex reached during the same round. A source cannot spread until the following round.

## Verify or regenerate

The audit works with Python 3.10+ and the standard library, independently of BurnKit's solver and generator. It checks every row and compares the two data formats.

```sh
python3 scripts/atlas.py --check
```

With the package installed, rebuild into a fresh directory and compare the canonical JSON. Omitting `--output` on a rebuild replaces the two data files in this folder.

```sh
python3 scripts/atlas.py --output rebuilt
python3 scripts/atlas.py --check --output rebuilt
cmp data/trees.json rebuilt/trees.json
```

The canonical JSON has SHA-256 `3b7b97ab518a7bcad185fa55395ea86b49969f0b2acade4181cbdf0a0a7c5a6d`. SQLite headers can vary with the installed SQLite version. The audit compares table contents. Its `metadata` table records the JSON digest, scope, conventions and method.

## How the checks work

1. BurnKit enumerates trees and solves minimum ball cover instances. The release data were generated with BurnKit’s Python solver, then regenerated with its compiled C solver. The builds produced byte-identical JSON and SQLite files in the same Python environment.
2. The generator peels leaves to find each tree's centre or pair of centres. A rooted encoding encloses its sorted child encodings in parentheses. For two centres, the lexicographically smaller rooted encoding is used. Sorting by order and encoding, then labelling in preorder, makes row IDs and labels independent of the enumeration order.
3. To check completeness, the audit starts at the singleton. It attaches a new leaf to every vertex of every tree of the previous order, compares the set of resulting canonical encodings against the next order and rejects duplicate rows. Removing any leaf of a larger tree yields a smaller tree, so this procedure covers every class by induction.
4. A breadth-first search explores the burning subsets in increasing number of rounds. Each transition adds every neighbour of the old subset and one legal source. Future moves depend only on that subset. The first full subset gives the minimum and, by visiting sources in increasing order, the lexicographically earliest minimum sequence. Regeneration requires agreement with BurnKit's ball-cover minimum.
5. The audit replays every stored sequence using explicit sets, recomputes graph statistics and repeats the shortest-sequence search. The subset search is exponential and is intended for this small domain.
