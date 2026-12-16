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
import ActionButton from 'Editor/Util/ActionButton/ActionButton';
import WickInput from 'Editor/Util/WickInput/WickInput';

import './_projectsettings.scss';

var classNames = require('classnames');

class ProjectSettings extends Component {
  constructor(props) {
    super(props);

    this.defaultName = "New Project";

    // Set minimums for project settings.
    // TODO: Add this to the engine.
    this.projectMinWidth = 1;
    this.projectMinHeight = 1;
    this.projectMinFramerate = 1;

    // Create presets.
    this.presets = [
      {
        name: "Default",
        width: 1920,
        height: 1080
      },
      {
        name: "Original",
        width: 720,
        height: 480
      },
      {
        name: "Square",
        width: 1080,
        height: 1080
      },
      {
        name: "720p",
        width: 1280,
        height: 720
      },
      {
        name: "Vertical",
        width: 1080,
        height: 1920
      },
      {
        name: "HD Ready",
        width: 854,
        height: 480
      }
    ]

    this.state = {
      name: this.props.project.name,
      width: this.props.project.width,
      height: this.props.project.height,
      framerate: this.props.project.framerate,
      backgroundColor: this.props.project.backgroundColor.rgba,
      preset: this.getPreset(this.props.project.width, this.props.project.height),
    }
  }

  componentDidUpdate = (prevProps) => {
    let values = ['name', 'width', 'height', 'framerate', 'backgroundColor'];
    let different = false;
    values.forEach((value) => {
      if (prevProps.project[value] !== this.props.project[value]) {
        different = true;
      }
    });

    if (different) {
      this.reset();
    }
  }

  getPreset = (width, height) => {
    let possiblePreset = this.presets.find(preset => preset.width === width);
    if (possiblePreset && possiblePreset.height === height) {
      return possiblePreset.name;
    } else {
      return "Custom";
    }
  }

  setPreset = (width, height) => {
    this.setState({
      preset: this.getPreset(width, height)
    });
  }

  changeProjectName = (value) => {
    this.setState({
      name: value,
    });
  }

  changeProjectWidth = (widthAsNumber) => {
    let cleanWidthAsNumber = (!widthAsNumber) ? this.projectMinWidth : Math.max(this.projectMinWidth, widthAsNumber);
    this.setState({
      width: cleanWidthAsNumber,
    });

    this.setPreset(cleanWidthAsNumber, this.state.height);
  }

  changeProjectHeight = (heightAsNumber) => {
    let cleanHeightAsNumber = (!heightAsNumber) ? this.projectMinHeight : Math.max(this.projectMinHeight, heightAsNumber);
    this.setState({
      height: cleanHeightAsNumber,
    });

    this.setPreset(this.state.width, cleanHeightAsNumber);
  }

  changeProjectFramerate = (framerateAsNumber) => {
    let cleanFramerateAsNumber = (!framerateAsNumber) ? this.projectMinFramerate : Math.max(this.projectMinFramerate, framerateAsNumber);
    this.setState({
      framerate: cleanFramerateAsNumber
    });
  }

  changeProjectBackgroundColor = (color) => {
    this.setState({
      backgroundColor: color,
    });
  }

