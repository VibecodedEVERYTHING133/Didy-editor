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
import 'bootstrap/dist/css/bootstrap.min.css';
import Modal from 'react-modal';
import ActionButton from 'Editor/Util/ActionButton/ActionButton';

import './_welcomemessage.scss';
import didyWelcomeArt from 'resources/splash-screens/didyWelcomeArt';

import nightImageShort from 'resources/interface-images/blue_night_short.svg';

var classNames = require('classnames');

class WelcomeModal extends Component {
  constructor () {
    super();
    this.updates = [
      { title: 'FNF atlas export', detail: 'Sparrow, Multi-Sparrow, Packer, and Adobe Animate Texture Atlas (FlxAnimate), plus a Psych Engine character JSON.' },
      { title: 'Clips from SVG and video', detail: 'SVG groups become their own layers. Video keeps its audio in sync.' },
      { title: 'Property keyframes', detail: 'Position, Rotation, Scale, and Opacity can be keyed on their own tracks.' },
      { title: 'Modern timeline', detail: 'Purple modern look, or switch back to Classic in Settings \u2192 Editor.' },
      { title: 'Easing curves', detail: 'Preview how a tween moves, including a custom curve.' },
      { title: 'Clip file export', detail: 'Save a selected clip out as its own file.' },
    ];
  }


  dismissWelcome = () => {
    try { window.localStorage.skipWelcomeMessage_didy_v2 = '1'; } catch (e) {}
    if (this.props.toggle) this.props.toggle();
  }

  renderUpdates = (className) => {
    return (
      <ul className={classNames('updates-list', className)}>
        {this.updates.map((update, i) => {
          return (
            <li key={'update-' + i}>
              <strong>{update.title}</strong>
              <span>{update.detail}</span>
            </li>
          );
        })}
      </ul>
    );
  }

  renderMobileModal = (modalProps) => {
    return (
      <Modal
        {...modalProps}
        className="modal-body welcome-modal-mobile-body">
          <div className="welcome-modal-mobile-image-container">
            <img className="welcome-modal-mobile-image" alt="" src={didyWelcomeArt}/>
          </div>
          <div className="welcome-modal-mobile-content">
            <div className="welcome-modal-title small-modal">Didy Editor</div>
            <div className="welcome-modal-version small-modal">Wick Editor fork \u00b7 {this.props.editorVersion}</div>
            {this.renderUpdates('small-modal')}
          </div>
          <div id="welcome-modal-mobile-accept">
              <ActionButton
                className="welcome-modal-button"
                color='green'
                action={this.dismissWelcome}
                text="Try it"
              />
            </div>
      </Modal>
    );
  }

  renderDesktopModal = (modalProps) => {
    return (
      <Modal
      {...modalProps}
      className="modal-body welcome-modal-body">

        <div id="welcome-modal-interior-content">
          <div id="welcome-image-container" className="welcome-modal-main-container">
            <img id="welcome-image" alt="" src={didyWelcomeArt} />
          </div>
          <div id="welcome-message-container" className="modal-main-container">
            <div id="welcome-modal-title" className="welcome-modal-item">Didy Editor</div>
            <div id="welcome-modal-version" className="welcome-modal-item">A Wick Editor fork \u00b7 {this.props.editorVersion}</div>
            <div id="welcome-modal-subtitle" className="welcome-modal-item">What this fork adds</div>
            <div id="welcome-modal-message" className="welcome-modal-item">
              {this.renderUpdates()}
            </div>
            <div id="welcome-modal-footer">
              <div id="welcome-modal-accept">
                <ActionButton
                  className="welcome-modal-button"
                  color='green'
                  action={this.dismissWelcome}
                  text="Try it"
                  />
              </div>
            </div>
          </div>
        </div>
      </Modal>
    )
  }

  render() {
    let modalProps = {
      isOpen: this.props.open,
      toggle: this.dismissWelcome,
      onRequestClose: this.dismissWelcome,
      overlayClassName: "modal-overlay welcome-modal-overlay",
    };

    if (this.props.isMobile) {
      return this.renderMobileModal(modalProps);
    } else {
      return this.renderDesktopModal(modalProps);
    }
  }

}

export default WelcomeModal
