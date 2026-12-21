"""Command-line enumeration, certificate handling and frozen predicate checks."""

import argparse
import hashlib
from itertools import product
import json
from pathlib import Path
import sys

from . import (
    Tree, b, burning_sequence, check_certificate, emit_certificate, enumerate_trees,
    find_cover, simulate, __version__,
)


FAMILIES = ("all", "spider", "bispider", "caterpillar", "lobster")
ENGINES = ("auto", "python", "c", "sat")
TREE_KEYS = {"order", "leaves", "branches", "cap", "distance"}


def _json(data):
    print(json.dumps(data, sort_keys=True), flush=True)


def _range(text):
    name, sep, value = text.partition("=")
    if not sep or not name.isidentifier():
        raise ValueError(f"expected NAME=VALUE or NAME=START:END, got {text!r}")
    numbers = tuple(map(int, value.split(":")))
    if len(numbers) == 1:
        return name, numbers
    if len(numbers) == 2 and numbers[0] <= numbers[1]:
        return name, range(numbers[0], numbers[1] + 1)
    raise ValueError(f"invalid inclusive range for {name}")


def _test_statement(args):
    ranges = {}
    for text in args.range:
        name, values = _range(text)
        if name in ranges:
            raise ValueError(f"duplicate range for {name}")
        ranges[name] = values
    if "order" not in ranges:
        raise ValueError("test-statement requires --range order=...")
    if "distance" in ranges and args.family != "bispider":
        raise ValueError("head distance requires --family bispider")

    source = args.statement.read_bytes()
    statement_hash = hashlib.sha256(source).hexdigest()
    namespace = {"__file__": str(args.statement), "__name__": "__burnkit_statement__"}
    exec(compile(source, str(args.statement), "exec"), namespace)
    predicate = namespace.get("predicate")
    if not callable(predicate):
        raise ValueError("statement file must define predicate(tree, **parameters)")

    tree_ranges = {key: values for key, values in ranges.items() if key in TREE_KEYS}
    parameter_ranges = {key: values for key, values in ranges.items() if key not in TREE_KEYS}
    checked = skipped = failed = 0
    for coordinates in product(*tree_ranges.values()):
        filters = dict(zip(tree_ranges, coordinates))
        for tree in enumerate_trees(**filters, family=args.family):
            for values in product(*parameter_ranges.values()):
                parameters = dict(zip(parameter_ranges, values))
                result = predicate(tree, **parameters)
                if result is None:
                    skipped += 1
                    continue
                if type(result) is not bool:
                    raise TypeError("predicate must return True, False, or None")
                checked += 1
                if not result:
                    failed += 1
                    _json({"status": "COUNTEREXAMPLE", "tree": tree.to_json(),
                           "filters": filters, "parameters": parameters,
                           "statement_sha256": statement_hash})
                    if not args.all_failures:
                        break
            if failed and not args.all_failures:
                break
        if failed and not args.all_failures:
            break
    status = "REFUTED" if failed else "CHECKED" if checked else "EMPTY"
    _json({"status": status, "checked": checked, "skipped": skipped, "failed": failed,
           "complete": not failed or args.all_failures, "family": args.family,
           "range": args.range, "statement_sha256": statement_hash})
    return 1 if failed else 0 if checked else 2


def _enumerate(args):
    for tree in enumerate_trees(args.order, leaves=args.leaves, branches=args.branches,
                                family=args.family, cap=args.cap, distance=args.distance):
        _json(tree.to_json())
    return 0


def _cover(args):
    tree = Tree.from_json(json.loads(args.tree.read_bytes()))
    optimum = args.radii is None
    radii = tuple(range(b(tree, engine=args.engine))) if optimum else tuple(args.radii)
    centres = find_cover(tree, radii, engine=args.engine)
    if centres is None:
        _json({"status": "UNCOVERABLE", "tree": tree.to_json(), "radii": radii})
        return 1
    certificate = emit_certificate(tree, radii, centres)
    if optimum:
        certificate["burning_number"] = len(radii)  # The witness proves the upper bound.
    _json(certificate)
    return 0


def _schedule(args):
    tree = Tree.from_json(json.loads(args.tree.read_bytes()))
    sources = burning_sequence(tree, engine=args.engine)
    layers = simulate(tree, sources)
    _json({"tree": tree.to_json(), "burning_number": len(sources),
           "sources": sources, "newly_burned": layers})
    return 0


def _verify(args):
    record = json.loads(args.certificate.read_bytes())
    valid = check_certificate(record)
    _json({"status": "VALID" if valid else "INVALID"})
    return 0 if valid else 1


def main(argv=None):
    parser = argparse.ArgumentParser(prog="burnkit")
    parser.add_argument("--version", action="version", version=f"BurnKit {__version__}")
    commands = parser.add_subparsers(required=True)
    enum = commands.add_parser("enumerate", help="stream unlabelled trees as JSON lines")
    enum.set_defaults(run=_enumerate)
    enum.add_argument("--order", type=int, required=True)
    enum.add_argument("--family", choices=FAMILIES, default="all")
    for key in ("leaves", "branches", "cap", "distance"):
        enum.add_argument(f"--{key}", type=int)

    cover = commands.add_parser("cover", help="decide or find an optimal cover and emit a witness")
    cover.set_defaults(run=_cover)
    cover.add_argument("--tree", type=Path, required=True)
    cover.add_argument("--radii", type=int, nargs="*", help="one entry per slot, including repeats")
    cover.add_argument("--engine", choices=ENGINES, default="auto")

    schedule = commands.add_parser("schedule", help="solve and replay a shortest legal sequence")
    schedule.set_defaults(run=_schedule)
    schedule.add_argument("--tree", type=Path, required=True)
    schedule.add_argument("--engine", choices=ENGINES, default="auto")

    verify = commands.add_parser("check-certificate", help="replay a positive witness")
    verify.set_defaults(run=_verify)
    verify.add_argument("certificate", type=Path)

    statement = commands.add_parser("test-statement", help="exhaustively run a trusted Python predicate")
    statement.set_defaults(run=_test_statement)
    statement.add_argument("statement", type=Path)
    statement.add_argument("--family", choices=FAMILIES, default="all")
    statement.add_argument("--range", nargs="+", action="extend", required=True,
                           metavar="NAME=START:END",
                           help="inclusive ranges, repeat for distinct coordinates")
    statement.add_argument("--all-failures", action="store_true")

    args = parser.parse_args(argv)
    try:
        return args.run(args)
    except Exception as error:
        print(f"burnkit: {error}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
