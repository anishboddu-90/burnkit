"""Generate unlabelled trees by rooting them at a centroid."""

from functools import lru_cache

from .tree import Tree


def trees(order):
    """Yield one tree per isomorphism class without a graph library.

    Represent a rooted shape by its tuple of children, sorted by (size, shape).
    Only shapes up to half the requested order need to be cached.
    """
    @lru_cache(maxsize=None)
    def planted(size):
        return tuple(sorted(children(size - 1, size - 1)))

    def children(total, limit, smallest=1, first=0):
        if not total:
            yield ()
            return
        for size in range(smallest, min(total, limit) + 1):
            start = first if size == smallest else 0
            shapes = planted(size)
            for i in range(start, len(shapes)):
                for tail in children(total - size, limit, size, i):
                    yield ((size, shapes[i]),) + tail

    for shape in children(order - 1, order // 2):
        # At a centroid every component has size <= n/2. Two centroids
        # exist precisely when one component has size n/2. Keep just one
        # orientation of this balanced edge by comparing its rooted halves.
        if shape and 2 * shape[-1][0] == order and shape[:-1] > shape[-1][1]:
            continue
        queue = [shape]
        edges = []
        for vertex, branches in enumerate(queue):
            for _, subtree in branches:
                edges.append((vertex, len(queue)))
                queue.append(subtree)
        yield Tree(order, edges)
