#!/usr/bin/env python3
"""Apply Didy branding touch-ups that should always ship in the Pages build."""
from pathlib import Path
import json

def patch(path, pairs):
    p = Path(path)
    if not p.exists():
        print("missing", path)
        return
    t = p.read_text()
    orig = t
    for a, b in pairs:
        if a in t:
            t = t.replace(a, b)
            print("patched", path, ":", a[:60])
        else:
            print("skip", path, ":", a[:60])
    if t != orig:
        p.write_text(t)

patch("src/Editor/Editor.jsx", [
    (
        "document.title =  `Wick Editor ${this.editorVersion}`;",
        "document.title =  `Didy Editor ${this.editorVersion}`;",
    ),
    (
        'window.localStorage.skipWelcomeMessage ? null : "WelcomeMessage"',
        'window.localStorage.skipWelcomeMessage_didy_v2 ? null : "WelcomeMessage"',
    ),
])

patch("public/index.html", [
    ('content="#000000"', 'content="#6b2db5"'),
])

pkg = Path("package.json")
if pkg.exists():
    data = json.loads(pkg.read_text())
    data["name"] = "didy-editor"
    data["repository"] = {
        "type": "git",
        "url": "https://github.com/VibecodedEVERYTHING133/Didy-editor.git",
    }
    pkg.write_text(json.dumps(data, indent=2) + "\n")
    print("patched package.json name + repository")
