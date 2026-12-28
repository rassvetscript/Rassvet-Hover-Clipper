"""Package extension/ as dist/hover-clipper-<version>.zip for the Chrome Web Store.

Only files inside extension/ are included; sources are packaged unmodified.
"""
import json
import sys
import zipfile

from build_i18n import ROOT, outdated, render

EXTENSION = ROOT / "extension"
ALLOWED = {".js", ".json", ".html", ".css", ".svg", ".png"}


def main():
    if stale := outdated(render()):
        sys.exit(f"Locales out of date: {', '.join(stale)}. Run: python tools/build_i18n.py")

    files = sorted(path for path in EXTENSION.rglob("*") if path.is_file())
    if unexpected := [str(path.relative_to(ROOT)) for path in files if path.suffix not in ALLOWED]:
        sys.exit("Unexpected files in extension/: " + ", ".join(unexpected))

    version = json.loads((EXTENSION / "manifest.json").read_text(encoding="utf-8"))["version"]
    target = ROOT / "dist" / f"hover-clipper-{version}.zip"
    target.parent.mkdir(exist_ok=True)
    with zipfile.ZipFile(target, "w", zipfile.ZIP_DEFLATED) as archive:
        for path in files:
            archive.write(path, path.relative_to(EXTENSION).as_posix())
    print(f"{target.relative_to(ROOT)}: {len(files)} files, {target.stat().st_size / 1024:.1f} KiB")


if __name__ == "__main__":
    main()
