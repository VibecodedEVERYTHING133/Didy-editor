#!/usr/bin/env python3
"""Modern timeline property tracks (Position/Rotation/Scale/Opacity) under active layer."""
from pathlib import Path

ge = Path('engine/src/gui/GUIElement.js')
if ge.exists():
    t = ge.read_text()
    if 'getLayerHeight' not in t:
        block = """
// Property tracks (modern timeline)
Wick.GUIElement.PROP_TRACKS = ['Position', 'Rotation', 'Scale', 'Opacity'];
Wick.GUIElement.PROP_ROW_HEIGHT = 16;
Wick.GUIElement.getLayerHeight = function (layer) {
    var h = Wick.GUIElement.GRID_DEFAULT_CELL_HEIGHT;
    try {
        if (typeof Wick.GUIElement.getTimelineStyle === 'function'
            && Wick.GUIElement.getTimelineStyle() === 'modern'
            && layer && layer.isActive) {
            h += Wick.GUIElement.PROP_TRACKS.length * Wick.GUIElement.PROP_ROW_HEIGHT;
        }
    } catch (e) {}
    return h;
};
Wick.GUIElement.getLayerY = function (layers, index) {
    var y = 0;
    for (var i = 0; i < index && layers && i < layers.length; i++) {
        y += Wick.GUIElement.getLayerHeight(layers[i]);
    }
    return y;
};
Wick.GUIElement.layerIndexAtY = function (layers, y) {
    if (!layers || !layers.length) return 0;
    var acc = 0;
    for (var i = 0; i < layers.length; i++) {
        acc += Wick.GUIElement.getLayerHeight(layers[i]);
        if (y < acc) return i;
    }
    return layers.length - 1;
};
"""
        if 'getTimelineStyle' in t:
            if "Wick.GUIElement.MODERN_CONTENT_DOT" in t:
                idx = t.find('Wick.GUIElement.MODERN_CONTENT_DOT')
                semi = t.find(';', idx)
                t = t[:semi+1] + '\n' + block + t[semi+1:]
            else:
                idx = t.find("return 'modern';\n};")
                if idx > 0:
                    end = idx + len("return 'modern';\n};")
                    t = t[:end] + '\n' + block + t[end:]
                else:
                    t = t + '\n' + block
        else:
            t = t + """
Wick.GUIElement.getTimelineStyle = function () {
    try {
        var s = localStorage.getItem('didy-timeline-style');
        if (s === 'classic' || s === 'modern') return s;
    } catch (e) {}
    return 'modern';
};
""" + block
        ge.write_text(t)
        print('GUIElement: layer height helpers')
    else:
        print('GUIElement helpers ok')

lc = Path('engine/src/gui/LayersContainer.js')
if lc.exists():
    t = lc.read_text()
    if 'getLayerY' not in t:
        t = t.replace(
            """        this.model.layers.forEach(layer => {
            ctx.save();
            ctx.translate(0, layer.index * this.gridCellHeight);
                layer.guiElement.draw();
            ctx.restore();
        });

        // New layer creation label
        ctx.save();
        ctx.translate(0, this.model.layers.length * this.gridCellHeight);
            this.layerCreateLabel.draw();
        ctx.restore();""",
            """        var layers = this.model.layers;
        layers.forEach((layer, li) => {
            ctx.save();
            var y = (typeof Wick.GUIElement.getLayerY === 'function')
                ? Wick.GUIElement.getLayerY(layers, layer.index != null ? layer.index : li)
                : (layer.index * this.gridCellHeight);
            ctx.translate(0, y);
                layer.guiElement.draw();
            ctx.restore();
        });

        // New layer creation label
        ctx.save();
        var createY = (typeof Wick.GUIElement.getLayerY === 'function')
            ? Wick.GUIElement.getLayerY(layers, layers.length)
            : (layers.length * this.gridCellHeight);
        if (typeof Wick.GUIElement.getLayerHeight === 'function') {
            createY = 0;
            layers.forEach(L => { createY += Wick.GUIElement.getLayerHeight(L); });
        }
        ctx.translate(0, createY);
            this.layerCreateLabel.draw();
        ctx.restore();"""
        )
        lc.write_text(t)
        print('LayersContainer')
    else:
        print('LayersContainer ok')

