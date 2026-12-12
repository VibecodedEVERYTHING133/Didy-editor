/**
 * Helpers for the "group SVG parts" screen shown when an SVG is added to the canvas.
 * Works on a live (rendered) <svg> element so transforms and inherited styles can be baked in.
 */
const NS = 'http://www.w3.org/2000/svg';

const SHAPE_TAGS = ['path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'text', 'image', 'use'];
const NON_DRAWN = ['defs', 'metadata', 'title', 'desc', 'style', 'namedview', 'clipPath', 'mask', 'symbol',
  'linearGradient', 'radialGradient', 'pattern', 'marker', 'filter', 'script'];
const BAKED_STYLES = ['fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width', 'stroke-opacity',
  'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit', 'stroke-dasharray',
  'font-family', 'font-size', 'font-weight', 'font-style', 'text-anchor'];

export const GROUP_COLORS = ['#ff3b3b', '#2f6bff', '#00c2c7', '#ff9f1c', '#b14bff', '#2ecc71', '#ff4fa3', '#9aa300'];

export function decodeSVGSource (src) {
  if (!src || typeof src !== 'string') return null;
  if (src.indexOf('data:') !== 0) return null;
  var comma = src.indexOf(',');
  var header = src.slice(0, comma), payload = src.slice(comma + 1);
  try {
    if (/;base64/i.test(header)) {
      var raw = atob(payload);
      try { return new TextDecoder('utf-8').decode(Uint8Array.from(raw, c => c.charCodeAt(0))); }
      catch (e) { return raw; }
    }
    return decodeURIComponent(payload);
  } catch (e) { return null; }
}

export function encodeSVGSource (text) {
  return 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(text)));
}

export function makeIdentifier (name, fallback) {
  var id = String(name || '').trim().replace(/[^A-Za-z0-9_$]/g, '_');
  if (!id) id = fallback || 'part';
  if (/^[0-9]/.test(id)) id = '_' + id;
  return id;
}

function ln (el) { return el.localName; }
function inNonDrawn (el, root) {
  for (var n = el.parentNode; n && n !== root; n = n.parentNode) {
    if (n.nodeType === 1 && NON_DRAWN.indexOf(ln(n)) !== -1) return true;
  }
  return false;
}
function drawableChildren (el) {
  return Array.prototype.filter.call(el.children, c => NON_DRAWN.indexOf(ln(c)) === -1 &&
    (ln(c) === 'g' || SHAPE_TAGS.indexOf(ln(c)) !== -1));
}

/**
 * Finds the drawable leaf elements of a live svg and any groups that already exist.
 * Returns { leaves: Element[], groups: [{name, idx: number[]}] }
 */
export function analyze (svg) {
  var container = svg;
  for (var guard = 0; guard < 10; guard++) {
    var kids = drawableChildren(container);
    if (kids.length === 1 && ln(kids[0]) === 'g') container = kids[0];
    else if (kids.length > 0 && kids.every(k => ln(k) === 'g' && k.getAttribute('inkscape:groupmode') === 'layer')) {
      var flat = [];
      kids.forEach(k => { flat = flat.concat(drawableChildren(k)); });
      container = { children: flat, _flat: true };
      break;
    } else break;
  }

  var tops = container._flat ? container.children : drawableChildren(container);
  var leaves = [], groups = [];
  var gCount = 0;

  function leavesOf (el) {
    var out = [];
    (function walk (n) {
      Array.prototype.forEach.call(n.children, c => {
        if (NON_DRAWN.indexOf(ln(c)) !== -1) return;
        if (ln(c) === 'g') walk(c); else if (SHAPE_TAGS.indexOf(ln(c)) !== -1) out.push(c);
      });
    })(el);
    return out;
  }

  tops.forEach(t => {
    if (ln(t) === 'g') {
      var ls = leavesOf(t);
      if (ls.length === 0) return;
      var idx = ls.map(l => { leaves.push(l); return leaves.length - 1; });
      gCount++;
      groups.push({
        name: makeIdentifier(t.getAttribute('id') || t.getAttribute('inkscape:label'), 'Group' + gCount),
        idx: idx,
      });
    } else {
      leaves.push(t);
    }
  });

  return { leaves: leaves, groups: groups };
}

