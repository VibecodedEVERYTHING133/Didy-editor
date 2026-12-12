import React, { Component } from 'react';
import WickModal from 'Editor/Modals/WickModal/WickModal';
import {
  renderSpriteSheetFiles,
  downloadSpriteSheetFiles,
} from '../../export/SpriteSheetExport';

const FORMATS = [
  { value: 'sparrow', label: 'Sparrow XML', detail: '.xml + .png' },
  { value: 'packer', label: 'Packer', detail: '.txt + .png' },
  { value: 'animate', label: 'Adobe Animate / FlxAnimate', detail: '.json + .png' },
  { value: 'multi-sparrow', label: 'Multi-Sparrow', detail: 'Split XML + PNG pages' },
];

export default class SpriteSheetExport extends Component {
  constructor(props) {
    super(props);
    const timeline = props.project && props.project.activeTimeline;
    const frameCount = props.project && props.project.root && props.project.root.timeline
      ? props.project.root.timeline.length
      : (timeline && timeline.length ? timeline.length : 1);
    this.state = {
      frameCount: Math.max(1, frameCount),
      selectionStart: 0,
      selectionEnd: Math.max(0, frameCount - 1),
      animationName: 'idle',
      animations: [{ name: 'idle', prefix: 'idle', start: 0, end: Math.max(0, frameCount - 1), fps: 24, loop: false }],
      format: 'sparrow',
      padding: 2,
      maxFramesPerPage: 256,
      columns: 0,
      exporting: false,
      error: '',
      previewUrl: '',
      previewName: '',
    };
    this.dragging = false;
    this.dragAnchor = 0;
    this.suppressFrameClick = false;
  }

  componentDidMount() {
    this.updateCanvasPreview();
  }

  componentDidUpdate(prevProps) {
    if (this.props.open && (!prevProps.open || prevProps.project !== this.props.project)) {
      this.updateCanvasPreview();
    }
    if (prevProps.project !== this.props.project) {
      const timeline = this.props.project && this.props.project.activeTimeline;
      const count = Math.max(1, this.props.project.root && this.props.project.root.timeline
        ? this.props.project.root.timeline.length
        : (timeline && timeline.length ? timeline.length : 1));
      this.setState({
        frameCount: count,
        selectionStart: 0,
        selectionEnd: count - 1,
        animations: [{ name: 'idle', prefix: 'idle', start: 0, end: count - 1, fps: 24, loop: false }],
      });
    }
  }

  updateCanvasPreview = () => {
    const canvas = this.props.project && this.props.project.view && this.props.project.view.canvas;
    if (canvas && typeof canvas.toDataURL === 'function' && !this.state.previewUrl) {
      try {
        this.setState({ previewUrl: canvas.toDataURL('image/png'), previewName: 'Current canvas frame' });
      } catch (error) {
        // Keep the preview placeholder if the editor canvas is temporarily unavailable.
      }
    }
  };

  selectFrame = (index) => {
    if (!this.dragging) {
      if (this.suppressFrameClick) {
        this.suppressFrameClick = false;
        return;
      }
      this.setState({ selectionStart: index, selectionEnd: index });
    } else {
      if (index !== this.dragAnchor) this.suppressFrameClick = true;
      this.setState({
        selectionStart: Math.min(this.dragAnchor, index),
        selectionEnd: Math.max(this.dragAnchor, index),
      });
    }
  };

  beginSelection = (index) => {
    this.dragging = true;
    this.suppressFrameClick = false;
    this.dragAnchor = index;
    this.setState({ selectionStart: index, selectionEnd: index });
  };

  endSelection = () => { this.dragging = false; };

  addAnimation = () => {
    const name = this.state.animationName.trim();
    if (!name) return;
    const animation = {
      name,
      prefix: name,
      start: this.state.selectionStart,
      end: this.state.selectionEnd,
      fps: Number(this.props.project.framerate) || 24,
      loop: false,
    };
    this.setState((state) => ({
      animations: state.animations.concat(animation),
      animationName: '',
    }));
  };

  updateAnimation = (index, key, value) => {
    this.setState((state) => ({
      animations: state.animations.map((item, i) => i === index ? { ...item, [key]: value } : item),
    }));
  };

  removeAnimation = (index) => {
    this.setState((state) => ({
      animations: state.animations.filter((item, i) => i !== index),
    }));
  };

  export = () => {
    const { project } = this.props;
    if (!project || typeof project.generateImageSequence !== 'function') {
      this.setState({ error: 'This project cannot render an image sequence.' });
      return;
    }
    if (!this.state.animations.length) {
      this.setState({ error: 'Add at least one named animation before exporting.' });
      return;
    }

    this.setState({ exporting: true, error: '' });
    project.generateImageSequence({
      width: project.width,
      height: project.height,
      onProgress: () => {},
      onFinish: async (renderedFrames) => {
        try {
          const selectedFrames = [];
          const mappedAnimations = this.state.animations.map((animation) => {
            const start = selectedFrames.length;
            for (let index = animation.start; index <= animation.end; index += 1) {
              if (renderedFrames[index]) selectedFrames.push(renderedFrames[index]);
            }
            return {
              ...animation,
              start,
              end: selectedFrames.length - 1,
            };
          }).filter((animation) => animation.end >= animation.start);

          if (!selectedFrames.length) throw new Error('The selected animation ranges contain no rendered frames.');

          const files = await renderSpriteSheetFiles({
            frames: selectedFrames,
            animations: mappedAnimations,
            width: project.width,
            height: project.height,
            format: this.state.format,
            name: project.name || 'spritesheet',
            padding: Number(this.state.padding),
            maxFramesPerPage: this.state.format === 'multi-sparrow'
              ? Number(this.state.maxFramesPerPage) : renderedFrames.length,
            columns: Number(this.state.columns) || undefined,
            frameRate: Number(project.framerate) || 24,
          });
          files.push({
            name: (project.name || 'spritesheet') + '-animations.json',
            blob: new Blob([JSON.stringify({
              frameRate: Number(project.framerate) || 24,
              animations: mappedAnimations.map((animation) => ({
                name: animation.name,
                prefix: animation.prefix,
                start: animation.start,
                end: animation.end,
                fps: animation.fps,
                loop: animation.loop,
              })),
            }, null, 2)], { type: 'application/json' }),
          });
          const previewFile = files.find((file) => file.blob && file.blob.type === 'image/png');
          if (previewFile) {
            if (this.state.previewUrl) URL.revokeObjectURL(this.state.previewUrl);
            this.setState({ previewUrl: URL.createObjectURL(previewFile.blob), previewName: previewFile.name });
          }
          downloadSpriteSheetFiles(files);
          this.setState({ exporting: false });
        } catch (error) {
          this.setState({ exporting: false, error: error.message || 'Sprite sheet export failed.' });
        }
      },
    });
  };

