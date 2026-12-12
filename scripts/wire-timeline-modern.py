#!/usr/bin/env python3
"""Modern timeline keyframes (toggle classic/modern) + export selected clip as .wickobj"""
from pathlib import Path
import re

ge = Path('engine/src/gui/GUIElement.js')
if ge.exists():
    t = ge.read_text()
    if 'getTimelineStyle' not in t:
        marker = "Wick.GUIElement.TWEEN_ARROW_STROKE_COLOR = '#8E8E8E';"
        add = marker + """

// --- Didy timeline style (classic diamonds vs modern keyframe cells) ---
Wick.GUIElement.getTimelineStyle = function () {
    try {
        var s = localStorage.getItem('didy-timeline-style');
        if (s === 'classic' || s === 'modern') return s;
    } catch (e) {}
    return 'modern';
};
Wick.GUIElement.MODERN_FRAME_FILL = '#3a3a3e';
Wick.GUIElement.MODERN_FRAME_EMPTY_FILL = 'rgba(50,50,54,0.85)';
Wick.GUIElement.MODERN_FRAME_SELECTED = '#f0a030';
Wick.GUIElement.MODERN_FRAME_BORDER = 'rgba(255,255,255,0.12)';
Wick.GUIElement.MODERN_TWEEN_FILL = '#f0a030';
Wick.GUIElement.MODERN_TWEEN_HOVER = '#ffc45a';
Wick.GUIElement.MODERN_CONTENT_DOT = '#f0a030';
"""
        if marker in t:
            t = t.replace(marker, add)
            ge.write_text(t)
            print('GUIElement: timeline style helper')
        else:
            print('WARNING: GUIElement marker missing')
    else:
        print('GUIElement already has getTimelineStyle')

fr = Path('engine/src/gui/Frame.js')
if fr.exists():
    t = fr.read_text()
    if 'getTimelineStyle' not in t:
        old = """        if(this.model.contentful || this.model.tweens.length > 0 || this.model.sound) {
            ctx.fillStyle = Wick.GUIElement.FRAME_CONTENTFUL_FILL_COLOR;
        } else {
            ctx.fillStyle = Wick.GUIElement.FRAME_UNCONTENTFUL_FILL_COLOR;
        }
        ctx.beginPath();
        ctx.roundRect(0, 0, widthPx, heightPx, Wick.GUIElement.FRAME_BORDER_RADIUS);
        ctx.fill();
        if(!edge && this.mouseState === 'over' || this.mouseState === 'down') {
            ctx.lineWidth = 3;
            ctx.strokeStyle = Wick.GUIElement.FRAME_HOVERED_OVER;
            ctx.stroke();
        }

        // Add selection highlight if necessary
        if (this.model.isSelected) {
            ctx.strokeStyle = Wick.GUIElement.SELECTED_ITEM_BORDER_COLOR;
            ctx.lineWidth = Wick.GUIElement.FRAME_HIGHLIGHT_STROKEWIDTH;
            ctx.stroke();
        }"""
        new = """        var modern = (typeof Wick.GUIElement.getTimelineStyle === 'function' && Wick.GUIElement.getTimelineStyle() === 'modern');
        if (modern) {
            if(this.model.contentful || this.model.tweens.length > 0 || this.model.sound) {
                ctx.fillStyle = Wick.GUIElement.MODERN_FRAME_FILL || '#3a3a3e';
            } else {
                ctx.fillStyle = Wick.GUIElement.MODERN_FRAME_EMPTY_FILL || 'rgba(50,50,54,0.85)';
            }
            ctx.beginPath();
            ctx.roundRect(0.5, 0.5, widthPx - 1, heightPx - 1, 6);
            ctx.fill();
            ctx.lineWidth = 1;
            ctx.strokeStyle = Wick.GUIElement.MODERN_FRAME_BORDER || 'rgba(255,255,255,0.12)';
            ctx.stroke();
            if(!edge && (this.mouseState === 'over' || this.mouseState === 'down')) {
                ctx.lineWidth = 2;
                ctx.strokeStyle = Wick.GUIElement.MODERN_FRAME_SELECTED || '#f0a030';
                ctx.stroke();
            }
            if (this.model.isSelected) {
                ctx.strokeStyle = Wick.GUIElement.MODERN_FRAME_SELECTED || '#f0a030';
                ctx.lineWidth = 2.5;
                ctx.stroke();
            }
        } else {
            if(this.model.contentful || this.model.tweens.length > 0 || this.model.sound) {
                ctx.fillStyle = Wick.GUIElement.FRAME_CONTENTFUL_FILL_COLOR;
            } else {
                ctx.fillStyle = Wick.GUIElement.FRAME_UNCONTENTFUL_FILL_COLOR;
            }
            ctx.beginPath();
            ctx.roundRect(0, 0, widthPx, heightPx, Wick.GUIElement.FRAME_BORDER_RADIUS);
            ctx.fill();
            if(!edge && this.mouseState === 'over' || this.mouseState === 'down') {
                ctx.lineWidth = 3;
                ctx.strokeStyle = Wick.GUIElement.FRAME_HOVERED_OVER;
                ctx.stroke();
            }
            if (this.model.isSelected) {
                ctx.strokeStyle = Wick.GUIElement.SELECTED_ITEM_BORDER_COLOR;
                ctx.lineWidth = Wick.GUIElement.FRAME_HIGHLIGHT_STROKEWIDTH;
                ctx.stroke();
            }
        }"""
        if old in t:
            t = t.replace(old, new)
            t = t.replace(
                "ctx.fillStyle = Wick.GUIElement.FRAME_CONTENT_DOT_COLOR;",
                "ctx.fillStyle = (typeof Wick.GUIElement.getTimelineStyle === 'function' && Wick.GUIElement.getTimelineStyle() === 'modern')\n                ? (Wick.GUIElement.MODERN_CONTENT_DOT || '#f0a030')\n                : Wick.GUIElement.FRAME_CONTENT_DOT_COLOR;",
                1,
            )
            fr.write_text(t)
            print('Frame.js: modern cells')
        else:
            print('WARNING: Frame.js block not found')
    else:
        print('Frame.js already modern-aware')

