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

export var FORMATS = [
  {id: 'sparrow', label: 'Sparrow (.png + .xml) - FNF standard'},
  {id: 'multisparrow', label: 'Multi-Sparrow (several .png + .xml pages)'},
  {id: 'packer', label: 'Packer (.png + .txt)'},
  {id: 'animate', label: 'Adobe Animate Texture Atlas (FlxAnimate folder)'},
];

function packPages(items, maxSize) {
  var pad = 2;
  var pages = [];
  var page = null;
  function newPage() {
    page = {items: [], x: 0, y: 0, rowH: 0, w: 0};
    pages.push(page);
  }
  // Decide a page width from the total area (power of two, capped).
  var area = 0, maxW = 0;
  items.forEach(function (it) {
    area += (it.b.w + pad) * (it.b.h + pad);
    if (it.b.w + pad > maxW) maxW = it.b.w + pad;
  });
  var target = Math.max(maxW, Math.ceil(Math.sqrt(area) * 1.15));
  var sheetW = 1; while (sheetW < target) sheetW *= 2;
  sheetW = Math.min(sheetW, Math.max(maxSize, maxW));
  newPage();
  items.forEach(function (it) {
    if (page.x + it.b.w + pad > sheetW) { page.x = 0; page.y += page.rowH; page.rowH = 0; }
    if (page.y + it.b.h + pad > maxSize && page.items.length) { newPage(); }
    it.sx = page.x; it.sy = page.y; it.page = pages.length - 1;
    page.items.push(it);
    page.x += it.b.w + pad;
    if (it.b.h + pad > page.rowH) page.rowH = it.b.h + pad;
  });
  pages.forEach(function (pg) { pg.w = sheetW; pg.h = pg.y + pg.rowH; });
  return pages;
}

function renderPage(pg) {
  return new Promise(function (resolve) {
    var canvas = document.createElement('canvas');
    canvas.width = pg.w; canvas.height = pg.h;
    var ctx = canvas.getContext('2d');
    pg.items.forEach(function (it) {
      if (!it.b.empty) ctx.drawImage(it.img, it.b.x, it.b.y, it.b.w, it.b.h, it.sx, it.sy, it.b.w, it.b.h);
    });
    canvas.toBlob(resolve, 'image/png');
  });
}

function sparrowXML(pg, imageFile) {
  var lines = ['<?xml version="1.0" encoding="utf-8"?>', '<TextureAtlas imagePath="' + esc(imageFile) + '">'];
  pg.items.forEach(function (it) {
    lines.push('\t<SubTexture name="' + esc(it.name) + '" x="' + it.sx + '" y="' + it.sy +
      '" width="' + it.b.w + '" height="' + it.b.h +
      '" frameX="' + (-it.b.x) + '" frameY="' + (-it.b.y) +
      '" frameWidth="' + it.fw + '" frameHeight="' + it.fh + '"/>');
  });
  lines.push('</TextureAtlas>');
  return lines.join('\n') + '\n';
}

/**
 * Build the files for an atlas export.
 * format: 'sparrow' | 'multisparrow' | 'packer' | 'animate'
 * callback({files: [{path, data}], images: [imageBaseNames], count}) or null.
 */
