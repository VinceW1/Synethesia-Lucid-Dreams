/* ==========================================================================
   SCENE — four dream worlds + rhythm playfield
   ========================================================================== */

  function gentleMotion() { return prefersReduced || save.settings.gentle; }

  function drawDragonSilhouette(g, x, y, size, t) {
    var flap = Math.sin(t * 1.7);
    g.save();
    g.translate(x, y);
    g.scale(size, size);
    g.fillStyle = 'rgba(9,5,18,.62)';
    g.strokeStyle = 'rgba(255,196,132,.22)';
    g.lineWidth = 0.6;

    g.beginPath();
    g.moveTo(-4, -2);
    g.quadraticCurveTo(-26, -20 - flap * 10, -54, -16 - flap * 7);
    g.quadraticCurveTo(-40, -2, -22, 4);
    g.closePath();
    g.fill(); g.stroke();
    g.beginPath();
    g.moveTo(4, -2);
    g.quadraticCurveTo(18, -22 - flap * 9, 42, -24 - flap * 6);
    g.quadraticCurveTo(32, -6, 14, 3);
    g.closePath();
    g.fill(); g.stroke();

    g.beginPath(); g.ellipse(0, 0, 26, 6.5, 0.02, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(20, -4, 9, 5, 0.15, 0, TAU); g.fill();
    g.beginPath();
    g.moveTo(26, -3);
    g.quadraticCurveTo(36, -11, 43, -6);
    g.lineTo(48, -2);
    g.quadraticCurveTo(38, 1, 26, 1);
    g.closePath(); g.fill();
    g.beginPath();
    g.moveTo(45, -8); g.lineTo(49, -13); g.lineTo(50, -7);
    g.fill();
    g.strokeStyle = 'rgba(255,196,132,.28)';
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(-24, 1); g.bezierCurveTo(-42, 8, -50, 18, -66, 12 + flap * 4); g.stroke();
    g.restore();
  }

  function drawKeepScene(t) {
    var world = WORLDS[0];
    var grad = sc.createLinearGradient(0, 0, 0, VH);
    grad.addColorStop(0, '#070512');
    grad.addColorStop(0.36, '#1c1038');
    grad.addColorStop(0.68, '#47244d');
    grad.addColorStop(1, '#180f28');
    sc.fillStyle = grad;
    sc.fillRect(0, 0, VW, VH);

    var mx = VW * 0.7, my = VH * 0.27, mr = Math.min(VW, VH) * 0.13;
    sc.save();
    sc.globalCompositeOperation = 'lighter';
    softCircle(sc, mx, my, mr * 4.2, '#ffd49a', 0.11);
    softCircle(sc, mx, my, mr * 2.2, '#ffe6bd', 0.12);
    sc.restore();
    var mg = sc.createRadialGradient(mx - mr * 0.3, my - mr * 0.35, mr * 0.1, mx, my, mr);
    mg.addColorStop(0, '#fff8e2');
    mg.addColorStop(0.55, '#f6dfb4');
    mg.addColorStop(1, '#d8b27e');
    sc.fillStyle = mg;
    sc.beginPath(); sc.arc(mx, my, mr, 0, TAU); sc.fill();
    sc.save();
    sc.globalAlpha = 0.12;
    sc.fillStyle = '#8b6b52';
    sc.beginPath(); sc.arc(mx - mr * 0.28, my - mr * 0.2, mr * 0.17, 0, TAU); sc.fill();
    sc.beginPath(); sc.arc(mx + mr * 0.24, my + mr * 0.25, mr * 0.12, 0, TAU); sc.fill();
    sc.beginPath(); sc.arc(mx + mr * 0.04, my - mr * 0.42, mr * 0.07, 0, TAU); sc.fill();
    sc.restore();

    var cycle = (t * 0.028) % 1;
    if (cycle < 0.62) {
      var dx = lerp(-VW * 0.15, VW * 1.15, cycle / 0.62);
      var dy = VH * 0.22 + Math.sin(t * 0.5) * 20;
      drawDragonSilhouette(sc, dx, dy, Math.min(VW, VH) * 0.0016 * 40, t);
    }

    drawStarField(t * 0.4, 0.55);
    if (layers.castle) sc.drawImage(layers.castle.canvas, 0, 0, layers.castle.w, layers.castle.h);

    /* fog */
    sc.save();
    sc.globalCompositeOperation = 'lighter';
    softEllipse(sc, VW * (0.25 + Math.sin(t * 0.05) * 0.06), VH * 0.74, VW * 0.5, VH * 0.06, '#8f7ab5', 0.12);
    softEllipse(sc, VW * 0.78, VH * 0.82, VW * 0.42, VH * 0.05, '#c08a8a', 0.09);
    sc.restore();

    /* embers */
    sc.save();
    sc.globalCompositeOperation = 'lighter';
    var stride = gentleMotion() ? 3 : 1;
    for (var i = 0; i < emberSeeds.length; i += stride) {
      var e = emberSeeds[i];
      var y = (e.y - t * e.sp) % VH;
      if (y < 0) y += VH;
      var x = e.x + Math.sin(t * 0.6 + e.ph) * 18;
      var a = e.a * (0.4 + 0.6 * Math.sin(t * 1.5 + e.ph));
      if (a <= 0) continue;
      sc.fillStyle = rgba('#ffb066', a * 0.85);
      sc.beginPath(); sc.arc(x, y, e.r, 0, TAU); sc.fill();
      if (i % 5 === 0) softCircle(sc, x, y, e.r * 8, '#ff9a55', a * 0.25);
    }
    sc.restore();
  }

  function drawBistroScene(t) {
    var grad = sc.createLinearGradient(0, 0, 0, VH);
    grad.addColorStop(0, '#0b050a');
    grad.addColorStop(0.34, '#28101a');
    grad.addColorStop(0.72, '#54262a');
    grad.addColorStop(1, '#140a12');
    sc.fillStyle = grad;
    sc.fillRect(0, 0, VW, VH);

    if (layers.bistro) sc.drawImage(layers.bistro.canvas, 0, 0, layers.bistro.w, layers.bistro.h);

    /* rain */
    sc.save();
    sc.strokeStyle = 'rgba(255,214,190,.16)';
    sc.lineCap = 'round';
    var stride = gentleMotion() ? 2 : 1;
    for (var i = 0; i < rainSeeds.length; i += stride) {
      var r = rainSeeds[i];
      var y = (r.y + t * r.sp) % (VH + 80) - 40;
      var x = r.x + Math.sin(t * 0.4 + i) * 4;
      sc.globalAlpha = r.a;
      sc.lineWidth = 1;
      sc.beginPath();
      sc.moveTo(x, y);
      sc.lineTo(x - r.len * r.slant, y + r.len);
      sc.stroke();
    }
    sc.restore();

    /* lamp glow breathing */
    sc.save();
    sc.globalCompositeOperation = 'lighter';
    var lxs = [VW * 0.16, VW * 0.52, VW * 0.86];
    for (var l = 0; l < lxs.length; l++) {
      var flick = 0.7 + 0.3 * Math.sin(t * (1.1 + l * 0.3) + l * 2);
      softCircle(sc, lxs[l], VH * (0.18 + (l % 2) * 0.05), 120, '#ffac62', 0.055 * flick);
    }
    /* warm dust */
    for (var d = 0; d < 20; d++) {
      var dx = (d * 173 + t * 9) % VW;
      var dy = VH * 0.5 + Math.sin(t * 0.4 + d) * VH * 0.28;
      sc.fillStyle = 'rgba(255,205,150,' + (0.05 + 0.08 * (0.5 + 0.5 * Math.sin(t + d))) + ')';
      sc.beginPath(); sc.arc(dx, dy, 1.2, 0, TAU); sc.fill();
    }
    sc.restore();

    /* steam from a cup just out of frame */
    sc.save();
    sc.strokeStyle = 'rgba(255,225,205,.1)';
    sc.lineWidth = 2;
    for (var sfi = 0; sfi < 3; sfi++) {
      var sx = VW * 0.075 + sfi * 10;
      var sy = VH * 0.86;
      sc.beginPath();
      sc.moveTo(sx, sy);
      sc.bezierCurveTo(sx - 16, sy - 40, sx + 22, sy - 70, sx + 4, sy - 120);
      sc.stroke();
    }
    sc.restore();
  }

  function drawNeonScene(t, pulse) {
    var grad = sc.createLinearGradient(0, 0, 0, VH);
    grad.addColorStop(0, '#05010d');
    grad.addColorStop(0.3, '#1b0736');
    grad.addColorStop(0.66, '#3c0c50');
    grad.addColorStop(1, '#0b0418');
    sc.fillStyle = grad;
    sc.fillRect(0, 0, VW, VH);

    if (layers.neon) sc.drawImage(layers.neon.canvas, 0, 0, layers.neon.w, layers.neon.h);

    sc.save();
    sc.globalCompositeOperation = 'lighter';
    softCircle(sc, VW * 0.5, VH * 0.36, Math.min(VW, VH) * (0.3 + pulse * 0.02), '#ff5fae', 0.08);
    softCircle(sc, VW * 0.5, VH * 0.36, Math.min(VW, VH) * 0.16, '#ffd580', 0.05);
    sc.restore();

    /* speed lines */
    sc.save();
    sc.globalCompositeOperation = 'lighter';
    var stride = gentleMotion() ? 2 : 1;
    for (var i = 0; i < speedSeeds.length; i += stride) {
      var s = speedSeeds[i];
      var x = ((s.x + t * s.sp) % (VW + s.len * 2)) - s.len;
      var y = s.y;
      sc.strokeStyle = i % 3 === 0 ? 'rgba(255,110,215,' + s.a + ')' : 'rgba(105,230,255,' + s.a + ')';
      sc.lineWidth = 1;
      sc.beginPath(); sc.moveTo(x, y); sc.lineTo(x + s.len, y); sc.stroke();
    }
    sc.restore();

    /* horizon pulse */
    var hg = sc.createLinearGradient(0, VH * 0.66, 0, VH * 0.78);
    hg.addColorStop(0, 'rgba(255,90,220,0)');
    hg.addColorStop(0.5, 'rgba(255,90,220,' + (0.06 + pulse * 0.05) + ')');
    hg.addColorStop(1, 'rgba(95,227,255,0)');
    sc.fillStyle = hg;
    sc.fillRect(0, VH * 0.66, VW, VH * 0.12);

    /* city haze */
    sc.save();
    sc.globalCompositeOperation = 'lighter';
    softEllipse(sc, VW * 0.15, VH * 0.74, VW * 0.4, VH * 0.035, '#5fe3ff', 0.08);
    softEllipse(sc, VW * 0.78, VH * 0.74, VW * 0.35, VH * 0.03, '#ff5fae', 0.07);
    sc.restore();
  }

  function drawMeadowScene(t) {
    var grad = sc.createLinearGradient(0, 0, 0, VH);
    grad.addColorStop(0, '#161029');
    grad.addColorStop(0.32, '#3d2c58');
    grad.addColorStop(0.62, '#82658b');
    grad.addColorStop(1, '#2a2038');
    sc.fillStyle = grad;
    sc.fillRect(0, 0, VW, VH);

    drawStarField(t * 0.25, 0.35);

    if (layers.meadow) sc.drawImage(layers.meadow.canvas, 0, 0, layers.meadow.w, layers.meadow.h);

    /* soft clouds */
    drawCloudBank(sc, VH * 0.2, Math.min(VW, VH) * 0.14, '#ffe4dc', 0.07, t * 0.5, 4, 7);
    drawCloudBank(sc, VH * 0.36, Math.min(VW, VH) * 0.2, '#d8ccff', 0.05, t * 0.35, 3, 11);

    /* petals */
    sc.save();
    var stride = gentleMotion() ? 2 : 1;
    for (var i = 0; i < petalSeeds.length; i += stride) {
      var p = petalSeeds[i];
      var y = (p.y - t * p.sp) % VH;
      if (y < 0) y += VH;
      var x = p.x + Math.sin(t * 0.35 + p.ph) * 40;
      sc.save();
      sc.translate(x, y);
      sc.rotate(t * 0.6 + p.ph);
      sc.fillStyle = rgba(i % 2 ? '#e7d4ff' : '#ffd7e0', p.a);
      sc.beginPath(); sc.ellipse(0, 0, p.r * 0.6, p.r * 1.4, 0, 0, TAU); sc.fill();
      sc.restore();
    }
    sc.restore();

    /* fireflies */
    sc.save();
    sc.globalCompositeOperation = 'lighter';
    for (var f = 0; f < fireflySeeds.length; f += (gentleMotion() ? 2 : 1)) {
      var ff = fireflySeeds[f];
      var fx = ff.x + Math.sin(t * ff.sp + ff.ph) * 50;
      var fy = ff.y + Math.cos(t * ff.sp * 0.8 + ff.ph) * 22;
      var fa = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(t * 1.4 + ff.ph));
      softCircle(sc, fx, fy, ff.r * 6, '#ffe9ae', fa * 0.35);
      sc.fillStyle = 'rgba(255,236,180,' + fa + ')';
      sc.beginPath(); sc.arc(fx, fy, ff.r, 0, TAU); sc.fill();
    }
    sc.restore();

    /* sun haze */
    sc.save();
    sc.globalCompositeOperation = 'lighter';
    softCircle(sc, VW * 0.7, VH * 0.28, Math.min(VW, VH) * 0.26, '#ffd9c4', 0.07);
    sc.restore();
  }

  function drawWorldScene(world, t, lucidity) {
    if (!world) world = WORLDS[0];
    var pulse = 0.5 + 0.5 * Math.sin(t * 2.2);
    if (world.id === 'keep') drawKeepScene(t);
    else if (world.id === 'bistro') drawBistroScene(t);
    else if (world.id === 'neon') drawNeonScene(t, pulse);
    else drawMeadowScene(t);
  }

  /* ---------------------------------------------------------------- */
  /*  Playfield                                                        */
  /* ---------------------------------------------------------------- */
  var _layoutCache = null, _layoutKey = '';
  function playLayout() {
    var key = VW + 'x' + VH + ':' + (IS_TOUCH ? 1 : 0);
    if (_layoutCache && _layoutKey === key) return _layoutCache;
    var areaW = Math.min(VW * (IS_TOUCH ? 0.96 : 0.92), 620);
    var laneW = areaW / 4;
    var hitY = IS_TOUCH
      ? VH - 172
      : VH - Math.max(112, Math.min(200, VH * 0.18));
    hitY = Math.max(hitY, VH * 0.52);
    var noteSize = clamp(laneW * 0.58, 30, 62);
    var layout = {
      left: (VW - areaW) / 2,
      areaW: areaW,
      laneW: laneW,
      hitY: hitY,
      noteSize: noteSize,
      travel: hitY + 170,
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

  function traceArrow(g, lane, x, y, size) {
    g.save();
    g.translate(x, y);
    var rot = [Math.PI, Math.PI / 2, -Math.PI / 2, 0];
    g.rotate(rot[lane] || 0);
    g.beginPath();
    g.moveTo(-size * 0.6, 0);
    g.lineTo(size * 0.05, -size * 0.52);
    g.lineTo(size * 0.05, -size * 0.18);
    g.lineTo(size * 0.62, -size * 0.18);
    g.lineTo(size * 0.62, size * 0.18);
    g.lineTo(size * 0.05, size * 0.18);
    g.lineTo(size * 0.05, size * 0.52);
    g.closePath();
    g.fill();
    g.restore();
  }

  function diamondPath(g, hw, hh) {
    g.beginPath();
    g.moveTo(0, -hh);
    g.quadraticCurveTo(hw * 0.55, -hh * 0.65, hw, 0);
    g.quadraticCurveTo(hw * 0.55, hh * 0.65, 0, hh);
    g.quadraticCurveTo(-hw * 0.55, hh * 0.65, -hw, 0);
    g.quadraticCurveTo(-hw * 0.55, -hh * 0.65, 0, -hh);
    g.closePath();
  }

  function drawTrail(g, x, y, size, color, style) {
    if (style === 'bloom') {
      g.globalCompositeOperation = 'lighter';
      for (var i = 0; i < 3; i++) {
        var py = y + size * (0.3 + i * 0.28);
        g.fillStyle = rgba(color, 0.11 - i * 0.025);
        g.beginPath();
        g.ellipse(x + Math.sin(i * 2.2) * size * 0.18, py, size * 0.16, size * 0.28, 0.4, 0, TAU);
        g.fill();
      }
      return;
    }
    var len = style === 'ripple' ? size * 1.3 : size * 2.4;
    var tr = g.createLinearGradient(x, y, x, y + len);
    tr.addColorStop(0, rgba(color, 0.24));
    tr.addColorStop(0.65, rgba(color, 0.06));
    tr.addColorStop(1, rgba(color, 0));
    g.fillStyle = tr;
    g.beginPath();
    g.moveTo(x - size * 0.3, y);
    g.lineTo(x + size * 0.3, y);
    g.lineTo(x + size * 0.07, y + len);
    g.lineTo(x - size * 0.07, y + len);
    g.closePath();
    g.fill();
  }

  function drawNotes(t) {
    if (!run || !chart) return;
    var L = playLayout();
    var now = run.time;
    var approach = chart.approach;
    var style = save.equipped.effect;
    var notes = chart.notes;

    /* notes that have been judged are not drawn */
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      if (n.judged) continue;
      var prog = n.time - now;
      if (prog > approach + 0.02) continue;
      if (prog < -chart.windows.nice - 0.1) continue;
      var x = laneX(n.lane);
      var y = L.hitY - (prog / approach) * L.travel;
      var size = L.noteSize;
      var appear = clamp(1 - (prog - approach) / 0.35, 0, 1);
      var near = clamp(1 - Math.abs(prog) / 0.18, 0, 1);
      var col = LANE_COLORS[n.lane];
      var alpha = appear * (0.45 + 0.55 * clamp(prog / 0.3 + 1, 0, 1));

      sc.save();
      sc.globalAlpha = clamp(appear, 0, 1);
      drawTrail(sc, x, y, size, col, style);

      sc.globalAlpha = clamp(appear, 0, 1);
      sc.globalCompositeOperation = 'lighter';
      softCircle(sc, x, y, size * (1.1 + near * 0.35), col, 0.16 + near * 0.12);
      sc.globalCompositeOperation = 'source-over';

      var scale = 1 + near * 0.12;
      var hw = size * 0.52 * scale, hh = size * 0.56 * scale;

      sc.save();
      sc.translate(x, y);
      sc.shadowColor = rgba(col, 0.9);
      sc.shadowBlur = 16;
      var body = sc.createLinearGradient(0, -hh, 0, hh);
      body.addColorStop(0, tint(col, 0.55));
      body.addColorStop(0.45, col);
      body.addColorStop(1, shade(col, 0.35));
      sc.fillStyle = body;
      diamondPath(sc, hw, hh);
      sc.fill();
      sc.shadowBlur = 0;
      sc.strokeStyle = 'rgba(255,255,255,.55)';
      sc.lineWidth = 1;
      sc.stroke();
      /* inner light */
      var inner = sc.createLinearGradient(0, -hh * 0.5, 0, hh * 0.5);
      inner.addColorStop(0, 'rgba(255,255,255,.55)');
      inner.addColorStop(1, 'rgba(255,255,255,.03)');
      sc.fillStyle = inner;
      diamondPath(sc, hw * 0.46, hh * 0.46);
      sc.fill();
      sc.restore();
      sc.restore();
    }
  }

  function drawBursts() {
    if (!run) return;
    var L = playLayout();
    sc.save();
    sc.globalCompositeOperation = 'lighter';
    for (var i = 0; i < run.fx.length; i++) {
      var p = run.fx[i];
      var k = clamp(p.age / p.life, 0, 1);
      var a = 1 - k;
      if (a <= 0) continue;
      var col = p.color;
      if (p.kind === 'ring') {
        sc.strokeStyle = rgba(col, a * 0.7);
        sc.lineWidth = 2.2 * (1 - k) + 0.4;
        sc.beginPath();
        sc.arc(p.x, p.y, p.r + k * 74, 0, TAU);
        sc.stroke();
        sc.strokeStyle = rgba('#ffffff', a * 0.4);
        sc.lineWidth = 1;
        sc.beginPath();
        sc.arc(p.x, p.y, p.r + k * 46, 0, TAU);
        sc.stroke();
      } else if (p.kind === 'petal') {
        sc.save();
        sc.translate(p.x + p.vx * p.age, p.y + p.vy * p.age + 18 * p.age * p.age);
        sc.rotate(p.rot + p.age * p.spin);
        sc.fillStyle = rgba(col, a * 0.75);
        sc.beginPath();
        sc.ellipse(0, 0, p.size * 0.55, p.size, 0, 0, TAU);
        sc.fill();
        sc.restore();
      } else if (p.kind === 'ripple') {
        for (var r = 0; r < 2; r++) {
          sc.strokeStyle = rgba(col, a * (0.5 - r * 0.18));
          sc.lineWidth = 1.4;
          sc.beginPath();
          sc.arc(p.x, p.y, (p.r + k * 66) + r * 18, 0, TAU);
          sc.stroke();
        }
      } else {
        /* comet spark */
        sc.strokeStyle = rgba(col, a * 0.8);
        sc.lineWidth = p.size;
        sc.beginPath();
        sc.moveTo(p.x + p.vx * p.age, p.y + p.vy * p.age);
        sc.lineTo(p.x + p.vx * p.age - p.vx * 0.035, p.y + p.vy * p.age - p.vy * 0.035);
        sc.stroke();
      }
    }
    sc.restore();
  }

  function drawGate(t) {
    var L = playLayout();
    var pulse = run ? (0.5 + 0.5 * Math.sin(run.time * TAU * (chart ? chart.bpm : 100) / 60)) : 0.5;

    /* lane beds */
    for (var i = 0; i < 4; i++) {
      var x = L.left + i * L.laneW;
      var col = LANE_COLORS[i];
      var grad = sc.createLinearGradient(0, 0, 0, L.hitY + 30);
      grad.addColorStop(0, rgba(col, 0));
      grad.addColorStop(0.55, rgba(col, 0.018));
      grad.addColorStop(1, rgba(col, 0.075));
      sc.fillStyle = grad;
      sc.fillRect(x, 0, L.laneW, L.hitY + 30);
      sc.strokeStyle = 'rgba(255,255,255,.045)';
      sc.lineWidth = 1;
      sc.beginPath();
      sc.moveTo(x, VH * 0.1); sc.lineTo(x, L.hitY + 18);
      sc.stroke();
    }
    sc.strokeStyle = 'rgba(255,255,255,.045)';
    sc.beginPath();
    sc.moveTo(L.left + L.areaW, VH * 0.1);
    sc.lineTo(L.left + L.areaW, L.hitY + 18);
    sc.stroke();

    /* gate glow */
    sc.save();
    sc.globalCompositeOperation = 'lighter';
    var gl = sc.createLinearGradient(L.left, 0, L.left + L.areaW, 0);
    gl.addColorStop(0, 'rgba(140,120,255,0)');
    gl.addColorStop(0.5, 'rgba(150,175,255,' + (0.22 + pulse * 0.12) + ')');
    gl.addColorStop(1, 'rgba(140,120,255,0)');
    sc.fillStyle = gl;
    sc.fillRect(L.left, L.hitY - 2.5, L.areaW, 5);
    softEllipse(sc, L.left + L.areaW / 2, L.hitY + 4, L.areaW * 0.58, 34, '#6f8dff', 0.1 + pulse * 0.05);
    sc.restore();

    /* receptors */
    for (var j = 0; j < 4; j++) {
      var lx = laneX(j);
      var col2 = LANE_COLORS[j];
      var pressed = run && run.lanePress[j] > 0;
      var flash = run ? clamp(run.laneFlash[j], 0, 1) : 0;
      var size = L.noteSize * 0.62;

      sc.save();
      sc.translate(lx, L.hitY);
      roundRect(sc, -size, -size * 0.92, size * 2, size * 1.84, size * 0.42);
      sc.fillStyle = pressed ? rgba(col2, 0.18) : 'rgba(8,6,20,.32)';
      sc.fill();
      sc.strokeStyle = rgba(col2, 0.34 + flash * 0.5);
      sc.lineWidth = 1.4;
      sc.stroke();

      if (flash > 0.03) {
        sc.save();
        sc.globalCompositeOperation = 'lighter';
        softCircle(sc, 0, 0, size * (1.6 + flash), col2, flash * 0.3);
        sc.restore();
      }
      sc.fillStyle = rgba(col2, 0.95);
      traceArrow(sc, j, 0, 0, size * 0.78);
      sc.restore();

      if (!IS_TOUCH) {
        setFont(sc, 9, 600, '"Avenir Next","Segoe UI",system-ui,sans-serif', '0.16em');
        sc.fillStyle = rgba(col2, 0.4);
        sc.textAlign = 'center';
        sc.textBaseline = 'middle';
        sc.fillText(LANE_KEYS[j], lx, L.hitY + L.noteSize * 0.78);
      }
    }

    /* edge fades */
    var fadeTop = sc.createLinearGradient(0, 0, 0, VH * 0.2);
    fadeTop.addColorStop(0, 'rgba(4,3,12,.55)');
    fadeTop.addColorStop(1, 'rgba(4,3,12,0)');
    sc.fillStyle = fadeTop;
    sc.fillRect(0, 0, VW, VH * 0.2);

    var fadeBot = sc.createLinearGradient(0, L.hitY - 40, 0, VH);
    fadeBot.addColorStop(0, 'rgba(4,3,12,0)');
    fadeBot.addColorStop(0.45, 'rgba(4,3,12,.34)');
    fadeBot.addColorStop(1, 'rgba(3,2,9,.78)');
    sc.fillStyle = fadeBot;
    sc.fillRect(0, L.hitY - 40, VW, VH - L.hitY + 40);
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
      scale = 0.42 + Math.min(0.08, (4.2 - remaining) * 0.03);
      sub = 'The dream is listening';
    } else {
      var n = Math.ceil(remaining);
      label = String(n);
      var frac = 1 - (remaining - Math.floor(remaining));
      scale = 0.9 + frac * 0.35;
      sub = n === 3 ? 'Three' : n === 2 ? 'Two' : 'One';
    }
    var cx = VW / 2;
    var cy = VH * 0.44;
    sc.save();
    sc.globalAlpha = clamp(remaining * 2, 0, 1);
    setFont(sc, clamp(VW * 0.055, 34, 76) * scale, 400, '"Iowan Old Style","Palatino Linotype",Georgia,serif', '0.18em');
    sc.fillStyle = 'rgba(250,246,255,.92)';
    sc.textAlign = 'center';
    sc.textBaseline = 'middle';
    sc.shadowColor = 'rgba(140,120,255,.8)';
    sc.shadowBlur = 32;
    sc.fillText(label, cx, cy);
    sc.shadowBlur = 0;
    if (sub) {
      setFont(sc, 9, 600, '"Avenir Next","Segoe UI",system-ui,sans-serif', '0.36em');
      sc.fillStyle = 'rgba(230,224,255,.45)';
      sc.fillText(sub.toUpperCase(), cx, cy + 54);
    }
    sc.restore();
  }

  function drawPlayScene(t) {
    var world = run ? run.world : WORLDS[state.selected];
    drawWorldScene(world, t, run ? run.lucid : 0);
    var L = playLayout();

    /* playfield darkening */
    var dark = sc.createLinearGradient(0, VH * 0.12, 0, VH);
    dark.addColorStop(0, 'rgba(4,3,12,0)');
    dark.addColorStop(0.55, 'rgba(4,3,12,.16)');
    dark.addColorStop(1, 'rgba(4,3,12,.42)');
    sc.fillStyle = dark;
    sc.fillRect(0, 0, VW, VH);

    drawGate(t);
    drawNotes(t);
    drawBursts();
    drawCountdown(t);

    /* lucid banner */
    if (run && run.lucid > 0.985 && !run.finished) {
      var a = 0.65 + 0.35 * Math.sin(t * 6);
      sc.save();
      sc.globalAlpha = a;
      setFont(sc, 10, 700, '"Avenir Next","Segoe UI",system-ui,sans-serif', '0.42em');
      sc.fillStyle = 'rgba(255,236,186,.9)';
      sc.textAlign = 'center';
      sc.textBaseline = 'middle';
      sc.shadowColor = 'rgba(255,214,140,.9)';
      sc.shadowBlur = 20;
      sc.fillText('LUCID \u00d7 1.35', VW / 2, L.hitY - L.noteSize * 1.9);
      sc.restore();
    }

    /* companion keeping watch */
    var comp = itemById(save.equipped.companion);
    if (comp && !state.paused) {
      var cxp = VW - Math.max(34, VW * 0.035);
      var cyp = Math.max(92, VH * 0.155);
      drawCompanion(sc, comp.id, cxp, cyp, 0.62, t, comp.color);
    }
  }

  function drawResultsBackdrop(t) {
    var world = run ? run.world : WORLDS[state.selected];
    drawWorldScene(world, t * 0.6, 0);
    sc.fillStyle = 'rgba(4,3,12,.35)';
    sc.fillRect(0, 0, VW, VH);
  }
