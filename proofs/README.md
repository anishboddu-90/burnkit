# Graph burning in Lean

A sequence of ignitions defines a family of balls. How can a family of balls give a legal sequence if its centres repeat? This small Lean project proves the equivalence and checks concrete covers exported by BurnKit.

## Replay the proofs

Use Python 3.10 or newer and Lean 4.33.1 with Lake. The `lean-toolchain` file pins the version for elan. The project uses the libraries shipped with Lean and the Python standard library. Run these commands from the directory containing this README.

```sh
python3 replay.py
```

The script builds the 11 Lean library modules and runs [Checkpoints.lean](Checkpoints.lean). For each of ten named results this audit rejects any axiom dependency outside `propext`, `Quot.sound` and `Classical.choice`. It then checks two covers of the five-vertex path. Two rejection tests submit a cover that misses vertices and change the centres after generating a witness. The first must fail in Python and the second in Lean.

To run just the library build and axiom audit, use `lake build && lake env lean Checkpoints.lean`.

## Verify an exported cover

Replace [Path5.json](Path5.json) with the path to a `burnkit-cover-v1` JSON file from the simulator or Python package. The second line generates a new Lean source file and checks it. Choose a fresh output filename if you already have a file called `Verified.lean`.

```sh
lake build
python3 certify.py Path5.json > Verified.lean && lake env lean Verified.lean
```

1. Compare the generated graph order, edges and radius–centre pairs with your input. Vertex labels start at zero. The converter sorts pairs by radius and then centre, keeping multiplicities.
2. [Proofs/BurnKit.lean](Proofs/BurnKit.lean) assigns each vertex a ball and a depth within that radius. Each vertex is its assigned centre or has a neighbour assigned to the same ball at smaller depth. Following these neighbours yields a walk to the centre. Lean checks the finite witness with `decide +kernel` and applies the general proof by induction on depth.
3. The generated file prints the axiom dependencies of `Submitted.covers`. When the radii consist of exactly one copy each of 0 through m−1, it also proves and prints the dependencies of `Submitted.burnsBy`.

**Scope.** The first result proves coverage by the specified centres. The second proves the existence of a legal process within m rounds. Checking legality of the submitted order or proving minimality requires separate evidence. Python validates the input tree and translates the JSON. Lean checks the mathematical claims on the resulting undirected graph. The parser, correspondence between the files, solver and larger computational results remain outside this proof. Large witnesses may exceed Lean’s resource limits.

## The five-vertex example

Label the path 0–1–2–3–4. Igniting 0, then 3, then 4 gives radii 2, 1 and 0. Vertex 4 is legal at the start of round three even though spread reaches it that round. Two rounds can reach at most 3 + 1 vertices of a path, so the burning number here is exactly three.

A single ball of radius two at vertex 2 also covers this graph. This is the second test case. Only a radius-zero ball is available in a one-round process, so the number of balls in an arbitrary cover gives no such round bound.

## Reading guide

Definitions are in [Statements](Statements/). The following results use the `GraphBurning` namespace.

| Result | Meaning |
| --- | --- |
| [Graph.ball_iff_distance](Proofs/Graph.lean) | Membership in a closed ball agrees with finite shortest-walk distance bounded by its radius. |
| [Graph.burnedAfter_iff_arrivesBy](Proofs/Burning.lean) | After t rounds, the burned set is the union over 0 ≤ i < t of balls of radius t−1−i around zero-based source i. |
| [Graph.legalThrough_iff_separated](Proofs/Burning.lean) | For i < j, the later ignition must be at distance at least j−i from the earlier one, with unreachable pairs allowed. |
| [Graph.burnsBy_iff_consecutiveCover](Proofs/Burning.lean) | On a nonempty graph, an already-burned centre can be replaced with an unburned vertex. Earlier fires cover its final ball. If no unburned vertex remains, stop early. |
| [FiniteGraph.burningNumber_le_iff](Proofs/Burning.lean) | For finite nonempty simple graphs, b(G) ≤ m exactly when balls of radii 0 through m−1 cover the graph. |
| [path5_burningNumber](Proofs/Sanity.lean) | The five-vertex path has burning number three, with both bounds proved independently of the exported witness. |
| [Graph.coverable_contract](Proofs/Contraction.lean) | Identifying the endpoints of an edge preserves coverability with the same radii. |
| [contraction_converse_counterexample](Proofs/ContractionConverse.lean) | One radius-zero ball covers the contraction of the two-vertex path but cannot cover the original path. |

The remaining two audited declarations are [BurnKit.valid_covers and BurnKit.valid_burnsBy](Proofs/BurnKit.lean), the bridge from explicit witnesses to graph theorems.

## Credit

The burning convention follows Anthony Bonato, Jeannette Janssen and Elham Roshanbin, [*How to Burn a Graph*](https://arxiv.org/abs/1507.06524). The graph definitions and proofs are adapted from earlier project code. The certificate converter, checker and replay tests connect this formalization to BurnKit. AI tools assisted with the software and documentation.
