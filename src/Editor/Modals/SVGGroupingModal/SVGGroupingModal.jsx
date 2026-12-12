import React, { Component } from 'react';
import './_svggroupingmodal.scss';
import { decodeSVGSource, encodeSVGSource, analyze, thumbnailMarkup, buildGroupedSVG,
  makeIdentifier, GROUP_COLORS } from 'Editor/import/svgParts';

/**
 * Shown when an SVG is added to the canvas. Tap parts, then Group them (each group becomes a clip).
 * Parts that are already grouped in the SVG start out grouped; UnGroup splits them up.
 */
class SVGGroupingModal extends Component {
  constructor (props) {
    super(props);
    this.stageRef = React.createRef();
    this.state = {
      ready: false,
      error: null,
      leafCount: 0,
      groups: [],        // [{id, name, color, idx: []}]
      selected: [],      // leaf indexes
      thumbs: [],        // thumbnail markup per leaf
      nameInput: '',
    };
    this.nextGroupId = 1;
  }

  componentDidMount () {
    var text = decodeSVGSource(this.props.asset && this.props.asset.src);
    if (!text) { this.props.onSkip(); return; }
    var doc = new DOMParser().parseFromString(text.replace(/^﻿/, ''), 'image/svg+xml');
    if (doc.querySelector('parsererror') || !doc.documentElement || doc.documentElement.localName !== 'svg') {
      this.props.onSkip(); return;
    }
    var svg = document.importNode(doc.documentElement, true);
    var host = this.stageRef.current;
    host.appendChild(svg);
    svg.removeAttribute('width'); svg.removeAttribute('height');
    svg.style.width = '100%'; svg.style.height = '100%';
    if (!svg.getAttribute('viewBox')) {
      try { var bb = svg.getBBox(); svg.setAttribute('viewBox', [bb.x, bb.y, bb.width, bb.height].join(' ')); } catch (e) {}
    }
    this.svg = svg;
    this.source = svg;

    var found = analyze(svg);
    if (found.leaves.length <= 1) { this.props.onSkip(); return; }
    this.leaves = found.leaves;

    var groups = found.groups.map((g, i) => ({
      id: this.nextGroupId++, name: g.name, color: GROUP_COLORS[i % GROUP_COLORS.length], idx: g.idx,
    }));

    this.leaves.forEach((leaf, i) => {
      leaf.style.cursor = 'pointer';
      leaf.style.pointerEvents = 'all';
      leaf.addEventListener('click', (e) => { e.stopPropagation(); this.clickLeaf(i); });
    });

    var thumbs = this.leaves.map(l => { try { return thumbnailMarkup(l, svg); } catch (e) { return ''; } });
    this.setState({ ready: true, leafCount: this.leaves.length, groups: groups, thumbs: thumbs }, this.paint);
  }

  groupOf = (i) => this.state.groups.find(g => g.idx.indexOf(i) !== -1);

  clickLeaf = (i) => {
    this.setState(state => {
      var g = state.groups.find(g => g.idx.indexOf(i) !== -1);
      var members = g ? g.idx : [i];
      var allIn = members.every(m => state.selected.indexOf(m) !== -1);
      var selected = allIn ? state.selected.filter(s => members.indexOf(s) === -1)
                           : state.selected.concat(members.filter(m => state.selected.indexOf(m) === -1));
      return { selected: selected };
    }, this.paint);
  }

  selectGroup = (g) => {
    this.setState({ selected: g.idx.slice() }, this.paint);
  }

  paint = () => {
    if (!this.leaves) return;
    this.leaves.forEach((leaf, i) => {
      var g = this.groupOf(i);
      var sel = this.state.selected.indexOf(i) !== -1;
      var shadows = [];
      if (g) shadows.push('drop-shadow(0 0 2px ' + g.color + ') drop-shadow(0 0 2px ' + g.color + ')');
      if (sel) shadows.push('drop-shadow(0 0 3px #ffffff) drop-shadow(0 0 5px #1ee29a)');
      leaf.style.filter = shadows.join(' ');
    });
  }

