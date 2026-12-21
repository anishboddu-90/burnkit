"""Compare the browser's Python exports with atlas results.

This developer test executes the Python emitted by the local web sources.
Run only on a trusted checkout with Node and BurnKit available.
"""
import json
import math
import operator
from pathlib import Path
import subprocess

from burnkit import Tree

ROOT = Path(__file__).resolve().parents[1]
GENERATE = """
const fs = require('node:fs');
const app = fs.readFileSync('web/app.js', 'utf8');
const code = app.slice(app.indexOf('function predicateCode('), app.indexOf('function run()'));
const make = Function(code + '\\nreturn predicateCode')();
const cases = [];
for (const formula of ['root','floor','diam','radius','leaf','fixed'])
  for (const family of ['','path','spider','bispider','other'])
    for (const op of ['≤','≥','='])
      for (const offset of [-1,0,2]) {
        const program = make(1,16,family,offset,formula,op);
        cases.push({formula, family, op, offset, program});
      }
process.stdout.write(JSON.stringify(cases));
"""


def main():
    result = subprocess.check_output(["node", "-e", GENERATE], cwd=ROOT)
    rows = json.loads((ROOT / "data/trees.json").read_bytes())
    cases = json.loads(result)
    assert len(rows) == 32508 and len(cases) == 270
    examples = []
    for n, edges, b, _, leaves, _, d, family in rows:
        values = dict(root=math.ceil(math.sqrt(n)), floor=math.isqrt(n),
                      diam=math.ceil(math.sqrt(d + 1)), radius=math.ceil(d / 2) + 1,
                      leaf=math.ceil(math.sqrt(n - leaves + 2)), fixed=0)
        examples.append((Tree(n, edges), b, family, values))
    atlas = {id(tree): value for tree, value, _, _ in examples}
    for case in cases:
        ns = {}
        exec(case["program"], ns)
        # Reuse exact minima here. Solver correctness is checked separately.
        ns["b"] = lambda tree: atlas[id(tree)]
        compare = {"≤": operator.le, "≥": operator.ge, "=": operator.eq}[case["op"]]
        for tree, b, family, values in examples:
            expected = None
            if not case["family"] or family == case["family"]:
                expected = compare(b, values[case["formula"]] + case["offset"])
            if ns["predicate"](tree) is not expected:
                raise AssertionError((case, tree))
    print(f"{len(cases):,} predicates agreed on {len(rows):,} trees.")


if __name__ == "__main__":
    main()
