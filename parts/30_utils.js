/* ==========================================================================
   SYNESTHESIA // LUCID DREAMS
   A single-file rhythm game. No dependencies, no assets, no network.
   ========================================================================== */
(function () {
  'use strict';

  var TAU = Math.PI * 2;
  var VW = 0, VH = 0, DPR = 1;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function invLerp(a, b, v) { return b === a ? 0 : (v - a) / (b - a); }
  function easeOutCubic(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
  function easeInOutCubic(t) { t = clamp(t, 0, 1); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function smoothstep(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function easeOutBack(t) { t = clamp(t, 0, 1); var c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }
  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }
  function fmt1(n) { return (Math.round(n * 10) / 10).toFixed(1); }
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function hasClass(node, c) { return !!(node && node.classList && node.classList.contains(c)); }
  function setClass(node, c, on) { if (node && node.classList) node.classList.toggle(c, !!on); }
  function on(node, ev, fn, opts) { if (node) node.addEventListener(ev, fn, opts || false); }

  /* deterministic RNG so every chart / sky is stable */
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
  function randRange(rng, a, b) { return a + (b - a) * rng(); }
  function randInt(rng, a, b) { return Math.floor(randRange(rng, a, b + 1)); }

  function hexToRgb(hex) {
    hex = String(hex).replace('#', '');
    if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    var n = parseInt(hex, 16);
    if (!isFinite(n)) return { r: 255, g: 255, b: 255 };
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  function rgba(hex, a) {
    var c = hexToRgb(hex);
    return 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + clamp(a, 0, 1) + ')';
  }
  function mixColor(h1, h2, t) {
    var a = hexToRgb(h1), b = hexToRgb(h2);
    var r = Math.round(lerp(a.r, b.r, t)), g = Math.round(lerp(a.g, b.g, t)), bl = Math.round(lerp(a.b, b.b, t));
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  }
  function tint(hex, amt) { // lighten toward white
    return mixColor(hex, '#ffffff', amt);
  }
  function shade(hex, amt) { // darken toward black
    return mixColor(hex, '#05040f', amt);
  }

  function softCircle(g, x, y, r, color, alpha) {
    if (r <= 0) return;
    var grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, rgba(color, alpha));
    grad.addColorStop(.45, rgba(color, alpha * .5));
    grad.addColorStop(1, rgba(color, 0));
    g.fillStyle = grad;
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  function roundRect(g, x, y, w, h, r) {
    var rr = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + rr, y);
    g.lineTo(x + w - rr, y);
    g.quadraticCurveTo(x + w, y, x + w, y + rr);
    g.lineTo(x + w, y + h - rr);
    g.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    g.lineTo(x + rr, y + h);
    g.quadraticCurveTo(x, y + h, x, y + h - rr);
    g.lineTo(x, y + rr);
    g.quadraticCurveTo(x, y, x + rr, y);
    g.closePath();
  }
  function drawStar(g, x, y, spikes, outer, inner, rot) {
    var step = Math.PI / spikes;
    g.beginPath();
    for (var i = 0; i < spikes * 2; i++) {
      var r = i % 2 === 0 ? outer : inner;
      var a = (rot || 0) + i * step - Math.PI / 2;
      g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    g.closePath();
  }

  var prefersReduced = false;
  try { prefersReduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}

  var IS_TOUCH = false;
  try {
    IS_TOUCH = (('ontouchstart' in window) || (navigator.maxTouchPoints > 0)) &&
      !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  } catch (e) {}

  function nowSec() { return performance.now() / 1000; }
