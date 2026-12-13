/**
 * Builds a Sparrow texture atlas (spritesheet .png + .xml), the format
 * Friday Night Funkin' (and many HaxeFlixel games) load characters from.
 *
 * frames:   array of loaded Image / canvas elements (all the same size)
 * segments: [{name, start, end}] with 0-based inclusive frame indexes
 */

function trimmedBounds(img, w, h) {
  var c = document.createElement('canvas');
  c.width = w; c.height = h;
  var ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0, w, h);
  var d = ctx.getImageData(0, 0, w, h).data;
  var minX = w, minY = h, maxX = -1, maxY = -1;
  for (var y = 0; y < h; y++) {
    for (var x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 0) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return {x: 0, y: 0, w: 1, h: 1, empty: true};
  return {x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1};
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function cleanAnimName(name) {
  // Sparrow animation names are used as "prefix" + 4 digits, keep them simple.
  return (name || 'Anim').replace(/[^A-Za-z0-9_ \-]/g, '').trim() || 'Anim';
}

export function buildSparrowAtlas(frames, segments, imageName, callback) {
  if (!frames.length) { callback(null); return; }
  var fw = frames[0].naturalWidth || frames[0].width;
  var fh = frames[0].naturalHeight || frames[0].height;

  var items = [];
  segments.forEach(function (seg) {
    var prefix = cleanAnimName(seg.name);
    for (var i = seg.start; i <= seg.end && i < frames.length; i++) {
      var b = trimmedBounds(frames[i], fw, fh);
      items.push({img: frames[i], b: b, name: prefix + String(i - seg.start).padStart(4, '0')});
    }
  });
  if (!items.length) { callback(null); return; }

  // Shelf packing.
  var pad = 2;
  var area = 0, maxW = 0;
  items.forEach(function (it) {
    area += (it.b.w + pad) * (it.b.h + pad);
    if (it.b.w + pad > maxW) maxW = it.b.w + pad;
  });
  var target = Math.max(maxW, Math.ceil(Math.sqrt(area) * 1.15));
  var sheetW = 1; while (sheetW < target) sheetW *= 2;
  if (sheetW > 4096) sheetW = Math.max(4096, maxW);
  var x = 0, y = 0, rowH = 0;
  items.forEach(function (it) {
    if (x + it.b.w + pad > sheetW) { x = 0; y += rowH; rowH = 0; }
    it.sx = x; it.sy = y;
    x += it.b.w + pad;
    if (it.b.h + pad > rowH) rowH = it.b.h + pad;
  });
  var sheetH = y + rowH;

  var canvas = document.createElement('canvas');
  canvas.width = sheetW; canvas.height = sheetH;
  var ctx = canvas.getContext('2d');
  var lines = ['<?xml version="1.0" encoding="utf-8"?>',
    '<TextureAtlas imagePath="' + esc(imageName) + '.png">'];
  items.forEach(function (it) {
    if (!it.b.empty) {
      ctx.drawImage(it.img, it.b.x, it.b.y, it.b.w, it.b.h, it.sx, it.sy, it.b.w, it.b.h);
    }
    lines.push('\t<SubTexture name="' + esc(it.name) + '" x="' + it.sx + '" y="' + it.sy +
      '" width="' + it.b.w + '" height="' + it.b.h +
      '" frameX="' + (-it.b.x) + '" frameY="' + (-it.b.y) +
      '" frameWidth="' + fw + '" frameHeight="' + fh + '"/>');
  });
  lines.push('</TextureAtlas>');

  canvas.toBlob(function (png) {
    callback({png: png, xml: lines.join('\n') + '\n', width: sheetW, height: sheetH, count: items.length});
  }, 'image/png');
}

const PSYCH_NAMES = {idle: 'idle', left: 'singLEFT', down: 'singDOWN', up: 'singUP', right: 'singRIGHT'};

/**
 * Psych Engine character .json for the exported atlas. Each animation uses the
 * xml prefix as its "name"; the in-game "anim" is mapped from Idle/Left/Down/Up/Right.
 */
export function buildPsychCharacterJSON(segments, imageName) {
  var anims = segments.map(function (seg) {
    var prefix = cleanAnimName(seg.name);
    var key = prefix.toLowerCase();
    return {
      anim: PSYCH_NAMES[key] || prefix.replace(/ /g, ''),
      name: prefix,
      fps: seg.fps || 24,
      loop: !!seg.loop,
      indices: [],
      offsets: [0, 0],
    };
  });
  return JSON.stringify({
    animations: anims,
    vocals_file: '',
    no_antialiasing: false,
    image: 'characters/' + imageName,
    position: [0, 0],
    healthicon: 'face',
    flip_x: false,
    healthbar_colors: [161, 161, 161],
    camera_position: [0, 0],
    sing_duration: 6.1,
    scale: 1,
    _editor_isPlayer: false,
  }, null, '\t');
}