  isBackgroundTransparent = () => {
    var c = this.state.backgroundColor;
    if (!c) return false;
    if (typeof c === 'string') {
      var m = c.match(/rgba?\(([^)]+)\)/i);
      if (m) {
        var parts = m[1].split(',').map(function (s) { return s.trim(); });
        if (parts.length >= 4) return parseFloat(parts[3]) < 0.01;
        return false;
      }
      return false;
    }
    if (typeof c.a === 'number') return c.a < 0.01;
    return false;
  }

  toggleTransparentBackground = () => {
    var c = this.state.backgroundColor;
    var r = 255, g = 255, b = 255;
    if (typeof c === 'string') {
      var m = c.match(/rgba?\(([^)]+)\)/i);
      if (m) {
        var parts = m[1].split(',').map(function (s) { return parseFloat(s.trim()); });
        r = parts[0]; g = parts[1]; b = parts[2];
      }
    } else if (c && typeof c === 'object') {
      r = c.r !== undefined ? c.r : r;
      g = c.g !== undefined ? c.g : g;
      b = c.b !== undefined ? c.b : b;
      if (r <= 1 && g <= 1 && b <= 1) {
        r = Math.round(r * 255); g = Math.round(g * 255); b = Math.round(b * 255);
      }
    }
    var nextA = this.isBackgroundTransparent() ? 1 : 0;
    var next = 'rgba(' + Math.round(r) + ', ' + Math.round(g) + ', ' + Math.round(b) + ', ' + nextA + ')';
    this.setState({ backgroundColor: next });
  }

  acceptProjectSettings = () => {
    let newSettings = {
      name: this.state.name === '' ? this.defaultName : this.state.name,
      width: this.state.width,
      height: this.state.height,
      backgroundColor: new window.Wick.Color(this.state.backgroundColor),
      framerate: this.state.framerate,
    }

    this.props.updateProjectSettings(newSettings);
    this.props.toggle && this.props.toggle();
  }

  reset = () => {
    this.setState({
      name: this.props.project.name,
      width: this.props.project.width,
      height: this.props.project.height,
      framerate: this.props.project.framerate,
      backgroundColor: this.props.project.backgroundColor.rgba,
      preset: this.getPreset(this.props.project.width, this.props.project.height)
    });
  }

  resetAndToggle = () => {
    this.reset();
    if (this.props.toggle) this.props.toggle();
  }

  renderNameObject = () => {
    return (
      <div className={classNames("project-setting-element", this.props.isMobile && "mobile")}>
        <label htmlFor="project name" className="project-settings-property-label">
          Name
        </label>
        <div className="project-settings-property-container">
          <WickInput
              id="project name"
              type="text"
              value={this.state.name}
              placeholder={this.defaultName}
              onChange={this.changeProjectName}
            />
        </div>
      </div>
    );
  }

  renderFramerateObject = () => {
    return (
      <div className={classNames("project-setting-element", this.props.isMobile && "mobile")}>
        <label htmlFor="project framerate" className="project-settings-property-label">
        Framerate (FPS)
        </label>
        <div className="project-settings-property-container">
          <WickInput
          id="project framerate"
          type="numeric"
          min={this.projectMinFramerate}
          value={this.state.framerate}
          onChange={this.changeProjectFramerate} />
        </div>
      </div>
    );
  }
  
  renderWidthObject = () => {
    return (
      <div className={classNames("project-setting-element", this.props.isMobile && "mobile")}>
        <div className="project-settings-property-container project-settings-size-input-container">
          <span>
            <label htmlFor="project width" className="project-settings-property-label">
              Width (px)
            </label>
            <WickInput
            id="project width"
            type="numeric"
            min={this.projectMinWidth}
            value={this.state.width}
            onChange = {this.changeProjectWidth}
            className="project-settings-size-input" 
            />
          </span>
          <span><div className="project-settings-split">x</div></span>
          <span>
            <label htmlFor="project height" className="project-settings-property-label">
              Height (px)
            </label>
            <WickInput
              id="project height"
              type="numeric"
              min={this.projectMinHeight}
              value={this.state.height}
              onChange={this.changeProjectHeight}
              className="project-settings-size-input" 
            />
          </span>
        </div>
      </div>
    );
  }

  renderSizeObjectMobile = () => {
    return (
      <div className={classNames("project-setting-element", "mobile")}>
        <div className="project-settings-property-container project-settings-size-input-container mobile">
          <label htmlFor="projectWidth" className="project-settings-property-label mobile-size">
            Width (px)
          </label>
          <WickInput
            id="projectWidth"
            type="numeric"
            min={this.projectMinWidth}
            value={this.state.width}
            onChange = {this.changeProjectWidth}
            className="project-settings-size-input" />
        </div>
        <div className="project-settings-property-container project-settings-size-input-container mobile">
          <label htmlFor="projectHeight" className="project-settings-property-label mobile-size">
            Height (px)
          </label>
          <WickInput
            id="projectHeight"
            type="numeric"
            min={this.projectMinHeight}
            value={this.state.height}
            onChange={this.changeProjectHeight}
            className="project-settings-size-input" />
        </div>
      </div>
    );
  }

  renderSizeObject = () => {
    return (
      <div className={classNames("project-setting-element", this.props.isMobile && "mobile")}>
        <div className="project-settings-property-container project-settings-size-input-container">
          <span>
            <label htmlFor="project width" className="project-settings-property-label">
              Width (px)
            </label>
            <WickInput
            id="project width"
            type="numeric"
            min={this.projectMinWidth}
            value={this.state.width}
            onChange = {this.changeProjectWidth}
            className="project-settings-size-input" 
            />
          </span>
          <span><div className="project-settings-split">x</div></span>
          <span>
            <label htmlFor="project height" className="project-settings-property-label">
              Height (px)
            </label>
            <WickInput
              id="project height"
              type="numeric"
              min={this.projectMinHeight}
              value={this.state.height}
              onChange={this.changeProjectHeight}
              className="project-settings-size-input" 
            />
          </span>
        </div>
      </div>
    );
  }

  renderBackgroundColorObject = () => {
    return (
      <div className={classNames("project-setting-element", this.props.isMobile && "mobile")}>
        <label htmlFor="project-background-color-picker" className="project-settings-property-label">
          Background Color
        </label>
        <div className="project-settings-property-container">
          <WickInput
            type="color"
            id="project-background-color-picker"
            disableAlpha={false}
            placement={'bottom'}
            color={this.state.backgroundColor}
            onChange={this.changeProjectBackgroundColor}
            colorPickerType={this.props.colorPickerType}
            changeColorPickerType={this.props.changeColorPickerType}
            updateLastColors={this.props.updateLastColors}
            lastColorsUsed={this.props.lastColorsUsed} />
        </div>
        <div className="project-settings-property-container" style={{marginTop: '8px'}}>
          <WickInput
            type="checkbox"
            id="project-background-transparent"
            label="Transparent background"
            checked={this.isBackgroundTransparent()}
            onChange={this.toggleTransparentBackground}
          />
        </div>
      </div>
    );
  }

  selectPreset = (preset) => {
    this.setState({
      width: preset.width,
      height: preset.height,
      preset: preset.name,
    });
  }

  renderPresetBoxes = () => {
    return (
      <div className="preset-boxes">
        {this.presets.map((preset,i) => {
          return (
            <ActionButton
            buttonProps={{"aria-labelledby": "resolution-presets"}}
            key={"preset" + i}
            className="project-settings-modal-preset"
            text={preset.name}
            action={() => this.selectPreset(preset)}
            color={this.state.preset === preset.name ? 'green' : 'tool'}
            />
          )
        })}
      </div>
    );
  }

  renderPresets = () => {
    return (
      <div className={classNames("project-setting-element", this.props.isMobile && "mobile")}>
        <label id="resolution-presets" className="project-settings-property-label">Resolution Presets</label>
        <div className="project-settings-presets-container">
          <div className="project-settings-presets-body-container">
            {this.renderPresetBoxes()}
          </div>
        </div>
      </div>
    );
  }

  renderPresetsMobile = () => {
    return (
      <div className={classNames("project-setting-element", "mobile")}>
        <label id="resolution-presets" className="project-settings-property-label">Resolution Presets</label>
        <div className="project-settings-presets-container">
          <div className="project-settings-presets-body-container">
            {this.renderPresetBoxes()}
          </div>
        </div>
      </div>
    );
  }

  renderDesktop = () => {
    return (
        <div id="project-settings-interior-content">
          <div id="project-settings-modal-body">
            <div className="project-settings-modal-row">
              {this.renderNameObject()}
              {this.renderBackgroundColorObject()}
            </div>
            <div className="project-settings-modal-row">
              {this.renderSizeObject()}
              {this.renderFramerateObject()}
            </div>
            <div className="project-settings-modal-row">
              {this.renderPresets()}
            </div>
          </div>
          <div id="project-settings-modal-footer">
            <div className="project-settings-modal-cancel">
                <ActionButton
                  className="project-settings-modal-button"
                  color='gray'
                  action={this.resetAndToggle}
                  text="Cancel"
                  />
              </div>
              <div className="project-settings-modal-accept">
                <ActionButton
                  className="project-settings-modal-button"
                  color='green'
                  action={this.acceptProjectSettings}
                  text="Apply"
                  />
              </div>
          </div>
        </div>
    );
  }

  renderMobile = () => {
    return (
      <div id="project-settings-interior-content">
        <div id="project-settings-modal-body">
          <div className="project-settings-modal-row">
            {this.renderNameObject()}
          </div>
          <div className="project-settings-modal-row">
            {this.renderBackgroundColorObject()}
          </div>
          <div className="project-settings-modal-row">
            {this.renderFramerateObject()}
          </div>
          <div className="project-settings-modal-row">
            {this.renderPresetsMobile()}
          </div>
          <div className="project-settings-modal-row">
            {this.renderSizeObjectMobile()}
          </div>
        </div>
        <div id="project-settings-modal-footer">
          <div className="project-settings-modal-cancel mobile">
              <ActionButton
                className="project-settings-modal-button"
                color='gray'
                action={this.resetAndToggle}
                text="Cancel"
                />
            </div>
            <div className="project-settings-modal-accept mobile">
              <ActionButton
                className="project-settings-modal-button"
                color='green'
                action={this.acceptProjectSettings}
                text="Apply"
                />
            </div>
        </div>
      </div>
    );
  }

  render() {
    if (this.props.isMobile) {
      return this.renderMobile();
    } else {
      return this.renderDesktop();
    }
  }
}

export default ProjectSettings
