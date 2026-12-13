import React, { Component } from 'react';
import { exportAtlas, exportAnimateRig, FORMATS, buildPsychCharacterJSON, cleanAnimName } from 'Editor/export/SparrowExport';
import './_sparrowexportmodal.scss';

const DEFAULT_NAMES = ['Idle', 'Left', 'Down', 'Up', 'Right'];
const PRESETS = ['Idle', 'Left', 'Down', 'Up', 'Right', 'Hey', 'Scared'];
const COLORS = ['#e04a4a', '#e02ac8', '#3fa9e0', '#47c26a', '#e0a82a', '#8a5be0', '#e07a2a'];

/**
 * Pick animation names for a rendered project, then export a Sparrow
 * spritesheet (.png) + .xml (the Friday Night Funkin' format) as a .zip.
 */
export default class SparrowExportModal extends Component {
  constructor(props) {
    super(props);
    this.state = {
      frame: 0,
      // Each segment starts at `start` and runs until the next segment starts.
      segments: [{name: 'Idle', start: 0, fps: this.props.fps || 24, loop: false}],
      playing: false,
      psych: true,
      format: 'sparrow',
      rig: true,
      selected: 0,
      busy: false,
    };
  }

  get count() { return this.props.frames.length; }

  segmentRanges = () => {
    var segs = this.state.segments.slice().sort((a, b) => a.start - b.start);
    return segs.map((s, i) => ({
      name: s.name, start: s.start, fps: s.fps, loop: s.loop,
      end: (i + 1 < segs.length ? segs[i + 1].start : this.count) - 1,
    }));
  }

  componentWillUnmount() { this.stop(); }

  stop = () => {
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    if (this.state.playing) this.setState({playing: false});
  }

  // Loop the frames of one animation at its own fps.
  play = (i) => {
    var ranges = this.segmentRanges();
    var sorted = this.state.segments.slice().sort((a, b) => a.start - b.start);
    var idx = this.state.segments[i] ? sorted.findIndex(x => x.start === this.state.segments[i].start) : 0;
    var r = ranges[idx];
    if (this.timer) clearInterval(this.timer);
    this.setState({playing: true, selected: i, frame: r.start});
    this.timer = setInterval(() => {
      var next = this.state.frame + 1;
      if (next > r.end) next = r.start;
      this.setState({frame: next});
    }, 1000 / Math.max(1, r.fps || 24));
  }

  setField = (i, key, value) => {
    var segs = this.state.segments.slice();
    segs[i] = Object.assign({}, segs[i], {[key]: value});
    this.setState({segments: segs}, () => { if (this.state.playing && key === 'fps') this.play(this.state.selected); });
  }

  splitHere = () => {
    this.stop();
    var f = this.state.frame;
    if (this.state.segments.some(s => s.start === f)) return;
    var segs = this.state.segments.concat([{
      name: DEFAULT_NAMES[this.state.segments.length] || ('Anim' + (this.state.segments.length + 1)),
      start: f,
      fps: this.props.fps || 24,
      loop: false,
    }]).sort((a, b) => a.start - b.start);
    this.setState({segments: segs, selected: segs.findIndex(s => s.start === f)});
  }

  removeSegment = (i) => {
    this.stop();
    if (this.state.segments.length <= 1) return;
    var segs = this.state.segments.slice();
    segs.splice(i, 1);
    segs[0] = Object.assign({}, segs[0], {start: 0});
    this.setState({segments: segs, selected: Math.max(0, i - 1)});
  }

  rename = (i, name) => {
    var segs = this.state.segments.slice();
    segs[i] = Object.assign({}, segs[i], {name: name});
    this.setState({segments: segs});
  }

  select = (i) => {
    this.stop();
    this.setState({selected: i, frame: this.state.segments[i].start});
  }

  done = () => {
    if (this.state.busy) return;
    this.setState({busy: true});
    var ranges = this.segmentRanges();
    var base = cleanAnimName(this.props.name).replace(/ /g, '_') || 'sprites';
    var fmt = this.state.format;
    var finish = (res) => {
      if (!res) { this.setState({busy: false}); return; }
      var zip = new window.JSZip();
      res.files.forEach((f) => zip.file(f.path, f.data));
      if (this.state.psych && (fmt === 'sparrow' || fmt === 'multisparrow')) {
        zip.file(base + '.json', buildPsychCharacterJSON(ranges, res.images.join(',')));
      }
      zip.generateAsync({type: 'blob'}).then((blob) => {
        window.saveFileFromWick(blob, base + '_' + fmt, '.zip');
        this.setState({busy: false});
        this.props.onDone();
      });
    };
    if (fmt === 'animate' && this.props.project && this.state.rig) {
      exportAnimateRig(this.props.project, this.props.frames.length, ranges, base, (res) => {
        if (res) { finish(res); return; }
        // No clips to rig: fall back to baked frames.
        exportAtlas(this.props.frames, ranges, base, fmt, finish);
      });
    } else {
      exportAtlas(this.props.frames, ranges, base, fmt, finish);
    }
  }