export function exportAtlas(frames, segments, base, format, callback) {
  if (!frames.length) { callback(null); return; }
  var fw = frames[0].naturalWidth || frames[0].width;
  var fh = frames[0].naturalHeight || frames[0].height;
  var trim = format !== 'packer'; // the Packer format has no offset fields
  var items = [];
  segments.forEach(function (seg) {
    var prefix = cleanAnimName(seg.name);
    for (var i = seg.start; i <= seg.end && i < frames.length; i++) {
      var b = trim ? trimmedBounds(frames[i], fw, fh) : {x: 0, y: 0, w: fw, h: fh};
      items.push({img: frames[i], b: b, fw: fw, fh: fh, anim: prefix, idx: i - seg.start,
        name: prefix + String(i - seg.start).padStart(4, '0')});
    }
  });
  if (!items.length) { callback(null); return; }

  var maxSize = format === 'multisparrow' ? 2048 : 4096;
  var pages = packPages(items, maxSize);
  Promise.all(pages.map(renderPage)).then(function (blobs) {
    var files = [], images = [];
    if (format === 'sparrow' || format === 'multisparrow') {
      pages.forEach(function (pg, i) {
        var nm = (pages.length > 1 || format === 'multisparrow') && i > 0 ? base + (i + 1) : base;
        images.push(nm);
        files.push({path: nm + '.png', data: blobs[i]});
        files.push({path: nm + '.xml', data: sparrowXML(pg, nm + '.png')});
      });
    } else if (format === 'packer') {
      pages.forEach(function (pg, i) {
        var nm = i > 0 ? base + (i + 1) : base;
        images.push(nm);
        files.push({path: nm + '.png', data: blobs[i]});
        files.push({path: nm + '.txt', data: pg.items.map(function (it) {
          return it.name + ' = ' + it.sx + ' ' + it.sy + ' ' + it.b.w + ' ' + it.b.h;
        }).join('\n') + '\n'});
      });
    } else if (format === 'animate') {
      var prefix = base + '/';
      pages.forEach(function (pg, i) {
        var n = i + 1;
        files.push({path: prefix + 'spritemap' + n + '.png', data: blobs[i]});
        files.push({path: prefix + 'spritemap' + n + '.json', data: JSON.stringify({
          ATLAS: {SPRITES: pg.items.map(function (it) {
            return {SPRITE: {name: it.name, x: it.sx, y: it.sy, w: it.b.w, h: it.b.h, rotated: false}};
          })},
          meta: {app: 'Didy Editor', version: '1.0', image: 'spritemap' + n + '.png', format: 'RGBA8888',
            size: {w: pg.w, h: pg.h}, resolution: '1'},
        })});
      });
      // One layer; the first frame of each animation carries its name as a frame label.
      var frs = [];
      var t = 0;
      items.forEach(function (it) {
        var fr = {I: t, DU: 1, E: [{ASI: {N: it.name,
          M3D: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, it.b.x, it.b.y, 0, 1]}}]};
        if (it.idx === 0) fr.N = it.anim;
        frs.push(fr);
        t += 1;
      });
      var fps = (segments[0] && segments[0].fps) || 24;
      files.push({path: prefix + 'Animation.json', data: JSON.stringify({
        AN: {N: base, SN: base, TL: {L: [{LN: 'Layer_1', FR: frs}]}},
        SD: {S: []},
        MD: {FRT: fps},
      })});
    }
    callback({files: files, images: images, count: items.length});
  });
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

/**
 * Rig export for Adobe Animate Texture Atlas / FlxAnimate.
 * Every clip (limb) on the root timeline is rasterized ONCE into the spritemap,
 * and the animation (tweens included) is written as per-frame transforms.
 *
 * project:   the Wick project
 * frameCount: number of frames in the root timeline
 * segments:  [{name, start, end, fps}] (0-based inclusive)
 * callback(result | null)  null when the timeline has no clips to rig.
 */
