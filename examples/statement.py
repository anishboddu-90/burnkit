# Replay with BurnKit 1.1.0 from the folder containing this file
# python3 -m burnkit test-statement statement.py --range order=1:16 --all-failures
from math import isqrt
from burnkit import b


def ceil_root(x):
    return isqrt(x - 1) + 1


def predicate(tree):
    n = tree.order
    target = ceil_root(n)
    return b(tree) <= target
