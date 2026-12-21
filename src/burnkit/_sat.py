"""Independent SAT encoding, adapted from the earlier BurnKit cover solver.

The variables use radius *slots*, so equal radii have distinct assignments.
Exactly one centre per slot gives a bijection between projected models and
labelled centre tuples once auxiliary variables are projected away.
"""

from contextlib import closing

try:
    from pysat.card import CardEnc, EncType
    from pysat.solvers import Solver
except ImportError as exc:
    raise ImportError("SAT requires the python-sat package (install the sat extra)") from exc


def covers(tree, radii):
    """Enumerate the projection of all SAT models onto the centre variables."""
    order, slots = tree.order, len(radii)
    distances = [tree.distances(c) for c in range(order)]
    groups = [range(i * order + 1, (i + 1) * order + 1) for i in range(slots)]
    clauses = [
        [literal for radius, group in zip(radii, groups)
         for centre, literal in enumerate(group) if distances[centre][v] <= radius]
        for v in range(order)
    ]
    top = slots * order
    for group in groups:
        encoded = CardEnc.equals(list(group), bound=1, top_id=top, encoding=EncType.seqcounter)
        top = max(top, encoded.nv)
        clauses.extend(encoded.clauses)

    with Solver(name="cadical153", bootstrap_with=clauses) as solver:
        while solver.solve():
            model = solver.get_model()
            positive = {v for v in model if 0 < v <= slots * order}
            selected = [next(v for v in group if v in positive) for group in groups]
            yield tuple((v - 1) % order for v in selected)
            solver.add_clause([-v for v in selected])


def find_cover(tree, radii):
    with closing(covers(tree, radii)) as solutions:
        return next(solutions, None)
