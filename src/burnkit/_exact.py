"""Dependency-free exact cover search and labelled cover enumeration."""

from functools import lru_cache


def find_cover(tree, radii):
    """Branch on the radius assigned to a deepest uncovered vertex."""
    n = tree.order
    if len(radii) >= n:
        return tuple(range(n)) + (0,) * (len(radii) - n)
    if any(r >= n - 1 for r in radii):
        return (0,) * len(radii)
    if not any(radii):
        return None

    # Number the bits in BFS order, with deeper vertices at higher bits.
    parent = [-1] * n
    root = max(range(n), key=tree.distances(0).__getitem__)
    queue = [root]
    for v in queue:
        for w in tree.adjacency[v]:
            if w != parent[v]:
                parent[w] = v
                queue.append(w)

    # The path from this root to a farthest vertex is a diameter.
    position = {v: i for i, v in enumerate(queue)}
    tip = queue[-1]
    diameter = 0
    while tip != -1:
        diameter |= 1 << position[tip]
        tip = parent[tip]

    @lru_cache(maxsize=8192)
    def ball(v, r):
        d = tree.distances(v)
        return sum(1 << i for i, w in enumerate(queue) if d[w] <= r)

    leaves = len(tree.leaves)

    @lru_cache(maxsize=16384)
    def visit(uncovered, slots):
        if not uncovered:
            return ()
        # The number of vertices at any positive distance from a centre
        # is at most the number of leaves.
        if uncovered.bit_count() > sum(1 + radii[i] * leaves for i in slots):
            return None
        # One radius-r ball meets any fixed path in at most 2r+1 vertices.
        if (uncovered & diameter).bit_count() > sum(1 + 2*radii[i] for i in slots):
            return None
        deepest = queue[uncovered.bit_length() - 1]
        previous = None
        for j, slot in enumerate(slots):
            r = radii[slot]
            if r == previous:
                continue
            previous = r
            # The r-th ancestor a of deepest (or root) dominates every
            # radius-r ball containing deepest on the uncovered set.
            # A vertex below a is close enough by maximal depth. A path
            # from any feasible centre to a vertex outside a's subtree
            # passes through a.
            centre = deepest
            for _ in range(r):
                if centre == root:
                    break
                centre = parent[centre]
            result = visit(uncovered & ~ball(centre, r), slots[:j] + slots[j+1:])
            if result is not None:
                return ((slot, centre),) + result
        return None

    slots = tuple(sorted(range(len(radii)), key=radii.__getitem__, reverse=True))
    try:
        solution = visit((1 << n) - 1, slots)
    finally:
        ball.cache_clear()
        visit.cache_clear()
    if solution is None:
        return None
    centres = [0] * len(radii)
    for i, v in solution:
        centres[i] = v
    return tuple(centres)


def covers(tree, radii):
    """Enumerate every labelled tuple, including redundant centres."""
    universe = range(tree.order)
    distances = [tree.distances(v) for v in universe]
    balls = [[sum(1 << w for w in universe if row[w] <= r)
              for row in distances] for r in radii]
    capacity = [0]
    for options in balls:
        capacity.append(capacity[-1] + max(mask.bit_count() for mask in options))
    centres = [0] * len(radii)

    def visit(count, uncovered):
        if uncovered.bit_count() > capacity[count]:
            return
        if count == 0:
            yield tuple(centres)
            return
        for v, mask in enumerate(balls[count-1]):
            centres[count-1] = v
            yield from visit(count-1, uncovered & ~mask)

    yield from visit(len(radii), (1 << tree.order) - 1)
