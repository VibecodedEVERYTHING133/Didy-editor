/*
 * Copyright I don't know
 */

import React, { Component } from 'react';

import './_inspectorframepicker.scss';

import WickInput from 'Editor/Util/WickInput/WickInput';
import InspectorFrameButton from './InspectorFrameButton/InspectorFrameButton';
import { getLipSyncMode, setLipSyncMode } from 'Editor/Util/poseKey';

class InspectorFramePicker extends Component {
    constructor(props) {
        super(props);
        this.state = {
            showFramePicker: false
        };
        this.project = this.props.project;
    }
    get getActive() { return this.props.getActive; }
    get onChange() { return this.props.onChange; }
    fetchSVGs() {
        let selectClip = this.props.clip || this.project.selection.getSelectedObject();
        if (!selectClip || !selectClip.timeline) return [];
        let layers = selectClip.timeline.layers;
        let visibleLayers = layers.filter(layer => !layer.hidden);
        visibleLayers.reverse();
        
        let frameBounds = [];
        visibleLayers.forEach(layer => {
            layer.frames.forEach(frame => {
                frameBounds[frame.start] = true;
                frameBounds[frame.end + 1] = true;
            });
        });
        frameBounds.pop();

        let clipFrameImages = [];
        frameBounds.forEach((isFrameChange, index) => {
            let layerFrameSVGContent = '';
            let svgBounds;
            visibleLayers.forEach(layer => {
                let frame = layer.getFrameAtPlayheadPosition(index);
                if (!frame) return;
                let framePath = frame.view.objectsLayer;
                if (!svgBounds) svgBounds = framePath.bounds;
                else svgBounds = svgBounds.unite(framePath.bounds);

                let frameSVG = framePath.exportSVG({asString: true});
                layerFrameSVGContent += frameSVG;
            });

            let viewBox = `viewBox="${svgBounds.x} ${svgBounds.y} ${svgBounds.width} ${svgBounds.height}"`;
            let layerFrameSVG = `<svg version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ${viewBox}>${layerFrameSVGContent}</svg>`

            let encodedFrame = window.btoa(layerFrameSVG);
            clipFrameImages.push([`data:image/svg+xml;base64,${encodedFrame}`, index]);
        });

        return clipFrameImages.map(item => [(<img src={item[0]} alt="" />), item[1]]);
    }

    render() {
        let switchFramePicker = previous => {
            return {showFramePicker: !previous.showFramePicker};
        }

        let frameButtons = this.fetchSVGs().map((item) => {
            return (<InspectorFrameButton label={item[1]} key={item[1]} onClick={() => this.onChange(item[1])} isActive={this.getActive() === item[1]}>{item[0]}</InspectorFrameButton>);
        });
        return (
            <div className="inspector-item">
                <WickInput type="button" className="wick-frame-picker-switch"
                onClick={
                    () => this.setState(switchFramePicker)
                }>
                    Toggle Frame Picker
                </WickInput>
                {this.state.showFramePicker &&
                <label className="wick-frame-picker-lipsync" style={{display: 'block', margin: '6px 0', fontSize: 13}}>
                    <input type="checkbox" checked={getLipSyncMode()}
                        onChange={(e) => { setLipSyncMode(e.target.checked); this.forceUpdate(); }} />
                    {' '}Lip-sync mode: each pick makes a keyframe at the playhead, then steps forward
                </label>
                }
                {this.state.showFramePicker &&
                <div className="wick-frame-picker-button-container">
                    {frameButtons}
                    <div className="wick-frame-picker-disabled"
                        style={{display: this.props.isSingleFrame ? "none" : "", pointerEvents: "none", background: "transparent", color: "inherit", opacity: 0.7, position: "static", fontSize: 12}}>
                        Picking a pose switches this clip to "Single Frame".
                    </div>
                </div>
                }
            </div>
        );
    }
}

export default InspectorFramePicker