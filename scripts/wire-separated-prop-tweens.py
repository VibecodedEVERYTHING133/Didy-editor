#!/usr/bin/env python3
"""Separate Position/Rotation/Scale/Opacity into independent tween channels + fix hit targets."""
from pathlib import Path

tw = Path('engine/src/base/Tween.js')
if tw.exists():
    t = tw.read_text()
    if '_keyedProps' not in t:
        t = t.replace(
            "        this._originalLayerIndex = -1;\n    }",
            """        this._originalLayerIndex = -1;
        this._keyedProps = args.keyedProps || {
            x: true, y: true, scaleX: true, scaleY: true,
            rotation: true, shear: true, opacity: true
        };
    }

    get keyedProps () {
        return this._keyedProps || {
            x: true, y: true, scaleX: true, scaleY: true,
            rotation: true, shear: true, opacity: true
        };
    }

    set keyedProps (v) {
        this._keyedProps = v || this.keyedProps;
    }

    keysProperty (propName) {
        var k = this.keyedProps;
        if (!k) return true;
        return k[propName] !== false;
    }

    static PROP_GROUPS () {
        return {
            Position: ['x', 'y'],
            Rotation: ['rotation'],
            Scale: ['scaleX', 'scaleY'],
            Opacity: ['opacity']
        };
    }

    static groupKeysProperty (tween, groupName) {
        if (!tween) return false;
        var props = (Wick.Tween.PROP_GROUPS()[groupName]) || [];
        return props.some(function (p) { return tween.keysProperty(p); });
    }
""",
            1,
        )
        t = t.replace(
            """        data.easingBezier = this.easingBezier;

        data.originalLayerIndex = this.layerIndex !== -1 ? this.layerIndex : this._originalLayerIndex;

        return data;
    }

    _deserialize (data) {
        super._deserialize(data);

        this.playheadPosition = data.playheadPosition;
        this._transformation = new Wick.Transformation(data.transformation);
        this.fullRotations = data.fullRotations;
        this.easingType = data.easingType;
        this._easingBezier = data.easingBezier || [0.42, 0.0, 0.58, 1.0];

        this._originalLayerIndex = data.originalLayerIndex;
    }""",
            """        data.easingBezier = this.easingBezier;
        data.keyedProps = this.keyedProps;

        data.originalLayerIndex = this.layerIndex !== -1 ? this.layerIndex : this._originalLayerIndex;

        return data;
    }

    _deserialize (data) {
        super._deserialize(data);

        this.playheadPosition = data.playheadPosition;
        this._transformation = new Wick.Transformation(data.transformation);
        this.fullRotations = data.fullRotations;
        this.easingType = data.easingType;
        this._easingBezier = data.easingBezier || [0.42, 0.0, 0.58, 1.0];
        this._keyedProps = data.keyedProps || {
            x: true, y: true, scaleX: true, scaleY: true,
            rotation: true, shear: true, opacity: true
        };

        this._originalLayerIndex = data.originalLayerIndex;
    }""",
        )
        tw.write_text(t)
        print('Tween.js keyedProps')
    else:
        print('Tween.js ok')

