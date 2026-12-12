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
import { DEFAULT_THEME, applyTheme, loadTheme, saveTheme, resetTheme } from 'Editor/theme';

import iconBackwards from 'resources/timeline-icons/backwards.svg';
import iconForwards from 'resources/timeline-icons/forwards.svg';

const ASSET_PREVIEWS_KEY = 'didy-show-asset-previews';

function loadShowAssetPreviews() {
  try {
    var v = localStorage.getItem(ASSET_PREVIEWS_KEY);
    if (v === null || v === undefined) return true;
    return v !== 'false';
  } catch (e) {
    return true;
  }
}

function saveShowAssetPreviews(value) {
  try {
    localStorage.setItem(ASSET_PREVIEWS_KEY, value ? 'true' : 'false');
  } catch (e) {}
}

class EditorSettings extends Component {
  constructor () {
    super();

    this.state = {
      theme: loadTheme(),
      showAssetPreviews: loadShowAssetPreviews(),
    }
  }

  setThemeColor = (key, value) => {
    let theme = Object.assign({}, this.state.theme, {[key]: value});
    this.setState({theme});
    applyTheme(theme);
    saveTheme(theme);
  }

  resetTheme = () => {
    resetTheme();
    this.setState({theme: Object.assign({}, DEFAULT_THEME)});
  }

  toggleShowAssetPreviews = () => {
    var next = !this.state.showAssetPreviews;
    this.setState({ showAssetPreviews: next });
    saveShowAssetPreviews(next);
  }

  renderThemeSettings = () => {
    const rows = [
      ['primary', 'Panels'],
      ['secondary', 'Secondary panels'],
      ['modal', 'Popups'],
      ['text', 'Text'],
      ['accent', 'Accent / buttons'],
    ];
    return (
      <div className="editor-settings-group">
        <div className="editor-settings-group-title">Interface Colors</div>
        {rows.map(([key, label]) => (
          <div className="editor-settings-row" key={key}>
            <label htmlFor={'theme-color-' + key}>{label}</label>
            <input type="color" id={'theme-color-' + key}
              value={this.state.theme[key]}
              onChange={(e) => this.setThemeColor(key, e.target.value)} />
          </div>
        ))}
        <div className="editor-settings-row">
          <button type="button" onClick={this.resetTheme}>Reset to default</button>
        </div>
      </div>
    );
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
            <div className="editor-settings-row">
              <WickInput
                className="editor-settings-checkbox"
                type="checkbox"
                id="editor-settings-outside-clip-border-checkbox"
                label="Show Main Borders"
                checked={this.props.getToolSetting('outsideClipShowBorder')}
                onChange={(val) => {this.props.setToolSetting('outsideClipShowBorder', !this.props.getToolSetting('outsideClipShowBorder'))}} />
            </div>
          </>
        );
        break;
      case 'none':
      default:
        outsideClipStyleContent = null;
    }

    return (
      <div className="editor-settings-modal-body">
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
              onChange={this.toggleShowAssetPreviews} />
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
              onChange={(val) => {this.props.setToolSetting('onionSkinStyle', val.value)}}
            />
          </div>
          {
            this.props.getToolSetting('onionSkinStyle') !== 'standard' &&
            <div className="editor-settings-row">
              <span>Outline Colors</span>
              <div className="editor-settings-color-containers-row">
                <div className="editor-settings-color-container">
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
                <div className="editor-settings-color-container">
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
      </div>
    )
  }
}

export default EditorSettings
