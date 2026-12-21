"""Unlabelled tree families, HIT subdivisions and integer orbit counts."""

from dataclasses import dataclass
from functools import cached_property, lru_cache

from . import _hitgen as hitgen
from ._unlabelled import trees

from .tree import Tree


def _nonnegative_int(value, name):
    if type(value) is not int or value < 0:
        raise ValueError(f"{name} must be a nonnegative integer")


def _path(order):
    return Tree(order, tuple((i - 1, i) for i in range(1, order)))


def _attach(edges, next_vertex, head, length, end=None):
    """Attach a path, optionally ending at a previously reserved vertex."""
    for _ in range(length - (end is not None)):
        edges.append((head, next_vertex))
        head = next_vertex
        next_vertex += 1
    if end is not None:
        edges.append((head, end))
    return next_vertex


def _arm_lengths(lengths, minimum):
    result = tuple(lengths)
    if len(result) < minimum or any(type(r) is not int or r < 1 for r in result):
        raise ValueError(f"expected at least {minimum} positive integer arm lengths")
    return result


def spider(arms):
    """Build a tree with one branch vertex and the given positive edge lengths."""
    arms = _arm_lengths(arms, 3)
    edges = []
    next_vertex = 1
    for length in arms:
        next_vertex = _attach(edges, next_vertex, 0, length)
    return Tree(next_vertex, edges)


def bispider(left, right, distance):
    """Build a bispider with heads 0 and 1 and the supplied positive lengths."""
    left, right = _arm_lengths(left, 2), _arm_lengths(right, 2)
    if type(distance) is not int or distance < 1:
        raise ValueError("head distance must be a positive integer")
    edges = []
    next_vertex = _attach(edges, 2, 0, distance, end=1)
    for head, arms in enumerate((left, right)):
        for length in arms:
            next_vertex = _attach(edges, next_vertex, head, length)
    return Tree(next_vertex, edges)


def _parts(total, slots, largest):
    """Partitions into a fixed number of positive parts, in descending order."""
    if slots == 0:
        if total == 0:
            yield ()
        return
    if slots == 1:
        if 1 <= total <= largest:
            yield (total,)
        return
    lower = (total + slots - 1) // slots
    for value in range(min(largest, total - slots + 1), max(1, lower) - 1, -1):
        for rest in _parts(total - value, slots - 1, value):
            yield (value, *rest)


def spiders(order, *, leaves=None):
    """Yield one representative per isomorphism class."""
    _nonnegative_int(order, "order")
    if leaves is not None:
        _nonnegative_int(leaves, "leaves")
    for count in range(3, order) if leaves is None else (leaves,):
        if 3 <= count < order:
            for arms in _parts(order - 1, count, order - 1):
                yield spider(arms)


