// Custom UI theme: sets CSS variables on <html>, saved in localStorage.
const KEY = 'didy-editor-theme';

// Purple modern default (Didy)
export const DEFAULT_THEME = {
  primary: '#241833',    // main panels
  secondary: '#342448',  // secondary panels
  modal: '#2e2040',      // popups / modals
  text: '#F3ECFF',
  accent: '#B26BFF',     // buttons, highlights
};

function clamp (n) { return Math.max(0, Math.min(255, Math.round(n))); }

function shade (hex, amount) { // amount -1..1 (negative = darker, positive = lighter)
  var n = parseInt(hex.replace('#', ''), 16);
  var r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  var t = amount < 0 ? 0 : 255, a = Math.abs(amount);
  return '#' + [r, g, b].map(c => clamp(c + (t - c) * a).toString(16).padStart(2, '0')).join('');
}

function loadBool(key, defaultValue) {
  try {
    var v = localStorage.getItem(key);
    if (v === null || v === undefined) return defaultValue;
    return v !== 'false';
  } catch (e) {
    return defaultValue;
  }
}

/** Apply saved Didy UI preference classes (grid, shadow, contrast, large previews). */
export function applyDidyUIPrefs () {
  try {
    var root = document.documentElement;
    root.classList.toggle('didy-stage-shadow', loadBool('didy-show-stage-shadow', true));
    root.classList.toggle('didy-high-contrast', loadBool('didy-high-contrast-ui', false));
    root.classList.toggle('didy-show-grid', loadBool('didy-show-grid', false));
    root.classList.toggle('didy-large-asset-previews', loadBool('didy-large-asset-previews', false));
    root.classList.toggle('didy-transparency-checker', loadBool('didy-transparency-checkerboard', true));
  } catch (e) {}
}

export function applyTheme (theme) {
  var t = Object.assign({}, DEFAULT_THEME, theme || {});
  var r = document.documentElement.style;
  r.setProperty('--ed-primary', t.primary);
  r.setProperty('--ed-outline', shade(t.primary, -0.4));
  r.setProperty('--ed-secondary', t.secondary);
  r.setProperty('--ed-tertiary', shade(t.secondary, 0.12));
  r.setProperty('--ed-modal-gray', t.modal);
  r.setProperty('--ed-modal-dark', shade(t.modal, -0.45));
  r.setProperty('--ed-text', t.text);
  r.setProperty('--ed-accent', t.accent);
  r.setProperty('--ed-accent-dark', shade(t.accent, -0.2));
  r.setProperty('--ed-accent-light', shade(t.accent, 0.2));
  applyDidyUIPrefs();
}

export function loadTheme () {
  try { return Object.assign({}, DEFAULT_THEME, JSON.parse(localStorage.getItem(KEY)) || {}); }
  catch (e) { return Object.assign({}, DEFAULT_THEME); }
}

export function saveTheme (theme) {
  try { localStorage.setItem(KEY, JSON.stringify(theme)); } catch (e) {}
}

export function resetTheme () {
  try { localStorage.removeItem(KEY); } catch (e) {}
  applyTheme(DEFAULT_THEME);
}

// Apply on module load so prefs stick after refresh
try {
  applyTheme(loadTheme());
} catch (e) {}
