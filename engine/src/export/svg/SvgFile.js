/*
 * Copyright 2019 WICKLETS LLC
 *
 * This file is part of Wick Engine.
 *
 * Wick Engine is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * Wick Engine is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with Wick Engine.  If not, see <https://www.gnu.org/licenses/>.
 */

/**
 * Utility class for creating and parsing wickobject files.
 */
Wick.SVGFile = class {
    /**
     * Create SVG text from a file/blob/dataURL.
     * @param {Blob | string} svgFile - Blob or dataURL string
     * @param {function} callback - called with SVG text
     */
    static fromSVGFile(svgFile, callback) {
        try {
            if (typeof svgFile === 'string') {
                if (svgFile.indexOf('data:') === 0) {
                    svgFile = Wick.ExportUtils.dataURItoBlob(svgFile);
                } else if (svgFile.indexOf('<svg') !== -1 || svgFile.indexOf('<?xml') !== -1) {
                    // Already SVG markup
                    callback(svgFile);
                    return;
                } else {
                    svgFile = Wick.ExportUtils.dataURItoBlob(svgFile);
                }
            }

            var fr = new FileReader();
            fr.onerror = function () {
                console.error('SVGFile: FileReader error', fr.error);
                callback('');
            };
            fr.onload = function () {
                callback(fr.result);
            };
            fr.readAsText(svgFile);
        } catch (e) {
            console.error('SVGFile.fromSVGFile failed', e);
            callback('');
        }
    }

    /**
     * Create a wick file from the project.
     * @param {Wick.Timeline} timeline - the clip to create a wickobject file from
     * @param {function(string)} onError - Can be 'blob' or 'dataurl'.
     * @param {function(blob)} callback - function to call when done
     * @returns {Blob}
     */
    static toSVGFile(timeline, onError, callback) {
        var svgString = timeline.exportSVG(onError);
        var blob = new Blob([svgString], { type: 'image/svg+xml' });
        callback(blob);
        return blob;
    }
}
