/* ══════════════════════════════════════════════════════════════════════════
   UTIL — small honest helpers
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  window.SYN = window.SYN || {};

  var TAU = Math.PI * 2;
  var PI = Math.PI;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function inv(a, b, v) { return b === a ? 0 : (v - a) / (b - a); }
  function smooth(t) { t = clamp01(t); return t * t * (3 - 2 * t); }
  function smoother(t) { t = clamp01(t); return t * t * t * (t * (t * 6 - 15) + 10); }
  function easeOut(t) { t = clamp01(t); return 1 - Math.pow(1 - t, 3); }
  function easeOutQuart(t) { t = clamp01(t); return 1 - Math.pow(1 - t, 4); }
  function easeInOut(t) { t = clamp01(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeOutBack(t) {
    t = clamp01(t);
    var c = 1.5;
    return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
  }
  function pulse(t, sharp) {
    t = clamp01(t);
    return Math.pow(Math.sin(t * PI), sharp == null ? 2 : sharp);
  }
  function damp(a, b, lambda, dt) { return lerp(a, b, 1 - Math.exp(-lambda * dt)); }

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hashStr(s) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rr(rng, a, b) { return a + (b - a) * rng(); }
  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length) % arr.length]; }

  function hexToRgb(hex) {
    var s = String(hex || '#ffffff').trim();
    var m = s.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i);
    if (m) {
      return { r: clamp(Math.round(+m[1]), 0, 255), g: clamp(Math.round(+m[2]), 0, 255), b: clamp(Math.round(+m[3]), 0, 255) };
    }
    s = s.replace('#', '');
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    if (s.length === 8) s = s.slice(0, 6);
    var n = parseInt(s, 16);
    if (!isFinite(n)) return { r: 255, g: 255, b: 255 };
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  function rgba(hex, a) {
    var c = hexToRgb(hex);
    a = clamp01(a);
    return 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + a + ')';
  }
  function mixHex(h1, h2, t) {
    var a = hexToRgb(h1), b = hexToRgb(h2);
    t = clamp01(t);
    return 'rgb(' + Math.round(lerp(a.r, b.r, t)) + ',' + Math.round(lerp(a.g, b.g, t)) + ',' + Math.round(lerp(a.b, b.b, t)) + ')';
  }
  function lighten(hex, t) { return mixHex(hex, '#ffffff', t); }
  function darken(hex, t) { return mixHex(hex, '#05060d', t); }

  function roundRect(g, x, y, w, h, r) {
    r = Math.min(r == null ? 4 : r, Math.abs(w) / 2, Math.abs(h) / 2);
    g.beginPath();
    g.moveTo(x + r, y);
    g.lineTo(x + w - r, y);
    g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r);
    g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h);
    g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r);
    g.quadraticCurveTo(x, y, x + r, y);
    g.closePath();
  }
  function drawStar(g, x, y, spikes, outer, inner, rot) {
    var step = PI / spikes;
    g.beginPath();
    for (var i = 0; i < spikes * 2; i++) {
      var rad = i % 2 === 0 ? outer : inner;
      var a = (rot || 0) + i * step - PI / 2;
      g.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
    }
    g.closePath();
  }
  function softCircle(g, x, y, r, color, alpha) {
    if (r <= .1) return;
    var grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, rgba(color, alpha));
    grad.addColorStop(.42, rgba(color, alpha * .42));
    grad.addColorStop(1, rgba(color, 0));
    g.fillStyle = grad;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  }
  function glowLine(g, x1, y1, x2, y2, color, width, alpha) {
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.strokeStyle = rgba(color, alpha == null ? .55 : alpha);
    g.lineWidth = width == null ? 1 : width;
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.stroke();
    g.restore();
  }
  function wrapText(g, text, x, y, maxWidth, lineHeight) {
    var words = String(text).split(' ');
    var line = '';
    var lines = [];
    for (var i = 0; i < words.length; i++) {
      var probe = line ? line + ' ' + words[i] : words[i];
      if (g.measureText(probe).width > maxWidth && line) {
        lines.push(line);
        line = words[i];
      } else line = probe;
    }
    if (line) lines.push(line);
    for (var j = 0; j < lines.length; j++) g.fillText(lines[j], x, y + j * lineHeight);
    return y + (lines.length - 1) * lineHeight;
  }
  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }
  function pad(n, w) { n = String(n); while (n.length < w) n = '0' + n; return n; }

  function $id(id) { return document.getElementById(id); }
  function $q(sel, root) { return (root || document).querySelector(sel); }
  function $qa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function setText(node, txt) { if (node && node.textContent !== txt) node.textContent = txt; }
  function setClass(node, cls, on) { if (node) node.classList.toggle(cls, !!on); }
  function on(node, ev, fn, opts) { if (node) node.addEventListener(ev, fn, opts || false); }

  var storage = {
    get: function (key, fallback) {
      try {
        var raw = window.localStorage.getItem(key);
        return raw == null ? fallback : JSON.parse(raw);
      } catch (e) { return fallback; }
    },
    set: function (key, value) {
      try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
    }
  };

  var query = null;
  try { query = new URLSearchParams(window.location.search); } catch (e) { query = null; }
  function q(name) { return query ? query.get(name) : null; }

  /* Device touch capability, independent of what the player chose. A
     touchscreen laptop is still a laptop: a fine pointer means the keyboard
     is the better default, and its screen can be chosen in Settings. A
     phone/tablet auto-selects touch, including an iPad with a trackpad (its
     UA is the reliable signal; the pointer can report as fine). */
  var touchCapable = false;
  try {
    var anyTouch = navigator.maxTouchPoints > 0 || 'ontouchstart' in window;
    var coarse = window.matchMedia ? window.matchMedia('(pointer: coarse)').matches : anyTouch;
    var mobileUA = /iPad|iPhone|iPod|Android|Mobile/i.test(navigator.userAgent || '');
    touchCapable = anyTouch && (!!coarse || mobileUA);
  } catch (e) {
    touchCapable = false;
  }

  /* Input mode: 'auto' follows the device; the rest are explicit choices.
     ?input=touch | wasd | ijkl | arrows forces one for this page load. */
  var INPUT_MODES = {
    auto: { touch: touchCapable, name: 'Automatic' },
    touch: { touch: true, name: 'Touch' },
    wasd: { touch: false, lanes: { KeyW: 'U', KeyS: 'D', KeyA: 'L', KeyD: 'R' }, lock: ['KeyF'], name: 'WASD + F' },
    ijkl: { touch: false, lanes: { KeyI: 'U', KeyK: 'D', KeyJ: 'L', KeyL: 'R' }, lock: ['KeyH'], name: 'IJKL + H' },
    arrows: { touch: false, lanes: { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R' }, lock: ['KeyF', 'Space'], name: 'Arrows + F' }
  };

  function normalizeInput(mode) {
    if (mode === 'keyboard' || mode === 'desktop') mode = 'wasd';
    return INPUT_MODES[mode] ? mode : 'auto';
  }

  /* One policy for the meaning of `auto`: the scene bindings and the visible
     control copy both ask this, so they cannot drift apart. */
  function resolveInputMode(mode) {
    var m = normalizeInput(mode);
    /* Auto follows the device capability, not the current explicit choice. */
    return m === 'auto' ? (INPUT_MODES.auto.touch ? 'touch' : 'wasd') : m;
  }

  /* Issue #3: a touch surface whose browser disabled the right mouse button
     (some Windows tablets and hybrid laptops report no `pointer` events from
     touch, only mouse events) can still be played, but "Touch" mode must not
     be auto-chosen for it, and the right-click handler must never swallow a
     primary press. `?input=touch` still forces it. */
  var touchDisabled = false;

  var inputMode = normalizeInput(q('input'));
  var input = INPUT_MODES[inputMode];
  var isTouch = input.touch;

  function setInputMode(mode) {
    inputMode = normalizeInput(mode);
    input = INPUT_MODES[inputMode];
    isTouch = input.touch;
    /* The U export is a snapshot; keep it in step for the scenes reading it. */
    window.SYN.U.isTouch = isTouch;
    window.SYN.U.inputMode = inputMode;
    window.SYN.U.input = input;
    window.SYN.U.INPUT_MODES = INPUT_MODES;
    return input;
  }

  var reducedMotion = false;
  try { reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}

  var isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent || '');

  /* Lower numbers draw more per frame. 'auto' starts at 1 (full) and drops if
     the opening seconds of a battle run slow. */
  var QUALITY_LEVELS = {
    high: { dprCap: 2, embers: 1, glowEvery: 11, fx: 1 },
    medium: { dprCap: 1.5, embers: .6, glowEvery: 22, fx: .8 },
    low: { dprCap: 1, embers: .35, glowEvery: 0, fx: .5 }
  };
  function normalizeQuality(q2) { return q2 === 'high' || q2 === 'low' || q2 === 'medium' ? q2 : 'auto'; }
  var qualityChoice = normalizeQuality(q('quality'));
  var quality = qualityChoice === 'auto' ? 'high' : qualityChoice;

  window.SYN.U = {
    TAU: TAU, PI: PI,
    clamp: clamp, clamp01: clamp01, lerp: lerp, inv: inv, smooth: smooth, smoother: smoother,
    easeOut: easeOut, easeOutQuart: easeOutQuart, easeInOut: easeInOut, easeOutBack: easeOutBack,
    pulse: pulse, damp: damp,
    mulberry32: mulberry32, hashStr: hashStr, rr: rr, pick: pick,
    hexToRgb: hexToRgb, rgba: rgba, mixHex: mixHex, lighten: lighten, darken: darken,
    roundRect: roundRect, drawStar: drawStar, softCircle: softCircle, glowLine: glowLine, wrapText: wrapText,
    fmt: fmt, pad: pad,
    $id: $id, $q: $q, $qa: $qa, setText: setText, setClass: setClass, on: on,
    storage: storage, isTouch: isTouch, reducedMotion: reducedMotion, isSafari: isSafari,
    touchCapable: touchCapable, inputMode: inputMode, input: input, INPUT_MODES: INPUT_MODES,
    setInputMode: setInputMode, normalizeInput: normalizeInput, resolveInputMode: resolveInputMode,
    touchDisabled: touchDisabled,
    quality: quality, qualityChoice: qualityChoice, QUALITY_LEVELS: QUALITY_LEVELS,
    setQuality: function (name) {
      var n = normalizeQuality(name);
      qualityChoice = n;
      quality = n === 'auto' ? 'high' : n;
      window.SYN.U.quality = quality;
      window.SYN.U.qualityChoice = n;
      return quality;
    }
  };
})();
