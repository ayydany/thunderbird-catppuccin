#!/usr/bin/env python3
"""Build both add-ons into dist/ and write the updates.json Thunderbird reads."""

import hashlib
import json
import sys
import zipfile
from pathlib import Path

REPO = Path(__file__).resolve().parent
BASE_URL = "https://raw.githubusercontent.com/ayydany/thunderbird-catppuccin/main"


def build(source, target):
    with zipfile.ZipFile(target, "w") as xpi:
        for path in sorted(source.rglob("*")):
            if path.is_file():
                # A fixed date keeps the file identical between builds.
                info = zipfile.ZipInfo(
                    path.relative_to(source).as_posix(), (2026, 1, 1, 0, 0, 0)
                )
                xpi.writestr(info, path.read_bytes(), zipfile.ZIP_DEFLATED)


def main():
    dist = REPO / "dist"
    dist.mkdir(exist_ok=True)
    updates = REPO / "updates.json"
    published = json.loads(updates.read_text())["addons"] if updates.exists() else {}
    addons = {}
    for name in ("theme", "extension"):
        manifest = json.loads((REPO / name / "manifest.json").read_text())
        addon_id = manifest["applications"]["gecko"]["id"]
        target = dist / f"{name}.xpi"
        build(REPO / name, target)
        digest = hashlib.sha256(target.read_bytes()).hexdigest()

        # Thunderbird only updates when the version changes.
        for old in published.get(addon_id, {}).get("updates", []):
            if (
                old["version"] == manifest["version"]
                and old["update_hash"] != f"sha256:{digest}"
            ):
                sys.exit(f"{name} changed: raise the version in {name}/manifest.json")

        addons[addon_id] = {
            "updates": [
                {
                    "version": manifest["version"],
                    "update_link": f"{BASE_URL}/dist/{name}.xpi",
                    "update_hash": f"sha256:{digest}",
                }
            ]
        }
        print(f"{name}: {manifest['version']}")
    updates.write_text(json.dumps({"addons": addons}, indent=2) + "\n")


if __name__ == "__main__":
    main()
