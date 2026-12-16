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

Wick.GUIElement.Frame = class extends Wick.GUIElement {
    constructor (model) {
        super(model);

        this.canAutoScrollX = true;
        this.canAutoScrollY = true;

        this._ghost = null;
    }

    draw () {
        super.draw();

        var ctx = this.ctx;

        // Fade out frames is layer is hidden
        if(this.model.parentLayer.hidden) ctx.globalAlpha = 0.3;

        // Frame body
        var widthPx = this.model.length * this.gridCellWidth - 1;
        var heightPx = this.gridCellHeight - 1;

        var edge = this._mouseOverFrameEdge();

        var modern = (typeof Wick.GUIElement.getTimelineStyle === 'function' && Wick.GUIElement.getTimelineStyle() === 'modern');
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
        }

        // Frame body edge
        if(edge) {
            this.cursor = 'ew-resize';

            var edgeGradient = ctx.createLinearGradient(widthPx - Wick.GUIElement.FRAME_HANDLE_WIDTH, 0, widthPx, 0);
            edgeGradient.addColorStop(0, 'rgba(255,222,35, 0.0)');
            edgeGradient.addColorStop(1, 'rgba(255,222,35, 1.0)');
            ctx.fillStyle = edgeGradient;
            ctx.strokeStyle = edgeGradient;
            ctx.lineWidth = 5;

            ctx.save();
            if(edge === 'left') {
                ctx.translate(widthPx, 0);
                ctx.scale(-1, 1);
            }

            ctx.beginPath();
            ctx.roundRect(0, 0, widthPx, heightPx, Wick.GUIElement.FRAME_BORDER_RADIUS);
            ctx.fill();
            ctx.stroke();

            ctx.restore();
        } else {
            this.cursor = 'grab';
        }

        // Frame scripts dot
        if(this.model.hasContentfulScripts) {
            ctx.fillStyle = Wick.GUIElement.FRAME_SCRIPT_DOT_COLOR;
            ctx.beginPath();
            ctx.arc(this.gridCellWidth/2, 0, Wick.GUIElement.FRAME_CONTENT_DOT_RADIUS*1.3, 0, Math.PI);
            ctx.fill();
        }

        // Frame identifier
        if(this.model.identifier) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(0, 0, this.model.length * this.gridCellWidth, this.gridCellHeight);
            ctx.clip();
            ctx.font = '12px Courier New';
            ctx.fillStyle = 'black';
            ctx.fillText(this.model.identifier, 0, 12);
            ctx.restore();
        }

        if(this.model.tweens.length === 0 && !this.model.sound) {
            // Frame contentful dot

            ctx.fillStyle = Wick.GUIElement.FRAME_CONTENT_DOT_COLOR;
            if(this.model.contentful) {
                ctx.strokeStyle = Wick.GUIElement.FRAME_CONTENT_DOT_COLOR;
            } else {
                ctx.strokeStyle = '#aaa';
            }
            ctx.lineWidth = Wick.GUIElement.FRAME_CONTENT_DOT_STROKE_WIDTH;

            var r = Wick.GUIElement.FRAME_CONTENT_DOT_RADIUS;
            if(this.project.frameSizeMode === 'small') {
                r *= 0.75;
            } else if(this.project.frameSizeMode === 'large') {
                r *= 1.25;
            }

            ctx.beginPath();
            ctx.arc(this.gridCellWidth/2, this.gridCellHeight/2, r, 0, 2 * Math.PI);
            if(this.model.contentful) {
                ctx.fill();
            }
            ctx.stroke();
        } else if (this.model.sound) {
            // Sound waveform

            var framerate = this.model.project.framerate;
            var sound = this.model.sound;
            var waveform = sound.waveform;

            var soundLengthMS = sound.duration * 1000;
            var frameLengthMS = (1 / framerate) * this.model.length * 1000;

            var frameLengthPx = this.model.length * this.gridCellWidth;
            var cropPx = (frameLengthMS / soundLengthMS) * 1200; // base waveform image size: 1200px
            
            // Determining Pxls/milliseconds to shift waveform.
            var msPerFrame = 1000/framerate;
            var pxPerMS = msPerFrame/this.gridCellWidth;
            var shiftSoundStart = -(this.model.soundStart * (1/pxPerMS));

            var volumeCropAmt = (waveform.height/2)*(1-(1/this.model.soundVolume));
            ctx.drawImage(waveform, 0, volumeCropAmt, cropPx, waveform.height-volumeCropAmt*2, shiftSoundStart, 0, frameLengthPx, this.gridCellHeight);
        } else if (this.model.tweens.length > 0) {
            // Tweens

            this.model.tweens.forEach(tween => {
                ctx.save();
                ctx.translate((tween.playheadPosition-1) * this.gridCellWidth + this.gridCellWidth/2, this.gridCellHeight/2);
                    tween.guiElement.draw();
                ctx.restore();
            });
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
            }.bind(this));
        }

        }

        ctx.globalAlpha = 1.0;

        // Draw drag ghost
        if(this._ghost) {
            this._ghost.draw();
        }
    }

    onMouseDown (e) {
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

        this._clickedEdge = this._mouseOverFrameEdge();

        var playheadPosition = this.model.start + Math.floor(this.localMouse.x / this.gridCellWidth);
        this.model.project.activeTimeline.playheadPosition = playheadPosition;
        this.model.project.playAudioScrubSounds();

        if(this.model.isSelected) {
            if(e.shiftKey) {
                this.model.project.selection.deselect(this.model);
            }
        } else {
            if(!e.shiftKey) {
                this.model.project.selection.clear();
            }
            this.model.project.selection.select(this.model);
            this.model.parentLayer.activate();
        }

        this.projectWasModified();
    }

    onMouseDrag (e) {
        if(!this._ghost) {
            var edge = this._clickedEdge;
            if(edge) {
                this._ghost = new Wick.GUIElement.FrameEdgeGhost(this.model, edge);
            } else {
                this._ghost = new Wick.GUIElement.FrameGhost(this.model);
            }
        }
    }

    onMouseUp (e) {
        if(this._ghost) {
            this._ghost.finish();
            this._ghost = null;
            this.projectWasModified();
        }
    }

    get bounds () {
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
    }

    /* helper function for frame edge dragging */
    _mouseOverFrameEdge () {
        var widthPx = this.model.length * this.gridCellWidth;
        var handlePx = Wick.GUIElement.FRAME_HANDLE_WIDTH;

        if(this.project.frameSizeMode === 'small') handlePx *= 0.5;

        if(this.project._isDragging || !this.mouseInBounds()) {
            return null;
        } else if(this.localMouse.x < handlePx) {
            return 'left'
        } else if (this.localMouse.x > widthPx - handlePx) {
            return 'right';
        } else {
            // Mouse is over the frame, but on either edge
            return null;
        }
    }
}
