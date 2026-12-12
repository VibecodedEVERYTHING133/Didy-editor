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

Wick.SVGAsset = class extends Wick.FileAsset {
    static getValidMIMETypes() {
        return ['image/svg+xml'];
    }

    static getValidExtensions() {
        return ['.svg']
    }

    constructor(args) {
        super(args);
    }

    _serialize(args) {
        var data = super._serialize(args);
        return data;
    }

    _deserialize(data) {
        super._deserialize(data);
    }

    get classname() {
        return 'SVGAsset';
    }

    getInstances() {
        return [];
    }

    hasInstances() {
        return false;
    }

    removeAllInstances() {
    }

    load(callback) {
        callback();
    }

    static walkItems(item) {
            if (!item) return null;
            var wickItem = null;

            if (item instanceof paper.Layer || (item.name !== null && item.name.startsWith("layer") && item instanceof paper.Group)) {
                wickItem = new Wick.Layer();
                var frame = new Wick.Frame();
                wickItem.addFrame(frame);
                var groupChildren = Array.from(item.children || []);
                groupChildren.forEach(childItem => {
                    var wickChildItemRaw = Wick.SVGAsset.walkItems(childItem);
                    if (!wickChildItemRaw) return;
                    var wickChildItem = wickChildItemRaw.copy ? wickChildItemRaw.copy() : wickChildItemRaw;

                    if (wickChildItem instanceof Wick.Clip) {
                        frame.addClip(wickChildItem);
                    } else if (wickChildItem instanceof Wick.Path) {
                        frame.addPath(wickChildItem);
                    } else if (wickChildItem instanceof Wick.Layer) {
                        frame.addLayer(wickChildItem);
                    } else {
                        console.error("SVG Import: Unknown item type.".concat(wickChildItem.classname));
                    }
                });
            } else if (item instanceof paper.Group) {
                wickItem = new Wick.Clip();
                // Keep the group's name (SVG id) as the clip's identifier so parts are easy to script.
                if (item.name && /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(item.name) && !/^layer/i.test(item.name)) {
                    try { wickItem.identifier = item.name; } catch (eId) {}
                }
                var wickObjects = [];
                var layers = [];
                var groupChildren = Array.from(item.children || []);
                groupChildren.forEach(childItem => {
                    var walkItemRaw = Wick.SVGAsset.walkItems(childItem);
                    if (!walkItemRaw) return;
                    var walkItem = walkItemRaw.copy ? walkItemRaw.copy() : walkItemRaw;

                    if (walkItem instanceof Wick.Layer) {
                        layers.push(walkItem);
                        wickItem.activeLayer.activate();
                    } else {
                        wickObjects.push(walkItem);
                    }
                });
                wickItem.addObjects(wickObjects);
                var layersCopy = Array.from(layers);
                layersCopy.forEach(layer => {
                    wickItem.timeline.addLayer(layer);
                });
            } else if (item instanceof paper.Shape) {
                wickItem = new Wick.Path({});
            } else {
                // Paths: strip residual clip flags from exported JSON when possible
                try {
                    if (item.clipped) item.clipped = false;
                    if (item.clipMask) item.clipMask = false;
                } catch (ePath) {}
                wickItem = new Wick.Path({
                    json: item.exportJSON()
                });
            }

            return wickItem;
        }

    static _breakAppartShapesRecursively(item) {
        if (!item) return;
        item.applyMatrix = true;
        if (item instanceof paper.Group || item instanceof paper.Layer) {
            var children = Array.from(item.children || []);
            children.forEach(childItem => {
                Wick.SVGAsset._breakAppartShapesRecursively(childItem);
            })
        } else if (item instanceof paper.Shape) {
            var path = item.toPath();
            item.replaceWith(path);
        }
    }

    /**
     * Remove Paper.js / SVG clip masks so parts are not cropped when moved
     * outside the original SVG box.
     */
    static _clearPaperClipping(item) {
        if (!item) return;
        try {
            if (item.clipped) item.clipped = false;
            if (item.clipMask) item.clipMask = false;
        } catch (e) {}
        var children = item.children ? Array.from(item.children) : [];
        children.forEach(function (child) {
            try {
                if (child.clipMask) {
                    child.remove();
                    return;
                }
            } catch (e2) {}
            Wick.SVGAsset._clearPaperClipping(child);
        });
    }

    createInstance(callback) {
        var self = this;

        var finishFail = function (reason) {
            console.error('SVG Import failed:', reason);
            try {
                if (self.src && paper && paper.Raster) {
                    var raster = new paper.Raster({
                        source: self.src,
                        insert: false,
                    });
                    raster.onLoad = function () {
                        try {
                            raster.position = new paper.Point(raster.width / 2, raster.height / 2);
                            var path = new Wick.Path({ json: raster.exportJSON() });
                            callback(path);
                        } catch (e2) {
                            console.error('SVG raster fallback failed', e2);
                            callback(null);
                        }
                    };
                    if (raster.width && raster.height) {
                        raster.onLoad();
                    }
                    return;
                }
            } catch (e) {
                console.error(e);
            }
            callback(null);
        };

        var importSVG = function (data) {
            try {
                if (!data || (typeof data === 'string' && data.trim().length === 0)) {
                    return finishFail('empty SVG data');
                }

                if (typeof data === 'string') {
                    data = data.replace(/^\uFEFF/, '');
                    if (data.indexOf('<svg') !== -1 && data.indexOf('xmlns=') === -1) {
                        data = data.replace(/<svg(\s|>)/i, '<svg xmlns="http://www.w3.org/2000/svg"$1');
                    }
                    // Drop SVG clipping that becomes a hard crop box in the editor
                    data = data
                        .replace(/\sclip-path\s*=\s*"[^"]*"/gi, '')
                        .replace(/\sclip-path\s*=\s*'[^']*'/gi, '')
                        .replace(/\smask\s*=\s*"[^"]*"/gi, '')
                        .replace(/\smask\s*=\s*'[^']*'/gi, '')
                        .replace(/\soverflow\s*=\s*"[^"]*"/gi, '')
                        .replace(/\soverflow\s*=\s*'[^']*'/gi, '');
                }

                var item = paper.project.importSVG(data, {
                    expandShapes: true,
                    insert: false,
                });

                if (!item) {
                    return finishFail('paper.importSVG returned null');
                }

                if (typeof Wick.SVGAsset._clearPaperClipping === 'function') {
                    Wick.SVGAsset._clearPaperClipping(item);
                }

                if (typeof Wick.SVGAsset._breakAppartShapesRecursively === 'function') {
                    Wick.SVGAsset._breakAppartShapesRecursively(item);
                }

                if (typeof Wick.SVGAsset._clearPaperClipping === 'function') {
                    Wick.SVGAsset._clearPaperClipping(item);
                }

                var wickItem = Wick.SVGAsset.walkItems(item);
                if (!wickItem) {
                    return finishFail('walkItems returned null');
                }

                callback(wickItem.copy ? wickItem.copy() : wickItem);
            } catch (e) {
                finishFail(e && e.message ? e.message : e);
            }
        };

        if (!this.src) {
            return finishFail('asset has no src');
        }

        try {
            if (typeof this.src === 'string' && this.src.indexOf('data:') === 0) {
                var parts = this.src.split(',');
                var header = parts[0];
                var payload = parts.slice(1).join(',');
                var isBase64 = /;base64/i.test(header);
                var svgText;
                if (isBase64) {
                    var raw = atob(payload);
                    try {
                        svgText = new TextDecoder('utf-8').decode(
                            Uint8Array.from(raw, function (c) { return c.charCodeAt(0); })
                        );
                    } catch (eDec) {
                        svgText = raw;
                    }
                } else {
                    svgText = decodeURIComponent(payload);
                }
                if (svgText && svgText.indexOf('<') !== -1) {
                    return importSVG(svgText);
                }
            }
        } catch (e) {
        }

        Wick.SVGFile.fromSVGFile(this.src, importSVG);
    }

};
