"""Convert ball covers into legal schedules and replay simultaneous spread."""

from .solvers import b, find_cover


def _rounds(tree, sources, repair):
    burned = set()
    frontier = set()
    for step, source in enumerate(sources, 1):
        if type(source) is not int or not 0 <= source < tree.order:
            raise ValueError(f"round {step} has an invalid source")
        if source in burned:
            if not repair:
                raise ValueError(f"round {step} uses an already burned vertex")
            if len(burned) == tree.order:
                break
            # Spread from earlier ignitions already covers the whole ball
            # that this redundant source would have reached by the deadline.
            source = next(v for v in range(tree.order) if v not in burned)
        frontier = {source} | ({w for v in frontier for w in tree.adjacency[v]} - burned)
        burned.update(frontier)
        yield source, tuple(sorted(frontier))


def simulate(tree, sources):
    """Return newly burned labels per round. Partial schedules are allowed.

    Sources must be unburned at the start of their round. They may be
    reached by spread during that same round.
    """
    return tuple(layer for _, layer in _rounds(tree, sources, False))


def burning_sequence(tree, *, engine="auto"):
    """Return a shortest legal sequence in chronological order."""
    k = b(tree, engine=engine)
    centres = find_cover(tree, reversed(range(k)), engine=engine)
    return tuple(source for source, _ in _rounds(tree, centres, True))
