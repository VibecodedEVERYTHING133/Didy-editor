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
import { DragSource } from 'react-dnd';
import './_asset.scss';
import DragDropTypes from 'Editor/DragDropTypes.js';
import ToolIcon from 'Editor/Util/ToolIcon/ToolIcon';
import ActionButton from 'Editor/Util/ActionButton/ActionButton';

var classNames = require('classnames');

const assetSource = {
  beginDrag(props, monitor, component) {
    // Return the data describing the dragged item
    let info = {
      uuid : props.asset.uuid,
    }

    return info;
  },
}

/**
 * Specifies which props to inject into your component.
 */
function collect(connect, monitor) {
  return {
    connectDragSource: connect.dragSource(),
  }
}

class Asset extends Component {
  getIcon(classname) {
    if (classname === "ImageAsset") {
      return "image";
    } else if (classname === "SoundAsset") {
      return "sound";
    } else if (classname === "ClipAsset") {
      return "clip";
    } else if (classname === "ButtonAsset") {
      return "button";
    } else if (classname === "FontAsset") {
      return "font"
    } else if (classname === "SVGAsset") {
      return "image"
    }  else {
      return "asset";
    }
  }

  canShowPreview() {
    // Honor Settings → Editor → Show asset previews (default: on)
    try {
      var stored = localStorage.getItem('didy-show-asset-previews');
      if (stored === 'false') return false;
    } catch (e) {}
    var classname = this.props.asset && this.props.asset.classname;
    return classname === 'ImageAsset' || classname === 'SVGAsset';
  }

  renderAssetIcon() {
    var asset = this.props.asset;
    var src = asset && asset.src;
    if (this.canShowPreview() && src) {
      return (
        <img
          className="asset-preview-thumb"
          src={src}
          alt=""
          draggable={false}
        />
      );
    }
    return <ToolIcon className="asset-icon" name={this.getIcon(asset.classname)}/>;
  }

  renderAddButton = () => {
    if (this.props.asset.classname === 'SoundAsset') {
      return <span className="asset-button add">
          <ActionButton classsName="add" color="green" text="Add to Frame" action={() => this.props.addSoundToActiveFrame(this.props.asset)}/>
        </span>
    } else {
      return  <span className="asset-button add">
        <ActionButton classsName="add" color="green" text="Add to Canvas" action={this.addToCanvas}/>
      </span>
    }
  }

  addToCanvas = () => {
    let draggedItem = this.props.asset;
    if(draggedItem.files && draggedItem.files.length > 0) {
      // Dropped a file from native filesystem
      if(draggedItem.files[0].name.endsWith('.wick')) {
        // Wick Project (.wick file)
        var file = draggedItem.files[0];
        this.props.importProjectAsWickFile(file);
      } else {
        // Assets (images, sounds, etc)
        this.props.createAssets(draggedItem.files, []);
      }
    } else {
      // Dropped an asset from the asset library — place at canvas center
      var project = (this.props.asset && this.props.asset.project) || window.editor && window.editor.project;
      var cx = project && isFinite(project.width) ? project.width / 2 : 0;
      var cy = project && isFinite(project.height) ? project.height / 2 : 0;
      this.props.createImageFromAsset(draggedItem.uuid, cx, cy, true);
    }
  }

  deleteAsset = () => {
    var confirmDelete = true;
    try {
      var stored = localStorage.getItem('didy-confirm-delete-asset');
      if (stored === 'false') confirmDelete = false;
    } catch (e) {}

    var name = (this.props.asset && this.props.asset.name) || 'this asset';
    if (confirmDelete) {
      var ok = window.confirm('Delete "' + name + '" from the Asset Library?');
      if (!ok) return;
    }

    this.props.clearSelection();
    this.props.selectObjects([this.props.asset]);
    this.props.deleteSelectedObjects();
  }

  render() {
    // These props are injected by React DnD, as defined by the `collect` function above:
    const { connectDragSource } = this.props;

    return connectDragSource (
      <div className={classNames("asset-item", {"asset-selected": this.props.isSelected})}>
      <button 
        className="select"
        onClick={this.props.onClick}>
        <div className="asset-name-text">
          <span className="asset-icon-wrap">{this.renderAssetIcon()}</span>
          <span className="asset-filename">{this.props.asset.name}</span>
        </div>
      </button>
      {this.props.isSelected &&
      <div className="asset-buttons-container">
        {this.renderAddButton()}
        <span className="asset-button delete">
          <ActionButton 
            classsName="delete" 
            color="red" 
            icon="delete-black" 
            action={this.deleteAsset}/>
        </span>
      </div>}
      </div>
    )
  }
}

export default DragSource(DragDropTypes.GET_ASSET_TYPE, assetSource, collect)(Asset)