fc = Path('engine/src/gui/FramesContainer.js')
if fc.exists():
    t = fc.read_text()
    if 'getLayerY' not in t:
        t = t.replace(
            "        this.addFrameRow = Math.floor(this.localMouse.y / this.gridCellHeight);",
            """        this.addFrameRow = (typeof Wick.GUIElement.layerIndexAtY === 'function')
            ? Wick.GUIElement.layerIndexAtY(this.model.layers, this.localMouse.y)
            : Math.floor(this.localMouse.y / this.gridCellHeight);"""
        )
        t = t.replace(
            """        layers.forEach(layer => {
            var i = layer.index;

            ctx.save();
            ctx.translate(0, i * this.gridCellHeight);
                if(layer.isActive) {
                    ctx.fillStyle = Wick.GUIElement.FRAMES_STRIP_ACTIVE_FILL_COLOR;
                } else {
                    ctx.fillStyle = Wick.GUIElement.FRAMES_STRIP_INACTIVE_FILL_COLOR;
                }

                var width = this.canvas.width;
                var height = Wick.GUIElement.GRID_DEFAULT_CELL_HEIGHT - 2;

                ctx.beginPath();
                ctx.rect(this.project.scrollX, 0, width, height);
                ctx.fill();
            ctx.restore();
        });""",
            """        layers.forEach(layer => {
            var i = layer.index;
            ctx.save();
            var y = (typeof Wick.GUIElement.getLayerY === 'function')
                ? Wick.GUIElement.getLayerY(layers, i)
                : (i * this.gridCellHeight);
            ctx.translate(0, y);
                if(layer.isActive) {
                    ctx.fillStyle = Wick.GUIElement.FRAMES_STRIP_ACTIVE_FILL_COLOR;
                } else {
                    ctx.fillStyle = Wick.GUIElement.FRAMES_STRIP_INACTIVE_FILL_COLOR;
                }
                var width = this.canvas.width;
                var height = ((typeof Wick.GUIElement.getLayerHeight === 'function')
                    ? Wick.GUIElement.getLayerHeight(layer)
                    : Wick.GUIElement.GRID_DEFAULT_CELL_HEIGHT) - 2;
                ctx.beginPath();
                ctx.rect(this.project.scrollX, 0, width, height);
                ctx.fill();
            ctx.restore();
        });"""
        )
        t = t.replace(
            "        var frameStartY = frame.parentLayer.index * this.gridCellHeight;\n        var frameEndY = frameStartY + this.gridCellHeight;",
            """        var frameStartY = (typeof Wick.GUIElement.getLayerY === 'function')
            ? Wick.GUIElement.getLayerY(this.model.layers, frame.parentLayer.index)
            : (frame.parentLayer.index * this.gridCellHeight);
        var frameEndY = frameStartY + ((typeof Wick.GUIElement.getLayerHeight === 'function')
            ? Wick.GUIElement.getLayerHeight(frame.parentLayer)
            : this.gridCellHeight);"""
        )
        if "frame.parentLayer.index * this.gridCellHeight" in t:
            t = t.replace(
                "frame.parentLayer.index * this.gridCellHeight",
                "((typeof Wick.GUIElement.getLayerY === 'function') ? Wick.GUIElement.getLayerY(this.model.layers, frame.parentLayer.index) : (frame.parentLayer.index * this.gridCellHeight))"
            )
        fc.write_text(t)
        print('FramesContainer')
    else:
        print('FramesContainer ok')

