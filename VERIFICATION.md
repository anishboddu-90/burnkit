# Checking BurnKit 1.1.0

## What was checked

| Test | Result on the release build |
| --- | --- |
| Library and CLI | 30 tests passed with the optional engines enabled. This includes the atlas and NetworkX tests. |
| Tree atlas | 32,508 distinct unlabelled trees in orders 1–16. Leaf extensions agree with the stored classes. A separate search over burned sets agrees with the cover minimum and replays each optimal schedule. |
| Browser solver | The JavaScript solver agreed on every atlas minimum. The test also replays both sets of schedules, all five presets and paths of orders 1–30. |
| Formula export | 270 combinations of formula, family, comparison and offset agreed with the reference values on every record. This test uses known minima. |
| Fresh enumeration | A separate command enumerated 32,508 trees for each inequality. There were no failures for the ceiling and 7,088 for the floor. |
| Lean 4.33.1 | The reduced library built. Ten declarations passed an axiom audit. Two covers of the five-vertex path passed and two intentionally corrupted examples were rejected. |

The browser interaction test ran against a detached DOM, including manual ignition, playback, editing, export, filtering and every atlas layout. This checks behaviour and coordinates. It does not check how every browser renders the page.

## Run the checks

From a source checkout, use Python 3.10 or newer and Node.js 22 or newer. The atlas check uses only the Python standard library.

```sh
python3 scripts/atlas.py --check
python3 scripts/build_web.py
node tests/web.cjs
python3 -m pip install .
python3 -m unittest discover -s tests -v
python3 tests/predicate_parity.py
python3 -m burnkit check-certificate examples/cover.json
python3 -m burnkit test-statement examples/statement.py --range order=1:16 --all-failures
python3 -m burnkit test-statement examples/floor.py --range order=1:16 --all-failures > floor.jsonl
```

The floor test intentionally returns status 1 when it finds counterexamples. Its last line contains the totals. The optional DOM test uses `node tests/interface.mjs` with `happy-dom` installed. See [PYTHON.md](PYTHON.md) for the C, NetworkX, nauty and SAT dependencies and [proofs/README.md](proofs/README.md) for Lean replay.

## Limits

Finite enumeration can refute a universal statement with one counterexample. Successful enumeration only checks the selected domain. A certificate checks a cover with the given radii. It does not establish optimality. The Lean results concern the definitions and named statements in the proof library. They do not certify the executable solvers, all atlas rows, or an unrestricted bound on graph burning.