tw = Path('engine/src/gui/Tween.js')
if tw.exists():
    t = tw.read_text()
    if 'getTimelineStyle' not in t:
        old = """        // Tween diamond
        ctx.save();
        ctx.rotate(Math.PI / 4);
            if(this.mouseState === 'over') {
                ctx.fillStyle = Wick.GUIElement.TWEEN_HOVER_COLOR_1;
            } else {
                ctx.fillStyle = Wick.GUIElement.TWEEN_FILL_COLOR_1;
            }
            ctx.beginPath();
            ctx.roundRect(-r, -r, r*2, r*2, 3);
            ctx.fill();
        ctx.restore();

        // Tween diamond right half
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, -30, 30, 60);
        ctx.clip();
        ctx.rotate(Math.PI / 4);
            if(this.mouseState === 'over') {
                ctx.fillStyle = Wick.GUIElement.TWEEN_HOVER_COLOR_2;
            } else {
                ctx.fillStyle = Wick.GUIElement.TWEEN_FILL_COLOR_2;
            }
            ctx.beginPath();
            ctx.roundRect(-r, -r, r*2, r*2, 3);
            ctx.fill();
        ctx.restore();"""
        new = """        var modern = (typeof Wick.GUIElement.getTimelineStyle === 'function' && Wick.GUIElement.getTimelineStyle() === 'modern');
        if (modern) {
            ctx.save();
            ctx.rotate(Math.PI / 4);
            ctx.fillStyle = (this.mouseState === 'over')
                ? (Wick.GUIElement.MODERN_TWEEN_HOVER || '#ffc45a')
                : (Wick.GUIElement.MODERN_TWEEN_FILL || '#f0a030');
            ctx.beginPath();
            ctx.roundRect(-r, -r, r*2, r*2, 2);
            ctx.fill();
            ctx.restore();
        } else {
            ctx.save();
            ctx.rotate(Math.PI / 4);
                if(this.mouseState === 'over') {
                    ctx.fillStyle = Wick.GUIElement.TWEEN_HOVER_COLOR_1;
                } else {
                    ctx.fillStyle = Wick.GUIElement.TWEEN_FILL_COLOR_1;
                }
                ctx.beginPath();
                ctx.roundRect(-r, -r, r*2, r*2, 3);
                ctx.fill();
            ctx.restore();

            ctx.save();
            ctx.beginPath();
            ctx.rect(0, -30, 30, 60);
            ctx.clip();
            ctx.rotate(Math.PI / 4);
                if(this.mouseState === 'over') {
                    ctx.fillStyle = Wick.GUIElement.TWEEN_HOVER_COLOR_2;
                } else {
                    ctx.fillStyle = Wick.GUIElement.TWEEN_FILL_COLOR_2;
                }
                ctx.beginPath();
                ctx.roundRect(-r, -r, r*2, r*2, 3);
                ctx.fill();
            ctx.restore();
        }"""
        if old in t:
            t = t.replace(old, new)
            tw.write_text(t)
            print('Tween.js: modern diamonds')
        else:
            print('WARNING: Tween.js block not found')
    else:
        print('Tween.js already modern-aware')

