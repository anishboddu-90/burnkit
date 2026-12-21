"""Homeomorphically irreducible trees (HITs, no degree-2 vertex) with n leaves,
generated directly in centre-rooted canonical form, plus

  * an edge order (DFS preorder from the centre, siblings sorted by type) in
    which Aut(HIT) acts by permuting contiguous equal-length sibling blocks;
  * the list of "sibling block pairs" (start1, start2, length): a subdivision
    vector s is the lexicographic maximum of its Aut-orbit iff, for every pair,
    s[start1:start1+len] >= s[start2:start2+len] lexicographically
  * exact orbit counts by Polya / cycle-index (multiset) recursion, with an
    optional cap on every edge's subdivision number.  This counting code is
    independent of the subdivision generator and can check its output size.

Trees with n >= 3 leaves of a given order correspond bijectively to pairs
(HIT, Aut(HIT)-orbit of subdivision vectors).  n = 2: the HIT is K2 (paths).
"""
from functools import lru_cache
import itertools

# ---------- planted trees: () is a leaf; a sorted tuple of >=2 children otherwise
def partitions(n, minparts, maxpart=None):
    """Partitions of n (non-increasing tuples) with at least minparts parts."""
    if maxpart is None: maxpart = n
    out = []
    def rec(rem, mx, cur):
        if rem == 0:
            if len(cur) >= minparts: out.append(tuple(cur))
            return
        for p in range(min(rem, mx), 0, -1):
            rec(rem - p, p, cur + [p])
    rec(n, maxpart, [])
    return out

def multisets_from_partition(lam):
    """All multisets of planted trees whose leaf counts form the partition lam."""
    groups = [(v, sum(1 for x in lam if x == v)) for v in sorted(set(lam), reverse=True)]
    choices = [list(itertools.combinations_with_replacement(P(v), k)) for v, k in groups]
    for combo in itertools.product(*choices):
        kids = [c for part in combo for c in part]
        yield tuple(sorted(kids, key=key))

@lru_cache(maxsize=None)
def P(l):
    """All planted series-reduced trees with exactly l leaves."""
    if l == 1:
        return ((),)
    out = set()
    for lam in partitions(l, 2):
        for kids in multisets_from_partition(lam):
            out.add(kids)
    return tuple(sorted(out, key=key))

@lru_cache(maxsize=None)
def nleaves(t):
    return 1 if t == () else sum(nleaves(c) for c in t)

@lru_cache(maxsize=None)
def hgt(t):
    return 0 if t == () else 1 + max(hgt(c) for c in t)

@lru_cache(maxsize=None)
def nverts(t):
    return 1 if t == () else 1 + sum(nverts(c) for c in t)

def key(t):
    return repr(t)

def hits(n):
    """List of HITs with n leaves as ('V', children-tuple) (vertex centre) or
    ('E', (A, B)) (edge centre, key(A) <= key(B)).  Canonical: the centre of a
    tree is unique, so distinct outputs are non-isomorphic."""
    if n == 2:
        return [('E', ((), ()))]
    res = []
    for lam in partitions(n, 3):
        for kids in multisets_from_partition(lam):
            hs = sorted((hgt(c) for c in kids), reverse=True)
            if hs[0] == hs[1]:
                res.append(('V', kids))
    for a in range(1, n // 2 + 1):
        b = n - a
        for A in P(a):
            for B in P(b):
                if hgt(A) != hgt(B): continue
                if a == b and key(A) > key(B): continue
                res.append(('E', (A, B)))
    assert len(set(res)) == len(res)
    return res

def layout(hit):
    """Return (num_vertices, edges[(u,v)], pairs[(s1,s2,len)]) in DFS edge order.
    Vertex 0 is the centre (or one end of the central edge)."""
    kind, data = hit
    edges = []; pairs = []
    cnt = [0]
    def newv():
        v = cnt[0]; cnt[0] += 1; return v
    def build_children(v, children):
        # children sorted by key: equal types contiguous
        starts = []
        for c in children:
            st = len(edges)
            w = newv()
            edges.append((v, w))
            build_children(w, c)
            starts.append((c, st, len(edges) - st))
        for (c1, s1, l1), (c2, s2, l2) in zip(starts, starts[1:]):
            if c1 == c2:
                assert l1 == l2
                pairs.append((s1, s2, l1))
    if kind == 'V':
        r = newv()
        build_children(r, data)
    else:
        A, B = data
        u = newv(); v = newv()
        edges.append((u, v))
        sa = len(edges); build_children(u, A); la = len(edges) - sa
        sb = len(edges); build_children(v, B); lb = len(edges) - sb
        if A == B:
            assert la == lb
            pairs.append((sa, sb, la))
    return cnt[0], edges, pairs

# ---------- Polya counting (independent of the generator's canonicity test)
def polymul(a, b, S):
    c = [0] * (S + 1)
    for i, x in enumerate(a):
        if x:
            for j, y in enumerate(b):
                if i + j > S: break
                c[i + j] += x * y
    return c

def subst(a, j, S):
    """a(t^j) truncated to degree S"""
    c = [0] * (S + 1)
    for i, x in enumerate(a):
        if i * j > S: break
        c[i * j] += x
    return c

def mset(F, k, S):
    """GF of multisets of size k of objects with GF F: h_k = (1/k) sum_j F(t^j) h_{k-j}."""
    h = [[1] + [0] * S]
    for kk in range(1, k + 1):
        acc = [0] * (S + 1)
        for j in range(1, kk + 1):
            p = polymul(subst(F, j, S), h[kk - j], S)
            acc = [x + y for x, y in zip(acc, p)]
        assert all(x % kk == 0 for x in acc)
        h.append([x // kk for x in acc])
    return h[k]

def orbit_gf(hit, S, cap=None):
    """Coefficient list: number of Aut-orbits of subdivision vectors (each
    entry <= cap if given) by total sum, up to degree S."""
    f = [1 if (cap is None or i <= cap) else 0 for i in range(S + 1)]
    memo = {}
    def G(t):  # rooted subtree at a vertex, excluding the edge above it
        if t in memo: return memo[t]
        g = [1] + [0] * S
        if t != ():
            for c, grp in itertools.groupby(t):
                k = len(list(grp))
                Fc = polymul(f, G(c), S)
                g = polymul(g, mset(Fc, k, S), S)
        memo[t] = g
        return g
    kind, data = hit
    if kind == 'V':
        return G(data)
    A, B = data
    if A == B:
        return polymul(f, mset(G(A), 2, S), S)
    return polymul(f, polymul(G(A), G(B), S), S)

