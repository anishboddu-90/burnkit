"""Exact tree coverability and optimum-cover discovery."""

from . import _native, _exact


def _radii_tuple(radii):
    if isinstance(radii, (set, frozenset, dict)):
        raise TypeError("pass an ordered iterable of radius slots")
    radii = tuple(radii)
    if any(type(r) is not int or r < 0 for r in radii):
        raise ValueError("radii must be nonnegative integers")
    return radii


def find_cover(tree, radii, *, engine="auto"):
    """Return one centre per input slot, or None if the tree is not coverable."""
    radii = _radii_tuple(radii)
    if engine not in {"auto", "python", "c", "sat"}:
        raise ValueError("engine must be auto, python, c, or sat")
    order_limit, slot_limit = _native.limits() if engine in ("auto", "c") else (0, 0)
    if engine == "auto":
        if len(radii) >= tree.order:
            return tuple(range(tree.order)) + (0,) * (len(radii) - tree.order)
        if any(r >= tree.order - 1 for r in radii):
            return (0,) * len(radii)
        if not any(radii):
            return None
        engine = "c" if tree.order <= order_limit and len(radii) <= slot_limit else "python"

    if engine == "python":
        return _exact.find_cover(tree, radii)

    if engine == "sat":
        from ._sat import find_cover as sat_find_cover

        return sat_find_cover(tree, radii)

    # All distances are at most order-1. Sort by effective radius and retain
    # the original slot indices for writing the witness.
    ordered = sorted(enumerate(radii), key=lambda item: min(item[1], tree.order - 1))
    sorted_centres = _native.find_cover(
        tree, tuple(min(r, tree.order - 1) for _, r in ordered)
    )
    if sorted_centres is None:
        return None
    centres = [0] * len(radii)
    for (slot, _), vertex in zip(ordered, sorted_centres):
        centres[slot] = vertex
    return tuple(centres)


def coverable(tree, radii, *, engine="auto"):
    """Decide coverability for an arbitrary radius multiset."""
    return find_cover(tree, radii, engine=engine) is not None


def b(tree, *, engine="auto"):
    """Return the burning number by monotone exact coverability decisions."""
    low, high = 0, 1
    while high < tree.order and not coverable(tree, range(high), engine=engine):
        low, high = high, min(2 * high, tree.order)
        if engine == "c":
            # A doubling step can overshoot the native limit even when
            # the optimum fits. Test the last usable budget before failing.
            slot_limit = _native.limits()[1]
            if low >= slot_limit:
                raise ValueError(f"burning number exceeds the C engine limit of {slot_limit} slots")
            high = min(high, slot_limit)
    # With order balls, assigning one ball to each vertex always works.
    while high - low > 1:
        middle = (low + high) // 2
        if coverable(tree, range(middle), engine=engine):
            high = middle
        else:
            low = middle
    return high


def all_optimal_covers(tree, *, engine="auto"):
    """Yield every labelled optimal centre tuple in increasing radius order."""
    if engine == "sat":
        from ._sat import covers
    else:
        covers = _exact.covers
    yield from covers(tree, tuple(range(b(tree, engine=engine))))


def forced_structure(tree, *, engine="auto"):
    """Find per-radius possible centres and forced/possible coverage."""
    distances = [tree.distances(v) for v in range(tree.order)]
    count = 0
    for centres in all_optimal_covers(tree, engine=engine):
        if count == 0:
            centres_at = [set() for _ in centres]
            always_covered = [set(range(tree.order)) for _ in centres]
            ever_covered = [set() for _ in centres]
            always_used = set(centres)
        count += 1
        always_used.intersection_update(centres)
        for radius, centre in enumerate(centres):
            centres_at[radius].add(centre)
            ball = {v for v, distance in enumerate(distances[centre]) if distance <= radius}
            always_covered[radius].intersection_update(ball)
            ever_covered[radius].update(ball)
    if count == 0:
        raise RuntimeError("Solver found no optimal covers at the computed burning number")
    return {
        "burning_number": len(centres_at),
        "count": count,
        "possible_centres_by_radius": tuple(tuple(sorted(s)) for s in centres_at),
        "forced_centres_by_radius": tuple(next(iter(s)) if len(s) == 1 else None for s in centres_at),
        "always_covered_by_radius": tuple(tuple(sorted(s)) for s in always_covered),
        "possibly_covered_by_radius": tuple(tuple(sorted(s)) for s in ever_covered),
        "always_used_centres": tuple(sorted(always_used)),
    }