fr = Path('engine/src/base/Frame.js')
if fr.exists():
    t = fr.read_text()
    if 'setPropertyKeyframe' not in t:
        old = """    getActiveTween() {
        if (!this.parentTimeline) return null;

        var playheadPosition = this.getRelativePlayheadPosition();

        var tween = this.getTweenAtPosition(playheadPosition);
        if (tween) {
            return tween;
        }

        var seekBackwardsTween = this.seekTweenBehind(playheadPosition);
        var seekForwardsTween = this.seekTweenInFront(playheadPosition);

        if (seekBackwardsTween && seekForwardsTween) {
           return Wick.Tween.interpolate(seekBackwardsTween, seekForwardsTween, playheadPosition);
        } else if (seekForwardsTween) {
            return seekForwardsTween;
        } else if (seekBackwardsTween) {
            return seekBackwardsTween;
        } else {
            return null;
        }
    }"""
        new = """    getActiveTween() {
        if (!this.parentTimeline) return null;

        var playheadPosition = this.getRelativePlayheadPosition();
        var all = (this.tweens || []).slice().sort(function (a, b) {
            return a.playheadPosition - b.playheadPosition;
        });
        if (!all.length) return null;

        var propNames = ['x', 'y', 'scaleX', 'scaleY', 'rotation', 'shear', 'opacity'];
        var result = new Wick.Tween({ playheadPosition: playheadPosition });
        var any = false;
        if (all[0] && all[0].transformation) {
            result.transformation = all[0].transformation.copy();
        }
        var keyedOut = {
            x: false, y: false, scaleX: false, scaleY: false,
            rotation: false, shear: false, opacity: false
        };

        propNames.forEach(function (propName) {
            var channel = all.filter(function (tw) {
                return !tw.keysProperty || tw.keysProperty(propName);
            });
            if (!channel.length) return;
            any = true;
            keyedOut[propName] = true;

            var behind = null;
            var front = null;
            var exact = null;
            for (var i = 0; i < channel.length; i++) {
                var tw = channel[i];
                if (tw.playheadPosition === playheadPosition) exact = tw;
                if (tw.playheadPosition < playheadPosition) behind = tw;
                if (tw.playheadPosition > playheadPosition && !front) front = tw;
            }
            if (exact) {
                result.transformation[propName] = exact.transformation[propName];
                return;
            }
            if (behind && front) {
                var tnorm = (playheadPosition - behind.playheadPosition) / (front.playheadPosition - behind.playheadPosition);
                var ease = behind._getTweenFunction ? behind._getTweenFunction() : function (x) { return x; };
                var tt = ease(tnorm);
                var valA = behind.transformation[propName];
                var valB = front.transformation[propName];
                if (propName === 'rotation') valB += (behind.fullRotations || 0) * 360;
                result.transformation[propName] = valA + (valB - valA) * tt;
            } else if (behind) {
                result.transformation[propName] = behind.transformation[propName];
            } else if (front) {
                result.transformation[propName] = front.transformation[propName];
            }
        });

        if (!any) {
            var tween = this.getTweenAtPosition(playheadPosition);
            if (tween) return tween;
            var seekBackwardsTween = this.seekTweenBehind(playheadPosition);
            var seekForwardsTween = this.seekTweenInFront(playheadPosition);
            if (seekBackwardsTween && seekForwardsTween) {
                return Wick.Tween.interpolate(seekBackwardsTween, seekForwardsTween, playheadPosition);
            }
            return seekForwardsTween || seekBackwardsTween || null;
        }

        result.keyedProps = keyedOut;
        return result;
    }

    setPropertyKeyframe (groupName, playheadPosition) {
        var groups = Wick.Tween.PROP_GROUPS ? Wick.Tween.PROP_GROUPS() : {
            Position: ['x', 'y'], Rotation: ['rotation'],
            Scale: ['scaleX', 'scaleY'], Opacity: ['opacity']
        };
        var props = groups[groupName];
        if (!props) return null;

        playheadPosition = Math.max(1, Math.min(this.length || 1, playheadPosition | 0));

        var existing = this.getTweenAtPosition(playheadPosition);
        var baseT = new Wick.Transformation();
        if (this.clips && this.clips[0] && this.clips[0].transformation) {
            baseT = this.clips[0].transformation.copy();
        } else {
            var active = this.getActiveTween();
            if (active && active.transformation) baseT = active.transformation.copy();
        }

        if (existing) {
            var k = Object.assign({
                x: false, y: false, scaleX: false, scaleY: false,
                rotation: false, shear: false, opacity: false
            }, existing.keyedProps || {});
            props.forEach(function (p) { k[p] = true; });
            existing.keyedProps = k;
            props.forEach(function (p) { existing.transformation[p] = baseT[p]; });
            return existing;
        }

        var keyed = {
            x: false, y: false, scaleX: false, scaleY: false,
            rotation: false, shear: false, opacity: false
        };
        props.forEach(function (p) { keyed[p] = true; });
        var tween = new Wick.Tween({
            playheadPosition: playheadPosition,
            transformation: baseT,
            keyedProps: keyed,
        });
        this.addTween(tween);
        return tween;
    }"""
        if old in t:
            fr.write_text(t.replace(old, new))
            print('Frame.js getActiveTween + setPropertyKeyframe')
        else:
            print('WARNING Frame.js pattern miss')
    else:
        print('Frame.js already patched')

