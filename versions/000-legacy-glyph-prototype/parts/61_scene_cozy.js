/* ==========================================================================
   SCENE — the cozy bedroom, paper skies, and the things inside dreams
   ========================================================================== */

  var COZY_INK = '#2f2938';
  var COZY_CREAM = '#fff8ea';
  var COZY_CORAL = '#e88474';
  var COZY_TEAL = '#79c9c1';
  var COZY_MUSTARD = '#efc06a';
  var COZY_LAVENDER = '#b3a3d9';
  var COZY_PLUM = '#4a3a5f';

  function cozyArchPath(g, x, y, w, h) {
    var r = w / 2;
    g.beginPath();
    g.moveTo(x, y + h);
    g.lineTo(x, y + r);
    g.arc(x + r, y + r, r, Math.PI, 0);
    g.lineTo(x + w, y + h);
    g.closePath();
  }

  function cozyOutline(g, w) {
    g.strokeStyle = COZY_INK;
    g.lineWidth = w == null ? 2.6 : w;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.stroke();
  }

  function drawCozyMoon(g, x, y, r, face) {
    g.save();
    g.fillStyle = COZY_CREAM;
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.strokeStyle = COZY_INK; g.lineWidth = Math.max(1.8, r * 0.05);
    g.stroke();
    g.fillStyle = 'rgba(47,41,56,.10)';
    g.beginPath(); g.arc(x - r * 0.32, y - r * 0.22, r * 0.16, 0, TAU); g.fill();
    g.beginPath(); g.arc(x + r * 0.26, y + r * 0.2, r * 0.1, 0, TAU); g.fill();
    g.beginPath(); g.arc(x + r * 0.36, y - r * 0.34, r * 0.07, 0, TAU); g.fill();
    if (face) {
      g.strokeStyle = 'rgba(47,41,56,.6)'; g.lineWidth = Math.max(1.4, r * 0.045);
      g.beginPath(); g.arc(x - r * 0.22, y + r * 0.02, r * 0.12, 0.18, Math.PI - 0.18); g.stroke();
      g.beginPath(); g.arc(x + r * 0.22, y + r * 0.02, r * 0.12, 0.18, Math.PI - 0.18); g.stroke();
      g.beginPath(); g.arc(x, y + r * 0.15, r * 0.12, 0.25, Math.PI - 0.25); g.stroke();
    }
    g.restore();
  }

  function drawFlatCloud(g, x, y, w, h, color, alpha) {
    g.save();
    g.globalAlpha = alpha == null ? 0.5 : alpha;
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(x, y, w * 0.5, h * 0.5, 0, 0, TAU);
    g.ellipse(x - w * 0.28, y + h * 0.12, w * 0.28, h * 0.36, 0, 0, TAU);
    g.ellipse(x + w * 0.3, y + h * 0.1, w * 0.25, h * 0.3, 0, 0, TAU);
    g.ellipse(x - w * 0.12, y - h * 0.28, w * 0.24, h * 0.48, 0, 0, TAU);
    g.fill();
    g.restore();
  }

  /* ---------------------------------------------------------------- */
  /*  Paper dream sky (gallery + map)                                  */
  /* ---------------------------------------------------------------- */
  function drawCozySky(t, themeKey, dim, opts) {
    var theme = THEMES[themeKey] || THEMES.aurora;
    opts = opts || {};
    var grad = sc.createLinearGradient(0, 0, 0, VH);
    grad.addColorStop(0, shade(theme.sky[0], 0.06));
    grad.addColorStop(0.42, theme.sky[1]);
    grad.addColorStop(0.76, theme.sky[2]);
    grad.addColorStop(1, theme.sky[3]);
    sc.fillStyle = grad;
    sc.fillRect(0, 0, VW, VH);

    /* a soft wash, not a neon nebula */
    sc.save();
    sc.globalCompositeOperation = 'lighter';
    softCircle(sc, VW * 0.18, VH * 0.3, Math.max(VW, VH) * 0.45, theme.accent2, 0.055);
    softCircle(sc, VW * 0.9, VH * 0.46, Math.max(VW, VH) * 0.38, theme.accent, 0.045);
    sc.restore();

    var rng = mulberry32(8821 + (themeKey === 'ember' ? 3 : themeKey === 'verdant' ? 7 : themeKey === 'astral' ? 11 : 0));
    sc.save();
    for (var i = 0; i < 46; i++) {
      var sx = rng() * VW;
      var sy = rng() * VH * 0.72;
      var sr = 0.6 + rng() * 1.7;
      var tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 0.8 + i * 1.9));
      sc.fillStyle = 'rgba(255,248,234,' + (0.2 + tw * 0.55) + ')';
      if (i % 7 === 0) {
        sc.save(); sc.translate(sx, sy); sc.rotate(0.2);
        sc.fillRect(-sr * 2.4, -0.6, sr * 4.8, 1.2);
        sc.fillRect(-0.6, -sr * 2.4, 1.2, sr * 4.8);
        sc.restore();
      } else {
        sc.beginPath(); sc.arc(sx, sy, sr, 0, TAU); sc.fill();
      }
    }
    sc.restore();

    drawCozyMoon(sc, opts.moonX == null ? VW * 0.79 : opts.moonX, opts.moonY == null ? VH * 0.19 : opts.moonY, Math.min(VW, VH) * 0.085, !!opts.face);

    sc.save();
    var cloudCol = mixColor(theme.sky[3], '#ffffff', 0.22);
    drawFlatCloud(sc, VW * 0.18 + Math.sin(t * 0.03) * 20, VH * 0.2, Math.min(VW * 0.3, 300), 50, cloudCol, 0.09);
    drawFlatCloud(sc, VW * 0.68 + Math.cos(t * 0.025) * 16, VH * 0.35, Math.min(VW * 0.38, 380), 62, cloudCol, 0.07);
    drawFlatCloud(sc, VW * 0.34, VH * 0.12, Math.min(VW * 0.24, 240), 40, cloudCol, 0.055);
    sc.restore();

    /* far hills in the same printed palette */
    sc.save();
    sc.fillStyle = rgba(shade(theme.sky[1], 0.12), 0.75);
    sc.beginPath();
    sc.moveTo(0, VH * 0.86);
    sc.bezierCurveTo(VW * 0.18, VH * 0.74, VW * 0.34, VH * 0.82, VW * 0.5, VH * 0.79);
    sc.bezierCurveTo(VW * 0.68, VH * 0.76, VW * 0.82, VH * 0.82, VW, VH * 0.77);
    sc.lineTo(VW, VH); sc.lineTo(0, VH); sc.closePath(); sc.fill();
    sc.fillStyle = rgba(theme.sky[0], 0.45);
    sc.beginPath();
    sc.moveTo(0, VH * 0.91);
    sc.bezierCurveTo(VW * 0.25, VH * 0.86, VW * 0.55, VH * 0.94, VW, VH * 0.87);
    sc.lineTo(VW, VH); sc.lineTo(0, VH); sc.closePath(); sc.fill();
    sc.restore();

    if (dim) {
      sc.fillStyle = 'rgba(42,36,64,' + dim + ')';
      sc.fillRect(0, 0, VW, VH);
    }
  }

  /* ---------------------------------------------------------------- */
  /*  Bedroom                                                          */
  /* ---------------------------------------------------------------- */
  function drawCurtain(g, x, y, w, h, color, side, t) {
    var sway = Math.sin(t * 0.5 + side) * w * 0.08;
    g.save();
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(x, y);
    g.bezierCurveTo(x + w * 0.4, y + h * 0.15, x + w * 0.8 + sway, y + h * 0.35, x + w * 0.7, y + h * 0.62);
    g.bezierCurveTo(x + w * 0.55, y + h * 0.82, x + w * 0.15, y + h * 0.92, x + w * 0.05, y + h);
    g.lineTo(x - w * 0.45, y + h);
    g.lineTo(x - w * 0.45, y);
    g.closePath();
    g.fill();
    cozyOutline(g, 2.6);
    g.strokeStyle = 'rgba(47,41,56,.18)';
    g.lineWidth = 1.2;
    for (var i = 0; i < 2; i++) {
      g.beginPath();
      g.moveTo(x + w * 0.08 + i * w * 0.2, y + 8);
      g.bezierCurveTo(x + w * 0.4 + sway, y + h * 0.3, x + w * 0.18, y + h * 0.65, x + w * 0.1 + i * w * 0.15, y + h - 4);
      g.stroke();
    }
    g.fillStyle = COZY_MUSTARD;
    g.strokeStyle = COZY_INK;
    g.lineWidth = 2;
    roundRect(g, x - w * 0.12, y + h * 0.42, w * 0.75, 10, 4);
    g.fill(); g.stroke();
    g.restore();
  }

  function drawWindowPlant(g, x, y, s) {
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    g.strokeStyle = COZY_INK; g.lineWidth = 1.8; g.lineJoin = 'round';
    g.fillStyle = '#b9d8a2';
    for (var i = 0; i < 4; i++) {
      var a = -1.9 + i * 0.52;
      g.beginPath();
      g.ellipse(Math.cos(a) * 8, Math.sin(a) * 9 - 9, 5, 10, a + Math.PI / 2, 0, TAU);
      g.fill(); g.stroke();
    }
    g.fillStyle = COZY_CORAL;
    roundRect(g, -8, -4, 16, 14, 3); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,248,234,.28)';
    g.fillRect(-6, -2, 12, 2);
    g.restore();
  }

  function drawCozyWindow(t, x, y, w, h, theme) {
    /* frame */
    var g = sc;
    g.save();
    cozyArchPath(g, x - 13, y - 13, w + 26, h + 24);
    g.fillStyle = COZY_CREAM;
    g.fill();
    cozyOutline(g, 3.6);

    /* night sky inside */
    g.save();
    cozyArchPath(g, x, y, w, h);
    g.clip();
    var sky = g.createLinearGradient(0, y, 0, y + h);
    sky.addColorStop(0, '#3a3460');
    sky.addColorStop(0.5, '#75638d');
    sky.addColorStop(0.82, '#dba58e');
    sky.addColorStop(1, '#f0c9a8');
    g.fillStyle = sky;
    g.fillRect(x, y, w, h);

    var rng = mulberry32(4417);
    for (var i = 0; i < 24; i++) {
      var sx = x + rng() * w;
      var sy = y + rng() * h * 0.66;
      var sr = 0.6 + rng() * 1.3;
      g.fillStyle = 'rgba(255,248,234,' + (0.35 + rng() * 0.5) + ')';
      g.beginPath(); g.arc(sx, sy, sr, 0, TAU); g.fill();
    }

    drawCozyMoon(g, x + w * 0.68, y + h * 0.27, w * 0.135, true);

    drawFlatCloud(g, x + w * 0.28, y + h * 0.38, w * 0.38, h * 0.12, '#f7d7c6', 0.28);
    drawFlatCloud(g, x + w * 0.74, y + h * 0.49, w * 0.3, h * 0.1, '#d8c8e8', 0.22);

    /* hills and tiny village */
    g.fillStyle = '#4f5f68';
    g.beginPath();
    g.moveTo(x, y + h * 0.78);
    g.bezierCurveTo(x + w * 0.16, y + h * 0.68, x + w * 0.34, y + h * 0.82, x + w * 0.54, y + h * 0.75);
    g.bezierCurveTo(x + w * 0.72, y + h * 0.68, x + w * 0.86, y + h * 0.78, x + w, y + h * 0.72);
    g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.closePath(); g.fill();
    g.fillStyle = '#3e5058';
    g.beginPath();
    g.moveTo(x, y + h * 0.87);
    g.bezierCurveTo(x + w * 0.24, y + h * 0.8, x + w * 0.5, y + h * 0.92, x + w, y + h * 0.83);
    g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.closePath(); g.fill();

    /* a few tiny lit windows in the valley */
    for (var v = 0; v < 5; v++) {
      g.fillStyle = 'rgba(255,224,160,.8)';
      g.fillRect(x + w * (0.25 + v * 0.09), y + h * (0.81 + (v % 2) * 0.02), 2.4, 2.4);
    }
    g.restore();

    /* mullions */
    g.strokeStyle = COZY_CREAM; g.lineWidth = Math.max(4, w * 0.018);
    g.beginPath(); g.moveTo(x + w / 2, y + w / 2 - 4); g.lineTo(x + w / 2, y + h); g.stroke();
    g.beginPath(); g.moveTo(x, y + h * 0.58); g.lineTo(x + w, y + h * 0.58); g.stroke();
    g.strokeStyle = 'rgba(47,41,56,.55)'; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(x + w / 2, y + w / 2 - 4); g.lineTo(x + w / 2, y + h); g.stroke();
    g.beginPath(); g.moveTo(x, y + h * 0.58); g.lineTo(x + w, y + h * 0.58); g.stroke();

    /* inner frame */
    cozyArchPath(g, x, y, w, h);
    cozyOutline(g, 2.2);

    /* sill */
    g.fillStyle = COZY_CREAM;
    roundRect(g, x - 24, y + h, w + 48, 16, 5);
    g.fill(); cozyOutline(g, 2.6);
    g.fillStyle = 'rgba(47,41,56,.09)';
    g.fillRect(x - 18, y + h + 10, w + 36, 3);

    /* sill things */
    drawWindowPlant(g, x + 20, y + h - 2, Math.max(0.65, w / 340));
    g.save();
    g.translate(x + w - 46, y + h - 2);
    var bs = Math.max(0.6, w / 380);
    g.scale(bs, bs);
    g.fillStyle = COZY_TEAL; g.strokeStyle = COZY_INK; g.lineWidth = 1.7;
    roundRect(g, -18, -12, 38, 8, 2); g.fill(); g.stroke();
    g.fillStyle = COZY_MUSTARD; roundRect(g, -15, -20, 33, 8, 2); g.fill(); g.stroke();
    g.fillStyle = COZY_CORAL; roundRect(g, -12, -28, 26, 8, 2); g.fill(); g.stroke();
    g.fillStyle = 'rgba(47,41,56,.22)';
    g.fillRect(-14, -9, 30, 1);
    g.restore();

    /* curtains, in the equipped theme colour */
    var curtainCol = mixColor(theme.accent2 || COZY_TEAL, theme.sky[1], 0.22);
    drawCurtain(g, x - 30, y - 26, Math.max(36, w * 0.12), h + 44, curtainCol, 0, t);
    g.save();
    g.translate(2 * x + w, 0); g.scale(-1, 1);
    drawCurtain(g, x - 30, y - 26, Math.max(36, w * 0.12), h + 44, curtainCol, 1, t);
    g.restore();

    g.restore();
  }

  function drawBedroomCat(g, x, y, s, t) {
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    var breathe = Math.sin(t * 1.1) * 1.2;
    g.strokeStyle = COZY_INK; g.lineWidth = 2.4; g.lineJoin = 'round';
    /* tail */
    g.strokeStyle = '#c88a43'; g.lineWidth = 8; g.lineCap = 'round';
    g.beginPath(); g.moveTo(17, 9); g.bezierCurveTo(34, 4, 37, -12, 25, -15); g.stroke();
    g.strokeStyle = COZY_INK; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(17, 6); g.bezierCurveTo(34, 1, 37, -12, 25, -15); g.stroke();
    /* body */
    g.fillStyle = COZY_MUSTARD;
    g.beginPath(); g.ellipse(0, 4 + breathe * 0.3, 28, 17, -0.08, 0, TAU); g.fill();
    g.strokeStyle = COZY_INK; g.lineWidth = 2.4; g.stroke();
    g.fillStyle = 'rgba(255,248,234,.45)';
    g.beginPath(); g.ellipse(-4, 9, 13, 8, -0.1, 0, TAU); g.fill();
    /* head */
    var hx = -23, hy = -6 + breathe * 0.4;
    g.fillStyle = COZY_MUSTARD;
    g.beginPath(); g.arc(hx, hy, 13, 0, TAU); g.fill();
    g.strokeStyle = COZY_INK; g.lineWidth = 2.4; g.stroke();
    /* ears */
    g.fillStyle = COZY_MUSTARD;
    g.beginPath(); g.moveTo(hx - 10, hy - 8); g.lineTo(hx - 12, hy - 21); g.lineTo(hx - 1, hy - 12); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(hx + 7, hy - 10); g.lineTo(hx + 13, hy - 20); g.lineTo(hx + 15, hy - 6); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = 'rgba(232,132,116,.55)';
    g.beginPath(); g.moveTo(hx - 8, hy - 11); g.lineTo(hx - 9, hy - 17); g.lineTo(hx - 4, hy - 12); g.closePath(); g.fill();
    /* face */
    g.strokeStyle = 'rgba(47,41,56,.8)'; g.lineWidth = 1.4; g.lineCap = 'round';
    g.beginPath(); g.arc(hx - 5, hy - 1, 2.2, 0.2, Math.PI - 0.2); g.stroke();
    g.beginPath(); g.arc(hx + 5, hy - 1, 2.2, 0.2, Math.PI - 0.2); g.stroke();
    g.fillStyle = COZY_CORAL;
    g.beginPath(); g.moveTo(hx + 0.5, hy + 2); g.lineTo(hx - 1.5, hy + 4); g.lineTo(hx + 2.5, hy + 4); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(47,41,56,.55)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(hx - 7, hy + 5); g.lineTo(hx - 16, hy + 3); g.stroke();
    g.beginPath(); g.moveTo(hx + 8, hy + 5); g.lineTo(hx + 17, hy + 3); g.stroke();
    g.restore();
  }

  function drawBedroom(t) {
    var theme = THEMES[save.equipped.theme] || THEMES.aurora;
    var mobile = VW < 760;
    var floorY = VH * (mobile ? 0.755 : 0.76);
    var bedW = Math.min(VW * (mobile ? 0.78 : 0.44), 620);
    var bedH = bedW * 0.32;
    var bedX = VW * 0.5 - bedW * 0.5;
    var bedTop = floorY - bedH * 0.92;
    var winW = Math.min(VW * (mobile ? 0.82 : 0.32), mobile ? 360 : 440);
    var winH = winW * (mobile ? 0.62 : 0.68);
    var winX = VW * 0.5 - winW * 0.5;
    var winY = mobile
      ? Math.max(VH * 0.255, bedTop - winH - bedW * 0.15)
      : VH * 0.18;

    /* wall */
    var wall = sc.createLinearGradient(0, 0, 0, floorY);
    wall.addColorStop(0, '#352c4c');
    wall.addColorStop(0.58, '#3d3153');
    wall.addColorStop(1, '#493a58');
    sc.fillStyle = wall;
    sc.fillRect(0, 0, VW, floorY);

    /* wallpaper: tiny moon-and-star block print */
    var rng = mulberry32(5531);
    var dots = Math.round(VW * VH / 16000);
    sc.save();
    for (var i = 0; i < dots; i++) {
      var dx = rng() * VW;
      var dy = rng() * (floorY - 40);
      var a = 0.035 + rng() * 0.05;
      sc.fillStyle = 'rgba(255,248,234,' + a + ')';
      if (i % 6 === 0) {
        drawStar(sc, dx, dy, 4, 2.4, 0.9, rng() * 0.8);
        sc.fill();
      } else {
        sc.beginPath(); sc.arc(dx, dy, 0.9, 0, TAU); sc.fill();
      }
    }
    sc.restore();

    /* floor */
    var floor = sc.createLinearGradient(0, floorY, 0, VH);
    floor.addColorStop(0, '#6e4c5c');
    floor.addColorStop(1, '#553a4c');
    sc.fillStyle = floor;
    sc.fillRect(0, floorY, VW, VH - floorY);
    sc.strokeStyle = COZY_INK;
    sc.lineWidth = 2.5;
    sc.beginPath(); sc.moveTo(0, floorY); sc.lineTo(VW, floorY); sc.stroke();
    sc.fillStyle = COZY_CREAM;
    sc.fillRect(0, floorY - 8, VW, 8);
    sc.strokeStyle = 'rgba(47,41,56,.55)'; sc.lineWidth = 1.2;
    sc.beginPath(); sc.moveTo(0, floorY - 8); sc.lineTo(VW, floorY - 8); sc.stroke();

    /* window + light pool */
    drawCozyWindow(t, winX, winY, winW, winH, theme);
    sc.save();
    sc.fillStyle = 'rgba(255,240,205,.045)';
    sc.beginPath();
    sc.moveTo(winX + 20, winY + winH);
    sc.lineTo(winX + winW - 20, winY + winH);
    sc.lineTo(winX + winW + 130, floorY);
    sc.lineTo(winX - 110, floorY);
    sc.closePath(); sc.fill();
    sc.restore();

    /* quiet top wash so the menu lettering always has a dark bed of paper */
    var topWash = sc.createLinearGradient(0, 0, 0, VH * 0.46);
    topWash.addColorStop(0, 'rgba(28,22,42,.55)');
    topWash.addColorStop(0.62, 'rgba(28,22,42,.22)');
    topWash.addColorStop(1, 'rgba(28,22,42,0)');
    sc.fillStyle = topWash;
    sc.fillRect(0, 0, VW, VH * 0.46);

    /* little framed prints on wide screens */
    if (VW >= 960) {
      var frameY = winY + winH * 0.34;
      var leftX = winX - winW * 0.28 - 46;
      var rightX = winX + winW * 1.22;
      [leftX, rightX].forEach(function (fx, fi) {
        sc.save();
        sc.translate(fx, frameY);
        sc.rotate(fi ? 0.035 : -0.03);
        sc.fillStyle = COZY_CREAM;
        roundRect(sc, 0, 0, 54, 68, 4); sc.fill();
        sc.strokeStyle = COZY_INK; sc.lineWidth = 2.2; sc.stroke();
        sc.fillStyle = fi ? '#b7d8d1' : '#f3c8b8';
        sc.fillRect(6, 6, 42, 56);
        if (fi) {
          sc.strokeStyle = COZY_INK; sc.lineWidth = 1.5;
          sc.beginPath(); sc.moveTo(14, 52); sc.lineTo(27, 22); sc.lineTo(40, 52); sc.stroke();
          sc.beginPath(); sc.moveTo(27, 22); sc.lineTo(24, 36); sc.stroke();
        } else {
          drawCozyMoon(sc, 33, 32, 13, false);
        }
        sc.restore();
      });
    }

    /* rug */
    sc.save();
    sc.translate(VW * 0.5, floorY + 22);
    sc.fillStyle = '#e8cbb3';
    sc.strokeStyle = COZY_INK;
    sc.lineWidth = 2.4;
    sc.beginPath(); sc.ellipse(0, 0, bedW * 0.62, 26, 0, 0, TAU); sc.fill(); sc.stroke();
    sc.strokeStyle = 'rgba(121,201,193,.7)';
    sc.lineWidth = 5;
    sc.beginPath(); sc.ellipse(0, 0, bedW * 0.55, 20, 0, 0, TAU); sc.stroke();
    sc.strokeStyle = 'rgba(232,132,116,.55)';
    sc.lineWidth = 1.4;
    sc.beginPath(); sc.ellipse(0, 0, bedW * 0.49, 15, 0, 0, TAU); sc.stroke();
    for (var f = 0; f < 14; f++) {
      var fa = f / 14 * TAU;
      sc.strokeStyle = 'rgba(47,41,56,.55)';
      sc.lineWidth = 1.2;
      sc.beginPath();
      sc.moveTo(Math.cos(fa) * bedW * 0.61, Math.sin(fa) * 25);
      sc.lineTo(Math.cos(fa) * bedW * 0.65, Math.sin(fa) * 30);
      sc.stroke();
    }
    sc.restore();

    /* nightstand */
    var tableW = Math.min(100, bedW * 0.19);
    var tableX = bedX + bedW + 24;
    var canTable = !mobile && tableX + tableW < VW - 18;
    if (canTable) {
      var tableY = floorY - 108;
      sc.save();
      sc.fillStyle = '#9c665f';
      sc.strokeStyle = COZY_INK; sc.lineWidth = 2.2;
      roundRect(sc, tableX, tableY, tableW, 13, 4); sc.fill(); sc.stroke();
      roundRect(sc, tableX + 7, tableY + 13, tableW - 14, 50, 3); sc.fill(); sc.stroke();
      sc.fillStyle = '#b98278';
      roundRect(sc, tableX + 13, tableY + 20, tableW - 26, 16, 3); sc.fill(); sc.stroke();
      sc.fillStyle = COZY_MUSTARD;
      sc.beginPath(); sc.arc(tableX + tableW / 2, tableY + 28, 2.2, 0, TAU); sc.fill();
      sc.fillStyle = '#7f514f';
      roundRect(sc, tableX + 10, tableY + 63, 6, 45, 2); sc.fill(); sc.stroke();
      roundRect(sc, tableX + tableW - 16, tableY + 63, 6, 45, 2); sc.fill(); sc.stroke();

      /* lamp */
      var lampX = tableX + tableW * 0.56;
      var lampY = tableY;
      sc.save();
      sc.globalCompositeOperation = 'lighter';
      softCircle(sc, lampX, lampY - 38, 118, '#ffdca2', 0.11);
      sc.restore();
      sc.strokeStyle = COZY_INK; sc.lineWidth = 2;
      sc.fillStyle = COZY_MUSTARD;
      sc.beginPath();
      sc.moveTo(lampX - 22, lampY - 22);
      sc.lineTo(lampX - 13, lampY - 48);
      sc.lineTo(lampX + 13, lampY - 48);
      sc.lineTo(lampX + 22, lampY - 22);
      sc.closePath(); sc.fill(); sc.stroke();
      sc.fillStyle = 'rgba(255,248,234,.35)';
      sc.beginPath(); sc.moveTo(lampX - 18, lampY - 25); sc.lineTo(lampX - 11, lampY - 44); sc.lineTo(lampX - 4, lampY - 44); sc.lineTo(lampX - 8, lampY - 25); sc.closePath(); sc.fill();
      sc.strokeStyle = COZY_INK; sc.lineWidth = 2.4;
      sc.beginPath(); sc.moveTo(lampX, lampY - 22); sc.lineTo(lampX, lampY - 6); sc.stroke();
      sc.fillStyle = '#7f514f';
      roundRect(sc, lampX - 12, lampY - 7, 24, 7, 3); sc.fill(); sc.stroke();

      /* tiny plant + book */
      drawWindowPlant(sc, tableX + 14, tableY + 1, 0.7);
      sc.fillStyle = COZY_TEAL;
      roundRect(sc, tableX + tableW - 27, tableY - 4, 22, 7, 2); sc.fill(); sc.stroke();
      sc.fillStyle = COZY_CORAL;
      roundRect(sc, tableX + tableW - 24, tableY - 10, 18, 6, 2); sc.fill(); sc.stroke();
      sc.restore();
    }

    /* bed */
    sc.save();
    /* headboard */
    var hbY = bedTop - bedW * 0.13;
    var hbH = bedW * 0.22;
    sc.fillStyle = '#c98f86';
    sc.strokeStyle = COZY_INK; sc.lineWidth = 3;
    sc.beginPath();
    sc.moveTo(bedX - 8, bedTop + 18);
    sc.lineTo(bedX - 8, hbY + hbH * 0.52);
    sc.quadraticCurveTo(bedX + bedW / 2, hbY - hbH * 0.32, bedX + bedW + 8, hbY + hbH * 0.52);
    sc.lineTo(bedX + bedW + 8, bedTop + 18);
    sc.closePath(); sc.fill(); sc.stroke();
    sc.strokeStyle = 'rgba(255,248,234,.24)';
    sc.lineWidth = 1.4;
    for (var hs = 1; hs < 6; hs++) {
      var hx = bedX + (bedW / 6) * hs;
      sc.beginPath(); sc.moveTo(hx, hbY + 22); sc.lineTo(hx, bedTop - 6); sc.stroke();
    }

    /* mattress + base */
    sc.fillStyle = COZY_CREAM;
    sc.strokeStyle = COZY_INK; sc.lineWidth = 2.8;
    roundRect(sc, bedX, bedTop, bedW, 36, 12); sc.fill(); sc.stroke();
    sc.fillStyle = '#8a5a63';
    roundRect(sc, bedX + 8, bedTop + 33, bedW - 16, 34, 8); sc.fill(); sc.stroke();
    sc.fillStyle = '#6d444c';
    roundRect(sc, bedX + 24, bedTop + 67, 8, floorY - bedTop - 55, 3); sc.fill(); sc.stroke();
    roundRect(sc, bedX + bedW - 32, bedTop + 67, 8, floorY - bedTop - 55, 3); sc.fill(); sc.stroke();
    sc.strokeStyle = 'rgba(255,248,234,.22)';
    sc.lineWidth = 1.3;
    sc.beginPath(); sc.moveTo(bedX + 20, bedTop + 48); sc.lineTo(bedX + bedW - 20, bedTop + 48); sc.stroke();

    /* pillow */
    var pillowX = bedX + bedW * 0.06;
    var pillowY = bedTop - bedW * 0.06;
    var pillowW = bedW * 0.37;
    var pillowH = bedW * 0.10;
    sc.save();
    sc.translate(pillowX + pillowW / 2, pillowY + pillowH / 2);
    sc.rotate(-0.045);
    sc.fillStyle = COZY_CREAM;
    sc.strokeStyle = COZY_INK; sc.lineWidth = 2.5;
    roundRect(sc, -pillowW / 2, -pillowH / 2, pillowW, pillowH, pillowH * 0.45);
    sc.fill(); sc.stroke();
    sc.strokeStyle = 'rgba(47,41,56,.15)'; sc.lineWidth = 1.2;
    sc.beginPath(); sc.moveTo(-pillowW * 0.3, 1); sc.quadraticCurveTo(0, pillowH * 0.22, pillowW * 0.32, -1); sc.stroke();
    sc.restore();

    /* sleeping head */
    var headR = clamp(bedW * 0.062, 16, 34);
    var headX = pillowX + pillowW * 0.54;
    var headY = pillowY + pillowH * 0.18 - headR * 0.2 + Math.sin(t * 0.9) * 1.2;
    sc.save();
    sc.translate(headX, headY);
    sc.rotate(-0.08);

    /* hair back */
    sc.fillStyle = '#3b2f45';
    sc.strokeStyle = COZY_INK; sc.lineWidth = 2.2;
    sc.beginPath(); sc.ellipse(0, 0, headR * 1.13, headR * 1.08, -0.1, 0, TAU); sc.fill(); sc.stroke();

    /* face */
    sc.fillStyle = '#f6c9a8';
    sc.beginPath(); sc.arc(0, 4, headR * 0.92, 0, TAU); sc.fill();
    sc.strokeStyle = COZY_INK; sc.lineWidth = 2; sc.stroke();

    /* fringe */
    sc.fillStyle = '#3b2f45';
    sc.beginPath();
    sc.moveTo(-headR * 0.96, -headR * 0.05);
    sc.bezierCurveTo(-headR * 0.9, -headR * 0.9, -headR * 0.1, -headR * 1.08, headR * 0.55, -headR * 0.72);
    sc.bezierCurveTo(headR * 0.1, -headR * 0.62, -headR * 0.1, -headR * 0.35, -headR * 0.12, -headR * 0.1);
    sc.bezierCurveTo(-headR * 0.42, -headR * 0.42, -headR * 0.7, -headR * 0.38, -headR * 0.96, -headR * 0.05);
    sc.closePath(); sc.fill();
    sc.strokeStyle = COZY_INK; sc.lineWidth = 1.7; sc.stroke();

    /* closed eyes + smile */
    sc.strokeStyle = 'rgba(47,41,56,.8)'; sc.lineWidth = Math.max(1.2, headR * 0.06);
    sc.lineCap = 'round';
    sc.beginPath(); sc.arc(-headR * 0.33, headR * 0.08, headR * 0.15, 0.25, Math.PI - 0.25); sc.stroke();
    sc.beginPath(); sc.arc(headR * 0.33, headR * 0.08, headR * 0.15, 0.25, Math.PI - 0.25); sc.stroke();
    sc.strokeStyle = 'rgba(160,80,80,.8)';
    sc.beginPath(); sc.arc(0, headR * 0.32, headR * 0.14, 0.2, Math.PI - 0.2); sc.stroke();
    sc.fillStyle = 'rgba(232,132,116,.38)';
    sc.beginPath(); sc.arc(-headR * 0.58, headR * 0.3, headR * 0.15, 0, TAU); sc.fill();
    sc.beginPath(); sc.arc(headR * 0.58, headR * 0.3, headR * 0.15, 0, TAU); sc.fill();

    /* nightcap */
    sc.fillStyle = COZY_CORAL;
    sc.strokeStyle = COZY_INK; sc.lineWidth = 2.2;
    sc.beginPath();
    sc.moveTo(-headR * 0.82, -headR * 0.68);
    sc.bezierCurveTo(-headR * 0.6, -headR * 1.28, headR * 0.5, -headR * 1.45, headR * 0.85, -headR * 0.9);
    sc.lineTo(headR * 0.3, -headR * 0.78);
    sc.closePath(); sc.fill(); sc.stroke();
    sc.strokeStyle = 'rgba(255,248,234,.7)'; sc.lineWidth = 1.4;
    sc.beginPath(); sc.moveTo(-headR * 0.72, -headR * 0.76); sc.bezierCurveTo(-headR * 0.5, -headR * 1.2, headR * 0.3, -headR * 1.3, headR * 0.66, -headR * 0.94); sc.stroke();
    sc.fillStyle = COZY_CREAM;
    sc.strokeStyle = COZY_INK; sc.lineWidth = 1.8;
    sc.beginPath(); sc.arc(headR * 0.94, -headR * 0.92, headR * 0.17, 0, TAU); sc.fill(); sc.stroke();
    sc.fillStyle = COZY_CREAM;
    roundRect(sc, -headR * 0.85, -headR * 0.74, headR * 1.2, headR * 0.17, headR * 0.08);
    sc.fill(); sc.stroke();

    /* a small hand curled on the quilt */
    sc.fillStyle = '#f6c9a8'; sc.strokeStyle = COZY_INK; sc.lineWidth = 1.8;
    sc.beginPath(); sc.ellipse(headR * 1.2, headR * 1.1, headR * 0.24, headR * 0.17, -0.4, 0, TAU); sc.fill(); sc.stroke();
    sc.restore();

    /* sleeping Zs */
    sc.save();
    sc.fillStyle = 'rgba(255,248,234,.62)';
    sc.font = 'italic 700 ' + Math.max(11, headR * 0.55) + 'px "Palatino Linotype", Georgia, serif';
    sc.textAlign = 'center'; sc.textBaseline = 'middle';
    for (var z = 0; z < 3; z++) {
      var za = ((t * 0.22 + z * 0.3) % 1);
      sc.globalAlpha = 0.5 * (1 - za);
      sc.fillText('z', headX + headR * (0.7 + za * 0.6), headY - headR * (1.1 + za * 1.3));
    }
    sc.restore();

    /* duvet */
    var duvetX = bedX + bedW * 0.15;
    var duvetW = bedW * 0.82;
    var duvetTop = bedTop + bedW * 0.012;
    var duvetBottom = bedTop + bedH * 0.76;
    var breath = Math.sin(t * 0.9) * 1.7;
    sc.save();
    sc.fillStyle = mixColor(theme.accent2 || COZY_TEAL, '#fff8ea', 0.42);
    sc.strokeStyle = COZY_INK;
    sc.lineWidth = 3;
    sc.beginPath();
    sc.moveTo(duvetX, duvetBottom);
    sc.lineTo(duvetX, duvetTop + duvetW * 0.13);
    sc.bezierCurveTo(duvetX + duvetW * 0.14, duvetTop - duvetW * 0.02 + breath, duvetX + duvetW * 0.42, duvetTop + duvetW * 0.02 + breath, duvetX + duvetW * 0.54, duvetTop + duvetW * 0.06);
    sc.bezierCurveTo(duvetX + duvetW * 0.72, duvetTop + duvetW * 0.1, duvetX + duvetW * 0.86, duvetTop + duvetW * 0.02 + breath, duvetX + duvetW, duvetTop + duvetW * 0.16);
    sc.lineTo(duvetX + duvetW, duvetBottom - duvetW * 0.06);
    /* scallops along the front */
    var scallops = 8;
    for (var q = scallops; q > 0; q--) {
      var x1 = duvetX + duvetW * (q / scallops);
      var x0 = duvetX + duvetW * ((q - 1) / scallops);
      sc.quadraticCurveTo((x0 + x1) / 2, duvetBottom + duvetW * 0.035, x0, duvetBottom);
    }
    sc.closePath();
    sc.fill();
    sc.stroke();

    /* folded sheet edge */
    sc.strokeStyle = 'rgba(47,41,56,.5)';
    sc.lineWidth = 2;
    sc.fillStyle = 'rgba(255,248,234,.55)';
    sc.beginPath();
    sc.moveTo(duvetX, duvetTop + duvetW * 0.13);
    sc.bezierCurveTo(duvetX + duvetW * 0.16, duvetTop + duvetW * 0.0 + breath, duvetX + duvetW * 0.44, duvetTop + duvetW * 0.03 + breath, duvetX + duvetW * 0.55, duvetTop + duvetW * 0.08);
    sc.lineTo(duvetX + duvetW * 0.54, duvetTop + duvetW * 0.16);
    sc.bezierCurveTo(duvetX + duvetW * 0.36, duvetTop + duvetW * 0.12, duvetX + duvetW * 0.16, duvetTop + duvetW * 0.1, duvetX, duvetTop + duvetW * 0.21);
    sc.closePath(); sc.fill(); sc.stroke();

    /* quilt stitches */
    sc.strokeStyle = 'rgba(47,41,56,.18)';
    sc.lineWidth = 1.2;
    for (var qi = 1; qi < 4; qi++) {
      var qx = duvetX + duvetW * 0.2 * qi;
      sc.beginPath();
      sc.moveTo(qx, duvetTop + duvetW * 0.2);
      sc.quadraticCurveTo(qx + duvetW * 0.02, duvetTop + duvetW * 0.32, qx - duvetW * 0.01, duvetBottom - duvetW * 0.08);
      sc.stroke();
    }
    sc.strokeStyle = 'rgba(47,41,56,.2)';
    for (var qj = 1; qj < 3; qj++) {
      sc.beginPath();
      sc.moveTo(duvetX + duvetW * 0.1, duvetTop + duvetW * 0.24 + qj * duvetW * 0.1);
      sc.quadraticCurveTo(duvetX + duvetW * 0.5, duvetTop + duvetW * 0.18 + qj * duvetW * 0.1, duvetX + duvetW * 0.9, duvetTop + duvetW * 0.3 + qj * duvetW * 0.1);
      sc.stroke();
    }
    /* printed motifs */
    sc.fillStyle = 'rgba(255,248,234,.35)';
    for (var m = 0; m < 7; m++) {
      var mx = duvetX + duvetW * (0.16 + (m % 4) * 0.2);
      var my = duvetTop + duvetW * (0.34 + Math.floor(m / 4) * 0.18);
      drawStar(sc, mx, my, 4, 3.6, 1.2, 0.3);
      sc.fill();
    }
    sc.restore();

    /* cat on the duvet */
    drawBedroomCat(sc, bedX + bedW * 0.78, duvetTop + bedH * 0.34, clamp(bedW * 0.0013, 0.5, 0.72), t);
    sc.restore();

    return {
      bedX: bedX, bedW: bedW, bedTop: bedTop, bedH: bedH,
      cx: VW * 0.5, cy: bedTop + bedH * 0.4, floorY: floorY,
      winX: winX, winY: winY, winW: winW, winH: winH, headX: headX, headY: headY
    };
  }

  /* ---------------------------------------------------------------- */
  /*  Dream adversaries                                                */
  /* ---------------------------------------------------------------- */
  function drawEnemy(g, kind, x, y, s, t, flinch, alpha, color) {
    alpha = alpha == null ? 0.82 : alpha;
    if (alpha <= 0.02) return;
    var shake = flinch ? Math.sin(t * 52) * 9 * flinch : 0;
    g.save();
    g.globalAlpha = alpha;
    g.translate(x + shake + Math.sin(t * 1.3) * 4, y + Math.sin(t * 1.7) * 5 - (flinch ? 6 * flinch : 0));
    g.scale(s, s);
    g.lineJoin = 'round';
    g.lineCap = 'round';

    /* shadow */
    g.fillStyle = 'rgba(20,16,32,.25)';
    g.beginPath(); g.ellipse(0, 72, 66, 11, 0, 0, TAU); g.fill();

    if (kind === 'griffin') {
      /* wings */
      g.fillStyle = '#5b4a6b';
      g.strokeStyle = COZY_INK; g.lineWidth = 3.2;
      for (var w = 0; w < 3; w++) {
        g.beginPath();
        g.moveTo(-26, 2);
        g.quadraticCurveTo(-76 - w * 10, -18 - w * 12, -92 - w * 6, 18 - w * 6);
        g.quadraticCurveTo(-62, 16 + w * 4, -30, 22);
        g.closePath(); g.fill(); g.stroke();
        g.beginPath();
        g.moveTo(26, 2);
        g.quadraticCurveTo(76 + w * 10, -18 - w * 12, 92 + w * 6, 18 - w * 6);
        g.quadraticCurveTo(62, 16 + w * 4, 30, 22);
        g.closePath(); g.fill(); g.stroke();
      }
      /* body */
      g.fillStyle = '#c99a4b';
      g.beginPath(); g.ellipse(0, 22, 42, 39, 0, 0, TAU); g.fill();
      g.strokeStyle = COZY_INK; g.lineWidth = 3.4; g.stroke();
      g.fillStyle = '#f3d6a1';
      g.beginPath(); g.ellipse(0, 27, 25, 27, 0, 0, TAU); g.fill(); g.stroke();
      /* head */
      g.fillStyle = color;
      g.beginPath(); g.arc(-26, -28, 25, 0, TAU); g.fill(); g.stroke();
      /* ears */
      g.fillStyle = '#c99a4b';
      g.beginPath(); g.moveTo(-42, -46); g.lineTo(-48, -66); g.lineTo(-28, -52); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(-16, -50); g.lineTo(-8, -68); g.lineTo(0, -44); g.closePath(); g.fill(); g.stroke();
      /* beak */
      g.fillStyle = COZY_MUSTARD;
      g.beginPath(); g.moveTo(-20, -22); g.lineTo(1, -16); g.lineTo(-17, -8); g.closePath(); g.fill(); g.stroke();
      /* eye */
      g.fillStyle = COZY_CREAM; g.beginPath(); g.arc(-32, -32, 5.2, 0, TAU); g.fill(); g.stroke();
      g.fillStyle = COZY_INK; g.beginPath(); g.arc(-32, -32, 2.4, 0, TAU); g.fill();
      /* armor */
      g.fillStyle = '#8d7f9b'; g.strokeStyle = COZY_INK; g.lineWidth = 2.4;
      g.beginPath(); g.moveTo(-28, 4); g.lineTo(0, -6); g.lineTo(28, 4); g.lineTo(20, 22); g.lineTo(0, 28); g.lineTo(-20, 22); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = COZY_CREAM;
      drawStar(g, 0, 10, 5, 8, 3.6, 0.2); g.fill();
      /* front talons */
      g.strokeStyle = COZY_INK; g.lineWidth = 6;
      g.beginPath(); g.moveTo(-18, 48); g.lineTo(-18, 64); g.stroke();
      g.beginPath(); g.moveTo(18, 48); g.lineTo(18, 64); g.stroke();
      g.lineWidth = 2;
      g.beginPath(); g.moveTo(-22, 64); g.lineTo(-15, 64); g.moveTo(14, 64); g.lineTo(22, 64); g.stroke();
    } else if (kind === 'warden') {
      /* antlers */
      g.strokeStyle = COZY_INK; g.lineWidth = 4;
      g.fillStyle = '#8d7f9b';
      [-1, 1].forEach(function (side) {
        g.beginPath();
        g.moveTo(side * 22, -46);
        g.bezierCurveTo(side * 48, -72, side * 58, -90, side * 52, -112);
        g.stroke();
        g.beginPath();
        g.moveTo(side * 38, -76);
        g.lineTo(side * 60, -82);
        g.moveTo(side * 47, -95);
        g.lineTo(side * 66, -102);
        g.stroke();
      });
      /* cloak */
      g.fillStyle = '#453858';
      g.strokeStyle = COZY_INK; g.lineWidth = 3.6;
      g.beginPath();
      g.moveTo(-52, 66);
      g.bezierCurveTo(-64, 14, -44, -54, 0, -58);
      g.bezierCurveTo(44, -54, 64, 14, 52, 66);
      g.quadraticCurveTo(28, 78, 0, 66);
      g.quadraticCurveTo(-28, 78, -52, 66);
      g.closePath(); g.fill(); g.stroke();
      /* hood */
      g.fillStyle = '#362b46';
      g.beginPath(); g.ellipse(0, -32, 37, 42, 0, 0, TAU); g.fill(); g.stroke();
      /* crown */
      g.fillStyle = COZY_MUSTARD;
      g.beginPath();
      g.moveTo(-30, -63); g.lineTo(-24, -84); g.lineTo(-10, -70); g.lineTo(0, -91);
      g.lineTo(10, -70); g.lineTo(24, -84); g.lineTo(30, -63);
      g.closePath(); g.fill(); g.stroke();
      /* three eyes */
      g.fillStyle = color;
      g.beginPath(); g.arc(-15, -36, 5.5, 0, TAU); g.fill();
      g.beginPath(); g.arc(15, -36, 5.5, 0, TAU); g.fill();
      g.beginPath(); g.arc(0, -22, 7.5, 0, TAU); g.fill();
      g.fillStyle = COZY_CREAM;
      g.beginPath(); g.arc(-15, -37, 2, 0, TAU); g.fill();
      g.beginPath(); g.arc(15, -37, 2, 0, TAU); g.fill();
      g.beginPath(); g.arc(0, -24, 2.6, 0, TAU); g.fill();
      /* claw hands */
      g.strokeStyle = COZY_INK; g.lineWidth = 3;
      g.strokeStyle = '#6b5a7e'; g.lineWidth = 8;
      g.beginPath(); g.moveTo(-44, 10); g.quadraticCurveTo(-64, 24, -58, 42); g.stroke();
      g.beginPath(); g.moveTo(44, 10); g.quadraticCurveTo(64, 24, 58, 42); g.stroke();
      g.strokeStyle = COZY_INK; g.lineWidth = 2;
      for (var cw = 0; cw < 3; cw++) {
        g.beginPath(); g.moveTo(-58 + cw * 3, 42); g.lineTo(-62 + cw * 5, 51); g.stroke();
        g.beginPath(); g.moveTo(58 - cw * 3, 42); g.lineTo(62 - cw * 5, 51); g.stroke();
      }
    } else {
      /* wraith */
      g.fillStyle = '#4a3a5f';
      g.strokeStyle = COZY_INK; g.lineWidth = 3.4;
      g.beginPath();
      g.moveTo(-40, -18);
      g.bezierCurveTo(-48, -64, 48, -64, 40, -18);
      g.bezierCurveTo(52, 8, 60, 34, 58, 56);
      g.quadraticCurveTo(46, 48, 38, 60);
      g.quadraticCurveTo(24, 48, 14, 62);
      g.quadraticCurveTo(0, 48, -14, 62);
      g.quadraticCurveTo(-24, 48, -38, 60);
      g.quadraticCurveTo(-46, 48, -58, 56);
      g.bezierCurveTo(-60, 34, -52, 8, -40, -18);
      g.closePath(); g.fill(); g.stroke();
      /* hood */
      g.fillStyle = '#352b46';
      g.beginPath(); g.ellipse(0, -24, 31, 35, 0, 0, TAU); g.fill(); g.stroke();
      /* eyes */
      g.fillStyle = COZY_CREAM;
      g.beginPath(); g.arc(-12, -30, 5.4, 0, TAU); g.fill();
      g.beginPath(); g.arc(12, -30, 5.4, 0, TAU); g.fill();
      g.fillStyle = color;
      g.beginPath(); g.arc(-12, -30, 2.1, 0, TAU); g.fill();
      g.beginPath(); g.arc(12, -30, 2.1, 0, TAU); g.fill();
      /* wispy arms */
      g.strokeStyle = '#4a3a5f'; g.lineWidth = 9;
      g.beginPath(); g.moveTo(-40, -4); g.quadraticCurveTo(-66, 10, -62, 30); g.stroke();
      g.beginPath(); g.moveTo(40, -4); g.quadraticCurveTo(66, 10, 62, 30); g.stroke();
      g.strokeStyle = COZY_INK; g.lineWidth = 1.8;
      g.beginPath(); g.moveTo(-40, -6); g.quadraticCurveTo(-66, 10, -62, 30); g.stroke();
      g.beginPath(); g.moveTo(40, -6); g.quadraticCurveTo(66, 10, 62, 30); g.stroke();
      /* little spectral curls */
      g.strokeStyle = 'rgba(255,248,234,.3)'; g.lineWidth = 1.6;
      for (var wc = 0; wc < 4; wc++) {
        g.beginPath();
        g.arc(-24 + wc * 16, 54 + (wc % 2) * 4, 8, 0.2, Math.PI - 0.4);
        g.stroke();
      }
    }
    g.restore();
  }
