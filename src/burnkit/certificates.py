"""Standalone witness checking by literal unit-edge fire spread."""

from .tree import Tree


def check_cover(tree, radii, centres):
    """Check one centre per radius slot and literal coverage on the edges."""
    radii, centres = tuple(radii), tuple(centres)
    if len(radii) != len(centres):
        return False
    burned = set()
    for radius, centre in zip(radii, centres):
        if type(radius) is not int or radius < 0:
            return False
        if type(centre) is not int or not 0 <= centre < tree.order:
            return False
        reached = {centre}
        frontier = reached.copy()
        for _ in range(min(radius, tree.order - 1)):
            frontier = {w for v in frontier for w in tree.adjacency[v]} - reached
            if not frontier:
                break
            reached.update(frontier)
        burned.update(reached)
    return len(burned) == tree.order


def emit_certificate(tree, radii, centres):
    radii, centres = tuple(radii), tuple(centres)
    if not check_cover(tree, radii, centres):
        raise ValueError("centres do not cover the tree with those radii")
    return {"format": "burnkit-cover-v1", "tree": tree.to_json(),
            "radii": radii, "centres": centres}


def check_certificate(record, *, tree=None, radii=None):
    """Check a self-contained certificate, optionally binding it to an instance."""
    try:
        if record["format"] != "burnkit-cover-v1":
            return False
        if any(not isinstance(record[k], (tuple, list)) for k in ("radii", "centres")):
            return False
        given_tree = Tree.from_json(record["tree"])
        given_radii = tuple(record["radii"])
        if tree is not None and tree != given_tree:
            return False
        if radii is not None:
            expected = tuple(radii)
            if any(type(r) is not int for r in expected) or expected != given_radii:
                return False
        return check_cover(given_tree, given_radii, record["centres"])
    except (IndexError, KeyError, TypeError, ValueError):
        return False
