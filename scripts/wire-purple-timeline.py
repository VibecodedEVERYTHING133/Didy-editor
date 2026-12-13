#!/usr/bin/env python3
"""Force purple modern timeline colors after other wires."""
from pathlib import Path
ge = Path('engine/src/gui/GUIElement.js')
if ge.exists():
    t = ge.read_text()
    for a,b in [
        ("'#f0a030'", "'#b26bff'"),
        ("'#e89a2a'", "'#b26bff'"),
        ("'#ffc45a'", "'#d4a0ff'"),
        ("'#8a6a28'", "'#6b3fa0'"),
        ("'#4a4a50'", "'#3a2d4a'"),
    ]:
        t = t.replace(a,b)
    ge.write_text(t)
    print('GUIElement purpleized')
ly = Path('engine/src/gui/Layer.js')
if ly.exists():
    t = ly.read_text()
    t = t.replace("'#8a6a28'", "'#6b3fa0'").replace("'#4a4a50'", "'#3a2d4a'")
    ly.write_text(t)
    print('Layer purpleized')
print('done')
