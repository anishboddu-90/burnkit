# Replay with BurnKit 1.1.0 from the folder containing this file
# python3 -m burnkit test-statement floor.py --range order=1:16 --all-failures
from math import isqrt
from burnkit import b


def predicate(tree):
    n = tree.order
    target = isqrt(n)
    return b(tree) <= target