es = Path('src/Editor/Modals/SettingsModal/EditorSettings/EditorSettings.jsx')
if es.exists():
    t = es.read_text()
    if 'TIMELINE_STYLE_KEY' not in t:
        t = t.replace(
            "const LARGE_ASSET_PREVIEWS_KEY = 'didy-large-asset-previews';",
            "const LARGE_ASSET_PREVIEWS_KEY = 'didy-large-asset-previews';\nconst TIMELINE_STYLE_KEY = 'didy-timeline-style';",
        )
        t = t.replace(
            """function saveBool(key, value) {
  try {
    localStorage.setItem(key, value ? 'true' : 'false');
  } catch (e) {}
}""",
            """function saveBool(key, value) {
  try {
    localStorage.setItem(key, value ? 'true' : 'false');
  } catch (e) {}
}

function loadTimelineStyle() {
  try {
    var s = localStorage.getItem(TIMELINE_STYLE_KEY);
    if (s === 'classic' || s === 'modern') return s;
  } catch (e) {}
  return 'modern';
}

function saveTimelineStyle(s) {
  try { localStorage.setItem(TIMELINE_STYLE_KEY, s); } catch (e) {}
}""",
        )
        t = t.replace(
            "      largeAssetPreviews: loadBool(LARGE_ASSET_PREVIEWS_KEY, false),\n    }",
            "      largeAssetPreviews: loadBool(LARGE_ASSET_PREVIEWS_KEY, false),\n      timelineStyle: loadTimelineStyle(),\n    }",
        )
        t = t.replace(
            "  toggleBool = (stateKey, storageKey, after) => {",
            """  setTimelineStyle = (style) => {
    saveTimelineStyle(style);
    this.setState({ timelineStyle: style });
    try {
      if (this.props.projectDidChange) {
        this.props.projectDidChange({ actionName: 'Change Timeline Style' });
      }
    } catch (e) {}
  }

  toggleBool = (stateKey, storageKey, after) => {""",
        )
        insert = """
        <div className=\"editor-settings-group\" style={{marginTop: 12}}>
          <div className=\"editor-settings-group-title\">Timeline keyframes</div>
          <div className=\"editor-settings-row\" style={{display:'flex', gap:8, flexWrap:'wrap'}}>
            <button type=\"button\"
              style={{
                padding:'6px 12px', borderRadius:6, cursor:'pointer',
                border: this.state.timelineStyle === 'modern' ? '2px solid #f0a030' : '1px solid rgba(255,255,255,0.2)',
                background: this.state.timelineStyle === 'modern' ? 'rgba(240,160,48,0.25)' : 'transparent',
                color: '#eee'
              }}
              onClick={() => this.setTimelineStyle('modern')}>
              Modern
            </button>
            <button type=\"button\"
              style={{
                padding:'6px 12px', borderRadius:6, cursor:'pointer',
                border: this.state.timelineStyle === 'classic' ? '2px solid #1ee29a' : '1px solid rgba(255,255,255,0.2)',
                background: this.state.timelineStyle === 'classic' ? 'rgba(30,226,154,0.2)' : 'transparent',
                color: '#eee'
              }}
              onClick={() => this.setTimelineStyle('classic')}>
              Classic
            </button>
          </div>
          <div style={{fontSize:11, opacity:0.7, marginTop:6}}>
            Modern: dark cells + orange keyframes. Classic: original Wick look.
          </div>
        </div>
"""
        if '{this.renderThemeSettings()}' in t:
            t = t.replace('{this.renderThemeSettings()}', '{this.renderThemeSettings()}' + insert)
        elif 'this.renderThemeSettings()' in t:
            t = t.replace('this.renderThemeSettings()', 'this.renderThemeSettings()' + insert)
        else:
            close = t.rfind('</div>')
            if close > 0:
                t = t[:close] + insert + t[close:]
        es.write_text(t)
        print('EditorSettings: timeline style toggle')
    else:
        print('EditorSettings already has timeline style')

