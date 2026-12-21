"""Optional bridge between NetworkX trees and BurnKit's numeric witnesses."""

from .certificates import check_certificate as _check, emit_certificate
from .simulation import burning_sequence as _sequence, simulate
from .solvers import b
from .tree import Tree

__all__ = ["from_networkx", "burning_number", "burning_sequence", "certificate",
           "check_certificate"]


def _ordered(values, name):
    if isinstance(values, (set, frozenset, dict)):
        raise TypeError(f"{name} must be an ordered sequence of nodes")
    return tuple(values)


def from_networkx(graph, *, nodelist=None):
    """Return (Tree, labels), with labels[i] the original node at index i.

    By default indices follow graph iteration order. To pin them explicitly,
    supply every node once in nodelist. Only undirected simple trees with
    unit edge weights are supported. Other attributes are ignored.
    """
    try:
        import networkx as nx
    except ModuleNotFoundError as exc:
        if exc.name != "networkx":
            raise
        raise ImportError("Install NetworkX with 'python -m pip install networkx'") from exc

    if not isinstance(graph, nx.Graph):
        raise TypeError("expected a NetworkX graph")
    if graph.is_directed() or graph.is_multigraph():
        raise ValueError("expected an undirected simple graph")
    labels = tuple(graph)
    if nodelist is not None:
        order = _ordered(nodelist, "nodelist")
        # Resolve aliases to the actual objects in the graph (e.g. 1.0 vs 1).
        original = {v: v for v in labels}
        if len(order) != len(labels) or set(order) != original.keys():
            raise ValueError("nodelist must contain every node exactly once")
        labels = tuple(original[v] for v in order)
    indices = {v: i for i, v in enumerate(labels)}
    edges = []
    for u, v, weight in graph.edges(data="weight", default=1):
        if weight != 1:
            raise ValueError("BurnKit requires unit edge weights")
        edges.append((indices[u], indices[v]))
    return Tree(len(labels), edges), labels


def burning_number(graph, *, nodelist=None, engine="auto"):
    """Compute the exact burning number of a NetworkX tree."""
    tree, _ = from_networkx(graph, nodelist=nodelist)
    return b(tree, engine=engine)


def burning_sequence(graph, *, nodelist=None, engine="auto"):
    """Return a shortest legal schedule, using the graph's original labels."""
    tree, labels = from_networkx(graph, nodelist=nodelist)
    return tuple(labels[i] for i in _sequence(tree, engine=engine))


def certificate(graph, sources=None, *, nodelist=None, engine="auto"):
    """Emit a standard numeric burnkit-cover-v1 certificate.

    Supply a complete legal sequence of original labels, or omit sources
    to compute an optimum. Keep the node order separately for label recovery.
    """
    tree, labels = from_networkx(graph, nodelist=nodelist)
    if sources is None:
        centres = _sequence(tree, engine=engine)
    else:
        indices = {v: i for i, v in enumerate(labels)}
        nodes = _ordered(sources, "sources")
        try:
            centres = tuple(indices[v] for v in nodes)
        except (KeyError, TypeError) as exc:
            raise ValueError("each source must be a node of the graph") from exc
        simulate(tree, centres)  # A redundant ball can hide an illegal ignition.
    return emit_certificate(tree, reversed(range(len(centres))), centres)


def check_certificate(graph, record, *, nodelist=None, radii=None):
    """Verify coverage on this numbered tree, optionally binding radius order.

    As in the core checker, a positive result establishes coverage only.
    An invalid graph raises an exception. A mismatched cover returns False.
    """
    tree, _ = from_networkx(graph, nodelist=nodelist)
    return _check(record, tree=tree, radii=radii)
