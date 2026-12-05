/* ==========================================================================
   SCENE — canvas, layout, artwork
   ========================================================================== */

  var canvas = $('scene');
  var sc = canvas.getContext('2d', { alpha: false });
  var layers = {};
  var pointer = { x: 0, y: 0, inside: false };
  var mousePar = { x: 0, y: 0 };
  var moteSeeds = [];
  var starSeeds = [];
  var state = {
    mode: 'menu',
    bg: 'menu',
    selected: 0,
    intensity: 1,
    hoverOrb: -1,
    hoverPad: -1,
    appT: 0,
    selectEase: 1,
    paused: false,
    mapWorld: 0,
    mapLevel: 0,
    results: null,
    lastScoreShown: 0,
    shopCat: 'companion',
    transitionFlash: 0
  };
  var run = null;
  var chart = null;

  function mkLayer(drawFn) {
    var c = document.createElement('canvas');
    var w = Math.max(1, Math.floor(VW)), h = Math.max(1, Math.floor(VH));
    c.width = Math.max(1, Math.floor(w * DPR));
    c.height = Math.max(1, Math.floor(h * DPR));
    var g = c.getContext('2d');
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    try { drawFn(g, w, h); } catch (e) {}
    return { canvas: c, w: w, h: h };
  }

  function buildMotes() {
    var rng = mulberry32(9182);
    moteSeeds = [];
    var count = prefersReduced || save.settings.gentle ? 34 : 78;
    if (VW < 640) count = Math.round(count * 0.6);
    for (var i = 0; i < count; i++) {
      moteSeeds.push({
        x: rng() * VW,
        y: rng() * VH,
        sp: 5 + rng() * 22,
        r: 0.6 + rng() * 2.1,
        ph: rng() * TAU,
        amp: 6 + rng() * 26,
        a: 0.18 + rng() * 0.55,
        hue: rng()
      });
    }
    starSeeds = [];
    for (var j = 0; j < 16; j++) {
      starSeeds.push({ x: rng() * VW, y: rng() * VH * 0.7, ph: rng() * TAU, r: 0.7 + rng() * 1.4 });
    }
  }

  function resizeCanvas() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    VW = Math.max(320, Math.round(window.innerWidth));
    VH = Math.max(320, Math.round(window.innerHeight));
    canvas.width = Math.floor(VW * DPR);
    canvas.height = Math.floor(VH * DPR);
    canvas.style.width = VW + 'px';
    canvas.style.height = VH + 'px';
    buildMotes();
    layoutTouchPads();
  }

  function fitScreen() {
    var vv = window.visualViewport;
    if (vv && Math.abs(vv.width - VW) > 2) {
      VW = Math.round(vv.width);
      VH = Math.round(vv.height);
    }
  }

  function menuOrbLayout() {
    var t = state.appT;
    var cx = VW * 0.5;
    var cy = VH * (VH < 700 ? 0.54 : 0.555);
    var rx = Math.min(VW * 0.335, 480);
    var ry = Math.min(VH * 0.19, 215);
    var base = [-152, -52, 52, 152];
    var r = clamp(Math.min(VW, VH) * 0.052, 24, 44);
    var arr = [];
    for (var i = 0; i < 4; i++) {
      var a = base[i] * Math.PI / 180;
      var drift = Math.sin(t * 0.17 + i * 1.7) * 0.035;
      arr.push({
        x: cx + Math.cos(a + drift) * rx,
        y: cy + Math.sin(a + drift) * ry + Math.sin(t * 0.9 + i) * 6,
        r: r * (1 + Math.sin(t * 1.2 + i * 0.9) * 0.03),
        world: i
      });
    }
    return { cx: cx, cy: cy, orbs: arr };
  }

  function selectOrbLayout() {
    var desktop = VW > 900;
    var cx, cy, R;
    if (desktop) {
      cx = VW * 0.645;
      cy = VH * 0.47;
      R = Math.min(VW * 0.19, VH * 0.3, 290);
    } else {
      var top = Math.max(96, VH * 0.115);
      var bottom = VH * 0.53;
      cx = VW * 0.5;
      cy = (top + bottom) * 0.5;
      R = Math.min(VW * 0.3, (bottom - top) * 0.36);
    }
    var r = clamp(R * 0.185, 24, 50);
    var arr = [];
    for (var i = 0; i < 4; i++) {
      var a = -Math.PI / 2 + i * (TAU / 4);
      arr.push({
        x: cx + Math.cos(a) * R,
        y: cy + Math.sin(a) * R,
        r: r,
        world: i
      });
    }
    return { cx: cx, cy: cy, R: R, r: r, orbs: arr, desktop: desktop };
  }

  function currentOrbLayout() {
    if (state.mode === 'select' || state.mode === 'shop' || state.mode === 'settings' || state.mode === 'how') {
      return selectOrbLayout();
    }
    return menuOrbLayout();
  }

  /* ---------------------------------------------------------------- */
  /*  Text helpers                                                     */
  /* ---------------------------------------------------------------- */
  function setFont(g, size, weight, family, spacing) {
    g.font = (weight || 400) + ' ' + size + 'px ' + (family || '"Avenir Next","Segoe UI",system-ui,sans-serif');
    if (spacing && 'letterSpacing' in g) g.letterSpacing = spacing;
  }
  function canvasText(g, str, x, y, size, color, align, weight, family) {
    setFont(g, size, weight, family);
    g.fillStyle = color;
    g.textAlign = align || 'center';
    g.textBaseline = 'middle';
    g.fillText(str, x, y);
  }

  /* ---------------------------------------------------------------- */
  /*  Dream orbs                                                       */
  /* ---------------------------------------------------------------- */
  function drawWorldGlyph(g, id, x, y, size, color, alpha) {
    g.save();
    g.translate(x, y);
    g.scale(size, size);
    g.strokeStyle = rgba(color, alpha);
    g.fillStyle = rgba(color, alpha * 0.16);
    g.lineWidth = 0.12;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    if (id === 'keep') {
      g.beginPath();
      g.moveTo(-0.86, 0.78); g.lineTo(-0.86, 0.22);
      g.lineTo(-0.86, 0.1); g.lineTo(-0.7, 0.1); g.lineTo(-0.7, -0.06);
      g.lineTo(-0.84, -0.06);
      g.moveTo(-0.86, 0.22); g.lineTo(0.86, 0.22);
      g.lineTo(0.84, -0.06); g.lineTo(0.7, -0.06); g.lineTo(0.7, 0.1); g.lineTo(0.86, 0.1); g.lineTo(0.86, 0.78);
      g.lineTo(-0.86, 0.78);
      g.moveTo(-0.62, 0.22); g.lineTo(-0.62, -0.32);
      g.lineTo(-0.78, -0.5); g.lineTo(-0.46, -0.5); g.lineTo(-0.62, -0.32);
      g.moveTo(0.62, 0.22); g.lineTo(0.62, -0.32);
      g.lineTo(0.46, -0.5); g.lineTo(0.78, -0.5); g.lineTo(0.62, -0.32);
      g.moveTo(-0.24, 0.22); g.lineTo(-0.24, -0.58);
      g.lineTo(-0.06, -0.84); g.lineTo(0.12, -0.58); g.lineTo(0.12, 0.22);
      g.moveTo(0.12, -0.7); g.lineTo(0.12, -0.98); g.lineTo(0.34, -0.88); g.lineTo(0.12, -0.79);
      g.stroke();
      g.beginPath();
      g.moveTo(-0.48, 0.46); g.lineTo(-0.48, 0.31); g.quadraticCurveTo(-0.42, 0.22, -0.36, 0.31); g.lineTo(-0.36, 0.46);
      g.moveTo(0.32, 0.46); g.lineTo(0.32, 0.31); g.quadraticCurveTo(0.38, 0.22, 0.44, 0.31); g.lineTo(0.44, 0.46);
      g.stroke();
    } else if (id === 'bistro') {
      g.beginPath();
      g.moveTo(-0.46, -0.3); g.lineTo(-0.36, 0.34);
      g.quadraticCurveTo(0, 0.58, 0.36, 0.34);
      g.lineTo(0.46, -0.3);
      g.stroke();
      g.beginPath();
      g.ellipse(0, -0.3, 0.46, 0.11, 0, 0, TAU);
      g.stroke();
      g.beginPath();
      g.ellipse(0, 0.62, 0.72, 0.1, 0, 0, Math.PI);
      g.stroke();
      g.beginPath();
      g.moveTo(0.47, -0.16);
      g.bezierCurveTo(0.86, -0.2, 0.8, 0.2, 0.45, 0.18);
      g.stroke();
      g.beginPath();
      g.moveTo(-0.2, -0.52);
      g.bezierCurveTo(-0.34, -0.66, 0.04, -0.74, -0.09, -0.9);
      g.moveTo(0.14, -0.52);
      g.bezierCurveTo(0.0, -0.68, 0.36, -0.72, 0.24, -0.9);
      g.stroke();
      g.beginPath();
      g.moveTo(-0.3, 0.06); g.quadraticCurveTo(0, 0.2, 0.3, 0.06);
      g.stroke();
    } else if (id === 'neon') {
      g.beginPath();
      g.moveTo(0.1, -0.94); g.lineTo(-0.46, 0.06); g.lineTo(-0.04, 0.06);
      g.lineTo(-0.24, 0.94); g.lineTo(0.46, -0.12); g.lineTo(0.04, -0.12);
      g.closePath();
      g.fill();
      g.stroke();
      g.beginPath();
      g.moveTo(-0.72, -0.52); g.lineTo(-0.9, -0.52); g.moveTo(0.76, 0.5); g.lineTo(0.94, 0.5);
      g.stroke();
    } else {
      for (var i = 0; i < 5; i++) {
        g.save();
        g.rotate(i * TAU / 5 - Math.PI / 2);
        g.beginPath();
        g.ellipse(0, -0.46, 0.22, 0.34, 0, 0, TAU);
        g.fill();
        g.stroke();
        g.restore();
      }
      g.beginPath();
      g.arc(0, 0, 0.17, 0, TAU);
      g.fill();
      g.stroke();
      g.beginPath();
      g.moveTo(0, 0.3);
      g.bezierCurveTo(-0.12, 0.56, 0.16, 0.72, 0.02, 0.96);
      g.stroke();
    }
    g.restore();
  }

  function drawOrb(g, x, y, r, world, t, opt) {
    opt = opt || {};
    var hover = opt.hover ? 1 : 0;
    var selected = opt.selected ? 1 : 0;
    var alpha = typeof opt.alpha === 'number' ? opt.alpha : 1;
    if (alpha <= 0.01 || r <= 0) return;
    var pulse = 1 + Math.sin(t * 1.6 + world.bpm * 0.01) * 0.018 + hover * 0.045 + selected * 0.06;
    r *= pulse;
    var o = world.orb;

    g.save();
    g.globalAlpha = alpha;

    /* halo */
    var halo = g.createRadialGradient(x, y, r * 0.3, x, y, r * 3.0);
    halo.addColorStop(0, rgba(o.glow, 0.52 + selected * 0.2));
    halo.addColorStop(0.38, rgba(o.glow, 0.16));
    halo.addColorStop(1, rgba(o.glow, 0));
    g.fillStyle = halo;
    g.beginPath(); g.arc(x, y, r * 3.0, 0, TAU); g.fill();

    /* body */
    var grad = g.createRadialGradient(x - r * 0.34, y - r * 0.42, r * 0.08, x, y, r * 1.08);
    grad.addColorStop(0, mixColor(o.core, '#ffffff', 0.55));
    grad.addColorStop(0.36, o.core);
    grad.addColorStop(0.72, o.mid);
    grad.addColorStop(1, o.deep);
    g.fillStyle = grad;
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();

    /* inner weather */
    g.save();
    g.beginPath(); g.arc(x, y, r * 0.97, 0, TAU); g.clip();
    g.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 3; i++) {
      var aa = t * (0.16 + i * 0.05) + i * 2.1;
      g.strokeStyle = rgba(o.core, 0.14 + selected * 0.05);
      g.lineWidth = r * (0.09 + i * 0.035);
      g.beginPath();
      g.arc(x + Math.cos(aa) * r * 0.25, y + Math.sin(aa * 0.8) * r * 0.2, r * (0.5 + i * 0.14), aa, aa + 2.1);
      g.stroke();
    }
    for (var k = 0; k < 7; k++) {
      var ang = t * (0.28 + k * 0.03) + k * 1.3;
      var rad = r * (0.3 + (k % 3) * 0.22);
      g.fillStyle = rgba(o.rune, 0.22 + (k % 3) * 0.1);
      g.beginPath();
      g.arc(x + Math.cos(ang) * rad, y + Math.sin(ang * 1.3) * rad * 0.8, 1 + (k % 2), 0, TAU);
      g.fill();
    }
    g.restore();

    /* rim */
    var rim = g.createLinearGradient(x - r, y - r, x + r, y + r);
    rim.addColorStop(0, 'rgba(255,255,255,' + (0.55 + selected * 0.25) + ')');
    rim.addColorStop(0.38, 'rgba(255,255,255,.08)');
    rim.addColorStop(0.72, rgba(o.core, 0.35));
    rim.addColorStop(1, rgba(o.core, 0.75));
    g.strokeStyle = rim;
    g.lineWidth = 1.5;
    g.beginPath(); g.arc(x, y, r - 0.6, 0, TAU); g.stroke();

    /* glyph */
    g.save();
    g.shadowColor = rgba(o.rune, 0.9);
    g.shadowBlur = 18 + selected * 10;
    drawWorldGlyph(g, world.id, x, y + r * 0.02, r * 0.5, o.rune, 0.96);
    g.restore();

    /* ever-present satellites */
    for (var sat = 0; sat < 3; sat++) {
      var sa2 = t * (0.22 + sat * 0.03) + sat * 2.1;
      var sr = r * 1.5 + Math.sin(t * 0.5 + sat) * r * 0.06;
      var sx = x + Math.cos(sa2) * sr;
      var sy = y + Math.sin(sa2) * sr * 0.72;
      g.fillStyle = rgba(o.rune, 0.4 + 0.35 * (0.5 + 0.5 * Math.sin(t * 2 + sat)));
      g.beginPath(); g.arc(sx, sy, sat === 0 ? 1.9 : 1.1, 0, TAU); g.fill();
    }

    /* specular */
    g.fillStyle = 'rgba(255,255,255,0.2)';
    g.save();
    g.beginPath(); g.ellipse(x - r * 0.3, y - r * 0.44, r * 0.23, r * 0.12, -0.6, 0, TAU); g.fill();
    g.restore();

    /* orbit ring for selected / hovered */
    if (hover || selected) {
      g.save();
      g.translate(x, y);
      g.rotate(t * 0.35);
      g.strokeStyle = rgba(o.glow, selected ? 0.6 : 0.38);
      g.lineWidth = selected ? 1.6 : 1;
      g.setLineDash([3, 7]);
      g.beginPath(); g.arc(0, 0, r * 1.34, 0, TAU); g.stroke();
      g.setLineDash([]);
      for (var s = 0; s < 3; s++) {
        var sa = s * TAU / 3 + 0.4;
        g.fillStyle = rgba(o.rune, 0.9);
        g.beginPath();
        g.arc(Math.cos(sa) * r * 1.34, Math.sin(sa) * r * 1.34, selected ? 2.2 : 1.6, 0, TAU);
        g.fill();
      }
      g.restore();
    }
    g.restore();
  }

  /* ---------------------------------------------------------------- */
  /*  Companions                                                       */
  /* ---------------------------------------------------------------- */
  function drawCompanion(g, id, x, y, s, t, tintColor) {
    if (!id) return;
    var col = tintColor || '#ffe6b2';
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    if (id === 'wisp') {
      g.save();
      g.globalCompositeOperation = 'lighter';
      for (var i = 0; i < 4; i++) {
        var a = t * 0.9 + i * 1.4;
        softCircle(g, Math.cos(a) * 16, Math.sin(a * 1.3) * 10, 9, col, 0.3);
      }
      softCircle(g, 0, 0, 30, col, 0.26);
      g.restore();
      var gg = g.createRadialGradient(-2, -3, 1, 0, 0, 7);
      gg.addColorStop(0, '#ffffff');
      gg.addColorStop(1, col);
      g.fillStyle = gg;
      g.beginPath(); g.arc(0, 0, 6.5, 0, TAU); g.fill();
      g.strokeStyle = rgba(col, 0.5); g.lineWidth = 1;
      g.beginPath(); g.arc(0, 0, 15, t, t + 2.2); g.stroke();
    } else if (id === 'moth') {
      var flap = 0.55 + Math.abs(Math.sin(t * 5.2)) * 0.45;
      g.fillStyle = rgba(col, 0.65);
      g.strokeStyle = rgba('#ffffff', 0.55);
      g.lineWidth = 0.8;
      g.beginPath(); g.ellipse(-9, 0, 11, 15 * flap, -0.5, 0, TAU); g.fill(); g.stroke();
      g.beginPath(); g.ellipse(9, 0, 11, 15 * flap, 0.5, 0, TAU); g.fill(); g.stroke();
      g.strokeStyle = rgba(col, 0.95);
      g.lineWidth = 1.6;
      g.beginPath(); g.moveTo(0, -9); g.lineTo(0, 9); g.stroke();
      g.beginPath(); g.moveTo(0, -9); g.quadraticCurveTo(-4, -15, -7, -13); g.moveTo(0, -9); g.quadraticCurveTo(4, -15, 7, -13); g.stroke();
      softCircle(g, 6, -2, 12, col, 0.14);
    } else if (id === 'drake') {
      var wing = Math.sin(t * 4.1);
      g.save();
      g.rotate(-0.15);
      /* tail with comet */
      g.strokeStyle = rgba(col, 0.35);
      g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(2, 2); g.bezierCurveTo(-18, 12, -26, 2, -34, -8); g.stroke();
      softCircle(g, -36, -9, 10, col, 0.35);
      /* wings */
      g.fillStyle = rgba(col, 0.42);
      g.strokeStyle = rgba(col, 0.8);
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(-4, -14 - wing * 8, 16, -16 - wing * 7);
      g.quadraticCurveTo(10, -6, 8, 0);
      g.closePath(); g.fill(); g.stroke();
      g.beginPath();
      g.moveTo(0, 1);
      g.quadraticCurveTo(4, 12 + wing * 5, -12, 15 + wing * 5);
      g.quadraticCurveTo(-8, 6, -5, 2);
      g.closePath(); g.fill(); g.stroke();
      /* body + head */
      g.fillStyle = rgba(col, 0.95);
      g.beginPath(); g.ellipse(2, 0, 7, 4, 0.1, 0, TAU); g.fill();
      g.beginPath(); g.arc(9, -2, 3.4, 0, TAU); g.fill();
      g.beginPath(); g.moveTo(12, -3); g.lineTo(15, -5); g.lineTo(12, -1); g.closePath(); g.fill();
      g.restore();
    } else if (id === 'jelly') {
      g.save();
      g.globalCompositeOperation = 'lighter';
      softCircle(g, 0, 0, 30, col, 0.22);
      g.restore();
      var grad = g.createLinearGradient(0, -16, 0, 8);
      grad.addColorStop(0, rgba('#ffffff', 0.85));
      grad.addColorStop(1, rgba(col, 0.5));
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(-14, 4);
      g.quadraticCurveTo(-15, -16, 0, -17);
      g.quadraticCurveTo(15, -16, 14, 4);
      g.quadraticCurveTo(0, 10, -14, 4);
      g.closePath(); g.fill();
      g.strokeStyle = rgba(col, 0.8); g.lineWidth = 1;
      for (var j = 0; j < 5; j++) {
        var bx = -10 + j * 5;
        g.beginPath();
        g.moveTo(bx, 4);
        g.bezierCurveTo(bx + Math.sin(t * 2 + j) * 6, 12, bx - Math.sin(t * 2.2 + j) * 6, 18, bx + Math.sin(t * 1.6 + j) * 4, 24);
        g.stroke();
      }
      g.fillStyle = 'rgba(255,255,255,0.8)';
      g.beginPath(); g.arc(-5, -8, 2, 0, TAU); g.fill();
      g.beginPath(); g.arc(5, -8, 1.6, 0, TAU); g.fill();
    }
    g.restore();
  }

  /* ---------------------------------------------------------------- */
  /*  The sleeper                                                      */
  /* ---------------------------------------------------------------- */
  function drawSleeper(g, cx, cy, s, t, opts) {
    opts = opts || {};
    var alpha = typeof opts.alpha === 'number' ? opts.alpha : 1;
    if (alpha <= 0.01) return;
    var breathe = Math.sin(t * 0.95);
    var by = breathe * 1.5;
    var hairCol = '#191330';
    var skinLight = '#f8dcc8';
    var skinMid = '#eec7ae';
    var skinDeep = '#d29b84';

    g.save();
    g.globalAlpha = alpha;
    g.translate(cx, cy);
    g.scale(s, s);

    /* waking aura */
    g.save();
    g.globalCompositeOperation = 'lighter';
    softCircle(g, 0, -10, 310, '#8ea6ff', 0.12);
    softCircle(g, 26, 92, 240, '#ffd5a4', 0.09);
    g.restore();

    /* lunar wheel */
    g.save();
    g.translate(0, -26);
    var halo = g.createRadialGradient(0, 0, 70, 0, 0, 245);
    halo.addColorStop(0, 'rgba(255,241,206,.09)');
    halo.addColorStop(0.72, 'rgba(255,224,172,.045)');
    halo.addColorStop(1, 'rgba(255,224,172,0)');
    g.fillStyle = halo;
    g.beginPath(); g.arc(0, 0, 245, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,236,198,.10)';
    g.lineWidth = 1;
    g.beginPath(); g.arc(0, 0, 214, 0, TAU); g.stroke();
    g.save();
    g.rotate(t * 0.04);
    for (var i = 0; i < 48; i++) {
      var a = i / 48 * TAU;
      var long = i % 4 === 0;
      g.strokeStyle = 'rgba(255,236,198,' + (long ? 0.2 : 0.075) + ')';
      g.lineWidth = long ? 1.4 : 1;
      g.beginPath();
      g.moveTo(Math.cos(a) * 220, Math.sin(a) * 220);
      g.lineTo(Math.cos(a) * (220 + (long ? 8 : 3)), Math.sin(a) * (220 + (long ? 8 : 3)));
      g.stroke();
    }
    g.restore();
    g.restore();

    /* clouds under the cradle */
    g.save();
    g.globalCompositeOperation = 'lighter';
    softEllipse(g, -150, 162, 120, 40, '#7f7fd0', 0.13);
    softEllipse(g, 8, 196, 190, 46, '#9a7fc0', 0.1);
    softEllipse(g, 158, 158, 110, 34, '#ffb98a', 0.1);
    g.restore();

    /* crescent — back glow */
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(255,206,140,.09)';
    g.lineWidth = 54;
    g.beginPath(); g.arc(0, 0, 195, Math.PI * 0.14, Math.PI * 0.86); g.stroke();

    var moonGrad = g.createLinearGradient(-195, 60, 195, 190);
    moonGrad.addColorStop(0, '#ffecc6');
    moonGrad.addColorStop(0.3, '#f1cd97');
    moonGrad.addColorStop(0.68, '#d4a36e');
    moonGrad.addColorStop(1, '#9c6c49');
    g.strokeStyle = moonGrad;
    g.lineWidth = 21;
    g.beginPath(); g.arc(0, 0, 195, Math.PI * 0.155, Math.PI * 0.845); g.stroke();

    /* inner shadow of the crescent */
    g.strokeStyle = 'rgba(94,58,42,.32)';
    g.lineWidth = 3;
    g.beginPath(); g.arc(0, 7, 187, Math.PI * 0.18, Math.PI * 0.82); g.stroke();
    g.strokeStyle = 'rgba(255,251,234,.55)';
    g.lineWidth = 1.4;
    g.beginPath(); g.arc(0, -4, 205, Math.PI * 0.19, Math.PI * 0.81); g.stroke();

    /* shadow of the dreamer */
    g.save();
    g.fillStyle = 'rgba(40,26,48,.45)';
    g.beginPath(); g.ellipse(16, 142, 128, 18, 0, 0, TAU); g.fill();
    g.restore();

    /* curled body beneath the blanket */
    g.save();
    g.translate(0, by * 0.45);
    var bodyGrad = g.createLinearGradient(-60, -50, 100, 120);
    bodyGrad.addColorStop(0, '#423a78');
    bodyGrad.addColorStop(0.38, '#312a5c');
    bodyGrad.addColorStop(0.78, '#211b42');
    bodyGrad.addColorStop(1, '#141029');
    g.fillStyle = bodyGrad;
    g.beginPath();
    g.moveTo(-108, 62);
    g.bezierCurveTo(-104, 4, -70, -34, -20, -42);
    g.bezierCurveTo(34, -50, 94, -16, 122, 32);
    g.bezierCurveTo(140, 64, 130, 94, 98, 110);
    g.bezierCurveTo(56, 130, -32, 126, -68, 106);
    g.bezierCurveTo(-96, 90, -112, 78, -108, 62);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(208,198,255,.26)';
    g.lineWidth = 1.7;
    g.stroke();

    /* shoulder, hip and knee read through the blanket */
    var kneeGrad = g.createLinearGradient(34, 4, 98, 92);
    kneeGrad.addColorStop(0, '#4b4383');
    kneeGrad.addColorStop(1, '#292250');
    g.fillStyle = kneeGrad;
    g.beginPath();
    g.ellipse(60, 42, 44, 33, -0.16, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgba(208,198,255,.16)';
    g.lineWidth = 1.2;
    g.stroke();

    g.fillStyle = '#3b3470';
    g.beginPath();
    g.ellipse(-52, -12, 34, 26, -0.25, 0, TAU);
    g.fill();

    /* feet */
    g.fillStyle = skinMid;
    g.beginPath(); g.ellipse(130, 72, 17, 11, 0.46, 0, TAU); g.fill();
    g.fillStyle = skinLight;
    g.beginPath(); g.ellipse(128, 66, 15, 9, 0.38, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(150,92,86,.4)';
    g.lineWidth = 0.9;
    g.beginPath(); g.moveTo(136, 62); g.lineTo(140, 67); g.stroke();
    g.beginPath(); g.moveTo(132, 60); g.lineTo(135, 66); g.stroke();

    /* blanket folds */
    g.strokeStyle = 'rgba(255,255,255,.09)';
    g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(-20, 26); g.bezierCurveTo(-12, 54, -18, 82, -34, 100); g.stroke();
    g.beginPath(); g.moveTo(34, 6); g.bezierCurveTo(40, 34, 44, 66, 28, 96); g.stroke();
    g.beginPath(); g.moveTo(92, 22); g.bezierCurveTo(98, 48, 104, 70, 94, 94); g.stroke();
    g.beginPath(); g.moveTo(102, 40); g.bezierCurveTo(116, 58, 118, 78, 108, 96); g.stroke();
    g.beginPath(); g.moveTo(-78, 36); g.bezierCurveTo(-70, 58, -72, 80, -84, 96); g.stroke();

    /* embroidered blanket edge */
    g.strokeStyle = 'rgba(226,218,255,.22)';
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(-66, -18);
    g.bezierCurveTo(-24, -30, 32, -26, 78, 0);
    g.bezierCurveTo(98, 12, 110, 26, 116, 40);
    g.stroke();
    g.fillStyle = 'rgba(255,224,180,.5)';
    for (var st = 0; st < 5; st++) {
      var stx = -24 + st * 26;
      var sty = -22 + Math.sin(st * 1.4) * 4 + st * 2;
      drawStar(g, stx, sty, 4, 2.5, 1, 0.2);
      g.fill();
    }

    /* little sleeping verses on the blanket */
    g.strokeStyle = 'rgba(190,180,255,.14)';
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(6, 54); g.bezierCurveTo(24, 48, 40, 52, 54, 58); g.stroke();
    g.beginPath(); g.moveTo(44, 76); g.bezierCurveTo(62, 72, 76, 78, 84, 84); g.stroke();
    g.restore();

    /* neck */
    g.fillStyle = skinDeep;
    g.beginPath();
    g.moveTo(-84, -34);
    g.bezierCurveTo(-74, -26, -64, -18, -60, -8);
    g.lineTo(-44, -14);
    g.bezierCurveTo(-58, -30, -70, -40, -84, -44);
    g.closePath();
    g.fill();

    /* arm folded up to the cheek */
    g.save();
    g.translate(0, by);
    g.strokeStyle = skinMid;
    g.lineWidth = 13;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-40, -2);
    g.quadraticCurveTo(-28, 28, -52, 24);
    g.quadraticCurveTo(-74, 20, -77, -10);
    g.stroke();
    g.strokeStyle = 'rgba(255,228,206,.35)';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(-42, 0);
    g.quadraticCurveTo(-33, 21, -51, 19);
    g.stroke();
    /* hand beneath the chin */
    g.fillStyle = skinLight;
    g.beginPath(); g.ellipse(-76, -24, 11, 13, -0.35, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(150,94,88,.35)';
    g.lineWidth = 0.9;
    g.beginPath(); g.moveTo(-82, -28); g.lineTo(-82, -19); g.stroke();
    g.beginPath(); g.moveTo(-77, -30); g.lineTo(-77, -20); g.stroke();
    g.beginPath(); g.moveTo(-72, -29); g.lineTo(-72, -21); g.stroke();
    g.restore();

    /* head */
    g.save();
    g.translate(0, by * 1.5);

    /* hair mass */
    g.fillStyle = hairCol;
    g.beginPath();
    g.ellipse(-94, -62, 45, 39, -0.12, 0, TAU);
    g.fill();
    g.beginPath();
    g.moveTo(-122, -56);
    g.bezierCurveTo(-152, -24, -150, 22, -172, 46);
    g.bezierCurveTo(-148, 40, -128, 46, -114, 24);
    g.bezierCurveTo(-122, 2, -118, -30, -110, -50);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(-72, -90);
    g.bezierCurveTo(-50, -100, -32, -82, -38, -62);
    g.bezierCurveTo(-50, -74, -60, -78, -72, -76);
    g.closePath();
    g.fill();

    /* face */
    var faceGrad = g.createLinearGradient(-110, -84, -60, -16);
    faceGrad.addColorStop(0, skinLight);
    faceGrad.addColorStop(0.55, skinMid);
    faceGrad.addColorStop(1, skinDeep);
    g.fillStyle = faceGrad;
    g.beginPath();
    g.ellipse(-85, -57, 28, 32, 0.1, 0, TAU);
    g.fill();

    /* ear */
    g.fillStyle = '#e8b9a3';
    g.beginPath(); g.ellipse(-58, -52, 6, 9, 0.2, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(150,94,88,.4)';
    g.lineWidth = 0.9;
    g.beginPath(); g.moveTo(-58, -56); g.quadraticCurveTo(-54, -53, -57, -48); g.stroke();
    /* star earring */
    g.fillStyle = 'rgba(255,226,170,.9)';
    drawStar(g, -56, -41, 4, 3.4, 1.3, t * 0.4);
    g.fill();

    /* fringe */
    g.fillStyle = '#221a3e';
    g.beginPath();
    g.moveTo(-112, -70);
    g.bezierCurveTo(-108, -98, -76, -102, -54, -84);
    g.bezierCurveTo(-62, -88, -72, -82, -78, -74);
    g.bezierCurveTo(-88, -82, -100, -78, -106, -68);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(-112, -72);
    g.bezierCurveTo(-118, -46, -112, -18, -104, -8);
    g.bezierCurveTo(-100, -30, -98, -50, -94, -64);
    g.closePath();
    g.fill();

    /* closed eyes */
    g.strokeStyle = 'rgba(84,52,64,.75)';
    g.lineWidth = 1.7;
    g.lineCap = 'round';
    g.beginPath(); g.moveTo(-101, -59); g.quadraticCurveTo(-96, -54, -90, -57); g.stroke();
    g.beginPath(); g.moveTo(-79, -63); g.quadraticCurveTo(-74, -58, -68, -61); g.stroke();
    g.strokeStyle = 'rgba(84,52,64,.4)';
    g.lineWidth = 0.8;
    g.beginPath(); g.moveTo(-90, -57); g.lineTo(-88, -59); g.stroke();
    g.beginPath(); g.moveTo(-68, -61); g.lineTo(-66, -63); g.stroke();

    /* nose + smile */
    g.strokeStyle = 'rgba(158,102,96,.42)';
    g.lineWidth = 1.1;
    g.beginPath(); g.moveTo(-84, -49); g.quadraticCurveTo(-80, -45, -78, -49); g.stroke();
    g.strokeStyle = 'rgba(178,98,108,.62)';
    g.lineWidth = 1.7;
    g.beginPath(); g.moveTo(-88, -39); g.quadraticCurveTo(-82, -36, -76, -41); g.stroke();

    /* blush */
    g.save();
    g.globalCompositeOperation = 'multiply';
    softCircle(g, -97, -46, 10, '#d98f8f', 0.28);
    softCircle(g, -71, -49, 8, '#d98f8f', 0.22);
    g.restore();

    /* hair highlights */
    g.strokeStyle = 'rgba(142,128,214,.32)';
    g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(-108, -88); g.bezierCurveTo(-126, -62, -122, -20, -140, 14); g.stroke();
    g.beginPath(); g.moveTo(-92, -94); g.bezierCurveTo(-108, -66, -104, -28, -116, 4); g.stroke();
    g.beginPath(); g.moveTo(-62, -92); g.bezierCurveTo(-74, -82, -70, -72, -60, -68); g.stroke();
    g.beginPath(); g.moveTo(-124, 18); g.bezierCurveTo(-138, 30, -146, 34, -156, 34); g.stroke();

    /* moonlit rim on the brow */
    g.strokeStyle = 'rgba(255,244,222,.55)';
    g.lineWidth = 1.5;
    g.beginPath(); g.arc(-85, -57, 29, Math.PI * 0.95, Math.PI * 1.55); g.stroke();
    g.restore();

    /* front lip of the crescent, in front of the blanket */
    g.save();
    g.globalAlpha = 0.8;
    g.strokeStyle = 'rgba(255,232,188,.4)';
    g.lineWidth = 2.4;
    g.beginPath(); g.arc(0, 0, 195, Math.PI * 0.6, Math.PI * 0.84); g.stroke();
    g.restore();

    /* breathing sparks above the sleepers brow */
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (var m = 0; m < 6; m++) {
      var mt = (t * 0.1 + m * 0.17) % 1;
      var mx = -66 + Math.sin(t * 0.45 + m * 2.1) * 26 - m * 7;
      var my = -110 - mt * 92;
      var ma = Math.sin(mt * Math.PI) * (0.25 + 0.16 * Math.sin(t + m));
      softCircle(g, mx, my, 6 + m % 2, m % 2 ? '#ffd9a0' : '#a9c8ff', Math.max(0, ma));
    }
    g.restore();

    g.restore();
  }
