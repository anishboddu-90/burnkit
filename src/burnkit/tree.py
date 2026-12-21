"""Validated, vertex-labelled finite trees."""

from collections import deque
from dataclasses import dataclass, field


@dataclass(frozen=True)
class Tree:
    """An unweighted tree on vertices 0, …, order-1."""

    order: int
    edges: tuple[tuple[int, int], ...]
    adjacency: tuple[tuple[int, ...], ...] = field(init=False, repr=False, compare=False)

    def __post_init__(self):
        if type(self.order) is not int or self.order < 1:
            raise ValueError("tree order must be a positive integer")

        given_edges = tuple(self.edges)
        if len(given_edges) != self.order - 1:
            raise ValueError("a tree must have order minus one edges")
        adjacency = [[] for _ in range(self.order)]
        edges = set()
        for a, b in given_edges:
            if any(type(v) is not int or not 0 <= v < self.order for v in (a, b)) or a == b:
                raise ValueError("invalid edge")
            edge = (min(a, b), max(a, b))
            if edge in edges:
                raise ValueError("duplicate edge")
            edges.add(edge)
            adjacency[a].append(b)
            adjacency[b].append(a)

        seen = {0}
        pending = [0]
        while pending:
            v = pending.pop()
            for w in adjacency[v]:
                if w not in seen:
                    seen.add(w)
                    pending.append(w)
        if len(seen) != self.order:
            raise ValueError("tree is disconnected")

        object.__setattr__(self, "edges", tuple(sorted(edges)))
        object.__setattr__(self, "adjacency", tuple(tuple(sorted(row)) for row in adjacency))

    @property
    def leaves(self):
        return tuple(v for v, neighbors in enumerate(self.adjacency) if len(neighbors) == 1)

    @property
    def branches(self):
        return tuple(v for v, neighbors in enumerate(self.adjacency) if len(neighbors) >= 3)

    def distances(self, start):
        """Exact distances from a vertex, in label order."""
        if type(start) is not int or not 0 <= start < self.order:
            raise ValueError("invalid vertex")
        distances = [-1] * self.order
        distances[start] = 0
        queue = deque([start])
        while queue:
            v = queue.popleft()
            for w in self.adjacency[v]:
                if distances[w] == -1:
                    distances[w] = distances[v] + 1
                    queue.append(w)
        return tuple(distances)

    def to_json(self):
        return {"order": self.order, "edges": self.edges}

    @classmethod
    def from_json(cls, data):
        if not isinstance(data, dict) or not isinstance(data.get("edges"), (tuple, list)):
            raise ValueError("tree JSON must contain an edge array")
        return cls(data["order"], data["edges"])
