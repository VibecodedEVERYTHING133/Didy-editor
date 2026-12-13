#!/usr/bin/env python3
"""Apply Didy branding touch-ups that should always ship in the Pages build."""
from pathlib import Path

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
            print("patched", path, ":", a[:50])
        else:
            print("skip", path, ":", a[:50])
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
