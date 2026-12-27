#!/usr/bin/env python3
"""Every requirement in a connector's SPEC.md names one real test, and every test has one requirement."""
import pathlib
import re
import sys

bad = []
for spec in sorted(pathlib.Path(__file__).parent.glob("*/SPEC.md")):
    named = re.findall(r"^\| \d+ \|.*\| `(test_\w+)` \|$", spec.read_text(encoding="utf-8"), re.M)
    real = re.findall(r"^    def (test_\w+)", (spec.parent / "test_relay.py").read_text(encoding="utf-8"), re.M)
    bad += ["%s: no requirements found" % spec] if not named else []
    bad += ["%s: %s is named %d times" % (spec, n, named.count(n)) for n in sorted(set(named)) if named.count(n) > 1]
    bad += ["%s: %s does not exist" % (spec, n) for n in sorted(set(named) - set(real))]
    bad += ["%s: %s has no requirement" % (spec, n) for n in sorted(set(real) - set(named))]
    print("%s: %d requirements, %d tests" % (spec.parent.name, len(named), len(real)))
print("\n".join(bad) or "ok")
sys.exit(bool(bad))
