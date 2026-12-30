"""Compare the QA APK's offline web payload to this run's ordinary web build."""
from pathlib import Path
from sys import argv
from zipfile import ZipFile

root = Path("game/dist")
expected = {p.relative_to(root).as_posix() for p in root.rglob("*") if p.is_file()}
required = {"index.html", "bundle.js", "frontier.glb"}
if required - expected or any(name.startswith("lab/") for name in expected):
    raise SystemExit("Incomplete or lab-enabled web build")

with ZipFile(argv[1]) as apk:
    actual = [n[7:] for n in apk.namelist() if n.startswith("assets/") and not n.endswith("/")]
    if len(actual) != len(expected) or set(actual) != expected:
        raise SystemExit(f"QA asset inventory mismatch: {sorted(set(actual) ^ expected)}")
    for name in sorted(expected):
        if apk.read("assets/" + name) != (root / name).read_bytes():
            raise SystemExit(f"Packaged asset differs: {name}")
    if not any(b"qaMissionSelect=1" in apk.read(n) for n in apk.namelist() if n.endswith(".dex")):
        raise SystemExit("Missing QA selector entry")
print(f"QA selector present. All {len(expected)} web files match.")