def bispiders(order, *, leaves=None, distance=None):
    """Yield one representative per isomorphism class, optionally by head distance."""
    _nonnegative_int(order, "order")
    if leaves is not None:
        _nonnegative_int(leaves, "leaves")
    if distance is not None:
        _nonnegative_int(distance, "distance")
        if distance == 0:
            raise ValueError("head distance must be positive")
    for d in range(1, order - 4) if distance is None else (distance,):
        arm_total = order - 1 - d
        for count in range(4, arm_total + 1) if leaves is None else (leaves,):
            if not 4 <= count <= arm_total:
                continue
            for p in range(2, count // 2 + 1):
                q = count - p
                for left_total in range(p, arm_total - q + 1):
                    right_total = arm_total - left_total
                    if p == q and left_total < right_total:
                        continue
                    for left in _parts(left_total, p, left_total):
                        for right in _parts(right_total, q, right_total):
                            if p != q or left_total != right_total or left >= right:
                                yield bispider(left, right, d)


def _weak_compositions(total, slots):
    if slots == 1:
        yield (total,)
        return
    for first in range(total + 1):
        for tail in _weak_compositions(total - first, slots - 1):
            yield (first, *tail)


def _caterpillar_profiles(order, leaves, max_leaves):
    """Leaf counts along the unique spine, with reversal factored out."""
    for count in range(2, min(order - 1, max_leaves) + 1) if leaves is None else (leaves,):
        if not 2 <= count <= min(order - 1, max_leaves):
            continue
        spine = order - count
        if spine == 1:
            yield (count,)
        else:
            for residual in _weak_compositions(count - 2, spine):
                profile = (residual[0] + 1, *residual[1:-1], residual[-1] + 1)
                if profile >= profile[::-1]:
                    yield profile


def _spine_edges(profile):
    edges = [(v - 1, v) for v in range(1, len(profile))]
    leaf_groups = []
    next_vertex = len(profile)
    for v, count in enumerate(profile):
        group = tuple(range(next_vertex, next_vertex + count))
        edges.extend((v, w) for w in group)
        leaf_groups.append(group)
        next_vertex += count
    return edges, leaf_groups


def caterpillars(order, *, leaves=None):
    """Generate caterpillars directly from their spine leaf counts."""
    _nonnegative_int(order, "order")
    if leaves is not None:
        _nonnegative_int(leaves, "leaves")
    if order <= 2:
        if order and leaves in (None, 0 if order == 1 else 2):
            yield _path(order)
        return
    for profile in _caterpillar_profiles(order, leaves, order - 1):
        edges, _ = _spine_edges(profile)
        yield Tree(order, edges)


def _lobster_extensions(order, profile):
    """Attach the outer leaves to a caterpillar of known spine profile."""
    base_edges, groups = _spine_edges(profile)
    base_order = len(base_edges) + 1
    surplus = order - base_order - sum(profile)

    def profiles(i, available):
        if i == len(profile):
            if available == 0:
                yield ()
            return
        count = profile[i]
        # Each old leaf gets at least one new leaf. Its siblings form a
        # multiset of attachment counts. The spine vertex may get none.
        for centre in range(available + 1):
            for child_extra in range(available - centre + 1) if count else (0,):
                for counts in _parts(count + child_extra, count, count + child_extra):
                    for rest in profiles(i + 1, available - centre - child_extra):
                        yield ((centre, counts), *rest)

    reflect = profile == profile[::-1]
    for attachment in profiles(0, surplus):
        if reflect and attachment < attachment[::-1]:
            continue
        edges = base_edges.copy()
        next_vertex = base_order
        for v, ((centre, counts), group) in enumerate(zip(attachment, groups)):
            for w, num_leaves in zip((v, *group), (centre, *counts)):
                edges.extend((w, z) for z in range(next_vertex, next_vertex + num_leaves))
                next_vertex += num_leaves
        yield Tree(order, edges)


def lobsters(order, *, leaves=None):
    """Generate lobsters by attaching outer leaves to their unique caterpillar."""
    _nonnegative_int(order, "order")
    if leaves is not None:
        _nonnegative_int(leaves, "leaves")
    if order <= 2:
        if order and leaves in (None, 0 if order == 1 else 2):
            yield _path(order)
        return

    # The first leaf peel may have one vertex or one edge.
    if leaves in (None, order - 1):
        yield spider([1] * (order - 1)) if order > 3 else _path(order)
    if leaves in (None, order - 2):
        for left in range(1, (order - 2) // 2 + 1):
            edges = [(0, 1)]
            edges.extend((0 if v < left + 2 else 1, v) for v in range(2, order))
            yield Tree(order, edges)
    for base_order in range(3, order - 1) if leaves is None else (order - leaves,):
        if not 3 <= base_order <= order - 2:
            continue
        for profile in _caterpillar_profiles(base_order, None, order - base_order):
            yield from _lobster_extensions(order, profile)


@dataclass(frozen=True)
class Hit:
    """A homeomorphically irreducible tree in the campaign's centre-rooted layout."""

    shape: tuple

    @cached_property
    def layout(self):
        order, edges, pairs = hitgen.layout(self.shape)
        return order, tuple(edges), tuple(pairs)

    @property
    def order(self):
        return self.layout[0]

    @property
    def edges(self):
        """Oriented core edges in the order used by subdivision vectors."""
        return self.layout[1]

    @cached_property
    def branch_count(self):
        return len(Tree(self.order, self.edges).branches)


@lru_cache(maxsize=None)
def hit_cores(leaves):
    """Return all unlabelled HITs with exactly this many leaves."""
    _nonnegative_int(leaves, "leaves")
    if leaves == 0:
        return (Hit(("V", ())),)
    if leaves == 1:
        return ()
    return tuple(Hit(shape) for shape in hitgen.hits(leaves))


def hit_from_tree(tree):
    """Convert an already series-reduced tree to canonical HIT coordinates."""
    degrees = tuple(map(len, tree.adjacency))
    if 2 in degrees:
        raise ValueError("HIT must have no degree-two vertices")

    def rooted(v, parent):
        return tuple(sorted((rooted(w, v) for w in tree.adjacency[v] if w != parent),
                            key=hitgen.key))

    a = max(range(tree.order), key=tree.distances(0).__getitem__)
    from_a = tree.distances(a)
    z = max(range(tree.order), key=from_a.__getitem__)
    from_z = tree.distances(z)
    centres = [v for v, (x, y) in enumerate(zip(from_a, from_z)) if abs(x - y) <= 1
               and x + y == from_a[z]]
    if len(centres) == 1:
        return Hit(("V", rooted(centres[0], None)))
    x, y = centres
    sides = sorted((rooted(x, y), rooted(y, x)),
                   key=lambda shape: (hitgen.nleaves(shape), hitgen.key(shape)))
    return Hit(("E", tuple(sides)))


def subdivide(hit, vector):
    """Build the tree whose edge j has vector[j] interior subdivision vertices."""
    vector = tuple(vector)
    if len(vector) != len(hit.edges):
        raise ValueError("one subdivision count is needed per core edge")
    edges = []
    next_vertex = hit.order
    for (a, b), count in zip(hit.edges, vector):
        _nonnegative_int(count, "subdivision count")
        next_vertex = _attach(edges, next_vertex, a, count + 1, end=b)
    return Tree(next_vertex, edges)


def subdivision_vectors(hit, order, *, cap=None):
    """Yield lexicographically maximal vectors in each HIT edge orbit."""
    _nonnegative_int(order, "order")
    if cap is not None:
        _nonnegative_int(cap, "subdivision cap")
    extra = order - hit.order
    if extra < 0:
        return
    limit = extra if cap is None else min(cap, extra)
    edge_count = len(hit.edges)
    if extra > limit * edge_count:
        return

    # Prefix canonicity test adapted from the earlier project enumerator.
    constraints = [[] for _ in hit.edges]
    for left, right, length in hit.layout[2]:
        for prefix in range(1, length + 1):
            constraints[right + prefix - 1].append((left, right, prefix))
    vector = [0] * edge_count

    def visit(i, remaining):
        if i == edge_count:
            yield tuple(vector)
            return
        lower = max(0, remaining - limit * (edge_count - i - 1))
        for x in range(min(limit, remaining), lower - 1, -1):
            vector[i] = x
            if all(vector[a:a + length] >= vector[b:b + length]
                   for a, b, length in constraints[i]):
                yield from visit(i + 1, remaining - x)

    yield from visit(0, extra)


def burnside_count(hit, order, *, cap=None):
    """Count subdivision orbits by the existing cycle-index recursion."""
    _nonnegative_int(order, "order")
    if cap is not None:
        _nonnegative_int(cap, "subdivision cap")
    extra = order - hit.order
    if extra < 0 or (not hit.edges and extra) or (cap is not None and extra > cap * len(hit.edges)):
        return 0
    return hitgen.orbit_gf(hit.shape, extra, cap)[extra]


def _after_peeling(tree, rounds):
    remaining = set(range(tree.order))
    for _ in range(rounds):
        remaining = {v for v in remaining
                     if sum(w in remaining for w in tree.adjacency[v]) >= 2}
    return remaining


def _is_path_after_peeling(tree, rounds):
    remaining = _after_peeling(tree, rounds)
    return all(sum(w in remaining for w in tree.adjacency[v]) <= 2 for v in remaining)


def is_caterpillar(tree):
    return _is_path_after_peeling(tree, 1)


def is_lobster(tree):
    return _is_path_after_peeling(tree, 2)


def _within_cap(tree, cap):
    for v, neighbors in enumerate(tree.adjacency):
        if len(neighbors) == 2:
            continue
        for w in neighbors:
            count, prev = 0, v
            while len(tree.adjacency[w]) == 2:
                count += 1
                if count > cap:
                    return False
                a, b = tree.adjacency[w]
                prev, w = w, b if a == prev else a
    return True


def _hit_candidates(order, leaves, branches):
    if order == 1:
        if leaves != 0:
            return
    elif not 2 <= leaves <= max(2, order - 1):
        return
    if leaves > 2 and branches is not None and not 1 <= branches <= min(leaves - 2, order - leaves):
        return
    for hit in hit_cores(leaves):
        if hit.order <= order and (branches is None or hit.branch_count == branches):
            yield hit


def enumerate_trees(order, *, leaves=None, branches=None, family="all", cap=None, distance=None):
    """Yield unlabelled trees subject to the requested integer and family filters."""
    _nonnegative_int(order, "order")
    if order == 0:
        raise ValueError("order must be positive")
    for value, name in ((leaves, "leaves"), (branches, "branches"), (cap, "subdivision cap")):
        if value is not None:
            _nonnegative_int(value, name)
    if family not in ("all", "spider", "bispider", "caterpillar", "lobster"):
        raise ValueError("unknown tree family")
    if distance is not None and family != "bispider":
        raise ValueError("head distance requires the bispider family")

    if family == "spider" or family == "all" and branches == 1:
        if branches not in (None, 1):
            return
        stream = spiders(order, leaves=leaves)
    elif family == "bispider" or family == "all" and branches == 2:
        if branches not in (None, 2):
            return
        stream = bispiders(order, leaves=leaves, distance=distance)
    elif family == "caterpillar":
        stream = caterpillars(order, leaves=leaves)
    elif family == "lobster":
        stream = lobsters(order, leaves=leaves)
    elif branches == 0 or order == 1:
        stream = (_path(order),)
    elif leaves is not None:
        stream = (subdivide(hit, vector)
                  for hit in _hit_candidates(order, leaves, branches)
                  for vector in subdivision_vectors(hit, order, cap=cap))
    else:
        stream = trees(order)

    for tree in stream:
        if leaves is not None and len(tree.leaves) != leaves:
            continue
        if branches is not None and len(tree.branches) != branches:
            continue
        if cap is not None and not _within_cap(tree, cap):
            continue
        yield tree


def count_trees(order, *, leaves, branches=None, cap=None):
    """Count a fixed-leaf row by summing the Burnside counts of its HITs."""
    _nonnegative_int(order, "order")
    if order == 0:
        raise ValueError("order must be positive")
    _nonnegative_int(leaves, "leaves")
    if branches is not None:
        _nonnegative_int(branches, "branches")
    if cap is not None:
        _nonnegative_int(cap, "subdivision cap")
    return sum(burnside_count(hit, order, cap=cap)
               for hit in _hit_candidates(order, leaves, branches))

