"""Run local Reolink Direct checks against the Git index or a clean CI checkout."""
import argparse
import json
from pathlib import Path
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]


def run(root, *command, timeout=120):
    print(">", *command, flush=True)
    subprocess.run(command, cwd=root, check=True, timeout=timeout)


def verify(root):
    component = root / "custom_components" / "reolink_direct"
    tests = root / "tests"
    if not list(tests.glob("test_*.py")) or not (tests / "dashboard.cjs").is_file():
        raise SystemExit("Missing Python or dashboard tests")
    for path in sorted(component.rglob("*.py")):
        compile(path.read_bytes(), str(path), "exec")
    for path in sorted(component.rglob("*.json")):
        json.loads(path.read_bytes())
    for path in sorted(component.rglob("*.js")):
        with path.open("rb") as source:
            subprocess.run(["node", "--input-type=module", "--check"], stdin=source,
                           cwd=root, check=True, timeout=15)
    run(root, sys.executable, "-B", "-m", "unittest", "discover", "-s", "tests")
    for path in sorted(tests.glob("*.cjs")):
        run(root, "node", path.relative_to(root))
    print("Reolink Direct checks passed.", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--staged", action="store_true")
    args = parser.parse_args()
    if not args.staged:
        verify(ROOT)
        return
    run(ROOT, "git", "diff", "--cached", "--check")
    tree = subprocess.check_output(["git", "write-tree"], cwd=ROOT)
    with tempfile.TemporaryDirectory(prefix="reolink-check-") as work:
        snapshot = Path(work)
        run(ROOT, "git", "checkout-index", "--all", "--prefix=" + snapshot.as_posix() + "/")
        verify(snapshot)
    if tree != subprocess.check_output(["git", "write-tree"], cwd=ROOT):
        raise SystemExit("The staged content changed during verification. Retry the commit.")


if __name__ == "__main__":
    try:
        main()
    except (OSError, subprocess.SubprocessError, SyntaxError, ValueError) as error:
        sys.exit(f"Reolink Direct check failed: {error}")
