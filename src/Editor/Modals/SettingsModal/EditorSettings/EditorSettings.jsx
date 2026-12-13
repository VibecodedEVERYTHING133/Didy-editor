/*
 * Copyright 2020 WICKLETS LLC
 *
 * This file is part of Wick Editor.
 *
 * Wick Editor is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * Wick Editor is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with Wick Editor.  If not, see <https://www.gnu.org/licenses/>.
 */

import React, { Component } from 'react';

import './_editorsettings.scss';
import WickInput from 'Editor/Util/WickInput/WickInput';
import { DEFAULT_THEME, applyTheme, loadTheme, saveTheme, resetTheme, applyDidyUIPrefs } from 'Editor/theme';

import iconBackwards from 'resources/timeline-icons/backwards.svg';
import iconForwards from 'resources/timeline-icons/forwards.svg';

const ASSET_PREVIEWS_KEY = 'didy-show-asset-previews';
const TRANSPARENCY_CHECKER_KEY = 'didy-transparency-checkerboard';
const SHOW_STAGE_SHADOW_KEY = 'didy-show-stage-shadow';
const HIGH_CONTRAST_UI_KEY = 'didy-high-contrast-ui';
const SHOW_GRID_KEY = 'didy-show-grid';
const CONFIRM_DELETE_ASSET_KEY = 'didy-confirm-delete-asset';
const LARGE_ASSET_PREVIEWS_KEY = 'didy-large-asset-previews';
const TIMELINE_STYLE_KEY = 'didy-timeline-style';

function loadBool(key, defaultValue) {
  try {
    var v = localStorage.getItem(key);
    if (v === null || v === undefined) return defaultValue;
    return v !== 'false';
  } catch (e) {
    return defaultValue;
  }
}

function saveBool(key, value) {
  try {
    localStorage.setItem(key, value ? 'true' : 'false');
  } catch (e) {}
}
function loadTimelineStyle() {
  try {
    var s = localStorage.getItem(TIMELINE_STYLE_KEY);
    if (s === 'classic' || s === 'modern') return s;
  } catch (e) {}
  return 'modern';
}
function saveTimelineStyle(s) {
  try { localStorage.setItem(TIMELINE_STYLE_KEY, s); } catch (e) {}
}

class EditorSettings extends Component {
  constructor () {
    super();

    this.state = {
      theme: loadTheme(),
      showAssetPreviews: loadBool(ASSET_PREVIEWS_KEY, true),
      transparencyCheckerboard: loadBool(TRANSPARENCY_CHECKER_KEY, true),
      showStageShadow: loadBool(SHOW_STAGE_SHADOW_KEY, true),
      highContrastUI: loadBool(HIGH_CONTRAST_UI_KEY, false),
      showGrid: loadBool(SHOW_GRID_KEY, false),
      confirmDeleteAsset: loadBool(CONFIRM_DELETE_ASSET_KEY, true),
      largeAssetPreviews: loadBool(LARGE_ASSET_PREVIEWS_KEY, false),
      timelineStyle: loadTimelineStyle(),
    }
  }

  componentDidMount() {
    applyDidyUIPrefs();
  }

  setThemeColor = (key, value) => {
    var theme = Object.assign({}, this.state.theme, { [key]: value });
    this.setState({ theme });
    saveTheme(theme);
    applyTheme(theme);
  }

  resetTheme = () => {
    resetTheme();
    this.setState({ theme: Object.assign({}, DEFAULT_THEME) });
  }

  setTimelineStyle = (style) => {
    saveTimelineStyle(style);
    this.setState({ timelineStyle: style });
    try {
      if (window.project && window.project.guiElement) window.project.guiElement.draw();
      if (this.props.projectDidChange) this.props.projectDidChange({ actionName: 'Change Timeline Style' });
    } catch (e) {}
  }

  toggleBool = (stateKey, storageKey, after) => {
    var next = !this.state[stateKey];
    this.setState({ [stateKey]: next });
    saveBool(storageKey, next);
    if (after) after(next);
    applyDidyUIPrefs();
  }

