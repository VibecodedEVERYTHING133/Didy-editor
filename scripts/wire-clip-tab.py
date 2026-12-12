#!/usr/bin/env python3
"""Clip export as its own Export tab + modern layer colors."""
from pathlib import Path
import re

ly = Path('engine/src/gui/Layer.js')
if ly.exists():
    t = ly.read_text()
    if 'MODERN_LAYER_ACTIVE' not in t and 'getTimelineStyle' not in t:
        old = """        // Body
        if (this.model.hidden) {
            ctx.fillStyle = Wick.GUIElement.LAYER_LABEL_HIDDEN_FILL_COLOR;
        } else if (this.model.isActive) {
            ctx.fillStyle = Wick.GUIElement.LAYER_LABEL_ACTIVE_FILL_COLOR;
        } else {
            ctx.fillStyle = Wick.GUIElement.LAYER_LABEL_INACTIVE_FILL_COLOR;
        }"""
        new = """        // Body
        var modern = (typeof Wick.GUIElement.getTimelineStyle === 'function' && Wick.GUIElement.getTimelineStyle() === 'modern');
        if (this.model.hidden) {
            ctx.fillStyle = Wick.GUIElement.LAYER_LABEL_HIDDEN_FILL_COLOR;
        } else if (this.model.isActive) {
            ctx.fillStyle = modern ? (Wick.GUIElement.MODERN_LAYER_ACTIVE || '#8a6a28') : Wick.GUIElement.LAYER_LABEL_ACTIVE_FILL_COLOR;
        } else {
            ctx.fillStyle = modern ? (Wick.GUIElement.MODERN_LAYER_INACTIVE || '#4a4a50') : Wick.GUIElement.LAYER_LABEL_INACTIVE_FILL_COLOR;
        }"""
        if old in t:
            ly.write_text(t.replace(old, new))
            print('Layer.js modern colors')
        else:
            print('WARNING Layer.js')
    else:
        print('Layer.js ok')

ge = Path('engine/src/gui/GUIElement.js')
if ge.exists():
    t = ge.read_text()
    if 'getTimelineStyle' in t and 'MODERN_LAYER_ACTIVE' not in t:
        t = t.replace(
            "return 'modern';\n};",
            "return 'modern';\n};\nWick.GUIElement.MODERN_LAYER_ACTIVE = '#8a6a28';\nWick.GUIElement.MODERN_LAYER_INACTIVE = '#4a4a50';\nWick.GUIElement.MODERN_LAYER_FONT = '#f5f0e6';",
            1,
        )
        ge.write_text(t)
        print('GUIElement layer colors')
    else:
        print('GUIElement ok')

eo = Path('src/Editor/Modals/ExportOptions/ExportOptions.jsx')
if eo.exists():
    t = eo.read_text()
    t2 = re.sub(
        r"\n\s*<div className=\{classNames\(\"export-info-item\"[\s\S]*?Export Selected Clip[\s\S]*?</div>\s*</div>",
        "",
        t,
        count=1,
    )
    if t2 != t:
        t = t2
        print('Removed Animation-tab clip card')
    t2 = re.sub(
        r"\n\s*<div style=\{\{marginTop: 12, padding: 10, border: '1px solid rgba\(255,255,255,0\.12\)'[\s\S]*?Export Selected Clip[\s\S]*?</div>",
        "",
        t,
        count=1,
    )
    if t2 != t:
        t = t2
        print('Removed floating clip button')

    if "type === 'CLIP'" not in t:
        t = t.replace(
            "if (type === 'GIF') {",
            """if (type === 'CLIP' || type === 'WICKOBJ') {
      const run = this.props.exportSelectedClipAsFile
        || (window.editor && window.editor.exportSelectedClipAsFile);
      if (run) { run(this.state.name); this.props.toggle(); }
    } else if (type === 'GIF') {""",
        )
        print('CLIP handler')

    if 'renderClipInfo' not in t:
        method = '''
  renderClipInfo = () => {
    return (
      <div className={classNames("export-info-container", this.props.isMobile && "mobile")}>
        <div className={classNames("export-info-item", this.props.isMobile && "mobile")}>
          <ObjectInfo
            className="export-object-info"
            title="Selected Clip"
            rows={[
              { text: "Exports one clip only", icon: "check" },
              { text: "Saves a .wickobj file", icon: "check" },
              { text: "Select a clip on canvas first", icon: "check" }
            ]}>
          </ObjectInfo>
          <div className="export-modal-button-container">
            <ActionButton
              color='gray-green'
              action={() => { this.createAndToggle("CLIP") }}
              text="Export Selected Clip"
            />
          </div>
        </div>
      </div>
    );
  }

'''
        t = t.replace('  renderDesktop = () => {', method + '  renderDesktop = () => {', 1)
        print('renderClipInfo')

    if 'renderClipInfo()' not in t:
        t = t.replace(
            "{ allowedExportTypes.indexOf('Images') > -1 && this.renderImageInfo()}",
            "{ allowedExportTypes.indexOf('Images') > -1 && this.renderImageInfo()}\n              {this.renderClipInfo && this.renderClipInfo()}",
        )
        t = t.replace(
            "tabNames={allowedExportTypes}",
            "tabNames={allowedExportTypes.indexOf('Clip') > -1 ? allowedExportTypes : allowedExportTypes.concat(['Clip'])}",
            1,
        )
        print('Clip tab wired')
    eo.write_text(t)
    print('ExportOptions done')

mh = Path('src/Editor/Modals/ModalHandler/ModalHandler.jsx')
if mh.exists() and 'exportSelectedClipAsFile' not in mh.read_text():
    t = mh.read_text()
    t = t.replace(
        "exportProjectAsImageSVG={this.props.exportProjectAsImageSVG}",
        "exportProjectAsImageSVG={this.props.exportProjectAsImageSVG}\n          exportSelectedClipAsFile={this.props.exportSelectedClipAsFile}",
    )
    mh.write_text(t)
    print('ModalHandler')

ew = Path('src/Editor/EditorWrapper.jsx')
if ew.exists() and 'exportSelectedClipAsFile' not in ew.read_text():
    t = ew.read_text()
    t = t.replace(
        'exportProjectAsImageSVG={props.editor.exportProjectAsImageSVG}',
        'exportProjectAsImageSVG={props.editor.exportProjectAsImageSVG}\n                    exportSelectedClipAsFile={props.editor.exportSelectedClipAsFile}',
    )
    ew.write_text(t)
    print('EditorWrapper')

ec = Path('src/Editor/EditorCore.jsx')
if ec.exists() and 'exportSelectedClipAsFile' not in ec.read_text():
    t = ec.read_text()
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
    print('EditorCore')

print('Done clip-tab wire')