  render() {
    var n = this.count;
    var ranges = this.segmentRanges();
    var frame = Math.min(this.state.frame, n - 1);
    var img = this.props.frames[frame];
    var curIdx = 0;
    ranges.forEach((r, i) => { if (frame >= r.start) curIdx = i; });
    var sel = this.state.segments[this.state.selected] || this.state.segments[0];

    return (
      <div className="spx-overlay">
        <div className="spx-modal">
          <div className="spx-title">Sparrow XML export (FNF)</div>
          <div className="spx-preview">
            {img && <img src={img.src} alt="" />}
            <div className="spx-hint">
              Scrub to a frame, then tap "New animation here". Tap a colored part to rename it.
            </div>
          </div>
          <div className="spx-scrub">
            <input type="range" min="0" max={n - 1} value={frame}
              onChange={(e) => { this.stop(); this.setState({frame: parseInt(e.target.value, 10)}); }} />
            <span>{frame + 1} / {n} ({ranges[curIdx].name})</span>
          </div>
          <div className="spx-strip">
            {ranges.map((r, i) => (
              <div key={i}
                className={'spx-seg' + (this.state.segments[this.state.selected] && this.state.segments[this.state.selected].start === r.start ? ' selected' : '')}
                style={{flex: Math.max(1, r.end - r.start + 1), background: COLORS[i % COLORS.length]}}
                onClick={() => this.select(this.state.segments.findIndex(s => s.start === r.start))}>
                <span>{r.name}</span>
              </div>
            ))}
          </div>
          <div className="spx-names">
            {this.state.segments.slice().sort((a, b) => a.start - b.start).map((s, i) => {
              var realIdx = this.state.segments.findIndex(x => x.start === s.start);
              return (
                <div key={s.start} className="spx-name-row">
                  <span className="spx-swatch" style={{background: COLORS[i % COLORS.length]}} />
                  <input value={s.name} onChange={(e) => this.rename(realIdx, e.target.value)}
                    onFocus={() => this.setState({selected: realIdx})} />
                  <span className="spx-range">{ranges[i].start + 1}-{ranges[i].end + 1}</span>
                  <input className="spx-fps" type="number" min="1" max="120" value={s.fps}
                    title="Frames per second" onChange={(e) => this.setField(realIdx, 'fps', parseInt(e.target.value, 10) || 24)} />
                  <label className="spx-loop" title="Loop this animation in game">
                    <input type="checkbox" checked={!!s.loop} onChange={(e) => this.setField(realIdx, 'loop', e.target.checked)} /> loop
                  </label>
                  <button className="spx-play" title="Preview this animation"
                    onClick={() => (this.state.playing && this.state.selected === realIdx) ? this.stop() : this.play(realIdx)}>
                    {(this.state.playing && this.state.selected === realIdx) ? '\u25a0' : '\u25b6'}
                  </button>
                  {this.state.segments.length > 1 && i > 0 &&
                    <button className="spx-x" onClick={() => this.removeSegment(realIdx)}>x</button>}
                </div>
              );
            })}
          </div>
          <div className="spx-presets">
            {PRESETS.map(p => (
              <button key={p} onClick={() => this.rename(this.state.selected, p)}>{p}</button>
            ))}
          </div>
          <div className="spx-format">
            <span>Format: </span>
            <select value={this.state.format} onChange={(e) => this.setState({format: e.target.value})}>
              {FORMATS.map(f => <option key={f.id} value={f.id}>{f.label}</option>)}
            </select>
          </div>
          {(this.state.format === 'animate') && (
            <div className="spx-note">Exports a folder for FlxAnimate. Pick animations in game by frame label (the names above).</div>
          )}
          {(this.state.format === 'animate') && (
            <label className="spx-psych">
              <input type="checkbox" checked={this.state.rig} onChange={(e) => this.setState({rig: e.target.checked})} />
              {' '}Rig mode: each clip (limb) is saved once in the spritemap and your tweens/movement become animation data. Turn off to bake whole frames.
            </label>
          )}
          {(this.state.format === 'sparrow' || this.state.format === 'multisparrow') && <label className="spx-psych">
            <input type="checkbox" checked={this.state.psych} onChange={(e) => this.setState({psych: e.target.checked})} />
            {' '}Also export a Psych Engine character .json (fps, loop, anim names)
          </label>}
          <div className="spx-buttons">
            <button className="spx-split" onClick={this.splitHere}>New animation here</button>
            <button onClick={() => { this.stop(); this.props.onCancel(); }}>Cancel</button>
            <button className="spx-done" onClick={() => { this.stop(); this.done(); }} disabled={this.state.busy}>
              {this.state.busy ? 'Working...' : 'Done'}
            </button>
          </div>
        </div>
      </div>
    );
  }
}