  renderThemeSettings = () => {
    const style = this.state.timelineStyle || 'modern';
    return (
      <div className="editor-settings-group">
        <div className="editor-settings-group-title">Theme</div>
        <div className="editor-settings-row" style={{display:'flex', gap:8, flexWrap:'wrap'}}>
          <button type="button"
            className={'didy-theme-btn' + (style === 'modern' ? ' selected' : '')}
            onClick={() => this.setTimelineStyle('modern')}>
            Modern
          </button>
          <button type="button"
            className={'didy-theme-btn' + (style === 'classic' ? ' selected' : '')}
            onClick={() => this.setTimelineStyle('classic')}>
            Classic
          </button>
        </div>
        <div className="editor-settings-hint">
          Modern: purple UI + dark cells and purple keyframes. Classic: original Wick timeline.
        </div>
      </div>
    );
  }

  confirmResetTheme = () => {
    if (window.confirm('Reset colors to the default purple theme? Your custom saved colors (if any) will be cleared.')) {
      this.resetTheme();
    }
  }

  render () {
    let optionsLabels = [];
    let options = this.props.getToolSettingRestrictions('onionSkinStyle').options;
    for (let i = 0; i < options.length; i++) {
      optionsLabels.push({label: options[i], value: options[i]});
    }

    let outsideClipStyleContent;
    switch (this.props.getToolSetting('outsideClipStyle')) {
      case 'standard':
        const inputRestrictions = this.props.getToolSettingRestrictions('outsideClipStandardOpacity');
        outsideClipStyleContent = (
          <>
            <div className="editor-settings-row">
              <span>Object Opacity</span>
              <div className="editor-settings-slider-row">
                <WickInput
                  className="editor-settings-slider-row-slider"
                  type="slider"
                  id="editor-settings-outside-clip-opacity-slider"
                  value={this.props.getToolSetting('outsideClipStandardOpacity')}
                  onChange={(val) => {this.props.setToolSetting('outsideClipStandardOpacity', val)}}
                  {...inputRestrictions} />
                <WickInput
                  className="editor-settings-slider-row-number"
                  type="numeric"
                  id="editor-settings-outside-clip-opacity-number"
                  value={this.props.getToolSetting('outsideClipStandardOpacity')}
                  onChange={(val) => {this.props.setToolSetting('outsideClipStandardOpacity', val)}}
                  {...inputRestrictions} />
              </div>
            </div>
          </>
        );
        break;
      case 'tint':
        outsideClipStyleContent = (
          <div className="editor-settings-row">
            <span>Tint Color</span>
            <WickInput
              type="color"
              id="editor-settings-outside-clip-tint-color"
              disableAlpha={true}
              placement={'bottom'}
              color={this.props.getToolSetting('outsideClipTintColor').rgba}
              onChange={(color) => {this.props.setToolSetting('outsideClipTintColor', new window.Wick.Color(color))}}
              colorPickerType={this.props.colorPickerType}
              changeColorPickerType={this.props.changeColorPickerType}
              updateLastColors={this.props.updateLastColors}
              lastColorsUsed={this.props.lastColorsUsed} />
          </div>
        );
        break;
      default:
        outsideClipStyleContent = null;
    }

    return (
      <div className="editor-settings">
        {this.renderThemeSettings()}

        <div className="editor-settings-group">
          <div className="editor-settings-group-title">Asset Library</div>
          <div className="editor-settings-row">
            <WickInput
              className="editor-settings-checkbox"
              type="checkbox"
              id="editor-settings-show-asset-previews"
              label="Show image & SVG previews"
              checked={this.state.showAssetPreviews}
              onChange={() => this.toggleBool('showAssetPreviews', ASSET_PREVIEWS_KEY)} />
          </div>
          <div className="editor-settings-row">
            <WickInput
              className="editor-settings-checkbox"
              type="checkbox"
              id="editor-settings-large-asset-previews"
              label="Larger asset previews"
              checked={this.state.largeAssetPreviews}
              onChange={() => this.toggleBool('largeAssetPreviews', LARGE_ASSET_PREVIEWS_KEY)} />
          </div>
          <div className="editor-settings-row">
            <WickInput
              className="editor-settings-checkbox"
              type="checkbox"
              id="editor-settings-confirm-delete-asset"
              label="Confirm before deleting assets"
              checked={this.state.confirmDeleteAsset}
              onChange={() => this.toggleBool('confirmDeleteAsset', CONFIRM_DELETE_ASSET_KEY)} />
          </div>
        </div>

        <div className="editor-settings-group">
          <div className="editor-settings-group-title">Canvas & Stage</div>
          <div className="editor-settings-row">
            <WickInput
              className="editor-settings-checkbox"
              type="checkbox"
              id="editor-settings-show-grid"
              label="Show alignment grid"
              checked={this.state.showGrid}
              onChange={() => this.toggleBool('showGrid', SHOW_GRID_KEY)} />
          </div>
          <div className="editor-settings-row">
            <WickInput
              className="editor-settings-checkbox"
              type="checkbox"
              id="editor-settings-transparency-checkerboard"
              label="Checkerboard for transparent BG"
              checked={this.state.transparencyCheckerboard}
              onChange={() => this.toggleBool('transparencyCheckerboard', TRANSPARENCY_CHECKER_KEY)} />
          </div>
          <div className="editor-settings-row">
            <WickInput
              className="editor-settings-checkbox"
              type="checkbox"
              id="editor-settings-stage-shadow"
              label="Soft shadow around stage"
              checked={this.state.showStageShadow}
              onChange={() => this.toggleBool('showStageShadow', SHOW_STAGE_SHADOW_KEY)} />
          </div>
          <div className="editor-settings-row">
            <WickInput
              className="editor-settings-checkbox"
              type="checkbox"
              id="editor-settings-high-contrast"
              label="High-contrast UI accents"
              checked={this.state.highContrastUI}
              onChange={() => this.toggleBool('highContrastUI', HIGH_CONTRAST_UI_KEY)} />
          </div>
        </div>

        <div className="editor-settings-group">
          <div className="editor-settings-group-title">Onion Skinning</div>
          <div className="editor-settings-row">
            <label htmlFor="onion-skin-style">Style</label>
            <WickInput
              type="select"
              id="onion-skin-style"
              value={this.props.getToolSetting('onionSkinStyle')}
              options={optionsLabels}
              onChange={(val) => {this.props.setToolSetting('onionSkinStyle', val.value)}} />
          </div>
          {
            this.props.getToolSetting('onionSkinStyle') === 'standard' &&
            <div className="editor-settings-row onion-skin-colors">
              <div className="onion-color-pair">
                <div className="onion-color-label-row">
                  <img className="forward-backward-icon" alt="B:" src={iconBackwards}/>
                  <WickInput
                    type="color"
                    id="editor-settings-backward-color-picker"
                    disableAlpha={true}
                    placement={'bottom'}
                    color={this.props.getToolSetting('backwardOnionSkinTint').rgba}
                    onChange={(color) => {this.props.setToolSetting('backwardOnionSkinTint', new window.Wick.Color(color))}}
                    colorPickerType={this.props.colorPickerType}
                    changeColorPickerType={this.props.changeColorPickerType}
                    updateLastColors={this.props.updateLastColors}
                    lastColorsUsed={this.props.lastColorsUsed} />
                </div>
              </div>
              <div className="onion-color-pair">
                <div className="onion-color-label-row">
                  <img className="forward-backward-icon" alt="F:" src={iconForwards}/>
                  <WickInput
                    type="color"
                    id="editor-settings-forward-color-picker"
                    disableAlpha={true}
                    placement={'bottom'}
                    color={this.props.getToolSetting('forwardOnionSkinTint').rgba}
                    onChange={(color) => {this.props.setToolSetting('forwardOnionSkinTint', new window.Wick.Color(color))}}
                    colorPickerType={this.props.colorPickerType}
                    changeColorPickerType={this.props.changeColorPickerType}
                    updateLastColors={this.props.updateLastColors}
                    lastColorsUsed={this.props.lastColorsUsed} />
                </div>
              </div>
            </div>
          }
        </div>

        <div className="editor-settings-group">
          <div className="editor-settings-group-title">Outside Clip Viewer</div>
          <div className="editor-settings-row">
            <label htmlFor="editor-settings-outside-clip-style">Style</label>
            <WickInput
              type="select"
              id="editor-settings-outside-clip-style"
              value={this.props.getToolSetting('outsideClipStyle')}
              options={
                this.props.getToolSettingRestrictions('outsideClipStyle').options.map(option => ({label: option, value: option}))
              }
              onChange={(val) => {this.props.setToolSetting('outsideClipStyle', val.value)}}
            />
          </div>
          {outsideClipStyleContent}
        </div>

        <div className="editor-settings-group editor-settings-danger-zone">
          <div className="editor-settings-group-title">Reset</div>
          <div className="editor-settings-hint">
            Restores the default purple interface colors. Does not delete your project.
          </div>
          <div className="editor-settings-row">
            <button type="button" className="didy-reset-btn" onClick={this.confirmResetTheme}>
              Reset interface to default…
            </button>
          </div>
        </div>
      </div>
    )
  }
}

export default EditorSettings