function ancestorMatrix (leaf, root) {
  var total = new DOMMatrix();
  for (var n = leaf; n && n !== root && n.nodeType === 1; n = n.parentNode) {
    var t = n.transform && n.transform.baseVal && n.transform.baseVal.numberOfItems ? n.transform.baseVal.consolidate() : null;
    if (t) total = new DOMMatrix([t.matrix.a, t.matrix.b, t.matrix.c, t.matrix.d, t.matrix.e, t.matrix.f]).multiply(total);
  }
  return total;
}

function ancestorOpacity (leaf, root) {
  var o = 1;
  for (var n = leaf; n && n !== root && n.nodeType === 1; n = n.parentNode) {
    var v = parseFloat(getComputedStyle(n).opacity);
    if (!isNaN(v)) o *= v;
  }
  return o;
}

/**
 * Copy of a leaf with its full transform and inherited styles baked in, so it can be moved to any group.
 */
export function bakeLeaf (leaf, root) {
  var clone = leaf.cloneNode(true);
  var m = ancestorMatrix(leaf, root);
  clone.setAttribute('transform', 'matrix(' + [m.a, m.b, m.c, m.d, m.e, m.f].join(' ') + ')');
  var cs = getComputedStyle(leaf);
  var css = BAKED_STYLES.map(p => cs.getPropertyValue(p) ? p + ':' + cs.getPropertyValue(p) : '').filter(Boolean);
  var op = ancestorOpacity(leaf, root);
  if (op !== 1) css.push('opacity:' + op);
  ['filter', 'cursor', 'pointer-events'].forEach(prop => clone.style.removeProperty(prop));
  var existing = clone.getAttribute('style');
  clone.setAttribute('style', (existing ? existing + ';' : '') + css.join(';'));
  // Prevent SVG clip/mask from becoming a hard crop box on the stage
  clone.removeAttribute('clip-path');
  clone.removeAttribute('mask');
  clone.querySelectorAll('[clip-path], [mask]').forEach(function (el) {
    el.removeAttribute('clip-path');
    el.removeAttribute('mask');
  });
  return clone;
}

function sharedDefs (root) {
  var defs = document.createElementNS(NS, 'defs');
  Array.prototype.forEach.call(root.querySelectorAll('*'), el => {
    if (NON_DRAWN.indexOf(ln(el)) === -1) return;
    // Skip clip/mask definitions — they crop parts when moved off the original box
    if (['metadata', 'title', 'desc', 'namedview', 'script', 'clipPath', 'mask'].indexOf(ln(el)) !== -1) return;
    if (inNonDrawn(el, root)) return;
    defs.appendChild(el.cloneNode(true));
  });
  return defs;
}

function svgShell (root) {
  var svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('xmlns', NS);
  svg.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
  ['viewBox', 'width', 'height'].forEach(a => { if (root.getAttribute(a)) svg.setAttribute(a, root.getAttribute(a)); });
  svg.appendChild(sharedDefs(root));
  return svg;
}

/** Standalone mini-svg (string) showing one part, for thumbnails. */
export function thumbnailMarkup (leaf, root) {
  var svg = svgShell(root);
  svg.removeAttribute('width'); svg.removeAttribute('height');
  if (!svg.getAttribute('viewBox') && root.getBBox) {
    try { var b = root.getBBox(); svg.setAttribute('viewBox', [b.x, b.y, b.width, b.height].join(' ')); } catch (e) {}
  }
  svg.appendChild(bakeLeaf(leaf, root));
  return new XMLSerializer().serializeToString(svg);
}

/**
 * Builds the final svg text: each group becomes a <g id="name">, loose parts stay as individual shapes.
 * groups: [{name, idx: number[]}]
 */
export function buildGroupedSVG (root, leaves, groups) {
  var svg = svgShell(root);
  var leafGroup = {};
  groups.forEach((g, gi) => g.idx.forEach(i => { leafGroup[i] = gi; }));
  var emitted = {};

  leaves.forEach((leaf, i) => {
    var gi = leafGroup[i];
    if (gi === undefined) {
      svg.appendChild(bakeLeaf(leaf, root));
    } else if (!emitted[gi]) {
      emitted[gi] = true;
      var g = document.createElementNS(NS, 'g');
      g.setAttribute('id', groups[gi].name);
      groups[gi].idx.slice().sort((a, b) => a - b).forEach(j => g.appendChild(bakeLeaf(leaves[j], root)));
      svg.appendChild(g);
    }
  });
  return new XMLSerializer().serializeToString(svg);
}
