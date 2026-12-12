import React, { Component } from 'react';
import './_inspectoreffects.scss';

const BLEND_MODES = [
  ['normal', 'Normal'], ['multiply', 'Multiply'], ['screen', 'Screen'], ['overlay', 'Overlay'],
  ['soft-light', 'Soft light'], ['hard-light', 'Hard light'], ['color-dodge', 'Color dodge'],
  ['color-burn', 'Color burn'], ['darken', 'Darken'], ['lighten', 'Lighten'],
  ['difference', 'Difference'], ['exclusion', 'Exclusion'], ['add', 'Add (glow)'],
];

const PRESETS = {
  none:   { label: 'None',        fx: { shadowBlur: 0, shadowX: 0, shadowY: 0 } },
  shadow: { label: 'Drop shadow', fx: { shadowColor: '#000000', shadowBlur: 12, shadowX: 6, shadowY: 8 } },
  glow:   { label: 'Glow',        fx: { shadowColor: '#ffe14d', shadowBlur: 30, shadowX: 0, shadowY: 0 } },
  neon:   { label: 'Neon',        fx: { shadowColor: '#1ee29a', shadowBlur: 45, shadowX: 0, shadowY: 0 } },
};

/**
 * Effects for the selected clip(s): blend mode, drop shadow and glow.
 */
class InspectorEffects extends Component {
  clips = () => {
    var sel = this.props.project.selection;
    var objs = (sel.getSelectedObjects ? sel.getSelectedObjects() : []);
    return objs.filter(o => o && (o.classname === 'Clip' || o.classname === 'Button'));
  }

  current = () => {
    var c = this.clips()[0];
    return Object.assign({ blendMode: 'normal', shadowColor: '#000000', shadowBlur: 0, shadowX: 0, shadowY: 0 }, c ? c.effects : {});
  }

  apply = (patch) => {
    this.clips().forEach(c => { c.effects = Object.assign({}, c.effects, patch); });
    if (this.props.projectDidChange) this.props.projectDidChange({ actionName: 'Change Effects' });
    this.forceUpdate();
  }

  preset = (key) => this.apply(PRESETS[key].fx)

  num = (key, min, max) => (e) => {
    var v = parseFloat(e.target.value);
    this.apply({ [key]: isNaN(v) ? 0 : Math.max(min, Math.min(max, v)) });
  }

  render () {
    if (this.clips().length === 0) return null;
    var fx = this.current();
    return (
      <div className="inspector-effects">
        <div className="inspector-effects-title">Effects</div>
        <div className="inspector-effects-row">
          {Object.keys(PRESETS).map(k => (
            <button key={k} onClick={() => this.preset(k)}>{PRESETS[k].label}</button>
          ))}
        </div>
        <div className="inspector-effects-row">
          <label>Blend</label>
          <select value={fx.blendMode} onChange={(e) => this.apply({ blendMode: e.target.value })}>
            {BLEND_MODES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div className="inspector-effects-row">
          <label>Color</label>
          <input type="color" value={fx.shadowColor || '#000000'} onChange={(e) => this.apply({ shadowColor: e.target.value })} />
          <label>Blur</label>
          <input type="range" min="0" max="80" value={fx.shadowBlur || 0} onChange={this.num('shadowBlur', 0, 80)} />
        </div>
        <div className="inspector-effects-row">
          <label>Offset X</label>
          <input type="number" value={fx.shadowX || 0} onChange={this.num('shadowX', -500, 500)} />
          <label>Y</label>
          <input type="number" value={fx.shadowY || 0} onChange={this.num('shadowY', -500, 500)} />
        </div>
      </div>
    );
  }
}

export default InspectorEffects;