  render() {
    const { frameCount, selectionStart, selectionEnd } = this.state;
    return (
      <WickModal open={this.props.open} toggle={this.props.toggle}
        className="didy-sprite-modal-body" overlayClassName="didy-sprite-modal-overlay">
        <div className="didy-sprite-modal">
          <header className="didy-sprite-header">
            <h2>Sprite Sheet Export</h2>
            <p>Assign animation ranges, preview your atlas, and export FNF-compatible files.</p>
          </header>
          <div className="didy-sprite-layout">
            <main className="didy-sprite-controls">
              <section className="didy-sprite-panel">
                <h3>1. Assign animations</h3>
                <p>Drag across the frame buttons to select a range.</p>
                <div className="didy-frame-ruler" onMouseLeave={this.endSelection} onMouseUp={this.endSelection}>
                  {Array.from({ length: frameCount }, (_, index) => (
                    <button type="button" key={index}
                      className={index >= selectionStart && index <= selectionEnd ? 'selected' : ''}
                      title={'Frame ' + (index + 1)}
                      onMouseDown={() => this.beginSelection(index)}
                      onMouseEnter={() => { if (this.dragging) this.selectFrame(index); }}
                      onClick={() => this.selectFrame(index)}>{index + 1}</button>
                  ))}
                </div>
                <div className="didy-animation-editor">
                  <label>Animation name
                    <input value={this.state.animationName} onChange={(event) => this.setState({ animationName: event.target.value })} placeholder="idle" />
                  </label>
                  <span className="didy-range-label">Frames {selectionStart + 1}–{selectionEnd + 1}</span>
                  <button type="button" onClick={this.addAnimation}>Add animation</button>
                </div>
                <div className="didy-animation-list">
                  {this.state.animations.map((animation, index) => (
                    <div className="didy-animation-row" key={index}>
                      <input aria-label="Animation name" value={animation.name} onChange={(event) => this.updateAnimation(index, 'name', event.target.value)} />
                      <input aria-label="Prefix" value={animation.prefix} onChange={(event) => this.updateAnimation(index, 'prefix', event.target.value)} />
                      <span>{animation.start + 1}–{animation.end + 1}</span>
                      <label>FPS <input type="number" min="1" max="120" value={animation.fps} onChange={(event) => this.updateAnimation(index, 'fps', Number(event.target.value))} /></label>
                      <label className="didy-loop-label"><input type="checkbox" checked={animation.loop} onChange={(event) => this.updateAnimation(index, 'loop', event.target.checked)} /> Loop</label>
                      <button type="button" className="didy-remove-animation" onClick={() => this.removeAnimation(index)}>×</button>
                    </div>
                  ))}
                </div>
              </section>
              <section className="didy-sprite-panel">
                <h3>2. Export settings</h3>
                <div className="didy-sprite-settings">
                  <label>Format
                    <select value={this.state.format} onChange={(event) => this.setState({ format: event.target.value })}>
                      {FORMATS.map((format) => <option key={format.value} value={format.value}>{format.label} ({format.detail})</option>)}
                    </select>
                  </label>
                  <label>Padding <input type="number" min="0" max="64" value={this.state.padding} onChange={(event) => this.setState({ padding: event.target.value })} /></label>
                  {this.state.format === 'multi-sparrow' && (
                    <label>Frames per atlas <input type="number" min="1" max="2048" value={this.state.maxFramesPerPage} onChange={(event) => this.setState({ maxFramesPerPage: event.target.value })} /></label>
                  )}
                </div>
                {this.state.error && <p role="alert" className="didy-sprite-error">{this.state.error}</p>}
                <button type="button" className="didy-sprite-export-button" disabled={this.state.exporting} onClick={this.export}>
                  {this.state.exporting ? 'Rendering frames…' : 'Export Sprite Sheet'}
                </button>
              </section>
            </main>
            <aside className="didy-sprite-preview-panel">
              <h3>Atlas preview</h3>
              <div className="didy-sprite-preview">
                {this.state.previewUrl
                  ? <img src={this.state.previewUrl} alt="Generated sprite sheet preview" />
                  : <div className="didy-preview-empty"><span>▧</span><strong>No preview yet</strong><small>Export once to see the generated atlas here.</small></div>}
              </div>
              {this.state.previewName && <p className="didy-preview-filename">{this.state.previewName}</p>}
            </aside>
          </div>
        </div>
      </WickModal>
    );
  }
}
