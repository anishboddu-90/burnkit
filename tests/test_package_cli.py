import copy
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

import burnkit as bk


class CliAndCertificates(unittest.TestCase):
    def invoke(self, *args):
        return subprocess.run([sys.executable, "-m", "burnkit", *map(str, args)],
                              capture_output=True, text=True, check=False)

    def test_witness_tampering_and_invalid_tree(self):
        path = bk.Tree(5, [(0, 1), (1, 2), (2, 3), (3, 4)])
        radii = (1, 0, 1)
        centres = bk.find_cover(path, radii, engine="python")
        cert = bk.emit_certificate(path, radii, centres)
        self.assertTrue(bk.check_certificate(cert, tree=path, radii=radii))
        self.assertFalse(bk.check_certificate(cert, radii=(1, 0)))
        self.assertFalse(bk.check_certificate(cert, tree=bk.spider((1, 1, 2))))
        for bad in (None, [], [True, 0, 0], [0, 0, 0], [0, 0, 5], [1, 0]):
            broken = copy.deepcopy(cert)
            broken["centres"] = bad
            self.assertFalse(bk.check_certificate(broken))
        with self.assertRaises(ValueError):
            bk.Tree(4, [(0, 1), (1, 2), (2, 0)])
        with self.assertRaises(ValueError):
            bk.Tree(3, [(0, 1), (1, 0)])
        with self.assertRaises(ValueError):
            bk.find_cover(path, (1, -1))

    def test_command_cover_and_check(self):
        root = Path.cwd() / ".venv"
        with tempfile.TemporaryDirectory(dir=root if root.is_dir() else Path.cwd()) as folder:
            treefile = Path(folder) / "tree.json"
            certificate = Path(folder) / "certificate.json"
            path = bk.Tree(5, [(0, 1), (1, 2), (2, 3), (3, 4)])
            treefile.write_text(json.dumps(path.to_json()))
            result = self.invoke("cover", "--tree", treefile)
            self.assertEqual(result.returncode, 0, result.stderr)
            record = json.loads(result.stdout)
            self.assertEqual(record["burning_number"], 3)
            certificate.write_text(result.stdout)
            result = self.invoke("check-certificate", certificate)
            self.assertEqual(result.returncode, 0)
            self.assertEqual(json.loads(result.stdout)["status"], "VALID")
            result = self.invoke("cover", "--tree", treefile, "--radii", "0", "1")
            self.assertEqual(result.returncode, 1)
            self.assertEqual(json.loads(result.stdout)["status"], "UNCOVERABLE")
            result = self.invoke("enumerate", "--order", "7", "--family", "bispider", "--distance", "2")
            self.assertEqual(result.returncode, 0)
            self.assertEqual(len(result.stdout.splitlines()), 1)

    def test_frozen_statement_results(self):
        root = Path.cwd() / ".venv"
        with tempfile.TemporaryDirectory(dir=root if root.is_dir() else Path.cwd()) as folder:
            statement = Path(folder) / "statement.py"
            source = ("from burnkit import coverable\n"
                      "def predicate(tree, m):\n"
                      "    if tree.order == 1:\n"
                      "        return None\n"
                      "    return coverable(tree, range(m), engine='python')\n")
            statement.write_text(source)
            result = self.invoke("test-statement", statement, "--range", "order=1:4", "m=2")
            self.assertEqual(result.returncode, 0, result.stderr)
            row = json.loads(result.stdout)
            self.assertEqual((row["checked"], row["skipped"], row["status"]), (4, 1, "CHECKED"))
            self.assertEqual(row["statement_sha256"], hashlib.sha256(source.encode()).hexdigest())
            result = self.invoke("test-statement", statement, "--range", "order=2:3", "m=1")
            self.assertEqual(result.returncode, 1, result.stderr)
            counterexample, row = map(json.loads, result.stdout.splitlines())
            self.assertEqual(counterexample["tree"]["order"], 2)
            self.assertEqual((row["failed"], row["complete"], row["status"]), (1, False, "REFUTED"))
            result = self.invoke("test-statement", statement, "--range", "order=2:3", "m=1",
                                 "--all-failures")
            self.assertEqual(result.returncode, 1, result.stderr)
            row = json.loads(result.stdout.splitlines()[-1])
            self.assertEqual((row["failed"], row["complete"]), (2, True))
            result = self.invoke("test-statement", statement, "--range", "order=1", "m=2")
            self.assertEqual(result.returncode, 2, result.stderr)
            self.assertEqual(json.loads(result.stdout)["status"], "EMPTY")

            statement.write_text("def predicate(tree):\n    raise KeyError('missing')\n")
            result = self.invoke("test-statement", statement, "--range", "order=1")
            self.assertEqual(result.returncode, 2)
            self.assertEqual(result.stdout, "")
            self.assertIn("missing", result.stderr)

    def test_multiple_range_flags(self):
        with tempfile.TemporaryDirectory() as folder:
            statement = Path(folder) / "claim.py"
            statement.write_text("def predicate(tree, m=1): return tree.order <= m\n")
            split = self.invoke("test-statement", statement, "--range", "order=1:3",
                                "--range", "m=3:4")
            self.assertEqual(split.returncode, 0, split.stderr)
            self.assertEqual(json.loads(split.stdout)["checked"], 6)
            # The first range contains a counterexample. Silently keeping
            # only the final range would produce an erroneous CHECKED result.
            duplicate = self.invoke("test-statement", statement, "--range", "order=2",
                                    "--range", "order=1")
            self.assertEqual(duplicate.returncode, 2)
            self.assertEqual(duplicate.stdout, "")
            self.assertIn("duplicate range for order", duplicate.stderr)

    def test_schedule(self):
        with tempfile.TemporaryDirectory() as folder:
            tree = Path(folder) / "tree.json"
            tree.write_text(json.dumps(bk.spider([3, 3, 3]).to_json()))
            result = self.invoke("schedule", "--tree", tree, "--engine", "python")
            self.assertEqual(result.returncode, 0, result.stderr)
            row = json.loads(result.stdout)
            self.assertEqual(row["burning_number"], 4)
            self.assertEqual(sum(map(len, row["newly_burned"])), 10)
