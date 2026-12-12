/*
 * Copyright 2020 WICKLETS LLC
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

Wick.ExportUtils = class {
    /**
     * Convert a data URI (base64 or URL-encoded) into a Blob.
     * @param {string} dataURI
     * @returns {Blob}
     */
    static dataURItoBlob(dataURI) {
        if (!dataURI || typeof dataURI !== 'string' || dataURI.indexOf(',') === -1) {
            return new Blob([], { type: 'application/octet-stream' });
        }

        var parts = dataURI.split(',');
        var header = parts[0];
        var data = parts.slice(1).join(',');
        var mimeMatch = header.match(/data:([^;,]+)/);
        var mimeString = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
        var isBase64 = /;base64/i.test(header);

        if (isBase64) {
            var byteString = atob(data);
            var ab = new ArrayBuffer(byteString.length);
            var ia = new Uint8Array(ab);
            for (var i = 0; i < byteString.length; i++) {
                ia[i] = byteString.charCodeAt(i);
            }
            return new Blob([ab], { type: mimeString });
        }

        // URL-encoded data URI (common for SVG)
        var text = decodeURIComponent(data);
        return new Blob([text], { type: mimeString });
    }
}
