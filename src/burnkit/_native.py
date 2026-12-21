"""ctypes bindings for the explicit-tree C port."""

from ctypes import CDLL, POINTER, c_int
from functools import lru_cache
from pathlib import Path


@lru_cache(maxsize=1)
def library():
    path = Path(__file__).with_name("_core.so")
    if not path.exists():
        return None
    lib = CDLL(str(path))
    lib.bk_find_cover.argtypes = [
        c_int, POINTER(c_int), POINTER(c_int), c_int, POINTER(c_int), POINTER(c_int)
    ]
    lib.bk_find_cover.restype = c_int
    for function in (lib.bk_order_limit, lib.bk_slot_limit):
        function.argtypes = []
        function.restype = c_int
    return lib


@lru_cache(maxsize=1)
def limits():
    lib = library()
    return (lib.bk_order_limit(), lib.bk_slot_limit()) if lib is not None else (0, 0)


def find_cover(tree, radii):
    lib = library()
    if lib is None:
        raise RuntimeError("compile core.c as _core.so next to _native.py")
    order_limit, slot_limit = limits()
    if tree.order > order_limit or len(radii) > slot_limit:
        raise ValueError(f"C engine limits are {order_limit} vertices and {slot_limit} slots")

    offsets = [0]
    neighbors = []
    for row in tree.adjacency:
        neighbors.extend(row)
        offsets.append(len(neighbors))

    centres = (c_int * len(radii))()
    result = lib.bk_find_cover(tree.order,
                               (c_int * len(offsets))(*offsets),
                               (c_int * len(neighbors))(*neighbors),
                               len(radii), (c_int * len(radii))(*radii), centres)
    if result < 0:
        raise RuntimeError("native engine rejected a validated instance")
    return tuple(centres) if result else None