fg = Path('engine/src/gui/Frame.js')
if fg.exists():
    t = fg.read_text()

    old_bounds = """    get bounds () {
        // Notice the slight addition of 1px on the left and right sides
        // This prevents issues where you can create frames in between other frames.
        return {
            x: -1,
            y: 0,
            width: this.model.length * this.gridCellWidth + 1,
            height: this.gridCellHeight + 1,
        };
    }"""
    new_bounds = """    get bounds () {
        var h = this.gridCellHeight + 1;
        try {
            if (typeof Wick.GUIElement.getTimelineStyle === 'function'
                && Wick.GUIElement.getTimelineStyle() === 'modern'
                && this.model.parentLayer && this.model.parentLayer.isActive
                && Wick.GUIElement.PROP_TRACKS) {
                h = Wick.GUIElement.GRID_DEFAULT_CELL_HEIGHT
                    + Wick.GUIElement.PROP_TRACKS.length * (Wick.GUIElement.PROP_ROW_HEIGHT || 16)
                    + 1;
            }
        } catch (e) {}
        return {
            x: -1,
            y: 0,
            width: this.model.length * this.gridCellWidth + 1,
            height: h,
        };
    }"""
    if old_bounds in t:
        t = t.replace(old_bounds, new_bounds)
        print('Frame GUI: expanded bounds')
    elif 'PROP_TRACKS.length * (Wick.GUIElement.PROP_ROW_HEIGHT' in t:
        print('Frame GUI bounds already expanded')
    else:
        print('WARNING bounds not patched')

    if 'setPropertyKeyframe' not in t and 'onMouseDown (e) {' in t:
        t = t.replace(
            '    onMouseDown (e) {',
            """    onMouseDown (e) {
        try {
            if (typeof Wick.GUIElement.getTimelineStyle === 'function'
                && Wick.GUIElement.getTimelineStyle() === 'modern'
                && this.model.parentLayer && this.model.parentLayer.isActive
                && Wick.GUIElement.PROP_TRACKS
                && this.model.setPropertyKeyframe) {
                var rowH = Wick.GUIElement.PROP_ROW_HEIGHT || 16;
                var baseH = Wick.GUIElement.GRID_DEFAULT_CELL_HEIGHT;
                var localY = this.localMouse.y;
                if (localY >= baseH) {
                    var ti = Math.floor((localY - baseH) / rowH);
                    var tracks = Wick.GUIElement.PROP_TRACKS;
                    if (ti >= 0 && ti < tracks.length) {
                        var col = Math.floor(this.localMouse.x / this.gridCellWidth);
                        var rel = col + 1;
                        if (rel < 1) rel = 1;
                        if (rel > this.model.length) rel = this.model.length;
                        this.model.setPropertyKeyframe(tracks[ti], rel);
                        if (this.model.applyTweenTransforms) this.model.applyTweenTransforms();
                        this.projectWasModified();
                        return;
                    }
                }
            }
        } catch (err) { console.warn(err); }
""",
            1,
        )
        print('Frame GUI: property click')
    elif 'setPropertyKeyframe' in t:
        print('Frame GUI click already present')

    if 'groupKeysProperty' not in t and 'PROP_TRACKS' in t:
        old_loop = """            this.model.tweens.forEach(function (tween) {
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
            }.bind(this));"""
        new_loop = """            this.model.tweens.forEach(function (tween) {
                var tx = (tween.playheadPosition - 1) * this.gridCellWidth + this.gridCellWidth / 2;
                tracks.forEach(function (name, ti) {
                    if (Wick.Tween.groupKeysProperty && !Wick.Tween.groupKeysProperty(tween, name)) return;
                    var ty = baseH + ti * rowH + rowH / 2;
                    ctx.save();
                    ctx.translate(tx, ty);
                    ctx.rotate(Math.PI / 4);
                    ctx.fillStyle = Wick.GUIElement.MODERN_TWEEN_FILL || '#e89a2a';
                    var s = 4;
                    ctx.fillRect(-s, -s, s * 2, s * 2);
                    ctx.restore();
                });
            }.bind(this));"""
        if old_loop in t:
            t = t.replace(old_loop, new_loop)
            print('Frame GUI: keyed marks')

    fg.write_text(t)
    print('Frame GUI written')

print('Done separated prop tweens')
