#!/usr/bin/env python3
from pathlib import Path
ed = Path("src/Editor/Editor.jsx")
t = ed.read_text()
t2 = t.replace(
  'window.localStorage.skipWelcomeMessage ? null : "WelcomeMessage"',
  'window.localStorage.skipWelcomeMessage_didy_v2 ? null : "WelcomeMessage"',
)
if t2 != t:
  ed.write_text(t2)
  print("patched Editor.jsx welcome key")
else:
  print("Editor.jsx already patched or pattern missing")
