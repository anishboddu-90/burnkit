"""Replay the Lean checkpoints and exercise certificate generation."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parent


def run(*args, **options):
    return subprocess.run(args, cwd=ROOT, check=True, text=True, encoding="utf-8", **options)


def main():
    run("lake", "build")
    run("lake", "env", "lean", "Checkpoints.lean")
    source = run(
        sys.executable, "certify.py", "Path5.json", stdout=subprocess.PIPE
    ).stdout
    example = json.loads((ROOT / "Path5.json").read_text(encoding="utf-8"))
    example["centres"] = [0, 0, 0]
    bad_input = subprocess.run(
        [sys.executable, "certify.py", "-"], cwd=ROOT, input=json.dumps(example),
        text=True, encoding="utf-8", capture_output=True
    )
    if bad_input.returncode != 2 or "outside every submitted ball" not in bad_input.stderr:
        raise RuntimeError("uncovered vertex did not trigger the expected error")
    with tempfile.TemporaryDirectory() as d:
        proof = Path(d) / "Witness.lean"
        proof.write_text(source + "\n#check Submitted.covers\n#check Submitted.burnsBy\n", encoding="utf-8")
        run("lake", "env", "lean", str(proof))
        # A single radius-two ball covers P5. It cannot imply a one-round burn.
        only_cover = dict(example, radii=[2], centres=[2])
        single = run(
            sys.executable, "certify.py", "-", input=json.dumps(only_cover),
            stdout=subprocess.PIPE
        ).stdout
        if "theorem burnsBy" in single:
            raise RuntimeError("arbitrary radii must yield coverage only")
        proof.write_text(single + "\n#check Submitted.covers\n", encoding="utf-8")
        run("lake", "env", "lean", str(proof))

        # Mutate the submitted centres after generating the parent witness.
        tampered = source.replace("#v[4, 3, 0]", "#v[0, 0, 0]")
        if tampered == source:
            raise RuntimeError("test fixture changed")
        proof.write_text(tampered, encoding="utf-8")
        fail = subprocess.run(
            ["lake", "env", "lean", str(proof)], cwd=ROOT,
            text=True, encoding="utf-8", capture_output=True
        )
        if not fail.returncode or "decide" not in fail.stdout + fail.stderr:
            raise RuntimeError("expected a kernel check failure for the tampered proof")
    print("Passed 10 axiom checks, two P5 covers, and two rejection tests.")


if __name__ == "__main__":
    main()
