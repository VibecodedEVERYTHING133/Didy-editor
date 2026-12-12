#!/usr/bin/env python3
"""Modern timeline keyframes (toggle) + export selected clip (wired through ModalHandler)."""
from pathlib import Path

ge = Path('engine/src/gui/GUIElement.js')
if ge.exists():
    t = ge.read_text()
    if 'getTimelineStyle' not in t:
        marker = "Wick.GUIElement.TWEEN_ARROW_STROKE_COLOR = '#8E8E8E';"
        add = marker + """

// --- Didy timeline style (classic vs modern) ---
Wick.GUIElement.getTimelineStyle = function () {
    try {
        var s = localStorage.getItem('didy-timeline-style');
        if (s === 'classic' || s === 'modern') return s;
    } catch (e) {}
    return 'modern';
};
Wick.GUIElement.MODERN_FRAME_FILL = '#2b2b30';
Wick.GUIElement.MODERN_FRAME_EMPTY_FILL = 'rgba(40,40,46,0.9)';
Wick.GUIElement.MODERN_FRAME_SELECTED = '#f0a030';
Wick.GUIElement.MODERN_FRAME_BORDER = 'rgba(255,255,255,0.18)';
Wick.GUIElement.MODERN_TWEEN_FILL = '#f0a030';
Wick.GUIElement.MODERN_TWEEN_HOVER = '#ffc45a';
Wick.GUIElement.MODERN_CONTENT_DOT = '#f0a030';
"""
        if marker in t:
            ge.write_text(t.replace(marker, add))
            print('GUIElement: style helper')
        else:
            print('WARNING: GUIElement marker missing')
    else:
        print('GUIElement ok')