export function exportAnimateRig(project, frameCount, segments, base, callback) {
  var paper = window.paper;
  var timeline = project.root.timeline;
  var oldPos = timeline.playheadPosition;
  var oldFocus = project.focus;
  project.history.saveSnapshot('before-rig-export');
  project.selection.clear();
  project.focus = project.root;

  var sprites = {};      // clip uuid -> sprite info
  var spriteList = [];
  var limbLayers = {};   // key -> {key, order, runs: []}
  var perFrame = [];

  function rasterize(clip) {
    var group = clip.view && clip.view.group;
    if (!group) return null;
    var g = group.clone({insert: false});
    g.matrix.reset();
    var bounds = g.bounds;
    if (!bounds || bounds.width < 1 || bounds.height < 1) return null;
    var raster = g.rasterize(72, false);
    var canvas = raster.canvas || raster.getCanvas && raster.getCanvas();
    if (!canvas) return null;
    var pv = clip.pivot || {x: 0, y: 0};
    return {
      img: canvas, ox: raster.bounds.x, oy: raster.bounds.y,
      pivotX: group.pivot ? group.pivot.x : (pv.x || 0), pivotY: group.pivot ? group.pivot.y : (pv.y || 0),
    };
  }

  try {
    for (var f = 1; f <= frameCount; f++) {
      timeline.playheadPosition = f;
      var layers = timeline.layers;
      layers.forEach(function (layer) {
        var fr = layer.getFrameAtPlayheadPosition(f);
        if (fr && fr.applyTweenTransforms) fr.applyTweenTransforms();
      });
      project.view.render();
      var rec = [];
      layers.forEach(function (layer, li) {
        var fr = layer.getFrameAtPlayheadPosition(f);
        if (!fr) return;
        var clips = fr.clips || [];
        clips.forEach(function (clip, ci) {
          var sp = sprites[clip.uuid];
          if (!sp) {
            var r = rasterize(clip);
            if (!r) return;
            sp = sprites[clip.uuid] = Object.assign(r, {
              name: (clip.identifier ? cleanAnimName(clip.identifier).replace(/ /g, '_') : 'limb') + '_' + spriteList.length,
            });
            spriteList.push(sp);
          }
          var m = new paper.Matrix(clip.transformation.matrix);
          var u = sp.ox - sp.pivotX, v = sp.oy - sp.pivotY;
          var key = li + ':' + ci;
          rec.push({
            key: key, order: li * 1000 + (999 - ci), sprite: sp,
            m: [m.a, m.b, m.c, m.d, m.tx + m.a * u + m.c * v, m.ty + m.b * u + m.d * v],
            layerName: (clip.identifier || ('Layer' + (li + 1))) + '_' + (ci + 1),
          });
        });
      });
      perFrame.push(rec);
    }
  } finally {
    project.history.loadSnapshot('before-rig-export');
    project.focus = oldFocus || project.root;
    project.root.timeline.playheadPosition = oldPos;
    project.view.render();
  }

  if (!spriteList.length) { callback(null); return; }

  // Build one Adobe layer per limb slot; merge identical consecutive frames.
  perFrame.forEach(function (rec, i) {
    rec.forEach(function (e) {
      var L = limbLayers[e.key] || (limbLayers[e.key] = {order: e.order, name: e.layerName, runs: []});
      var last = L.runs[L.runs.length - 1];
      var same = last && last.end === i - 1 && last.sprite === e.sprite &&
        last.m.every(function (x, k) { return Math.abs(x - e.m[k]) < 1e-6; });
      if (same) last.end = i;
      else L.runs.push({start: i, end: i, sprite: e.sprite, m: e.m});
    });
  });
  var layerList = Object.keys(limbLayers).map(function (k) { return limbLayers[k]; })
    .sort(function (a, b) { return a.order - b.order; });

  var items = spriteList.map(function (sp) {
    sp.b = {x: 0, y: 0, w: sp.img.width, h: sp.img.height};
    sp.fw = sp.b.w; sp.fh = sp.b.h;
    return sp;
  });
  var pages = packPages(items, 4096);
  Promise.all(pages.map(renderPage)).then(function (blobs) {
    var prefix = base + '/';
    var files = [];
    pages.forEach(function (pg, i) {
      var n = i + 1;
      files.push({path: prefix + 'spritemap' + n + '.png', data: blobs[i]});
      files.push({path: prefix + 'spritemap' + n + '.json', data: JSON.stringify({
        ATLAS: {SPRITES: pg.items.map(function (it) {
          return {SPRITE: {name: it.name, x: it.sx, y: it.sy, w: it.b.w, h: it.b.h, rotated: false}};
        })},
        meta: {app: 'Didy Editor', version: '1.0', image: 'spritemap' + n + '.png', format: 'RGBA8888',
          size: {w: pg.w, h: pg.h}, resolution: '1'},
      })});
    });
    var L = layerList.map(function (ly) {
      return {LN: ly.name, FR: ly.runs.map(function (r) {
        var m = r.m;
        return {I: r.start, DU: r.end - r.start + 1, E: [{ASI: {N: r.sprite.name,
          M3D: [m[0], m[1], 0, 0, m[2], m[3], 0, 0, 0, 0, 1, 0, m[4], m[5], 0, 1]}}]};
      })};
    });
    L.push({LN: 'Labels', FR: segments.map(function (s) {
      return {I: s.start, DU: Math.max(1, s.end - s.start + 1), N: cleanAnimName(s.name), E: []};
    })});
    var fps = (segments[0] && segments[0].fps) || project.framerate || 24;
    files.push({path: prefix + 'Animation.json', data: JSON.stringify({
      AN: {N: base, SN: base, TL: {L: L}},
      SD: {S: []},
      MD: {FRT: fps},
    })});
    callback({files: files, images: [], count: spriteList.length, limbs: layerList.length});
  });
}
