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

/**
 * Class representing a tween.
 */
Wick.Tween = class extends Wick.Base {
    static get VALID_EASING_TYPES () {
        return [
            'none',
            'in', 'out', 'in-out',
            'in-cubic', 'out-cubic', 'in-out-cubic',
            'in-quartic', 'out-quartic', 'in-out-quartic',
            'in-quintic', 'out-quintic', 'in-out-quintic',
            'in-sine', 'out-sine', 'in-out-sine',
            'in-exp', 'out-exp', 'in-out-exp',
            'in-circle', 'out-circle', 'in-out-circle',
            'in-back', 'out-back', 'in-out-back',
            'in-bounce', 'out-bounce', 'in-out-bounce',
            'custom'
        ];
    }

    static _calculateTimeValue (tweenA, tweenB, playheadPosition) {
        var tweenAPlayhead = tweenA.playheadPosition;
        var tweenBPlayhead = tweenB.playheadPosition;
        var dist = tweenBPlayhead - tweenAPlayhead;
        var t = (playheadPosition - tweenAPlayhead) / dist;
        return t;
    }

    constructor (args) {
        if(!args) args = {};
        super(args);

        this._playheadPosition = args.playheadPosition || 1;
        this._transformation = args.transformation || new Wick.Transformation();
        this.fullRotations = args.fullRotations === undefined ? 0 : args.fullRotations;
        this.easingType = args.easingType || 'none';
        this._easingBezier = args.easingBezier || [0.42, 0.0, 0.58, 1.0];

        this._originalLayerIndex = -1;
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


    static interpolate (tweenA, tweenB, playheadPosition) {
        var interpTween = new Wick.Tween();

        var t = Wick.Tween._calculateTimeValue(tweenA, tweenB, playheadPosition);

        ["x", "y", "scaleX", "scaleY", "rotation", "shear", "opacity"].forEach(propName => {
            var tweenFn = tweenA._getTweenFunction();
            var tt = tweenFn(t);
            var valA = tweenA.transformation[propName];
            var valB = tweenB.transformation[propName];
            if(propName === 'rotation') {
                valB += tweenA.fullRotations * 360;
            }
            var lerp = (a, b, amount) => a + (b - a) * amount;
            interpTween.transformation[propName] = lerp(valA, valB, tt);
        });

        interpTween.playheadPosition = playheadPosition;
        return interpTween;
    }

    get classname () {
        return 'Tween';
    }

    _serialize (args) {
        var data = super._serialize(args);

        data.playheadPosition = this.playheadPosition;
        data.transformation = this._transformation.values;
        data.fullRotations = this.fullRotations;
        data.easingType = this.easingType;
        data.easingBezier = this.easingBezier;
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
    }

    get playheadPosition () {
        return this._playheadPosition;
    }

    set playheadPosition (playheadPosition) {
        this._playheadPosition = playheadPosition;
    }

    get transformation () {
        return this._transformation;
    }

    set transformation (transformation) {
        this._transformation = transformation;
    }

    get easingType () {
        return this._easingType;
    }

    set easingType (easingType) {
        if(Wick.Tween.VALID_EASING_TYPES.indexOf(easingType) === -1) {
            console.warn('Invalid easingType. Valid easingTypes: ')
            console.warn(Wick.Tween.VALID_EASING_TYPES);
            return;
        }
        this._easingType = easingType;
    }

    get easingBezier () {
        return this._easingBezier || [0.42, 0.0, 0.58, 1.0];
    }

    set easingBezier (bezier) {
        if (!Array.isArray(bezier) || bezier.length !== 4) return;
        this._easingBezier = bezier.map(Number);
    }

    remove () {
        this.parent.removeTween(this);
    }

    applyTransformsToClip (clip) {
        clip.transformation = this.transformation.copy();
    }

    getNextTween () {
        if(!this.parentFrame) return null;

        var frontTween = this.parentFrame.seekTweenInFront(this.playheadPosition+1);
        return frontTween;
    }

    restrictToFrameSize () {
        var playheadPosition = this.playheadPosition;

        if(playheadPosition < 1 || playheadPosition > this.parentFrame.length) {
            this.remove();
        }
    }

    get layerIndex () {
        return this.parentLayer ? this.parentLayer.index : -1;
    }

    get originalLayerIndex () {
        return this._originalLayerIndex;
    }

    _getTweenFunction () {
        if (this.easingType === 'custom') {
            var bez = this.easingBezier;
            return function (t) {
                return Wick.Tween._sampleCubicBezier(bez[0], bez[1], bez[2], bez[3], t);
            };
        }
        return {
            'none': TWEEN.Easing.Linear.None,
            'in': TWEEN.Easing.Quadratic.In,
            'out': TWEEN.Easing.Quadratic.Out,
            'in-out': TWEEN.Easing.Quadratic.InOut,
            'in-cubic': TWEEN.Easing.Cubic.In,
            'out-cubic': TWEEN.Easing.Cubic.Out,
            'in-out-cubic': TWEEN.Easing.Cubic.InOut,
            'in-quartic': TWEEN.Easing.Quartic.In,
            'out-quartic': TWEEN.Easing.Quartic.Out,
            'in-out-quartic': TWEEN.Easing.Quartic.InOut,
            'in-quintic': TWEEN.Easing.Quintic.In,
            'out-quintic': TWEEN.Easing.Quintic.Out,
            'in-out-quintic': TWEEN.Easing.Quintic.InOut,
            'in-sine': TWEEN.Easing.Sinusoidal.In,
            'out-sine': TWEEN.Easing.Sinusoidal.Out,
            'in-out-sine': TWEEN.Easing.Sinusoidal.InOut,
            'in-exp': TWEEN.Easing.Exponential.In,
            'out-exp': TWEEN.Easing.Exponential.Out,
            'in-out-exp': TWEEN.Easing.Exponential.InOut,
            'in-circle': TWEEN.Easing.Circular.In,
            'out-circle': TWEEN.Easing.Circular.Out,
            'in-out-circle': TWEEN.Easing.Circular.InOut,
            'in-back': TWEEN.Easing.Back.In,
            'out-back': TWEEN.Easing.Back.Out,
            'in-out-back': TWEEN.Easing.Back.InOut,
            'in-bounce': TWEEN.Easing.Bounce.In,
            'out-bounce': TWEEN.Easing.Bounce.Out,
            'in-out-bounce': TWEEN.Easing.Bounce.InOut,
            'custom': TWEEN.Easing.Linear.None,
        }[this.easingType];
    }

    static _sampleCubicBezier (x1, y1, x2, y2, t) {
        function bx(s) {
            var u = 1 - s;
            return 3 * u * u * s * x1 + 3 * u * s * s * x2 + s * s * s;
        }
        function by(s) {
            var u = 1 - s;
            return 3 * u * u * s * y1 + 3 * u * s * s * y2 + s * s * s;
        }
        function bdx(s) {
            var u = 1 - s;
            return 3 * u * u * x1 + 6 * u * s * (x2 - x1) + 3 * s * s * (1 - x2);
        }
        var s = t;
        for (var i = 0; i < 8; i++) {
            var x = bx(s);
            var dx = bdx(s);
            if (Math.abs(dx) < 1e-6) break;
            s -= (x - t) / dx;
            if (s < 0) s = 0;
            if (s > 1) s = 1;
        }
        return by(s);
    }
}
