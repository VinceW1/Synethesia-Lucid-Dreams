/* ==========================================================================
   SCENE — backgrounds, menu, gallery
   ========================================================================== */

  var rainSeeds = [], emberSeeds = [], petalSeeds = [], speedSeeds = [], fireflySeeds = [];

  function itemById(id) {
    for (var i = 0; i < SHOP_ITEMS.length; i++) if (SHOP_ITEMS[i].id === id) return SHOP_ITEMS[i];
    return null;
  }

  function softEllipse(g, x, y, rx, ry, color, alpha) {
    if (rx <= 0 || ry <= 0) return;
    g.save();
    g.translate(x, y);
    g.scale(rx, ry);
    var grad = g.createRadialGradient(0, 0, 0.02, 0, 0, 1);
    grad.addColorStop(0, rgba(color, alpha));
    grad.addColorStop(0.55, rgba(color, alpha * 0.5));
    grad.addColorStop(1, rgba(color, 0));
    g.fillStyle = grad;
    g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill();
    g.restore();
  }

  function drawCloudBank(g, y, size, color, alpha, t, speed, seed) {
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 5; i++) {
      var span = VW + size * 3;
      var x = ((t * speed + seed * 977 + i * size * 0.6) % span + span) % span - size * 1.5;
      var wob = Math.sin(t * 0.14 + i + seed) * size * 0.22;
      softEllipse(g, x, y + wob + Math.sin(i * 2.1 + seed) * size * 0.1, size * (0.9 + (i % 3) * 0.28), size * 0.32, color, alpha * (0.6 + 0.2 * (i % 3)));
    }
    g.restore();
  }

  function drawStarField(t, alpha) {
    if (layers.stars) {
      sc.save();
      sc.globalAlpha = alpha == null ? 1 : alpha;
      sc.drawImage(layers.stars.canvas, 0, 0, layers.stars.w, layers.stars.h);
      sc.restore();
    }
    sc.save();
    sc.globalCompositeOperation = 'lighter';
    for (var i = 0; i < starSeeds.length; i++) {
      var s = starSeeds[i];
      var a = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(t * 0.9 + s.ph));
      softCircle(sc, s.x + mousePar.x * 4, s.y + mousePar.y * 3, s.r * 6, '#dfe9ff', a * 0.22);
      sc.fillStyle = 'rgba(255,255,255,' + (a * 0.9) + ')';
      sc.beginPath(); sc.arc(s.x + mousePar.x * 4, s.y + mousePar.y * 3, s.r, 0, TAU); sc.fill();
    }
    sc.restore();
  }

  function drawAurora(t, colA, colB) {
    sc.save();
    sc.globalCompositeOperation = 'lighter';
    for (var k = 0; k < 2; k++) {
      var grad = sc.createLinearGradient(0, VH * (0.12 + k * 0.12), 0, VH * 0.62);
      grad.addColorStop(0, rgba(k ? colA : colB, 0));
      grad.addColorStop(0.35, rgba(k ? colA : colB, 0.09));
      grad.addColorStop(0.7, rgba(k ? colB : colA, 0.05));
      grad.addColorStop(1, rgba(k ? colB : colA, 0));
      sc.strokeStyle = grad;
      sc.lineWidth = (k ? 46 : 84);
      sc.beginPath();
      for (var x = -60; x <= VW + 60; x += 36) {
        var y = VH * (0.2 + k * 0.1)
          + Math.sin(x * 0.0032 + t * (0.16 + k * 0.05) + k * 1.9) * 46
          + Math.sin(x * 0.0013 - t * 0.11 + k) * 86;
        if (x === -60) sc.moveTo(x, y); else sc.lineTo(x, y);
      }
      sc.stroke();
    }
    sc.restore();
  }

  function drawMenuSky(t, themeKey, dim) {
    var theme = THEMES[themeKey] || THEMES.aurora;
    var sky = theme.sky;
    var grad = sc.createLinearGradient(0, 0, 0, VH);
    grad.addColorStop(0, shade(sky[0], 0.35));
    grad.addColorStop(0.38, sky[1]);
    grad.addColorStop(0.72, sky[2]);
    grad.addColorStop(1, shade(sky[3], 0.42));
    sc.fillStyle = grad;
    sc.fillRect(0, 0, VW, VH);

    /* nebula washes */
    sc.save();
    sc.globalCompositeOperation = 'lighter';
    var n = theme.nebula;
    softCircle(sc, VW * 0.22 + Math.sin(t * 0.031) * VW * 0.03, VH * 0.36, Math.max(VW, VH) * 0.46, n[0], 0.3);
    softCircle(sc, VW * 0.82 + Math.cos(t * 0.025) * VW * 0.03, VH * 0.26, Math.max(VW, VH) * 0.34, n[1], 0.22);
    softCircle(sc, VW * 0.56, VH * 0.82, Math.max(VW, VH) * 0.5, n[2], 0.18);
    softCircle(sc, VW * 0.5, VH * 0.52, Math.max(VW, VH) * 0.24, theme.accent, 0.06);
    sc.restore();

    drawStarField(t, 0.9);
    drawAurora(t, theme.accent2, theme.accent);

    /* distant planet */
    var pr = Math.min(VW, VH) * 0.075;
    var px = VW * 0.835, py = VH * 0.175;
    sc.save();
    sc.globalCompositeOperation = 'lighter';
    softCircle(sc, px, py, pr * 3.4, theme.accent2, 0.1);
    var pg = sc.createRadialGradient(px - pr * 0.35, py - pr * 0.4, pr * 0.1, px, py, pr);
    pg.addColorStop(0, 'rgba(255,255,255,.4)');
    pg.addColorStop(0.35, rgba(theme.accent2, 0.34));
    pg.addColorStop(1, rgba(theme.accent, 0.04));
    sc.fillStyle = pg;
    sc.beginPath(); sc.arc(px, py, pr, 0, TAU); sc.fill();
    sc.strokeStyle = rgba(theme.spark, 0.2);
    sc.lineWidth = 1;
    sc.beginPath(); sc.ellipse(px, py, pr * 1.7, pr * 0.42, -0.42, 0, TAU); sc.stroke();
    sc.beginPath(); sc.ellipse(px, py, pr * 1.95, pr * 0.52, -0.42, 0, TAU); sc.stroke();
    sc.restore();

    drawCloudBank(sc, VH * 0.69, Math.min(VW, VH) * 0.17, '#c3b6ff', 0.07, t, 9, 1);
    drawCloudBank(sc, VH * 0.82, Math.min(VW, VH) * 0.23, '#ffcaa1', 0.06, t, 5, 4);
    drawCloudBank(sc, VH * 0.5, Math.min(VW, VH) * 0.12, '#a8d8ff', 0.045, t, 13, 2);

    /* horizon warmth */
    var hg = sc.createLinearGradient(0, VH * 0.62, 0, VH);
    hg.addColorStop(0, 'rgba(255,180,140,0)');
    hg.addColorStop(0.62, rgba(theme.sky[3], 0.16));
    hg.addColorStop(1, 'rgba(5,4,15,.5)');
    sc.fillStyle = hg;
    sc.fillRect(0, VH * 0.62, VW, VH * 0.38);

    if (dim) {
      sc.fillStyle = 'rgba(4,3,13,' + dim + ')';
      sc.fillRect(0, 0, VW, VH);
    }
  }

  function drawMotes(t, colorA, colorB, alphaScale) {
    sc.save();
    sc.globalCompositeOperation = 'lighter';
    for (var i = 0; i < moteSeeds.length; i++) {
      var s = moteSeeds[i];
      var y = (s.y - t * s.sp) % VH;
      if (y < 0) y += VH;
      var x = s.x + Math.sin(t * 0.3 + s.ph) * s.amp + mousePar.x * (12 + s.r * 9);
      var tw = 0.45 + 0.55 * Math.sin(t * 0.7 + s.ph);
      var a = s.a * tw * (alphaScale == null ? 1 : alphaScale);
      if (a <= 0.01) continue;
      sc.fillStyle = rgba(i % 3 === 0 ? colorB : colorA, a);
      sc.beginPath();
      sc.arc(x, y, s.r, 0, TAU);
      sc.fill();
      if (i % 9 === 0) softCircle(sc, x, y, s.r * 7, i % 3 === 0 ? colorB : colorA, a * 0.35);
    }
    sc.restore();
  }

  /* ---------------------------------------------------------------- */
  /*  Cached scene layers                                              */
  /* ---------------------------------------------------------------- */
  function buildLayers() {
    layers.stars = mkLayer(function (g, w, h) {
      var rng = mulberry32(7741);
      var count = Math.min(420, Math.round(w * h / 4200));
      for (var i = 0; i < count; i++) {
        var x = rng() * w, y = rng() * h * 0.9;
        var r = 0.3 + rng() * 1.25;
        var a = 0.15 + rng() * 0.7;
        var blue = rng() > 0.7;
        g.fillStyle = blue ? 'rgba(170,205,255,' + a + ')' : 'rgba(255,246,232,' + a + ')';
        g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
        if (r > 1.1) {
          g.strokeStyle = 'rgba(220,235,255,' + (a * 0.45) + ')';
          g.lineWidth = 0.6;
          g.beginPath();
          g.moveTo(x - r * 3.4, y); g.lineTo(x + r * 3.4, y);
          g.moveTo(x, y - r * 3.4); g.lineTo(x, y + r * 3.4);
          g.stroke();
        }
      }
      /* faint band of dust */
      var band = g.createLinearGradient(0, h * 0.12, w, h * 0.7);
      band.addColorStop(0, 'rgba(120,140,255,0)');
      band.addColorStop(0.45, 'rgba(150,155,255,.05)');
      band.addColorStop(0.75, 'rgba(220,170,255,.03)');
      band.addColorStop(1, 'rgba(120,140,255,0)');
      g.fillStyle = band;
      g.beginPath();
      g.moveTo(0, h * 0.26);
      g.bezierCurveTo(w * 0.4, h * 0.05, w * 0.66, h * 0.42, w, h * 0.3);
      g.lineTo(w, h * 0.52);
      g.bezierCurveTo(w * 0.7, h * 0.66, w * 0.3, h * 0.26, 0, h * 0.48);
      g.closePath();
      g.fill();
    });

    layers.castle = mkLayer(drawCastleLayer);
    layers.bistro = mkLayer(drawBistroLayer);
    layers.neon = mkLayer(drawNeonLayer);
    layers.meadow = mkLayer(drawMeadowLayer);

    var rng = mulberry32(9911);
    rainSeeds = [];
    for (var i = 0; i < 72; i++) {
      rainSeeds.push({
        x: rng() * VW, y: rng() * VH, len: 10 + rng() * 42,
        sp: 380 + rng() * 520, a: 0.06 + rng() * 0.16, slant: 0.1 + rng() * 0.12
      });
    }
    emberSeeds = [];
    for (var j = 0; j < 44; j++) {
      emberSeeds.push({
        x: rng() * VW, y: rng() * VH, sp: 8 + rng() * 30,
        r: 0.8 + rng() * 2.4, ph: rng() * TAU, a: 0.25 + rng() * 0.5
      });
    }
    petalSeeds = [];
    for (var k = 0; k < 34; k++) {
      petalSeeds.push({
        x: rng() * VW, y: rng() * VH, sp: 12 + rng() * 26,
        r: 2 + rng() * 4, ph: rng() * TAU, a: 0.2 + rng() * 0.45
      });
    }
    speedSeeds = [];
    for (var m = 0; m < 26; m++) {
      speedSeeds.push({
        x: rng() * VW, y: rng() * VH * 0.72, len: 40 + rng() * 180,
        sp: 240 + rng() * 700, a: 0.06 + rng() * 0.18
      });
    }
    fireflySeeds = [];
    for (var n = 0; n < 26; n++) {
      fireflySeeds.push({
        x: rng() * VW, y: VH * (0.4 + rng() * 0.55),
        ph: rng() * TAU, sp: 0.3 + rng() * 0.8, r: 1.2 + rng() * 2.2
      });
    }
  }

  function drawCastleLayer(g, w, h) {
    var k = Math.min(w * 0.92, h * 0.8);
    var horizon = h * 0.8;
    var mtn = g.createLinearGradient(0, h * 0.45, 0, horizon);
    mtn.addColorStop(0, 'rgba(34,24,58,0)');
    mtn.addColorStop(1, 'rgba(16,10,32,.85)');
    g.fillStyle = mtn;
    g.beginPath();
    g.moveTo(0, horizon);
    for (var i = 0; i <= 12; i++) {
      var x = i / 12 * w;
      var peak = horizon - (Math.sin(i * 1.9) * 0.5 + 0.5) * h * 0.15 - (i % 4 === 0 ? h * 0.06 : 0);
      g.lineTo(x, peak);
    }
    g.lineTo(w, horizon);
    g.lineTo(w, h);
    g.lineTo(0, h);
    g.closePath();
    g.fill();

    /* fog */
    var fog = g.createLinearGradient(0, horizon - h * 0.12, 0, horizon + h * 0.1);
    fog.addColorStop(0, 'rgba(90,70,130,0)');
    fog.addColorStop(0.6, 'rgba(90,70,130,.16)');
    fog.addColorStop(1, 'rgba(20,14,36,.6)');
    g.fillStyle = fog;
    g.fillRect(0, horizon - h * 0.12, w, h * 0.22);

    var cx = w * 0.69;
    var base = horizon + h * 0.012;
    var s = k * 0.62;

    g.save();
    g.fillStyle = '#0c0819';
    g.strokeStyle = 'rgba(255,186,120,.16)';
    g.lineWidth = 1;
    /* cliff */
    g.beginPath();
    g.moveTo(cx - s * 0.7, base + s * 0.02);
    g.bezierCurveTo(cx - s * 0.35, base - s * 0.09, cx + s * 0.2, base - s * 0.07, cx + s * 0.72, base + s * 0.03);
    g.lineTo(cx + s * 0.82, h);
    g.lineTo(cx - s * 0.82, h);
    g.closePath();
    g.fill();

    function crenel(x, y, tw, count, unit) {
      for (var c = 0; c < count; c++) {
        if (c % 2 === 0) g.fillRect(x + c * unit, y - unit, unit, unit);
      }
    }
    /* curtain wall */
    g.fillRect(cx - s * 0.48, base - s * 0.2, s * 0.96, s * 0.2);
    crenel(cx - s * 0.48, base - s * 0.2, s * 0.96, 10, s * 0.096);
    /* gate */
    g.fillStyle = '#080512';
    g.beginPath();
    g.moveTo(cx - s * 0.085, base);
    g.lineTo(cx - s * 0.085, base - s * 0.11);
    g.quadraticCurveTo(cx, base - s * 0.19, cx + s * 0.085, base - s * 0.11);
    g.lineTo(cx + s * 0.085, base);
    g.closePath();
    g.fill();
    g.fillStyle = '#0c0819';

    /* left tower */
    var lx = cx - s * 0.45, lw = s * 0.15, lh = s * 0.36;
    g.fillRect(lx - lw / 2, base - lh, lw, lh);
    crenel(lx - lw / 2, base - lh, lw, 3, lw / 3);
    g.fillStyle = '#0a0716';
    g.beginPath();
    g.moveTo(lx - lw * 0.62, base - lh);
    g.lineTo(lx, base - lh - s * 0.15);
    g.lineTo(lx + lw * 0.62, base - lh);
    g.closePath();
    g.fill();

    /* right tower */
    var rx = cx + s * 0.45;
    g.fillRect(rx - lw / 2, base - lh * 0.92, lw, lh * 0.92);
    crenel(rx - lw / 2, base - lh * 0.92, lw, 3, lw / 3);
    g.fillStyle = '#0a0716';
    g.beginPath();
    g.moveTo(rx - lw * 0.62, base - lh * 0.92);
    g.lineTo(rx, base - lh * 0.92 - s * 0.14);
    g.lineTo(rx + lw * 0.62, base - lh * 0.92);
    g.closePath();
    g.fill();

    /* keep */
    var kw = s * 0.26, kh = s * 0.52;
    g.fillStyle = '#0b0718';
    g.fillRect(cx - kw / 2, base - kh, kw, kh);
    crenel(cx - kw / 2, base - kh, kw, 5, kw / 5);
    g.fillStyle = '#090614';
    g.beginPath();
    g.moveTo(cx - kw * 0.56, base - kh);
    g.lineTo(cx, base - kh - s * 0.2);
    g.lineTo(cx + kw * 0.56, base - kh);
    g.closePath();
    g.fill();
    /* flag */
    g.strokeStyle = 'rgba(255,190,130,.35)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(cx, base - kh - s * 0.2);
    g.lineTo(cx, base - kh - s * 0.31);
    g.stroke();
    g.fillStyle = 'rgba(190,90,80,.28)';
    g.beginPath();
    g.moveTo(cx, base - kh - s * 0.31);
    g.lineTo(cx + s * 0.07, base - kh - s * 0.29);
    g.lineTo(cx, base - kh - s * 0.25);
    g.closePath();
    g.fill();

    /* glowing windows */
    function win(x, y, ww, hh, a) {
      g.save();
      g.shadowColor = 'rgba(255,178,96,.9)';
      g.shadowBlur = 14;
      g.fillStyle = 'rgba(255,196,122,' + a + ')';
      g.beginPath();
      g.moveTo(x - ww / 2, y + hh);
      g.lineTo(x - ww / 2, y - hh * 0.2);
      g.quadraticCurveTo(x, y - hh, x + ww / 2, y - hh * 0.2);
      g.lineTo(x + ww / 2, y + hh);
      g.closePath();
      g.fill();
      g.restore();
    }
    win(cx - kw * 0.24, base - kh + s * 0.1, s * 0.026, s * 0.038, 0.75);
    win(cx + kw * 0.24, base - kh + s * 0.1, s * 0.026, s * 0.038, 0.55);
    win(lx, base - lh + s * 0.07, s * 0.024, s * 0.034, 0.5);
    win(rx, base - lh * 0.92 + s * 0.06, s * 0.024, s * 0.034, 0.6);
    win(cx - s * 0.28, base - s * 0.12, s * 0.02, s * 0.028, 0.35);

    g.restore();
  }

  function drawBistroLayer(g, w, h) {
    var rng = mulberry32(5521);
    /* deep warm wash */
    var wash = g.createLinearGradient(0, 0, 0, h);
    wash.addColorStop(0, 'rgba(20,8,14,0)');
    wash.addColorStop(1, 'rgba(38,14,16,.55)');
    g.fillStyle = wash;
    g.fillRect(0, 0, w, h);

    /* window mullions */
    g.strokeStyle = 'rgba(18,8,14,.7)';
    g.lineWidth = Math.max(8, w * 0.012);
    g.strokeRect(-20, -20, w + 40, h + 40);
    g.lineWidth = Math.max(4, w * 0.005);
    g.beginPath();
    g.moveTo(w * 0.5, 0); g.lineTo(w * 0.5, h * 0.42);
    g.moveTo(0, h * 0.34); g.lineTo(w, h * 0.34);
    g.stroke();

    /* bokeh city lights */
    var cols = ['#ffb36b', '#ff8f7a', '#ffd49a', '#e9815c', '#ffc2a8'];
    for (var i = 0; i < 34; i++) {
      var x = rng() * w;
      var y = h * (0.08 + rng() * 0.55);
      var r = 8 + rng() * 54;
      softCircle(g, x, y, r, cols[i % cols.length], 0.07 + rng() * 0.1);
    }
    /* closer bokeh */
    for (var j = 0; j < 8; j++) {
      softCircle(g, rng() * w, h * (0.1 + rng() * 0.4), 30 + rng() * 60, '#ffb066', 0.05 + rng() * 0.06);
    }

    /* hanging lamps */
    var lampXs = [w * 0.16, w * 0.52, w * 0.86];
    for (var l = 0; l < lampXs.length; l++) {
      var lx = lampXs[l];
      var ly = h * (0.16 + (l % 2) * 0.05);
      g.strokeStyle = 'rgba(20,10,14,.8)';
      g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(lx, 0); g.lineTo(lx, ly - h * 0.035); g.stroke();
      var shade = g.createLinearGradient(lx - 30, ly, lx + 30, ly);
      shade.addColorStop(0, '#3a1b17');
      shade.addColorStop(0.5, '#6d3324');
      shade.addColorStop(1, '#3a1b17');
      g.fillStyle = shade;
      g.beginPath();
      g.moveTo(lx - 26, ly);
      g.lineTo(lx + 26, ly);
      g.lineTo(lx + 14, ly - h * 0.035);
      g.lineTo(lx - 14, ly - h * 0.035);
      g.closePath();
      g.fill();
      g.save();
      g.globalCompositeOperation = 'lighter';
      softCircle(g, lx, ly + 16, 70, '#ffb066', 0.28);
      softCircle(g, lx, ly + 6, 160, '#ff9a5e', 0.07);
      g.fillStyle = 'rgba(255,205,142,.9)';
      g.beginPath(); g.ellipse(lx, ly + 2, 14, 7, 0, 0, TAU); g.fill();
      g.restore();
    }

    /* counter silhouette at the very bottom */
    var counter = g.createLinearGradient(0, h * 0.86, 0, h);
    counter.addColorStop(0, 'rgba(26,10,12,0)');
    counter.addColorStop(1, 'rgba(14,5,8,.92)');
    g.fillStyle = counter;
    g.fillRect(0, h * 0.82, w, h * 0.18);

    /* plant fronds at edges */
    g.strokeStyle = 'rgba(30,44,32,.45)';
    g.lineWidth = 2;
    for (var f = 0; f < 8; f++) {
      g.beginPath();
      g.moveTo(w * 0.04, h);
      g.bezierCurveTo(w * (0.05 + f * 0.008), h * 0.8, w * (0.02 + f * 0.01), h * 0.7, w * (0.1 + f * 0.012), h * (0.66 - f * 0.014));
      g.stroke();
    }
  }

  function drawNeonLayer(g, w, h) {
    var rng = mulberry32(3311);
    var horizon = h * 0.74;
    /* sun */
    var sunX = w * 0.5, sunY = h * 0.36, sr = Math.min(w, h) * 0.2;
    var sg = g.createLinearGradient(sunX, sunY - sr, sunX, sunY + sr);
    sg.addColorStop(0, 'rgba(255,213,120,.9)');
    sg.addColorStop(0.5, 'rgba(255,110,150,.65)');
    sg.addColorStop(1, 'rgba(170,50,200,.2)');
    g.save();
    g.globalCompositeOperation = 'lighter';
    softCircle(g, sunX, sunY, sr * 3, '#ff5fae', 0.14);
    g.fillStyle = sg;
    g.beginPath(); g.arc(sunX, sunY, sr, 0, TAU); g.fill();
    /* slats */
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = '#000';
    for (var s = 0; s < 8; s++) {
      var yy = sunY + sr * (0.08 + s * 0.13);
      g.fillRect(sunX - sr, yy, sr * 2, 2 + s * 1.8);
    }
    g.restore();

    /* far mountains */
    g.fillStyle = 'rgba(18,8,38,.9)';
    g.beginPath();
    g.moveTo(0, horizon);
    for (var i = 0; i <= 8; i++) {
      g.lineTo(i / 8 * w, horizon - (Math.sin(i * 2.3) * 0.5 + 0.5) * h * 0.1);
    }
    g.lineTo(w, horizon); g.lineTo(w, h); g.lineTo(0, h); g.closePath(); g.fill();

    /* skyline */
    var bx = 0;
    while (bx < w) {
      var bw = w * (0.03 + rng() * 0.06);
      var bh = h * (0.04 + rng() * 0.17);
      g.fillStyle = 'rgba(10,4,24,.95)';
      g.fillRect(bx, horizon - bh, bw, bh + h * 0.06);
      var neon = rng() < 0.5 ? 'rgba(95,227,255,.55)' : 'rgba(255,95,210,.5)';
      g.strokeStyle = neon;
      g.lineWidth = 1;
      g.beginPath(); g.moveTo(bx, horizon - bh); g.lineTo(bx + bw, horizon - bh); g.stroke();
      /* windows */
      for (var wy = 0; wy < 5; wy++) {
        for (var wx = 0; wx < 3; wx++) {
          if (rng() < 0.35) {
            g.fillStyle = rng() < 0.5 ? 'rgba(255,210,130,.4)' : 'rgba(120,230,255,.35)';
            g.fillRect(bx + bw * (0.18 + wx * 0.25), horizon - bh + 5 + wy * bh * 0.16, Math.max(1.5, bw * 0.08), Math.max(1.5, bh * 0.03));
          }
        }
      }
      bx += bw + w * 0.006;
    }

    /* grid floor */
    var vpX = w * 0.5;
    g.save();
    g.strokeStyle = 'rgba(255,90,220,.16)';
    g.lineWidth = 1;
    for (var line = 0; line < 22; line++) {
      var p = Math.pow(line / 22, 2.4);
      var yy = horizon + (h - horizon) * p;
      g.beginPath(); g.moveTo(0, yy); g.lineTo(w, yy); g.stroke();
    }
    g.strokeStyle = 'rgba(95,227,255,.13)';
    for (var v = -10; v <= 10; v++) {
      g.beginPath(); g.moveTo(vpX, horizon); g.lineTo(vpX + v * w * 0.16, h); g.stroke();
    }
    g.restore();

    /* highway glow at horizon */
    var hg = g.createLinearGradient(0, horizon - h * 0.08, 0, horizon + h * 0.06);
    hg.addColorStop(0, 'rgba(255,90,220,0)');
    hg.addColorStop(0.6, 'rgba(255,90,220,.16)');
    hg.addColorStop(1, 'rgba(95,227,255,0)');
    g.fillStyle = hg;
    g.fillRect(0, horizon - h * 0.08, w, h * 0.14);
  }

  function drawMeadowLayer(g, w, h) {
    var rng = mulberry32(2244);
    /* sun */
    var sx = w * 0.7, sy = h * 0.28, sr = Math.min(w, h) * 0.14;
    g.save();
    g.globalCompositeOperation = 'lighter';
    softCircle(g, sx, sy, sr * 3.1, '#ffd9c4', 0.16);
    var sun = g.createRadialGradient(sx - sr * 0.3, sy - sr * 0.3, sr * 0.1, sx, sy, sr);
    sun.addColorStop(0, 'rgba(255,253,240,.95)');
    sun.addColorStop(0.6, 'rgba(255,225,200,.75)');
    sun.addColorStop(1, 'rgba(255,198,190,.12)');
    g.fillStyle = sun;
    g.beginPath(); g.arc(sx, sy, sr, 0, TAU); g.fill();
    g.restore();

    /* far hills */
    function hill(yBase, amp, color, phase) {
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(0, h);
      g.lineTo(0, yBase + Math.sin(phase) * amp);
      for (var x = 0; x <= w; x += w / 14) {
        g.quadraticCurveTo(
          x + w / 28, yBase + Math.sin(phase + x * 0.004) * amp - amp * 0.7,
          x + w / 14, yBase + Math.sin(phase + (x + w / 14) * 0.004) * amp
        );
      }
      g.lineTo(w, h);
      g.closePath();
      g.fill();
    }
    hill(h * 0.66, h * 0.035, 'rgba(52,41,86,.85)', 0.4);
    hill(h * 0.72, h * 0.03, 'rgba(63,49,96,.9)', 2.1);
    hill(h * 0.8, h * 0.025, 'rgba(45,35,74,.96)', 4.2);

    /* lavender field */
    var baseY = h * 0.82;
    var stems = Math.round(w / 5);
    for (var i = 0; i < stems; i++) {
      var x = rng() * w;
      var y = baseY + rng() * h * 0.18;
      var len = h * (0.03 + rng() * 0.1);
      var sway = (rng() - 0.5) * w * 0.012;
      var shade2 = 0.25 + rng() * 0.4;
      g.strokeStyle = 'rgba(120,100,170,' + shade2 + ')';
      g.lineWidth = 0.8 + rng() * 1.2;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + sway, y - len * 0.5, x + sway * 2, y - len);
      g.stroke();
      g.fillStyle = 'rgba(' + Math.round(150 + rng() * 60) + ',' + Math.round(120 + rng() * 50) + ',210,' + (0.2 + rng() * 0.4) + ')';
      for (var b = 0; b < 3; b++) {
        g.beginPath();
        g.ellipse(x + sway * 2 + (rng() - 0.5) * 5, y - len + b * 3, 1.6, 3.2, 0.4, 0, TAU);
        g.fill();
      }
    }

    /* foreground haze */
    var haze = g.createLinearGradient(0, h * 0.72, 0, h);
    haze.addColorStop(0, 'rgba(120,90,150,0)');
    haze.addColorStop(1, 'rgba(18,12,34,.72)');
    g.fillStyle = haze;
    g.fillRect(0, h * 0.72, w, h * 0.28);
  }

  /* ---------------------------------------------------------------- */
  /*  Menu scene                                                       */
  /* ---------------------------------------------------------------- */
  function drawMenuScene(t) {
    var theme = save.equipped.theme;
    drawMenuSky(t, theme, 0);

    var L = menuOrbLayout();
    var s = clamp(Math.min(VW / 860, VH / 900) * 1.2, 0.44, 1.12);

    drawMotes(t, THEMES[theme] ? THEMES[theme].spark : '#ffd39a', THEMES[theme] ? THEMES[theme].accent2 : '#5fe3ff', 0.85);

    /* warm glow behind the sleeper */
    sc.save();
    sc.globalCompositeOperation = 'lighter';
    softCircle(sc, L.cx, L.cy + VH * 0.03, Math.min(VW, VH) * 0.34, '#ffd7a0', 0.05);
    sc.restore();

    drawSleeper(sc, L.cx, L.cy, s, t);

    /* companion drifting near the sleeper */
    var comp = itemById(save.equipped.companion);
    if (comp) {
      var ca = t * 0.32;
      drawCompanion(sc, comp.id, L.cx + Math.cos(ca) * 150 * s, L.cy + 40 * s + Math.sin(ca * 1.3) * 26 * s, 0.72 * Math.max(0.8, s), t, comp.color);
    }

    /* orbs */
    var order = [1, 2, 0, 3];
    for (var oi = 0; oi < order.length; oi++) {
      var idx = order[oi];
      var orb = L.orbs[idx];
      var w = WORLDS[idx];
      var hover = state.hoverOrb === idx;
      drawOrb(sc, orb.x + mousePar.x * 12, orb.y + mousePar.y * 8, orb.r, w, t, {
        hover: hover,
        selected: hover,
        alpha: 1
      });
    }

    /* labels */
    if (VW >= 820 && VH > 700) {
      for (var li = 0; li < 4; li++) {
        var lo = L.orbs[li];
        var lw = WORLDS[li];
        var isHover = state.hoverOrb === li;
        var ly = lo.y + lo.r + 24;
        setFont(sc, 11, 600, '"Avenir Next","Segoe UI",system-ui,sans-serif', '0.16em');
        sc.fillStyle = isHover ? 'rgba(255,255,255,.95)' : 'rgba(232,226,255,.62)';
        sc.textAlign = 'center';
        sc.textBaseline = 'middle';
        sc.fillText(lw.name.toUpperCase(), lo.x, ly);
        if (isHover) {
          setFont(sc, 9, 500, '"Avenir Next","Segoe UI",system-ui,sans-serif', '0.2em');
          sc.fillStyle = 'rgba(255,220,170,.7)';
          sc.fillText('CLICK TO DREAM', lo.x, ly + 15);
        }
      }
    }

    /* foreground haze + drifting light */
    sc.save();
    sc.globalCompositeOperation = 'lighter';
    softCircle(sc, VW * 0.18 + Math.sin(t * 0.2) * 60, VH * 0.72, Math.min(VW, VH) * 0.22, '#6b8cff', 0.04);
    softCircle(sc, VW * 0.84 + Math.cos(t * 0.17) * 50, VH * 0.68, Math.min(VW, VH) * 0.2, '#ff9a7a', 0.035);
    sc.restore();
    drawMotes(t * 1.2, '#ffffff', THEMES[theme] ? THEMES[theme].accent : '#9c8bff', 0.25);
  }

  /* ---------------------------------------------------------------- */
  /*  Dream gallery                                                    */
  /* ---------------------------------------------------------------- */
  function drawSelectScene(t) {
    var world = WORLDS[state.selected];
    var theme = save.equipped.theme;
    drawMenuSky(t * 0.85, theme, 0.28);

    var L = selectOrbLayout();
    var ease = easeInOutCubic(state.selectEase);
    var menuL = menuOrbLayout();

    /* portal */
    sc.save();
    sc.globalCompositeOperation = 'lighter';
    softCircle(sc, L.cx, L.cy, L.R * 2.1, world.orb.glow, 0.08 + 0.03 * Math.sin(t * 1.2));
    softCircle(sc, L.cx, L.cy, L.R * 1.2, world.orb.mid, 0.1);
    sc.restore();

    /* rings */
    sc.save();
    sc.translate(L.cx, L.cy);
    sc.rotate(t * 0.05);
    sc.strokeStyle = rgba(world.orb.core, 0.14);
    sc.lineWidth = 1;
    sc.setLineDash([2, 10]);
    sc.beginPath(); sc.arc(0, 0, L.R * 1.23, 0, TAU); sc.stroke();
    sc.setLineDash([]);
    sc.strokeStyle = rgba(world.orb.core, 0.08);
    sc.beginPath(); sc.arc(0, 0, L.R * 0.62, 0, TAU); sc.stroke();
    for (var ti = 0; ti < 24; ti++) {
      var ang = ti / 24 * TAU - t * 0.08;
      var rr = L.R * 1.23;
      var len = ti % 6 === 0 ? 6 : 2;
      sc.strokeStyle = rgba(world.orb.core, ti % 6 === 0 ? 0.4 : 0.16);
      sc.beginPath();
      sc.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      sc.lineTo(Math.cos(ang) * (rr + len), Math.sin(ang) * (rr + len));
      sc.stroke();
    }
    sc.restore();

    /* central sigil */
    sc.save();
    sc.globalAlpha = 0.24 + 0.05 * Math.sin(t * 1.4);
    sc.shadowColor = rgba(world.orb.glow, 0.7);
    sc.shadowBlur = 40;
    drawWorldGlyph(sc, world.id, L.cx, L.cy, L.R * 0.34, world.orb.core, 0.55);
    sc.restore();

    /* orbiting dust */
    sc.save();
    sc.globalCompositeOperation = 'lighter';
    for (var d = 0; d < 28; d++) {
      var da = t * (0.08 + (d % 5) * 0.012) + d * 0.9;
      var dr = L.R * (0.68 + ((d * 37) % 100) / 100 * 0.75);
      var dx = L.cx + Math.cos(da) * dr;
      var dy = L.cy + Math.sin(da) * dr * 0.98;
      sc.fillStyle = rgba(d % 4 === 0 ? world.orb.core : world.orb.glow, 0.15 + 0.4 * (0.5 + 0.5 * Math.sin(t * 2 + d)));
      sc.beginPath(); sc.arc(dx, dy, d % 7 === 0 ? 2.1 : 1.1, 0, TAU); sc.fill();
    }
    sc.restore();

    /* orbs converging from the menu */
    var drawOrder = [];
    for (var i = 0; i < 4; i++) {
      var from = menuL.orbs[i];
      var to = L.orbs[i];
      var drift = Math.sin(t * 0.7 + i * 1.6) * L.R * 0.012;
      drawOrder.push({
        i: i,
        x: lerp(from.x, to.x, ease) + drift,
        y: lerp(from.y, to.y, ease) + Math.cos(t * 0.6 + i) * L.R * 0.01,
        r: lerp(from.r, to.r * (i === state.selected ? 1.12 : 0.86), ease),
        orb: to
      });
    }
    drawOrder.sort(function (a, b) { return a.y - b.y; });

    for (var oi = 0; oi < drawOrder.length; oi++) {
      var od = drawOrder[oi];
      var w = WORLDS[od.i];
      var isSel = od.i === state.selected;
      var isHover = state.hoverOrb === od.i;
      drawOrb(sc, od.x, od.y, od.r, w, t, {
        selected: isSel,
        hover: isHover,
        alpha: isSel ? 1 : 0.72
      });
      if (L.desktop) {
        setFont(sc, isSel ? 11 : 9, 600, '"Avenir Next","Segoe UI",system-ui,sans-serif', '0.2em');
        sc.fillStyle = isSel ? 'rgba(255,255,255,.92)' : 'rgba(226,220,255,.4)';
        sc.textAlign = 'center';
        sc.textBaseline = 'middle';
        sc.fillText(w.name.toUpperCase(), od.x, od.y + od.r + (isSel ? 25 : 19));
      }
    }

    /* companion circling the chosen dream */
    var comp = itemById(save.equipped.companion);
    if (comp) {
      var chosen = L.orbs[state.selected];
      var ca = t * 0.5;
      drawCompanion(
        sc, comp.id,
        chosen.x + Math.cos(ca) * (L.r * 1.75),
        chosen.y + Math.sin(ca) * (L.r * 1.2),
        0.8, t, comp.color
      );
    }

    if (L.desktop) {
      setFont(sc, 9, 600, '"Avenir Next","Segoe UI",system-ui,sans-serif', '0.34em');
      sc.fillStyle = 'rgba(235,228,255,.32)';
      sc.textAlign = 'center';
      sc.textBaseline = 'middle';
      sc.fillText('DREAM ' + ('0' + (state.selected + 1)).slice(-2) + ' / 04', L.cx, L.cy + L.R + L.r + 62);
    }

    drawMotes(t * 0.9, world.orb.core, world.orb.glow, 0.45);
  }