  makeGroup = () => {
    var sel = this.state.selected;
    if (!sel.length) return;
    this.setState(state => {
      var n = state.groups.length + 1;
      var name = makeIdentifier(state.nameInput, 'Group' + (this.nextGroupId));
      // make the name unique
      var base = name, k = 2;
      while (state.groups.some(g => g.name === name)) name = base + '_' + (k++);
      var groups = state.groups
        .map(g => Object.assign({}, g, { idx: g.idx.filter(i => sel.indexOf(i) === -1) }))
        .filter(g => g.idx.length > 0);
      groups.push({ id: this.nextGroupId++, name: name, color: GROUP_COLORS[(this.nextGroupId) % GROUP_COLORS.length], idx: sel.slice().sort((a, b) => a - b) });
      return { groups: groups, selected: [], nameInput: '' };
    }, this.paint);
  }

  ungroup = () => {
    var sel = this.state.selected;
    this.setState(state => ({
      groups: state.groups.filter(g => !g.idx.some(i => sel.indexOf(i) !== -1)),
      selected: [],
    }), this.paint);
  }

  renameGroup = (g, value) => {
    this.setState(state => ({ groups: state.groups.map(x => x.id === g.id ? Object.assign({}, x, { name: value }) : x) }));
  }

  finalName = (name, i) => makeIdentifier(name, 'Group' + (i + 1))

  selectAll = () => this.setState({ selected: this.leaves.map((l, i) => i) }, this.paint)
  clearSelection = () => this.setState({ selected: [] }, this.paint)

  cont = () => {
    var seen = {};
    var groups = this.state.groups.map((g, i) => {
      var name = this.finalName(g.name, i), base = name, k = 2;
      while (seen[name]) name = base + '_' + (k++);
      seen[name] = true;
      return { name: name, idx: g.idx };
    });
    var text = buildGroupedSVG(this.source, this.leaves, groups);
    this.props.onContinue(encodeSVGSource(text));
  }

  renderThumb = (i) => (
    <div key={i} className={'svgg-thumb' + (this.state.selected.indexOf(i) !== -1 ? ' selected' : '')}
      onClick={() => this.clickLeaf(i)}
      dangerouslySetInnerHTML={{ __html: this.state.thumbs[i] }} />
  )

  render () {
    var { groups, selected, ready, leafCount } = this.state;
    var grouped = {};
    groups.forEach(g => g.idx.forEach(i => { grouped[i] = true; }));
    var loose = [];
    for (var i = 0; i < leafCount; i++) if (!grouped[i]) loose.push(i);

    return (
      <div className="svgg-overlay">
        <div className="svgg-modal">
          <div className="svgg-title">Group SVG parts</div>
          <div className="svgg-body">
            <div className="svgg-side">
              {groups.map(g => (
                <div className="svgg-group" key={g.id}>
                  <div className="svgg-group-head" style={{ color: g.color }}>
                    <input className="svgg-group-name" style={{ color: g.color }} value={g.name}
                      onChange={(e) => this.renameGroup(g, e.target.value)} />
                    <button title="Select this group" onClick={() => this.selectGroup(g)}>◁</button>
                  </div>
                  <div className="svgg-thumbs">{g.idx.map(this.renderThumb)}</div>
                </div>
              ))}
              {loose.length > 0 && (
                <div className="svgg-group">
                  <div className="svgg-group-head loose">Loose parts ({loose.length})</div>
                  <div className="svgg-thumbs">{loose.map(this.renderThumb)}</div>
                </div>
              )}
            </div>
            <div className="svgg-stage-wrap">
              <div className="svgg-stage" ref={this.stageRef} />
              <div className="svgg-hint">
                {selected.length === 0
                  ? 'Tap each part to select it, then press Group. Parts already grouped in the SVG start out grouped.'
                  : selected.length + ' part' + (selected.length === 1 ? '' : 's') + ' selected. Name it and press Group, or UnGroup to split.'}
              </div>
            </div>
          </div>
          <div className="svgg-actions">
            <input className="svgg-name" placeholder="Group name" value={this.state.nameInput}
              onChange={(e) => this.setState({ nameInput: e.target.value })} />
            <button disabled={!selected.length} onClick={this.makeGroup}>Group</button>
            <button disabled={!selected.length} onClick={this.ungroup}>UnGroup</button>
            <button onClick={this.selectAll}>Select all</button>
            <button onClick={this.clearSelection}>Clear</button>
            <span className="svgg-spacer" />
            <button onClick={this.props.onSkip}>Skip (add as one piece)</button>
            <button onClick={this.props.onCancel}>Cancel</button>
            <button className="primary" disabled={!ready} onClick={this.cont}>Continue</button>
          </div>
        </div>
      </div>
    );
  }
}

export default SVGGroupingModal;
