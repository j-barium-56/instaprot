#!/usr/bin/env python3
"""Stamp a version on every script and stylesheet index.html loads.

Run by the Pages workflow just before upload, on the checkout that gets
published (never commit its output). GitHub Pages lets browsers keep each file
for 10 minutes, each on its own clock, and a reload re-checks the page but not
the scripts. So right after a deploy a browser could pair the new index.html
with old JavaScript, and the two halves would not fit together.

With every URL carrying the commit, a new index.html can only ask for new
files. The ES modules import each other by plain relative paths ("./feed.js"),
so those are versioned with an import map, which browsers apply to static and
dynamic imports alike.

Usage: stamp-version.py VERSION [SITE_ROOT]
"""
import json
import pathlib
import re
import sys


def main() -> int:
    if len(sys.argv) < 2 or not re.fullmatch(r"[0-9A-Za-z._-]{1,40}", sys.argv[1]):
        print("usage: stamp-version.py VERSION [SITE_ROOT]  (VERSION: letters, digits, . _ -)", file=sys.stderr)
        return 2
    version = sys.argv[1]
    root = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else ".").resolve()
    index = root / "index.html"
    html = index.read_text(encoding="utf-8")

    # Every module the app can load, found on disk so a new file is never missed.
    modules = sorted(
        p.relative_to(root).as_posix()
        for folder in ("assets/js", "vendor")
        for p in (root / folder).glob("*.js")
    )
    if "assets/js/app.js" not in modules:
        print("stamp-version: assets/js/app.js not found", file=sys.stderr)
        return 1
    import_map = json.dumps(
        {"imports": {f"./{m}": f"./{m}?v={version}" for m in modules}},
        indent=2,
    )

    # Each of these must match exactly once. If index.html changes shape, the
    # deploy fails here instead of quietly shipping unversioned files.
    edits = [
        ('<link rel="stylesheet" href="assets/css/app.css">',
         f'<link rel="stylesheet" href="assets/css/app.css?v={version}">'),
        ('<script src="vendor/py2Dmol.embed.min.js"></script>',
         f'<script src="vendor/py2Dmol.embed.min.js?v={version}"></script>'),
        # The import map has to come before the first module script.
        ('<script type="module" src="assets/js/app.js"></script>',
         f'<script type="importmap">\n{import_map}\n</script>\n'
         f'<script type="module" src="assets/js/app.js?v={version}"></script>'),
    ]
    for old, new in edits:
        count = html.count(old)
        if count != 1:
            print(f"stamp-version: expected 1 of {old!r} in index.html, found {count}", file=sys.stderr)
            return 1
        html = html.replace(old, new)

    index.write_text(html, encoding="utf-8")
    print(f"stamp-version: {version} on {len(modules)} modules, app.css and py2Dmol")
    return 0


if __name__ == "__main__":
    sys.exit(main())
