/*
 * Copyright 2020 WICKLETS LLC
 *
 * This file is part of Wick Engine.
 *
 * Wick Engine is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * Wick Engine is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with Wick Engine.  If not, see <https://www.gnu.org/licenses/>.
 */

Wick.View.Frame = class extends Wick.View {
    static get RASTERIZE_RESOLUTION_MODIFIER() {
        return 1;
    }

    static get RASTERIZE_RESOLUTION_MODIFIER_FOR_DEVICE() {
        return Wick.View.Frame.RASTERIZE_RESOLUTION_MODIFIER / window.devicePixelRatio;
    }

    constructor() {
        super();

        this.objectsLayer = new this.paper.Layer();
        this.objectsLayer.remove();

    }

    applyChanges() {
        this._applyDrawableChanges();
    }

    render() {
        this._renderObjects();
    }

    _renderObjects() {
        this.objectsLayer.data.wickUUID = this.model.uuid;
        this.objectsLayer.data.wickType = 'clipsandpaths';
        this.objectsLayer.removeChildren();

        if(this.model.parentClip.isFocus || (this.model.project&&this.model.project.playing)) {
            this.model.paths.forEach(path => {
                if(path.isPlaceholder) {
                    path.remove();
                }
            });
        }

        let children = this.model.drawable.map(object => {
            object.view.render();
            if (object.view.model instanceof Wick.Path) {
                return object.view.item;
            } else {
                return object.view.group;
            }
        });

        this.objectsLayer.addChildren(children);

        // Motion-path preview for tweens (shows how objects will move)
        this._renderTweenMotionPath();
    }

    _renderTweenMotionPath() {
        try {
            if (!this.model || !this.model.project) return;
            if (this.model.project.playing) return;
            // Never draw the editor-only motion line into exported frames.
            if (this.model.project.publishedMode) return;
            if (!this.model.parentClip || !this.model.parentClip.isFocus) return;

            var tweens = (this.model.tweens || []).slice().sort(function (a, b) {
                return a.playheadPosition - b.playheadPosition;
            });
            if (tweens.length < 2) return;

            var paper = this.paper;
            var group = new paper.Group({ insert: false });
            group.data = group.data || {};
            group.data.wickType = 'gui';
            group.locked = true;

            for (var i = 0; i < tweens.length - 1; i++) {
                var a = tweens[i];
                var b = tweens[i + 1];
                var samples = [];
                var steps = Math.max(8, Math.min(48, (b.playheadPosition - a.playheadPosition) * 4));
                for (var s = 0; s <= steps; s++) {
                    var ph = a.playheadPosition + (b.playheadPosition - a.playheadPosition) * (s / steps);
                    var mid = Wick.Tween.interpolate(a, b, ph);
                    samples.push(new paper.Point(mid.transformation.x, mid.transformation.y));
                }
                var path = new paper.Path({
                    segments: samples,
                    insert: false,
                });
                path.strokeColor = new paper.Color(0.1, 0.85, 0.65, 0.85);
                path.strokeWidth = 2;
                path.dashArray = [6, 4];
                path.strokeCap = 'round';
                path.data = { wickType: 'gui' };
                group.addChild(path);

                ;[a, b].forEach(function (tw) {
                    var dot = new paper.Path.Circle({
                        center: [tw.transformation.x, tw.transformation.y],
                        radius: 4,
                        insert: false,
                    });
                    dot.fillColor = new paper.Color(0.1, 0.85, 0.65, 0.95);
                    dot.strokeColor = new paper.Color(1, 1, 1, 0.9);
                    dot.strokeWidth = 1;
                    dot.data = { wickType: 'gui' };
                    group.addChild(dot);
                });

                var last = samples[samples.length - 1];
                var prev = samples[Math.max(0, samples.length - 3)];
                var angle = Math.atan2(last.y - prev.y, last.x - prev.x);
                var arrow = new paper.Path({
                    segments: [
                        [last.x, last.y],
                        [last.x - 10 * Math.cos(angle - 0.4), last.y - 10 * Math.sin(angle - 0.4)],
                        [last.x - 10 * Math.cos(angle + 0.4), last.y - 10 * Math.sin(angle + 0.4)],
                    ],
                    closed: true,
                    insert: false,
                });
                arrow.fillColor = new paper.Color(0.1, 0.85, 0.65, 0.9);
                arrow.data = { wickType: 'gui' };
                group.addChild(arrow);
            }

            this.objectsLayer.addChild(group);
        } catch (e) {
            console.warn('Tween motion path render skipped', e);
        }
    }

    _applyDrawableChanges() {

        this.model.drawable.filter(path => {
            return path instanceof Wick.Path && path.isDynamicText;
        }).forEach(path => {
            path.view.item.bringToFront();
        });

        var drawables = this.model.drawable.concat([]);
        drawables.forEach(drawable => {
            this.model.removeClip(drawable);
        });

        this.objectsLayer.children.filter(child => {
            return child.data.wickType !== 'gui';
        }).forEach(child => {
            if (child instanceof paper.Group || child instanceof Wick.Clip) {
                this.model.addClip(drawables.find(g => {
                    return g.uuid === child.data.wickUUID;
                }));
            } else {
                var originalWickPath = child.data.wickUUID ? Wick.ObjectCache.getObjectByUUID(child.data.wickUUID) : null;
                var pathJSON = Wick.View.Path.exportJSON(child);
                var wickPath = new Wick.Path({
                    project: this.model.project,
                    json: pathJSON
                });
                this.model.addPath(wickPath);
                wickPath.fontWeight = originalWickPath ? originalWickPath.fontWeight : 400;
                wickPath.fontStyle = originalWickPath ? originalWickPath.fontStyle : 'normal';
                wickPath.identifier = originalWickPath ? originalWickPath.identifier : null;
                child.name = wickPath.uuid;
            }
        });

        this.objectsLayer.children.filter(child => {
            return child.data.wickType !== 'gui';
        }).forEach(child => {
            if (child instanceof paper.Group || child instanceof Wick.Clip) {
                var wickClip = Wick.ObjectCache.getObjectByUUID(child.data.wickUUID);
                var values = child.matrix.decompose();
                wickClip.transformation = new Wick.Transformation({
                    x: child.position.x,
                    y: child.position.y,
                    scaleX: values.scaling.x,
                    scaleY: values.scaling.y,
                    rotation: values.rotation,
                    shear: Math.tan(values.skewing.x * Math.PI/180) * values.scaling.x/values.scaling.y,
                    opacity: child.opacity
                });
                wickClip.pivot = [child.pivot.x, child.pivot.y];
            }
        });
    }
};
