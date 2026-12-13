import React, { Component } from 'react';
import { buildSparrowAtlas, cleanAnimName } from 'Editor/export/SparrowExport';
import './_sparrowexportmodal.scss';

const DEFAULT_NAMES = ['Idle', 'Left', 'Down', 'Up', 'Right'];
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
      segments: [{name: 'Idle', start: 0}],
      selected: 0,
      busy: false,
    };
  }

  get count() { return this.props.frames.length; }

  segmentRanges = () => {
    var segs = this.state.segments.slice().sort((a, b) => a.start - b.start);
    return segs.map((s, i) => ({
      name: s.name, start: s.start,
      end: (i + 1 < segs.length ? segs[i + 1].start : this.count) - 1,
    }));
  }

  splitHere = () => {
    var f = this.state.frame;
    if (this.state.segments.some(s => s.start === f)) return;
    var segs = this.state.segments.concat([{
      name: DEFAULT_NAMES[this.state.segments.length] || ('Anim' + (this.state.segments.length + 1)),
      start: f,
    }]).sort((a, b) => a.start - b.start);
    this.setState({segments: segs, selected: segs.findIndex(s => s.start === f)});
  }

  removeSegment = (i) => {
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
    this.setState({selected: i, frame: this.state.segments[i].start});
  }

  done = () => {
    if (this.state.busy) return;
    this.setState({busy: true});
    var ranges = this.segmentRanges();
    var base = cleanAnimName(this.props.name).replace(/ /g, '_') || 'sprites';
    buildSparrowAtlas(this.props.frames, ranges, base, (res) => {
      if (!res) { this.setState({busy: false}); return; }
      var zip = new window.JSZip();
      zip.file(base + '.png', res.png);
      zip.file(base + '.xml', res.xml);
      zip.generateAsync({type: 'blob'}).then((blob) => {
        window.saveFileFromWick(blob, base + '_sparrow', '.zip');
        this.setState({busy: false});
        this.props.onDone();
      });
    });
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
              onChange={(e) => this.setState({frame: parseInt(e.target.value, 10)})} />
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
                  <span className="spx-range">frames {ranges[i].start + 1}-{ranges[i].end + 1}</span>
                  {this.state.segments.length > 1 && i > 0 &&
                    <button className="spx-x" onClick={() => this.removeSegment(realIdx)}>x</button>}
                </div>
              );
            })}
          </div>
          <div className="spx-buttons">
            <button className="spx-split" onClick={this.splitHere}>New animation here</button>
            <button onClick={this.props.onCancel}>Cancel</button>
            <button className="spx-done" onClick={this.done} disabled={this.state.busy}>
              {this.state.busy ? 'Working...' : 'Done'}
            </button>
          </div>
        </div>
      </div>
    );
  }
}
