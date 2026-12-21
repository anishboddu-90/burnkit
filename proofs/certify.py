"""Emit a Lean proof from a BurnKit cover. Lean must check the emitted file."""

import argparse
import heapq
import json
import sys


def parse(data):
    if not isinstance(data, dict) or data.get("format") != "burnkit-cover-v1":
        raise ValueError("expected a burnkit-cover-v1 object")
    tree = data.get("tree")
    if not isinstance(tree, dict):
        raise ValueError("missing tree")
    n, edges = tree.get("order"), tree.get("edges")
    if type(n) is not int or n < 1:
        raise ValueError("expected a positive tree order")
    if not isinstance(edges, list) or len(edges) != n - 1:
        raise ValueError("expected order − 1 edges")

    def vertex(v):
        return type(v) is int and 0 <= v < n

    adj = [[] for _ in range(n)]
    for edge in edges:
        if not isinstance(edge, list) or len(edge) != 2 or not all(map(vertex, edge)):
            raise ValueError("expected pairs of zero-based integer vertices")
        a, b = edge
        if a == b or a in adj[b]:
            raise ValueError("loop or duplicate edge")
        adj[a].append(b)
        adj[b].append(a)
    seen = {0}
    queue = [0]
    for v in queue:
        for u in adj[v]:
            if u not in seen:
                seen.add(u)
                queue.append(u)
    if len(seen) != n:
        raise ValueError("disconnected tree")
    radii, centres = data.get("radii"), data.get("centres")
    if not isinstance(radii, list) or not radii or any(type(r) is not int or r < 0 for r in radii):
        raise ValueError("expected a nonempty array of natural radii")
    if not isinstance(centres, list) or len(centres) != len(radii) or not all(map(vertex, centres)):
        raise ValueError("expected one valid centre per radius")
    # Index vectors by radius for the consecutive case. Always retain multiplicities.
    pairs = sorted(zip(radii, centres))
    return adj, edges, [r for r, _ in pairs], [c for _, c in pairs]


def witnesses(adj, radii, centres):
    # The event with the greatest residual radius settles a vertex. Extend only
    # from settled vertices, yielding a parent forest inside each selected ball.
    events = [(-r, i, c, c) for i, (c, r) in enumerate(zip(centres, radii))]
    heapq.heapify(events)
    steps = [None] * len(adj)
    while events:
        cost, i, v, parent = heapq.heappop(events)
        if steps[v] is not None:
            continue
        steps[v] = (i, parent, radii[i] + cost)
        if cost < 0:
            for u in adj[v]:
                if steps[u] is None:
                    heapq.heappush(events, (cost + 1, i, u, v))
    if None in steps:
        raise ValueError(f"vertex {steps.index(None)} is outside every submitted ball")
    return steps


def render(data):
    adj, edges, radii, centres = parse(data)
    steps = witnesses(adj, radii, centres)
    n, m = len(adj), len(centres)
    consecutive = radii == list(range(m))
    step_rows = ",\n  ".join(f"⟨{i}, {parent}, {depth}⟩" for i, parent, depth in steps)
    edge_rows = ", ".join(f"({a}, {b})" for a, b in edges)
    # Only validated integers enter the generated source. No eval or native_decide.
    source = f"""import Proofs.BurnKit
open BurnKit
namespace Submitted

def edges : List (Nat × Nat) := [{edge_rows}]
def radii : Vector Nat {m} := #v{radii}
def centres : Vector (Fin {n}) {m} := #v{centres}
def witness : Vector (Step {n} {m}) {n} := #v[
  {step_rows}]

set_option maxRecDepth 4096 in
set_option maxHeartbeats 2000000 in
theorem checked : Valid edges radii.get centres.get witness.get := by decide +kernel

theorem covers : ∀ v, ∃ i, (graph {n} edges).Ball (centres.get i) (radii.get i) v :=
  valid_covers edges radii.get centres.get witness.get checked

#print axioms covers
"""
    if consecutive:
        source += f"""
theorem burnsBy : (graph {n} edges).BurnsBy {m} := by
  have exactRadii : radii.get = (fun i : Fin {m} => i.val) :=
    funext (by decide +kernel)
  have ok := checked
  rw [exactRadii] at ok
  exact valid_burnsBy edges centres.get witness.get ok

#print axioms burnsBy
"""
    return source + "\nend Submitted\n"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("certificate", help="BurnKit cover JSON, or - for standard input")
    args = parser.parse_args()
    try:
        if args.certificate == "-":
            data = json.load(sys.stdin)
        else:
            with open(args.certificate, encoding="utf-8") as stream:
                data = json.load(stream)
        sys.stdout.buffer.write(render(data).encode("utf-8"))
    except (ValueError, OSError) as exc:
        parser.error(str(exc))


if __name__ == "__main__":
    main()
