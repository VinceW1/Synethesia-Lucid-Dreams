/* ==========================================================================
   PLAY ART — storybook stages, paper receptors, flat notes, combat effects
   ========================================================================== */

  function playLayout() {
    var padOn = touchEnabled();
    var key = VW + 'x' + VH + ':' + (padOn ? 1 : 0);
    if (_layoutCache && _layoutKey === key) return _layoutCache;
    var areaW = Math.min(VW * (padOn ? 0.9 : 0.84), 560);
    var laneW = areaW / 4;
    var hitY = padOn
      ? VH - Math.max(200, Math.min(218, VH * 0.24))
      : VH - Math.max(106, Math.min(184, VH * 0.18));
    hitY = Math.max(hitY, VH * 0.54);
    var noteSize = clamp(laneW * 0.58, 28, 58);
    var layout = {
      left: (VW - areaW) / 2,
      areaW: areaW,
      laneW: laneW,
      hitY: hitY,
      noteSize: noteSize,
      travel: hitY + 120,
      top: VH * 0.08,
      padY: hitY + noteSize * 0.9
    };
    _layoutCache = layout;
    _layoutKey = key;
    return layout;
  }

  function laneX(i) {
    var L = playLayout();
    return L.left + L.laneW * (i + 0.5);
  }

  function drawStorybookCastle(baseY, scale) {
    var cx = VW * 0.5;
    sc.save();
    sc.translate(cx, baseY);
    sc.scale(scale, scale);
    sc.strokeStyle = COZY_INK;
    sc.lineWidth = 3;
    sc.lineJoin = 'round';

    /* wall */
    sc.fillStyle = '#6a546d';
    sc.beginPath();
    sc.moveTo(-240, 0);
    sc.lineTo(-240, -92);
    sc.lineTo(240, -92);
    sc.lineTo(240, 0);
    sc.closePath(); sc.fill(); sc.stroke();
    sc.fillStyle = '#8a6470';
    for (var m = -220; m < 240; m += 32) {
      sc.fillRect(m, -110, 18, 18);
      sc.strokeRect(m, -110, 18, 18);
    }

    /* towers */
    var towers = [
      { x: -190, w: 76, h: 218, roof: '#d48878' },
      { x: -66, w: 62, h: 148, roof: '#b3a3d9' },
      { x: 64, w: 82, h: 238, roof: '#d48878' },
      { x: 188, w: 58, h: 160, roof: '#b3a3d9' }
    ];
    towers.forEach(function (tw) {
      sc.fillStyle = '#7d5b6b';
      sc.beginPath();
      sc.rect(tw.x - tw.w / 2, -tw.h, tw.w, tw.h);
      sc.fill(); sc.stroke();
      sc.fillStyle = tw.roof;
      sc.beginPath();
      sc.moveTo(tw.x - tw.w / 2 - 10, -tw.h);
      sc.lineTo(tw.x, -tw.h - 64);
      sc.lineTo(tw.x + tw.w / 2 + 10, -tw.h);
      sc.closePath(); sc.fill(); sc.stroke();
      /* flag */
      sc.strokeStyle = COZY_INK; sc.lineWidth = 2;
      sc.beginPath(); sc.moveTo(tw.x, -tw.h - 64); sc.lineTo(tw.x, -tw.h - 92); sc.stroke();
      sc.fillStyle = COZY_MUSTARD;
      sc.beginPath(); sc.moveTo(tw.x, -tw.h - 92); sc.lineTo(tw.x + 26, -tw.h - 84); sc.lineTo(tw.x, -tw.h - 74); sc.closePath(); sc.fill(); sc.stroke();
      /* windows */
      sc.fillStyle = COZY_MUSTARD;
      for (var wy = -tw.h + 34; wy < -24; wy += 38) {
        sc.beginPath();
        sc.moveTo(tw.x - 7, wy);
        sc.lineTo(tw.x - 7, wy + 13);
        sc.quadraticCurveTo(tw.x, wy + 19, tw.x + 7, wy + 13);
        sc.lineTo(tw.x + 7, wy);
        sc.closePath(); sc.fill(); sc.stroke();
      }
      sc.fillStyle = '#6a4e5e';
      sc.beginPath();
      sc.moveTo(tw.x - 14, 0); sc.lineTo(tw.x - 14, -34);
      sc.quadraticCurveTo(tw.x, -54, tw.x + 14, -34);
      sc.lineTo(tw.x + 14, 0); sc.closePath(); sc.fill(); sc.stroke();
    });
    sc.restore();
  }

  function drawKeepScene(t) {
    var world = WORLDS[0];
    var grad = sc.createLinearGradient(0, 0, 0, VH);
    grad.addColorStop(0, '#28233f');
    grad.addColorStop(0.38, '#4a3d63');
    grad.addColorStop(0.7, '#a97784');
    grad.addColorStop(1, '#eab08f');
    sc.fillStyle = grad;
    sc.fillRect(0, 0, VW, VH);

    var rng = mulberry32(101);
    for (var s = 0; s < 30; s++) {
      var sx = rng() * VW, sy = rng() * VH * 0.55;
      sc.fillStyle = 'rgba(255,248,234,' + (0.25 + rng() * 0.55) + ')';
      sc.beginPath(); sc.arc(sx, sy, 0.7 + rng() * 1.2, 0, TAU); sc.fill();
    }

    drawCozyMoon(sc, VW * 0.72, VH * 0.23, Math.min(VW, VH) * 0.1, false);
    drawFlatCloud(sc, VW * 0.18, VH * 0.27, 280, 46, '#e8c4b2', 0.15);
    drawFlatCloud(sc, VW * 0.84, VH * 0.38, 320, 52, '#d8c4dc', 0.13);

    /* mountain layers */
    sc.fillStyle = '#4a3f5d';
    sc.beginPath();
    sc.moveTo(0, VH * 0.7);
    sc.lineTo(VW * 0.14, VH * 0.46);
    sc.lineTo(VW * 0.26, VH * 0.66);
    sc.lineTo(VW * 0.43, VH * 0.4);
    sc.lineTo(VW * 0.61, VH * 0.68);
    sc.lineTo(VW * 0.77, VH * 0.48);
    sc.lineTo(VW, VH * 0.69);
    sc.lineTo(VW, VH); sc.lineTo(0, VH);
    sc.closePath(); sc.fill();
    sc.strokeStyle = 'rgba(255,248,234,.16)'; sc.lineWidth = 1.4; sc.stroke();

    sc.fillStyle = '#372f4c';
    sc.beginPath();
    sc.moveTo(0, VH * 0.78);
    sc.bezierCurveTo(VW * 0.22, VH * 0.68, VW * 0.42, VH * 0.8, VW * 0.62, VH * 0.73);
    sc.bezierCurveTo(VW * 0.78, VH * 0.67, VW * 0.9, VH * 0.77, VW, VH * 0.72);
    sc.lineTo(VW, VH); sc.lineTo(0, VH); sc.closePath(); sc.fill();

    drawStorybookCastle(VH * 0.83, clamp(Math.min(VW / 1200, VH / 900), 0.55, 1.15));

    /* enemies only on fighting chapters */
    if (run && run.combat) {
      var c = run.combat;
      var es = clamp(Math.min(VW / 760, VH / 720), 0.62, 1.18) * (c.defeated ? 0.9 : 1);
      drawEnemy(
        sc, c.kind, VW * 0.5, VH * 0.28,
        es, t, c.flinch, c.defeated ? 0.38 : 0.9, c.color
      );
    }

    drawFlatCloud(sc, VW * 0.34, VH * 0.82, 480, 42, '#f4c7b0', 0.09);
    drawFlatCloud(sc, VW * 0.72, VH * 0.9, 420, 38, '#d8b8c8', 0.08);

    /* ember stars */
    sc.save();
    for (var e = 0; e < (gentleMotion() ? 10 : 22); e++) {
      var ex = (e * 173 + t * 12) % VW;
      var ey = (e * 97 + VH - t * (7 + e % 5 * 3)) % VH;
      var ea = 0.18 + 0.4 * (0.5 + 0.5 * Math.sin(t + e));
      sc.fillStyle = 'rgba(255,221,160,' + ea + ')';
      drawStar(sc, ex, ey, 4, 2.4, 0.8, 0.4);
      sc.fill();
    }
    sc.restore();
  }

  function drawBistroScene(t) {
    var grad = sc.createLinearGradient(0, 0, 0, VH);
    grad.addColorStop(0, '#3c2838');
    grad.addColorStop(0.5, '#69444c');
    grad.addColorStop(1, '#b7776a');
    sc.fillStyle = grad;
    sc.fillRect(0, 0, VW, VH);

    /* three tall café windows */
    var winW = Math.min(VW * 0.24, 280);
    var winY = VH * 0.16;
    var winH = VH * 0.48;
    [0.22, 0.5, 0.78].forEach(function (px, idx) {
      var x = VW * px - winW / 2;
      sc.save();
      sc.fillStyle = idx === 1 ? '#d9a48c' : '#c59487';
      sc.strokeStyle = COZY_INK; sc.lineWidth = 3;
      cozyArchPath(sc, x, winY, winW, winH);
      sc.fill(); sc.stroke();
      sc.save();
      cozyArchPath(sc, x, winY, winW, winH); sc.clip();
      var wg = sc.createLinearGradient(0, winY, 0, winY + winH);
      wg.addColorStop(0, '#5d5a80');
      wg.addColorStop(0.6, '#b9888a');
      wg.addColorStop(1, '#efc6a4');
      sc.fillStyle = wg;
      sc.fillRect(x, winY, winW, winH);
      /* rain */
      sc.strokeStyle = 'rgba(255,248,234,.25)'; sc.lineWidth = 1;
      for (var r = 0; r < 18; r++) {
        var rx = x + ((r * 53 + t * 15) % winW);
        var ry = winY + ((r * 79 + t * 220) % winH);
        sc.beginPath(); sc.moveTo(rx, ry); sc.lineTo(rx - 3, ry + 13); sc.stroke();
      }
      drawCozyMoon(sc, x + winW * 0.68, winY + winH * 0.3, winW * 0.16, false);
      drawFlatCloud(sc, x + winW * 0.3, winY + winH * 0.52, winW * 0.6, 30, '#f2ceb5', 0.22);
      sc.restore();
      sc.strokeStyle = COZY_CREAM; sc.lineWidth = 5;
      sc.beginPath(); sc.moveTo(x + winW / 2, winY + winW / 2); sc.lineTo(x + winW / 2, winY + winH); sc.stroke();
      sc.beginPath(); sc.moveTo(x, winY + winH * 0.62); sc.lineTo(x + winW, winY + winH * 0.62); sc.stroke();
      sc.strokeStyle = COZY_INK; sc.lineWidth = 1.3;
      sc.beginPath(); sc.moveTo(x + winW / 2, winY + winW / 2); sc.lineTo(x + winW / 2, winY + winH); sc.stroke();
      sc.beginPath(); sc.moveTo(x, winY + winH * 0.62); sc.lineTo(x + winW, winY + winH * 0.62); sc.stroke();
      /* frame */
      cozyArchPath(sc, x, winY, winW, winH); sc.strokeStyle = COZY_INK; sc.lineWidth = 3; sc.stroke();
      /* pendant lamp */
      sc.strokeStyle = COZY_INK; sc.lineWidth = 2;
      sc.beginPath(); sc.moveTo(x + winW / 2, 0); sc.lineTo(x + winW / 2, winY - 48); sc.stroke();
      sc.fillStyle = COZY_MUSTARD; sc.beginPath();
      sc.moveTo(x + winW / 2 - 24, winY - 24);
      sc.lineTo(x + winW / 2 - 12, winY - 50);
      sc.lineTo(x + winW / 2 + 12, winY - 50);
      sc.lineTo(x + winW / 2 + 24, winY - 24);
      sc.closePath(); sc.fill(); sc.stroke();
      sc.restore();
    });

    /* counter and cups in the foreground */
    sc.fillStyle = '#5a3942';
    sc.strokeStyle = COZY_INK; sc.lineWidth = 3;
    roundRect(sc, VW * 0.08, VH * 0.82, VW * 0.84, VH * 0.14, 10);
    sc.fill(); sc.stroke();
    sc.fillStyle = '#7c4d54';
    roundRect(sc, VW * 0.08, VH * 0.82, VW * 0.84, 16, 6);
    sc.fill(); sc.stroke();
    [0.24, 0.52, 0.78].forEach(function (px) {
      sc.fillStyle = COZY_CREAM; sc.strokeStyle = COZY_INK; sc.lineWidth = 2;
      roundRect(sc, VW * px - 24, VH * 0.79, 48, 26, 7);
      sc.fill(); sc.stroke();
      sc.strokeStyle = 'rgba(47,41,56,.3)'; sc.lineWidth = 1.4;
      sc.beginPath(); sc.arc(VW * px, VH * 0.79, 16, Math.PI, TAU); sc.stroke();
      /* steam */
      sc.strokeStyle = 'rgba(255,248,234,.22)'; sc.lineWidth = 2;
      sc.beginPath(); sc.moveTo(VW * px - 5, VH * 0.77); sc.bezierCurveTo(VW * px - 15, VH * 0.72, VW * px + 12, VH * 0.69, VW * px + 2, VH * 0.63); sc.stroke();
    });
    sc.fillStyle = 'rgba(255,208,162,.08)';
    sc.fillRect(0, 0, VW, VH);
  }

  function drawNeonScene(t, pulse) {
    var grad = sc.createLinearGradient(0, 0, 0, VH);
    grad.addColorStop(0, '#252242');
    grad.addColorStop(0.36, '#4a3d70');
    grad.addColorStop(0.68, '#b66f86');
    grad.addColorStop(1, '#eab092');
    sc.fillStyle = grad;
    sc.fillRect(0, 0, VW, VH);

    var rng = mulberry32(553);
    for (var i = 0; i < 24; i++) {
      var sx = rng() * VW, sy = rng() * VH * 0.5;
      sc.fillStyle = 'rgba(255,248,234,' + (0.2 + rng() * 0.5) + ')';
      sc.beginPath(); sc.arc(sx, sy, 0.6 + rng(), 0, TAU); sc.fill();
    }

    /* pastel sun with cutout stripes */
    var sunX = VW * 0.5, sunY = VH * 0.4, sunR = Math.min(VW, VH) * 0.16;
    sc.save();
    sc.fillStyle = '#f4c78e';
    sc.strokeStyle = COZY_INK; sc.lineWidth = 3;
    sc.beginPath(); sc.arc(sunX, sunY, sunR, 0, TAU); sc.fill(); sc.stroke();
    sc.fillStyle = 'rgba(90,62,92,.32)';
    for (var st = 0; st < 5; st++) {
      sc.fillRect(sunX - sunR, sunY + sunR * 0.15 + st * sunR * 0.19, sunR * 2, sunR * 0.055);
    }
    sc.restore();

    /* skyline */
    sc.save();
    sc.fillStyle = '#3d3458';
    sc.strokeStyle = COZY_INK; sc.lineWidth = 2.4;
    var bx = 0;
    var rng2 = mulberry32(661);
    while (bx < VW) {
      var bw = 34 + rng2() * 58;
      var bh = VH * (0.09 + rng2() * 0.22);
      sc.beginPath();
      sc.rect(bx, VH * 0.76 - bh, bw, bh);
      sc.fill(); sc.stroke();
      sc.fillStyle = 'rgba(255,224,160,.6)';
      for (var wx = bx + 8; wx < bx + bw - 8; wx += 12) {
        for (var wy = VH * 0.76 - bh + 12; wy < VH * 0.74; wy += 16) {
          if (rng2() > 0.52) sc.fillRect(wx, wy, 4, 5);
        }
      }
      sc.fillStyle = '#3d3458';
      bx += bw + 5;
    }
    sc.restore();
    sc.fillStyle = '#2f2945';
    sc.fillRect(0, VH * 0.82, VW, VH * 0.18);
    sc.strokeStyle = 'rgba(121,201,193,.55)'; sc.lineWidth = 2;
    sc.beginPath(); sc.moveTo(0, VH * 0.82); sc.lineTo(VW, VH * 0.82); sc.stroke();
    sc.strokeStyle = 'rgba(255,248,234,.2)'; sc.lineWidth = 1;
    sc.beginPath(); sc.moveTo(VW * 0.5, VH * 0.82); sc.lineTo(VW * 0.25, VH); sc.moveTo(VW * 0.5, VH * 0.82); sc.lineTo(VW * 0.75, VH); sc.stroke();

    /* speed dashes */
    sc.save();
    for (var d = 0; d < 10; d++) {
      var dx = (d * 233 + t * 140) % (VW + 160) - 80;
      var dy = VH * (0.18 + (d % 5) * 0.11);
      sc.strokeStyle = d % 2 ? 'rgba(121,201,193,.25)' : 'rgba(232,132,116,.22)';
      sc.lineWidth = 2;
      sc.beginPath(); sc.moveTo(dx, dy); sc.lineTo(dx + 60, dy); sc.stroke();
    }
    sc.restore();
  }

  function drawMeadowScene(t) {
    var grad = sc.createLinearGradient(0, 0, 0, VH);
    grad.addColorStop(0, '#383454');
    grad.addColorStop(0.36, '#6d5e82');
    grad.addColorStop(0.7, '#b295a3');
    grad.addColorStop(1, '#e9c5b1');
    sc.fillStyle = grad;
    sc.fillRect(0, 0, VW, VH);

    var rng = mulberry32(991);
    for (var i = 0; i < 34; i++) {
      var sx = rng() * VW, sy = rng() * VH * 0.6;
      sc.fillStyle = 'rgba(255,248,234,' + (0.2 + rng() * 0.6) + ')';
      sc.beginPath(); sc.arc(sx, sy, 0.5 + rng() * 1.3, 0, TAU); sc.fill();
    }

    drawCozyMoon(sc, VW * 0.73, VH * 0.21, Math.min(VW, VH) * 0.09, true);
    drawFlatCloud(sc, VW * 0.22, VH * 0.25, 300, 44, '#f1cfc3', 0.13);

    /* layered hills */
    var hills = [
      { y: 0.6, amp: 0.08, col: '#6f647f' },
      { y: 0.69, amp: 0.06, col: '#7d857c' },
      { y: 0.79, amp: 0.05, col: '#8e9a83' }
    ];
    hills.forEach(function (h, idx) {
      sc.fillStyle = h.col;
      sc.beginPath();
      sc.moveTo(0, VH * h.y);
      for (var x = 0; x <= VW; x += VW / 8) {
        sc.quadraticCurveTo(
          x + VW / 16,
          VH * (h.y - h.amp + Math.sin(idx + x * 0.004) * 0.02),
          x + VW / 8,
          VH * (h.y + Math.sin(idx * 2 + x * 0.003) * 0.01)
        );
      }
      sc.lineTo(VW, VH); sc.lineTo(0, VH); sc.closePath(); sc.fill();
      sc.strokeStyle = 'rgba(47,41,56,.2)'; sc.lineWidth = 1.2; sc.stroke();
    });

    /* lavender stems */
    sc.save();
    var stems = gentleMotion() ? 34 : 60;
    var rng3 = mulberry32(313);
    for (var s = 0; s < stems; s++) {
      var lx = rng3() * VW;
      var ly = VH * (0.82 + rng3() * 0.16);
      var lh = 20 + rng3() * 55;
      var sway = Math.sin(t * 0.7 + lx * 0.02) * 5;
      sc.strokeStyle = 'rgba(68,80,68,.6)'; sc.lineWidth = 1.2;
      sc.beginPath(); sc.moveTo(lx, ly); sc.quadraticCurveTo(lx + sway, ly - lh * 0.6, lx + sway * 1.5, ly - lh); sc.stroke();
      sc.fillStyle = s % 3 === 0 ? '#d8c0e8' : '#b3a3d9';
      for (var b = 0; b < 4; b++) {
        sc.beginPath();
        sc.ellipse(lx + sway * 1.5, ly - lh + b * 3, 1.6, 3.1, 0.3, 0, TAU);
        sc.fill();
      }
    }
    sc.restore();

    /* fireflies */
    sc.save();
    for (var f = 0; f < (gentleMotion() ? 8 : 16); f++) {
      var fx = (f * 197 + Math.sin(t * 0.4 + f) * 70) % VW;
      var fy = VH * 0.55 + Math.sin(t * 0.6 + f * 2) * VH * 0.15;
      var fa = 0.3 + 0.5 * (0.5 + 0.5 * Math.sin(t * 1.4 + f));
      sc.fillStyle = 'rgba(255,232,170,' + fa + ')';
      drawStar(sc, fx, fy, 4, 2.2, 0.8, 0.4);
      sc.fill();
    }
    sc.restore();

    drawFlatCloud(sc, VW * 0.3, VH * 0.86, 420, 38, '#f4d4c2', 0.1);
  }

  /* ---------------------------------------------------------------- */
  /*  Notes and gate                                                   */
  /* ---------------------------------------------------------------- */
  function drawTrail(g, x, y, size, color, style) {
    if (style === 'bloom') {
      for (var i = 0; i < 3; i++) {
        g.fillStyle = rgba(color, 0.22 - i * 0.05);
        g.beginPath();
        g.ellipse(x + Math.sin(i * 2.2) * size * 0.2, y + size * (0.55 + i * 0.28), size * 0.11, size * 0.2, 0.3, 0, TAU);
        g.fill();
      }
      return;
    }
    for (var d = 0; d < 4; d++) {
      g.fillStyle = rgba(color, 0.24 - d * 0.045);
      g.beginPath();
      g.arc(x + Math.sin(d * 1.7) * size * 0.12, y + size * (0.62 + d * 0.28), Math.max(1.2, size * 0.055), 0, TAU);
      g.fill();
    }
  }

  function drawNotes(t) {
    if (!run || !chart) return;
    var L = playLayout();
    var now = run.time;
    var approach = chart.approach;
    var style = save.equipped.effect;
    var notes = chart.notes;
    var padOn = touchEnabled();

    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      if (n.judged) continue;
      var prog = n.time - now;
      if (prog > approach + 0.02) continue;
      if (prog < -chart.windows.nice - 0.1) continue;
      var x = laneX(n.lane);
      var y = L.hitY - (prog / approach) * L.travel;
      var baseSize = L.noteSize * (n.accent < 0.8 ? 0.8 : 1);
      var appear = clamp(1 - (prog - approach) / 0.3, 0, 1);
      var near = clamp(1 - Math.abs(prog) / 0.18, 0, 1);
      var col = LANE_COLORS[n.lane];
      var deep = LANE_COLORS_DEEP[n.lane];

      sc.save();
      sc.globalAlpha = appear;
      drawTrail(sc, x, y, baseSize, col, style);

      var scale = 1 + near * 0.11;
      var hw = baseSize * 0.52 * scale;
      var hh = baseSize * 0.57 * scale;

      /* sticker shadow */
      sc.fillStyle = 'rgba(47,41,56,.28)';
      sc.save();
      sc.translate(x + 2, y + 4);
      diamondPath(sc, hw, hh);
      sc.fill();
      sc.restore();

      sc.save();
      sc.translate(x, y);
      sc.fillStyle = col;
      sc.strokeStyle = COZY_INK;
      sc.lineWidth = Math.max(2, baseSize * 0.05);
      diamondPath(sc, hw, hh);
      sc.fill();
      sc.stroke();

      /* cream inner print */
      sc.fillStyle = 'rgba(255,248,234,.22)';
      diamondPath(sc, hw * 0.66, hh * 0.66);
      sc.fill();
      sc.strokeStyle = 'rgba(255,248,234,.6)';
      sc.lineWidth = Math.max(1, baseSize * 0.02);
      sc.setLineDash([3, 4]);
      diamondPath(sc, hw * 0.48, hh * 0.48);
      sc.stroke();
      sc.setLineDash([]);
      /* a small direction stamp */
      sc.fillStyle = deep;
      sc.globalAlpha = appear * 0.9;
      traceArrow(sc, n.lane, 0, 1, baseSize * 0.26);
      sc.globalAlpha = appear;
      /* glint */
      sc.fillStyle = 'rgba(255,248,234,.85)';
      sc.beginPath(); sc.arc(-hw * 0.3, -hh * 0.34, Math.max(1.2, baseSize * 0.055), 0, TAU); sc.fill();
      sc.restore();

      if (near > 0.04) {
        sc.strokeStyle = rgba(COZY_CREAM, near * 0.55);
        sc.lineWidth = 1.4;
        diamondPath(sc, hw * 1.18, hh * 1.18);
        sc.stroke();
      }
      sc.restore();
    }
  }

  function drawGate(t) {
    var L = playLayout();
    var pulse = run ? (0.5 + 0.5 * Math.sin(run.time * TAU * (chart ? chart.bpm : 100) / 60)) : 0.5;
    var padOn = touchEnabled();

    /* soft lane columns */
    for (var i = 0; i < 4; i++) {
      var x = L.left + i * L.laneW;
      var col = LANE_COLORS[i];
      sc.fillStyle = i % 2 === 0 ? 'rgba(255,248,234,.026)' : 'rgba(255,248,234,.014)';
      sc.fillRect(x, 0, L.laneW, L.hitY + 18);
      sc.strokeStyle = 'rgba(255,248,234,.10)';
      sc.lineWidth = 1;
      sc.setLineDash([3, 9]);
      sc.beginPath(); sc.moveTo(x, VH * 0.1); sc.lineTo(x, L.hitY + 12); sc.stroke();
      sc.setLineDash([]);
      /* tiny lane star at the top */
      sc.fillStyle = rgba(col, 0.45);
      drawStar(sc, x + L.laneW / 2, VH * 0.105, 4, 3.2, 1.1, 0.3);
      sc.fill();
    }
    sc.strokeStyle = 'rgba(255,248,234,.10)';
    sc.lineWidth = 1;
    sc.setLineDash([3, 9]);
    sc.beginPath(); sc.moveTo(L.left + L.areaW, VH * 0.1); sc.lineTo(L.left + L.areaW, L.hitY + 12); sc.stroke();
    sc.setLineDash([]);

    /* paper control deck under the receptors */
    sc.save();
    sc.fillStyle = 'rgba(47,41,56,.3)';
    roundRect(sc, L.left - 13, L.hitY - L.noteSize * 1.2 + 6, L.areaW + 26, L.noteSize * 2.75, 18);
    sc.fill();
    sc.fillStyle = 'rgba(253,243,227,.96)';
    roundRect(sc, L.left - 13, L.hitY - L.noteSize * 1.2, L.areaW + 26, L.noteSize * 2.75, 18);
    sc.fill();
    sc.strokeStyle = COZY_INK;
    sc.lineWidth = 2.8;
    sc.stroke();
    sc.strokeStyle = 'rgba(47,41,56,.14)';
    sc.setLineDash([3, 7]);
    for (var sep = 1; sep < 4; sep++) {
      var sx = L.left + sep * L.laneW;
      sc.beginPath(); sc.moveTo(sx, L.hitY - L.noteSize * 1.05); sc.lineTo(sx, L.hitY + L.noteSize * 1.4); sc.stroke();
    }
    sc.setLineDash([]);
    sc.restore();

    /* hit line */
    sc.save();
    sc.strokeStyle = 'rgba(47,41,56,.34)';
    sc.lineWidth = 2.2;
    sc.setLineDash([6, 7]);
    sc.beginPath();
    sc.moveTo(L.left, L.hitY);
    sc.lineTo(L.left + L.areaW, L.hitY);
    sc.stroke();
    sc.setLineDash([]);
    sc.fillStyle = '#c99a45';
    sc.beginPath(); sc.arc(L.left, L.hitY, 3, 0, TAU); sc.fill();
    sc.beginPath(); sc.arc(L.left + L.areaW, L.hitY, 3, 0, TAU); sc.fill();
    sc.restore();

    /* receptors */
    for (var j = 0; j < 4; j++) {
      var lx = laneX(j);
      var col2 = LANE_COLORS[j];
      var deep = LANE_COLORS_DEEP[j];
      var pressed = run && run.lanePress[j] > 0;
      var flash = run ? clamp(run.laneFlash[j], 0, 1) : 0;
      var size = L.noteSize * 0.7;
      var ty = L.hitY + (pressed ? 3 : 0);

      sc.save();
      sc.translate(lx, ty);
      sc.fillStyle = 'rgba(47,41,56,.2)';
      roundRect(sc, -size - 2, -size * 0.9 + 5, size * 2 + 4, size * 1.8, size * 0.45);
      sc.fill();
      sc.fillStyle = pressed ? col2 : mixColor(COZY_CREAM, col2, flash > 0.05 ? 0.72 : 0.46);
      sc.strokeStyle = COZY_INK;
      sc.lineWidth = 2.6;
      roundRect(sc, -size, -size * 0.9, size * 2, size * 1.8, size * 0.45);
      sc.fill(); sc.stroke();
      sc.strokeStyle = 'rgba(47,41,56,.22)';
      sc.lineWidth = 1;
      sc.setLineDash([3, 4]);
      roundRect(sc, -size * 0.74, -size * 0.66, size * 1.48, size * 1.32, size * 0.32);
      sc.stroke();
      sc.setLineDash([]);
      sc.fillStyle = deep;
      traceArrow(sc, j, 0, 0, size * 0.74);
      if (flash > 0.04) {
        sc.save();
        sc.globalAlpha = flash * 0.35;
        sc.fillStyle = col2;
        roundRect(sc, -size, -size * 0.9, size * 2, size * 1.8, size * 0.45);
        sc.fill();
        sc.restore();
      }
      sc.restore();

      /* key tag underneath — kept even with the pad so both agree */
      if (!padOn) {
        sc.save();
        sc.fillStyle = COZY_CREAM;
        sc.strokeStyle = COZY_INK;
        sc.lineWidth = 1.6;
        roundRect(sc, lx - 12, L.hitY + L.noteSize * 0.86, 24, 19, 4);
        sc.fill(); sc.stroke();
        setFont(sc, 9, 800, '"Trebuchet MS","Segoe UI",system-ui,sans-serif', '0.04em');
        sc.fillStyle = COZY_INK;
        sc.textAlign = 'center';
        sc.textBaseline = 'middle';
        sc.fillText(LANE_KEYS[j], lx, L.hitY + L.noteSize * 0.86 + 10);
        sc.restore();
      }
    }

    /* bottom wash */
    var fadeBot = sc.createLinearGradient(0, L.hitY + 20, 0, VH);
    fadeBot.addColorStop(0, 'rgba(42,36,64,0)');
    fadeBot.addColorStop(0.45, 'rgba(42,36,64,.22)');
    fadeBot.addColorStop(1, 'rgba(42,36,64,.52)');
    sc.fillStyle = fadeBot;
    sc.fillRect(0, L.hitY + 20, VW, VH - L.hitY - 20);

    if (run && !state.paused && pulse > 0.92) {
      sc.save();
      sc.fillStyle = 'rgba(255,248,234,.05)';
      sc.fillRect(L.left, 0, L.areaW, L.hitY + 20);
      sc.restore();
    }
  }

  function drawBursts() {
    if (!run) return;
    for (var i = 0; i < run.fx.length; i++) {
      var p = run.fx[i];
      var k = clamp(p.age / p.life, 0, 1);
      var a = 1 - k;
      if (a <= 0) continue;
      if (p.kind === 'ring') {
        sc.strokeStyle = rgba(p.color, a * 0.6);
        sc.lineWidth = 2.2 * (1 - k) + 0.4;
        sc.beginPath(); sc.arc(p.x, p.y, p.r + k * 62, 0, TAU); sc.stroke();
      } else if (p.kind === 'petal') {
        sc.save();
        sc.translate(p.x + p.vx * p.age, p.y + p.vy * p.age + 14 * p.age * p.age);
        sc.rotate(p.rot + p.age * p.spin);
        sc.fillStyle = rgba(p.color, a * 0.75);
        sc.beginPath(); sc.ellipse(0, 0, p.size * 0.55, p.size, 0, 0, TAU); sc.fill();
        sc.restore();
      } else if (p.kind === 'ripple') {
        for (var r = 0; r < 2; r++) {
          sc.strokeStyle = rgba(p.color, a * (0.45 - r * 0.15));
          sc.lineWidth = 1.4;
          sc.beginPath(); sc.arc(p.x, p.y, (p.r + k * 58) + r * 16, 0, TAU); sc.stroke();
        }
      } else {
        sc.fillStyle = rgba(p.color, a * 0.8);
        sc.beginPath();
        sc.arc(p.x + p.vx * p.age, p.y + p.vy * p.age, Math.max(0.8, p.size * 0.5), 0, TAU);
        sc.fill();
      }
    }
  }

  function drawCombatFx(t) {
    if (!run || !run.combat) return;
    var c = run.combat;
    var L = playLayout();
    var ex = VW * 0.5;
    var ey = VH * 0.28;

    if (c.slashT > 0) {
      var k = 1 - c.slashT / 0.38;
      var a = Math.max(0, c.slashT / 0.38);
      sc.save();
      sc.globalAlpha = a;
      sc.strokeStyle = 'rgba(47,41,56,.55)';
      sc.lineWidth = 12 * a + 2;
      sc.lineCap = 'round';
      sc.beginPath();
      sc.moveTo(L.left + 12, L.hitY - 26);
      sc.quadraticCurveTo(VW * 0.28, VH * 0.42, ex - 30, ey + 12);
      sc.stroke();
      sc.strokeStyle = 'rgba(255,248,234,.92)';
      sc.lineWidth = 5 * a + 1;
      sc.beginPath();
      sc.moveTo(L.left + 12, L.hitY - 26);
      sc.quadraticCurveTo(VW * 0.28, VH * 0.42, ex - 30, ey + 12);
      sc.stroke();
      sc.restore();
    }
    if (c.hitFlash > 0) {
      var f = c.hitFlash;
      sc.save();
      sc.globalAlpha = f * 0.7;
      sc.strokeStyle = COZY_CREAM;
      sc.lineWidth = 2.5;
      sc.beginPath(); sc.arc(ex, ey, 46 + (1 - f) * 80, 0, TAU); sc.stroke();
      for (var s = 0; s < 7; s++) {
        var sa = s / 7 * TAU + t;
        sc.fillStyle = s % 2 ? COZY_MUSTARD : COZY_CORAL;
        drawStar(sc, ex + Math.cos(sa) * (52 + (1 - f) * 30), ey + Math.sin(sa) * (52 + (1 - f) * 30), 4, 4, 1.4, 0.3);
        sc.fill();
      }
      sc.restore();
    }
  }

  function drawCountdown(t) {
    if (!chart || !run) return;
    if (run.time > chart.leadIn - 0.05) return;
    var remaining = chart.leadIn - run.time;
    var label = '';
    var scale = 1;
    var sub = '';
    if (remaining > 3.2) {
      label = 'BREATHE IN';
      scale = 0.55;
      sub = chart.level ? chart.level.name : 'The dream is listening';
    } else {
      var n = Math.ceil(remaining);
      label = String(n);
      var frac = 1 - (remaining - Math.floor(remaining));
      scale = 0.9 + frac * 0.32;
      sub = n === 3 ? 'Three' : n === 2 ? 'Two' : 'One';
    }
    var cx = VW / 2;
    var cy = VH * 0.43;
    sc.save();
    sc.globalAlpha = clamp(remaining * 2, 0, 1);
    setFont(sc, clamp(VW * 0.055, 34, 76) * scale, 700, '"Palatino Linotype","Book Antiqua",Georgia,serif', '0.12em');
    sc.textAlign = 'center';
    sc.textBaseline = 'middle';
    sc.lineWidth = 8;
    sc.strokeStyle = COZY_INK;
    sc.strokeText(label, cx, cy);
    sc.fillStyle = COZY_CREAM;
    sc.fillText(label, cx, cy);
    if (run.combat) {
      sc.fillStyle = COZY_CORAL;
      sc.fillText(label, cx, cy + 2);
      sc.globalAlpha *= 0.35;
      sc.fillStyle = COZY_CREAM;
      sc.fillText(label, cx, cy);
    }
    sc.globalAlpha = clamp(remaining * 2, 0, 1);
    if (sub) {
      setFont(sc, 9, 800, '"Trebuchet MS","Segoe UI",system-ui,sans-serif', '0.24em');
      sc.fillStyle = 'rgba(255,248,234,.85)';
      sc.fillText(sub.toUpperCase(), cx, cy + 54);
    }
    sc.restore();
  }

  function drawPlayScene(t) {
    var world = run ? run.world : WORLDS[state.selected];
    drawWorldScene(world, t, run ? run.lucid : 0);
    var L = playLayout();

    var wash = sc.createLinearGradient(0, VH * 0.1, 0, VH);
    wash.addColorStop(0, 'rgba(42,36,64,0)');
    wash.addColorStop(0.55, 'rgba(42,36,64,.16)');
    wash.addColorStop(1, 'rgba(42,36,64,.4)');
    sc.fillStyle = wash;
    sc.fillRect(0, 0, VW, VH);

    drawGate(t);
    drawNotes(t);
    drawBursts();
    drawCombatFx(t);
    drawCountdown(t);

    if (run && run.lucid > 0.985 && !run.finished) {
      var w = 108;
      sc.save();
      sc.translate(VW / 2, L.hitY - L.noteSize * 2.35);
      sc.fillStyle = COZY_MUSTARD;
      sc.strokeStyle = COZY_INK; sc.lineWidth = 2;
      roundRect(sc, -w / 2, -13, w, 26, 6);
      sc.fill(); sc.stroke();
      setFont(sc, 9, 800, '"Trebuchet MS","Segoe UI",system-ui,sans-serif', '0.18em');
      sc.fillStyle = COZY_INK;
      sc.textAlign = 'center'; sc.textBaseline = 'middle';
      sc.fillText('LUCID ×1.35', 0, 0);
      sc.restore();
    }

    var comp = itemById(save.equipped.companion);
    if (comp && !state.paused) {
      drawCompanion(sc, comp.id, VW - Math.max(30, VW * 0.03), Math.max(92, VH * 0.15), 0.55, t, comp.color);
    }
  }

  function drawResultsBackdrop(t) {
    var world = run ? run.world : WORLDS[state.selected];
    drawWorldScene(world, t * 0.6, 0);
    sc.fillStyle = 'rgba(42,36,64,.42)';
    sc.fillRect(0, 0, VW, VH);
  }