ly = Path('engine/src/gui/Layer.js')
if ly.exists():
    t = ly.read_text()
    if 'PROP_TRACKS' not in t:
        prop_draw = """
        // Property tracks (modern, active layer only)
        if (typeof Wick.GUIElement.getTimelineStyle === 'function'
            && Wick.GUIElement.getTimelineStyle() === 'modern'
            && this.model.isActive
            && Wick.GUIElement.PROP_TRACKS) {
            var baseH = Wick.GUIElement.GRID_DEFAULT_CELL_HEIGHT;
            var rowH = Wick.GUIElement.PROP_ROW_HEIGHT || 16;
            var tracks = Wick.GUIElement.PROP_TRACKS;
            var labelW = Wick.GUIElement.LAYERS_CONTAINER_WIDTH - Wick.GUIElement.LAYER_LABEL_MARGIN_SIDES * 2;
            tracks.forEach(function (name, ti) {
                var py = baseH + ti * rowH;
                ctx.fillStyle = 'rgba(0,0,0,0.28)';
                ctx.beginPath();
                ctx.rect(Wick.GUIElement.LAYER_LABEL_MARGIN_SIDES, py + 1, labelW, rowH - 2);
                ctx.fill();
                ctx.fillStyle = Wick.GUIElement.MODERN_LAYER_FONT || '#f5f0e6';
                ctx.font = '11px Nunito Sans, sans-serif';
                ctx.textBaseline = 'middle';
                ctx.fillText(name, Wick.GUIElement.LAYER_LABEL_MARGIN_SIDES + 8, py + rowH / 2);
            });
        }
"""
        marker = """        // Reordering ghost
        if(this.mouseState === 'down') {
            ctx.fillStyle = 'red';
            ctx.save();
            ctx.translate(0, (this.mouseLayerIndex-1) * this.gridCellHeight);
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(Wick.GUIElement.LAYERS_CONTAINER_WIDTH, 0)
                ctx.stroke();
            ctx.restore();
        }
    }"""
        if marker in t:
            t = t.replace(marker, prop_draw + "\n" + marker)
        elif '    get bounds ()' in t:
            t = t.replace('    get bounds ()', prop_draw + '\n    get bounds ()', 1)
        old_bounds = """    get bounds () {
        return {
            x: 0,
            y: 0,
            width: Wick.GUIElement.LAYERS_CONTAINER_WIDTH,
            height: this.gridCellHeight,
        }
    }"""
        new_bounds = """    get bounds () {
        var h = this.gridCellHeight;
        if (typeof Wick.GUIElement.getLayerHeight === 'function') {
            h = Wick.GUIElement.getLayerHeight(this.model);
        }
        return {
            x: 0,
            y: 0,
            width: Wick.GUIElement.LAYERS_CONTAINER_WIDTH,
            height: h,
        }
    }"""
        if old_bounds in t:
            t = t.replace(old_bounds, new_bounds)
        ly.write_text(t)
        print('Layer.js property labels + bounds')
    else:
        print('Layer.js ok')

fr = Path('engine/src/gui/Frame.js')
if fr.exists():
    t = fr.read_text()
    if 'PROP_TRACKS' not in t:
        extra = """
        // Property-track keyframe marks (modern + active layer)
        if (typeof Wick.GUIElement.getTimelineStyle === 'function'
            && Wick.GUIElement.getTimelineStyle() === 'modern'
            && this.model.parentLayer && this.model.parentLayer.isActive
            && Wick.GUIElement.PROP_TRACKS
            && this.model.tweens && this.model.tweens.length) {
            var rowH = Wick.GUIElement.PROP_ROW_HEIGHT || 16;
            var baseH = Wick.GUIElement.GRID_DEFAULT_CELL_HEIGHT;
            var tracks = Wick.GUIElement.PROP_TRACKS;
            this.model.tweens.forEach(function (tween) {
                var tx = (tween.playheadPosition - 1) * this.gridCellWidth + this.gridCellWidth / 2;
                tracks.forEach(function (name, ti) {
                    var ty = baseH + ti * rowH + rowH / 2;
                    ctx.save();
                    ctx.translate(tx, ty);
                    ctx.rotate(Math.PI / 4);
                    ctx.fillStyle = Wick.GUIElement.MODERN_TWEEN_FILL || '#e89a2a';
                    var s = 4;
                    ctx.fillRect(-s, -s, s * 2, s * 2);
                    ctx.restore();
                });
            }.bind(this));
        }
"""
        insert_after = """            this.model.tweens.forEach(tween => {
                ctx.save();
                ctx.translate((tween.playheadPosition-1) * this.gridCellWidth + this.gridCellWidth/2, this.gridCellHeight/2);
                    tween.guiElement.draw();
                ctx.restore();
            });"""
        if insert_after in t:
            t = t.replace(insert_after, insert_after + extra)
            fr.write_text(t)
            print('Frame.js property marks')
        elif 'ctx.globalAlpha = 1.0;' in t:
            t = t.replace('        ctx.globalAlpha = 1.0;', extra + '\n        ctx.globalAlpha = 1.0;', 1)
            fr.write_text(t)
            print('Frame.js property marks (alpha)')
        else:
            print('WARNING Frame insert failed')
    else:
        print('Frame.js ok')

print('Done property tracks')