eo = Path('src/Editor/Modals/ExportOptions/ExportOptions.jsx')
if eo.exists():
    t = eo.read_text()
    if 'exportSelectedClipAsFile' not in t and "type === 'CLIP'" not in t:
        if "if (type === 'GIF') {" in t:
            t = t.replace(
                "if (type === 'GIF') {",
                """if (type === 'CLIP' || type === 'WICKOBJ') {
      if (this.props.exportSelectedClipAsFile) {
        this.props.exportSelectedClipAsFile(this.state.name);
        this.props.toggle();
      }
    } else if (type === 'GIF') {""",
            )
        insert_btn = """
          <div style={{marginTop: 12, padding: 10, border: '1px solid rgba(255,255,255,0.12)', borderRadius: 8}}>
            <div style={{fontWeight: 700, marginBottom: 6}}>Clip file</div>
            <div style={{fontSize: 12, opacity: 0.75, marginBottom: 8}}>
              Export the selected clip as a .wickobj file (re-importable).
            </div>
            <button type=\"button\"
              onClick={() => this.createAndToggle('CLIP')}
              style={{padding:'8px 14px', borderRadius:6, border:'none', background:'#f0a030', color:'#111', fontWeight:700, cursor:'pointer'}}>
              Export Selected Clip
            </button>
          </div>
"""
        if '</TabbedInterface>' in t:
            t = t.replace('</TabbedInterface>', insert_btn + '</TabbedInterface>')
        else:
            idx = t.rfind('</div>')
            if idx > 0:
                t = t[:idx] + insert_btn + t[idx:]
        eo.write_text(t)
        print('ExportOptions: clip export button')
    else:
        print('ExportOptions already has clip export')

ec = Path('src/Editor/EditorCore.jsx')
if ec.exists():
    t = ec.read_text()
    if 'exportSelectedClipAsFile' not in t:
        method = r'''
  exportSelectedClipAsFile = (name) => {
    try {
      const sel = this.project.selection.getSelectedObject();
      if (!sel || !(sel instanceof window.Wick.Clip)) {
        this.toast('Select a clip on the canvas first, then export it.', 'warning');
        return;
      }
      const base = (name && String(name).trim()) || sel.identifier || sel.name || 'clip';
      window.Wick.WickObjectFile.toWickObjectFile(sel, 'blob', (blob) => {
        try {
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = base.replace(/[^A-Za-z0-9._-]+/g, '_') + '.wickobj';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(() => URL.revokeObjectURL(url), 2000);
          this.toast('Exported clip: ' + a.download, 'success');
        } catch (e) {
          console.error(e);
          this.toast('Could not download clip file.', 'error');
        }
      });
    } catch (err) {
      console.error(err);
      this.toast('Clip export failed.', 'error');
    }
  }

'''
        for anchor in ['  exportProjectAsWickFile', '  closeSVGGrouping = () => {', '  createInstanceOfSelectedAsset']:
            if anchor in t:
                t = t.replace(anchor, method + anchor, 1)
                break
        ec.write_text(t)
        print('EditorCore: exportSelectedClipAsFile')
    else:
        print('EditorCore already has exportSelectedClipAsFile')

ed = Path('src/Editor/Editor.jsx')
if ed.exists():
    t = ed.read_text()
    if 'exportSelectedClipAsFile' not in t:
        if 'exportProjectAsGif={this.exportProjectAsGif}' in t:
            t = t.replace(
                'exportProjectAsGif={this.exportProjectAsGif}',
                'exportProjectAsGif={this.exportProjectAsGif}\n          exportSelectedClipAsFile={this.exportSelectedClipAsFile}',
            )
        if '<ExportOptions' in t and 'exportSelectedClipAsFile={this.exportSelectedClipAsFile}' not in t:
            t = t.replace(
                '<ExportOptions',
                '<ExportOptions\n            exportSelectedClipAsFile={this.exportSelectedClipAsFile}',
                1,
            )
        ed.write_text(t)
        print('Editor.jsx: wired exportSelectedClipAsFile prop')
    else:
        print('Editor.jsx already wired')

print('Done')
