# BurnKit

[Open the simulator](https://anishboddu-90.github.io/burnkit/) · [Download BurnKit 1.1.0](https://github.com/anishboddu-90/burnkit/releases/download/v1.1.0/BurnKit-1.1.0.zip) · [Release notes](https://github.com/anishboddu-90/burnkit/releases/tag/v1.1.0) · [Cite this version](https://doi.org/10.5281/zenodo.25508710)

How many rounds does it take to burn a tree? BurnKit finds a shortest sequence of ignitions. You can replay it one round at a time, try your own choices and check the resulting cover.

[**Play Move 9**](https://anishboddu-90.github.io/burnkit/#move9) — Can you light ten dots in three turns? When you do, move dot 9 and replay your picks.

<details>
<summary>Watch a 10-second replay (spoils one solution)</summary>

![Picks 0, 8 and 5 light all ten dots. Moving dot 9 from 8 to 2 leaves it dark on the replay.](web/move9.gif)

</details>

## Start with a path

Open **BurnKit.html** in a browser. All the calculations run on your device. In **Proofs → Paths and square numbers**, open the nine-vertex path. Click Restart, then Next three times. The three fires at vertices 2, 6 and 8 reach blocks of five, three and one vertices by the end.

Now open the path on ten vertices. Even with no overlap, those three fires can reach at most nine vertices. That one extra vertex costs a fourth round.

## Does a shorter diameter help?

In **Proofs → Three arms, ten vertices**, move one edge from the longest arm of the spider (2, 3, 4) to the shortest. The result is (3, 3, 3). Its diameter drops by one edge, but it needs an extra round. The two replays use atlas entries 110 and 172. The proof uses only the distances between the three leaves and their neighbours.

## Find a counterexample

In **Test a bound**, set the right side to ⌊√n⌋. Keep ≤, offset 0 and all orders from 1 to 16. Run the test. The first failure is a single edge. Its two vertices take two rounds, while ⌊√2⌋ is one.

Use **Next** to inspect another failure or **Export failures** to save all 7,088 as CSV. Expand **Reproduce this test in Python** to save the predicate and repeat the enumeration without the stored answers. Only run Python files you trust.

Changing the floor to a ceiling gives 32,508 passes on the same family. That calculation says nothing about larger orders. The [atlas](data/README.md) explains how the enumeration and the minima were checked.

## Run a calculation

With Python 3.10 or later, install BurnKit from [PyPI](https://pypi.org/project/burnkit/) with `python -m pip install burnkit`. For NetworkX support, use `python -m pip install "burnkit[networkx]"`.

From a source checkout, run `python -m pip install .`. The release ZIP includes a wheel for offline installation.

```python
from burnkit import Tree, b, burning_sequence, coverable

path = Tree(10, [(i, i + 1) for i in range(9)])
print(burning_sequence(path))
assert b(path) == 4
assert not coverable(path, [2, 1, 0])
```

A four-round schedule gives an upper bound. The last line rules out three rounds by searching for a cover with the corresponding radii. A saved cover by itself only proves feasibility.

| Task | Where to start |
| --- | --- |
| Check a bound on your own family of trees | [Python predicates and enumeration](PYTHON.md) |
| Use string labels or a NetworkX graph | [NetworkX adapter](NETWORKX.md) |
| Query all 32,508 trees without running a solver | [SQLite and JSON formats](data/README.md) |
| Check the ball-cover argument and individual witnesses | [Lean replay](proofs/README.md) |
| Reproduce the release tests | [Verification record](VERIFICATION.md) |

The browser accepts trees with 1 to 30 vertices. Python supports larger instances, but exact search can take exponential time. Neither interface needs a model or an API key.

## Sources and credit

The burning process follows Anthony Bonato, Jeannette Janssen and Elham Roshanbin, [*How to burn a graph*](https://arxiv.org/abs/1507.06524). For results on spiders see Ta Sheng Tan and Wen Chean Teh, [*Graph Burning: Tight Bounds on the Burning Numbers of Path Forests and Spiders*](https://arxiv.org/abs/1910.04399).

AI assisted with implementation, tests and exposition. The verification record distinguishes computations from the statements checked in Lean. Please include the tree, the sources, the program version and the expected result when reporting a discrepancy.

[MIT License](LICENSE) · [Citation metadata](CITATION.cff)