fr = Path('engine/src/gui/Frame.js')
if fr.exists():
    t = fr.read_text()
    if 'MODERN_FRAME_FILL' in t or 'getTimelineStyle' in t:
        if "ctx.roundRect(0.5, 0.5, widthPx - 1, heightPx - 1, 6);" in t:
            t = t.replace(
                "ctx.roundRect(0.5, 0.5, widthPx - 1, heightPx - 1, 6);\n            ctx.fill();\n            ctx.lineWidth = 1;\n            ctx.strokeStyle = Wick.GUIElement.MODERN_FRAME_BORDER || 'rgba(255,255,255,0.12)';\n            ctx.stroke();",
                """ctx.roundRect(1, 1, widthPx - 2, heightPx - 2, 7);
            ctx.fill();
            ctx.fillStyle = Wick.GUIElement.MODERN_FRAME_SELECTED || '#f0a030';
            ctx.fillRect(1, 1, 4, heightPx - 2);
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = Wick.GUIElement.MODERN_FRAME_BORDER || 'rgba(255,255,255,0.18)';
            ctx.beginPath();
            ctx.roundRect(1, 1, widthPx - 2, heightPx - 2, 7);
            ctx.stroke();"""
            )
            fr.write_text(t)
            print('Frame.js: stronger modern look')
        else:
            print('Frame.js modern present')
    else:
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
                ctx.fillStyle = Wick.GUIElement.MODERN_FRAME_FILL || '#2b2b30';
            } else {
                ctx.fillStyle = Wick.GUIElement.MODERN_FRAME_EMPTY_FILL || 'rgba(40,40,46,0.9)';
            }
            ctx.beginPath();
            ctx.roundRect(1, 1, widthPx - 2, heightPx - 2, 7);
            ctx.fill();
            ctx.fillStyle = Wick.GUIElement.MODERN_FRAME_SELECTED || '#f0a030';
            ctx.fillRect(1, 1, 4, heightPx - 2);
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = Wick.GUIElement.MODERN_FRAME_BORDER || 'rgba(255,255,255,0.18)';
            ctx.beginPath();
            ctx.roundRect(1, 1, widthPx - 2, heightPx - 2, 7);
            ctx.stroke();
            if(!edge && (this.mouseState === 'over' || this.mouseState === 'down')) {
                ctx.lineWidth = 2.5;
                ctx.strokeStyle = Wick.GUIElement.MODERN_FRAME_SELECTED || '#f0a030';
                ctx.stroke();
            }
            if (this.model.isSelected) {
                ctx.strokeStyle = Wick.GUIElement.MODERN_FRAME_SELECTED || '#f0a030';
                ctx.lineWidth = 3;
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
            fr.write_text(t.replace(old, new))
            print('Frame.js: injected modern')
        else:
            print('WARNING: Frame.js block missing')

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
            tw.write_text(t.replace(old, new))
            print('Tween.js modern')
        else:
            print('WARNING: Tween.js block missing')
    else:
        print('Tween.js ok')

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
      if (window.project && window.project.guiElement) window.project.guiElement.draw();
      if (this.props.projectDidChange) this.props.projectDidChange({ actionName: 'Change Timeline Style' });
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
            Modern: dark cells, orange bar + keyframes. Classic: original Wick look.
          </div>
        </div>
"""
        if '{this.renderThemeSettings()}' in t:
            t = t.replace('{this.renderThemeSettings()}', '{this.renderThemeSettings()}' + insert)
        else:
            close = t.rfind('</div>')
            if close > 0:
                t = t[:close] + insert + t[close:]
        es.write_text(t)
        print('EditorSettings: toggle')
    else:
        if 'window.project.guiElement' not in t and 'setTimelineStyle' in t:
            t = t.replace(
                "this.setState({ timelineStyle: style });\n    try {\n      if (this.props.projectDidChange) {\n        this.props.projectDidChange({ actionName: 'Change Timeline Style' });\n      }",
                "this.setState({ timelineStyle: style });\n    try {\n      if (window.project && window.project.guiElement) window.project.guiElement.draw();\n      if (this.props.projectDidChange) {\n        this.props.projectDidChange({ actionName: 'Change Timeline Style' });\n      }",
            )
            es.write_text(t)
            print('EditorSettings: force redraw')
        else:
            print('EditorSettings ok')

eo = Path('src/Editor/Modals/ExportOptions/ExportOptions.jsx')
if eo.exists():
    t = eo.read_text()
    if "type === 'CLIP'" not in t:
        t = t.replace(
            "if (type === 'GIF') {",
            """if (type === 'CLIP' || type === 'WICKOBJ') {
      if (this.props.exportSelectedClipAsFile) {
        this.props.exportSelectedClipAsFile(this.state.name);
        this.props.toggle();
      } else if (window.editor && window.editor.exportSelectedClipAsFile) {
        window.editor.exportSelectedClipAsFile(this.state.name);
        this.props.toggle();
      }
    } else if (type === 'GIF') {""",
        )
    if 'Export Selected Clip' not in t:
        clip_block = """
        <div className={classNames(\"export-info-item\", this.props.isMobile && \"mobile\")} style={{marginTop: 8}}>
          <ObjectInfo
            className=\"export-object-info\"
            title=\"Selected Clip\"
            rows={[
              { text: \"Exports one clip\", icon: \"check\" },
              { text: \"Saves a .wickobj file\", icon: \"check\" },
              { text: \"Select a clip first\", icon: \"check\" }
            ]}>
          </ObjectInfo>
          <div className=\"export-modal-button-container\">
            <ActionButton
              color='gray-green'
              action={() => { this.createAndToggle(\"CLIP\") }}
              text=\"Export Selected Clip\"
            />
          </div>
        </div>
"""
        if '{this.renderVideoObject()}' in t:
            t = t.replace('{this.renderVideoObject()}', '{this.renderVideoObject()}\n          ' + clip_block)
        elif '{this.renderGifObject()}' in t:
            t = t.replace('{this.renderGifObject()}', '{this.renderGifObject()}\n          ' + clip_block)
        else:
            t = t.replace('</TabbedInterface>', clip_block + '</TabbedInterface>', 1)
    if "window.editor && window.editor.exportSelectedClipAsFile" not in t and "type === 'CLIP'" in t:
        t = t.replace(
            """if (this.props.exportSelectedClipAsFile) {
        this.props.exportSelectedClipAsFile(this.state.name);
        this.props.toggle();
      }""",
            """if (this.props.exportSelectedClipAsFile) {
        this.props.exportSelectedClipAsFile(this.state.name);
        this.props.toggle();
      } else if (window.editor && window.editor.exportSelectedClipAsFile) {
        window.editor.exportSelectedClipAsFile(this.state.name);
        this.props.toggle();
      }""",
        )
    eo.write_text(t)
    print('ExportOptions: clip export UI')

mh = Path('src/Editor/Modals/ModalHandler/ModalHandler.jsx')
if mh.exists():
    t = mh.read_text()
    if 'exportSelectedClipAsFile' not in t:
        t = t.replace(
            "exportProjectAsImageSVG={this.props.exportProjectAsImageSVG}",
            "exportProjectAsImageSVG={this.props.exportProjectAsImageSVG}\n          exportSelectedClipAsFile={this.props.exportSelectedClipAsFile}",
        )
        mh.write_text(t)
        print('ModalHandler: prop')
    else:
        print('ModalHandler ok')

ew = Path('src/Editor/EditorWrapper.jsx')
if ew.exists():
    t = ew.read_text()
    if 'exportSelectedClipAsFile' not in t:
        t = t.replace(
            'exportProjectAsImageSVG={props.editor.exportProjectAsImageSVG}',
            'exportProjectAsImageSVG={props.editor.exportProjectAsImageSVG}\n                    exportSelectedClipAsFile={props.editor.exportSelectedClipAsFile}',
        )
        ew.write_text(t)
        print('EditorWrapper: prop to ModalHandler')
    else:
        print('EditorWrapper prop ok')
else:
    print('WARNING: EditorWrapper.jsx missing')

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
        for anchor in ['  exportProjectAsWickFile', '  closeSVGGrouping = () => {']:
            if anchor in t:
                t = t.replace(anchor, method + anchor, 1)
                break
        ec.write_text(t)
        print('EditorCore: method')
    else:
        print('EditorCore method ok')

print('Done wire-timeline-modern')
