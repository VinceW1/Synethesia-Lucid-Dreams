/* ══════════════════════════════════════════════════════════════════════════
   ART — everything here is drawn with paths, gradients and patience.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var U = window.SYN.U;
  var TAU = U.TAU, PI = U.PI;
  var clamp = U.clamp, lerp = U.lerp, rgba = U.rgba, mixHex = U.mixHex;

  var PALETTES = {
    darkknight: { core: '#ffe2b4', mid: '#d88970', deep: '#56384f', glow: '#f0a07a', rune: '#ffe8c4' },
    carousel: { core: '#ffe6f0', mid: '#e994b4', deep: '#56405a', glow: '#f3a9c3', rune: '#fff0f6' },
    umbral: { core: '#d9f6ff', mid: '#77a8c8', deep: '#39466e', glow: '#9bcde2', rune: '#eefbff' },
    clockwork: { core: '#fff1c7', mid: '#d6ab63', deep: '#4f463c', glow: '#edc98b', rune: '#fff8e1' },
    /* Dream 02: the last of a sunset, held in a seed. */
    harvest: { core: '#ffeec4', mid: '#e0a06e', deep: '#4e3a3c', glow: '#f6c58e', rune: '#dff0c8' }
  };

  function archPath(g, x, y, w, h) {
    var r = w / 2;
    g.beginPath();
    g.moveTo(x, y + h);
    g.lineTo(x, y + r);
    g.arc(x + r, y + r, r, PI, 0);
    g.lineTo(x + w, y + h);
    g.closePath();
  }

  /* ── bedroom geometry ─────────────────────────────────────────────────── */
  function sleepLayout(w, h) {
    var mobile = w < 760;
    var floorY = h * (mobile ? .80 : .77);
    var winW = mobile ? Math.min(w * .66, 300) : Math.min(w * .30, 430);
    var winH = winW * (mobile ? .95 : 1.24);
    var winX = mobile ? w * .5 - winW * .5 : w * .60;
    var winY = mobile ? h * .10 : h * .125;
    var bedW = mobile ? Math.min(w * .92, 520) : Math.min(w * .48, 660);
    var bedH = bedW * .33;
    var bedX = mobile ? w * .04 : w * .49;
    var bedTop = floorY - bedH * (mobile ? 1.01 : 1.12) - (mobile ? h * .07 : h * .065);
    var headR = clamp(bedW * .061, 15, 31);
    var headX = bedX + bedW * .215;
    var headY = bedTop - headR * .28;
    return {
      mobile: mobile, floorY: floorY,
      winX: winX, winY: winY, winW: winW, winH: winH,
      bedX: bedX, bedW: bedW, bedH: bedH, bedTop: bedTop,
      headX: headX, headY: headY, headR: headR,
      duvetX: bedX + bedW * .17, duvetW: bedW * .81,
      duvetTop: bedTop + bedW * .015, duvetBottom: bedTop + bedH * .74
    };
  }

  function drawStarField(g, x, y, w, h, seed) {
    var rng = U.mulberry32(seed);
    g.save();
    for (var i = 0; i < 34; i++) {
      var sx = x + rng() * w;
      var sy = y + rng() * h * .62;
      var r = .5 + rng() * 1.5;
      g.globalAlpha = .25 + rng() * .55;
      g.fillStyle = '#f8f2e6';
      g.beginPath(); g.arc(sx, sy, r, 0, TAU); g.fill();
      if (i % 11 === 0) {
        g.strokeStyle = 'rgba(255,248,232,.45)';
        g.lineWidth = .7;
        g.beginPath(); g.moveTo(sx - r * 3, sy); g.lineTo(sx + r * 3, sy); g.stroke();
        g.beginPath(); g.moveTo(sx, sy - r * 3); g.lineTo(sx, sy + r * 3); g.stroke();
      }
    }
    g.restore();
  }

  function drawMoon(g, x, y, r, alpha) {
    g.save();
    g.globalAlpha = alpha == null ? 1 : alpha;
    g.globalCompositeOperation = 'lighter';
    U.softCircle(g, x, y, r * 4.4, '#cfd6ee', .085);
    U.softCircle(g, x, y, r * 2.1, '#e6e8f2', .12);
    g.restore();
    var grad = g.createRadialGradient(x - r * .3, y - r * .34, r * .12, x, y, r);
    grad.addColorStop(0, '#fffdf4');
    grad.addColorStop(.62, '#e8e6dc');
    grad.addColorStop(1, '#bcc3d4');
    g.fillStyle = grad;
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.fillStyle = 'rgba(120,126,148,.18)';
    g.beginPath(); g.arc(x - r * .28, y - r * .18, r * .16, 0, TAU); g.fill();
    g.beginPath(); g.arc(x + r * .3, y + r * .17, r * .11, 0, TAU); g.fill();
    g.beginPath(); g.arc(x + r * .07, y - r * .42, r * .07, 0, TAU); g.fill();
  }

  function drawMoonWindow(g, L, t) {
    var x = L.winX, y = L.winY, w = L.winW, h = L.winH;

    /* outer stone frame */
    archPath(g, x - 20, y - 22, w + 40, h + 34);
    g.fillStyle = '#141a28';
    g.fill();
    g.strokeStyle = 'rgba(184,173,153,.14)';
    g.lineWidth = 2;
    g.stroke();

    g.save();
    archPath(g, x, y, w, h);
    g.clip();

    var sky = g.createLinearGradient(x, y, x, y + h);
    sky.addColorStop(0, '#151d33');
    sky.addColorStop(.42, '#263250');
    sky.addColorStop(.76, '#49516e');
    sky.addColorStop(1, '#6e6a78');
    g.fillStyle = sky;
    g.fillRect(x, y, w, h);

    drawStarField(g, x, y, w, h, 8102);
    drawMoon(g, x + w * .62, y + h * .26, w * .13);

    /* drifting cloud bands */
    g.globalCompositeOperation = 'screen';
    for (var c = 0; c < 3; c++) {
      var cy = y + h * (.34 + c * .11);
      var cx = x + w * (.2 + c * .3) + Math.sin(t * .026 + c) * w * .04;
      var cg = g.createLinearGradient(x, cy, x + w, cy + 30);
      cg.addColorStop(0, 'rgba(180,190,215,0)');
      cg.addColorStop(.4, 'rgba(180,190,215,.10)');
      cg.addColorStop(.7, 'rgba(195,190,205,.07)');
      cg.addColorStop(1, 'rgba(180,190,215,0)');
      g.fillStyle = cg;
      g.beginPath();
      g.ellipse(cx, cy, w * .46, 18 + c * 5, -.03, 0, TAU);
      g.fill();
    }
    g.globalCompositeOperation = 'source-over';

    /* distant hills and a sleeping town */
    g.fillStyle = '#1c2438';
    g.beginPath();
    g.moveTo(x, y + h * .79);
    g.bezierCurveTo(x + w * .18, y + h * .70, x + w * .36, y + h * .82, x + w * .54, y + h * .75);
    g.bezierCurveTo(x + w * .72, y + h * .68, x + w * .86, y + h * .79, x + w, y + h * .73);
    g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.closePath(); g.fill();
    g.fillStyle = '#121827';
    g.beginPath();
    g.moveTo(x, y + h * .89);
    g.bezierCurveTo(x + w * .22, y + h * .82, x + w * .5, y + h * .94, x + w, y + h * .84);
    g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.closePath(); g.fill();
    var rng = U.mulberry32(331);
    for (var i = 0; i < 8; i++) {
      var lx = x + w * (.2 + i * .085);
      var ly = y + h * (.82 + (i % 3) * .016);
      g.fillStyle = 'rgba(243,195,127,' + (.18 + rng() * .42) + ')';
      g.fillRect(lx, ly, 1.8, 2.4);
    }
    /* a small broken tower silhouette */
    g.fillStyle = '#151b2b';
    g.beginPath();
    g.moveTo(x + w * .82, y + h * .78);
    g.lineTo(x + w * .845, y + h * .70);
    g.lineTo(x + w * .858, y + h * .735);
    g.lineTo(x + w * .872, y + h * .665);
    g.lineTo(x + w * .892, y + h * .78);
    g.closePath(); g.fill();

    /* window glass sheen */
    var sheen = g.createLinearGradient(x, y, x + w, y + h);
    sheen.addColorStop(0, 'rgba(190,205,235,.08)');
    sheen.addColorStop(.4, 'rgba(190,205,235,0)');
    sheen.addColorStop(.75, 'rgba(230,215,200,.05)');
    sheen.addColorStop(1, 'rgba(230,215,200,0)');
    g.fillStyle = sheen;
    g.fillRect(x, y, w, h);
    g.restore();

    /* mullions */
    g.strokeStyle = '#1b2232';
    g.lineWidth = Math.max(3, w * .014);
    g.beginPath();
    g.moveTo(x + w / 2, y + w * .42); g.lineTo(x + w / 2, y + h);
    g.stroke();
    g.beginPath();
    g.moveTo(x, y + h * .55); g.lineTo(x + w, y + h * .55);
    g.stroke();
    g.strokeStyle = 'rgba(195,186,170,.12)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(x + w / 2 + 2, y + w * .42); g.lineTo(x + w / 2 + 2, y + h);
    g.stroke();
    g.beginPath();
    g.moveTo(x, y + h * .55 + 2); g.lineTo(x + w, y + h * .55 + 2);
    g.stroke();

    /* arch tracery */
    g.strokeStyle = 'rgba(195,186,170,.12)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.arc(x + w / 2, y + w * .46, w * .26, PI + .2, TAU - .2);
    g.stroke();
    g.beginPath();
    g.arc(x + w * .26, y + w * .46, w * .13, PI, TAU);
    g.stroke();
    g.beginPath();
    g.arc(x + w * .74, y + w * .46, w * .13, PI, TAU);
    g.stroke();

    /* sill */
    g.fillStyle = '#222a3b';
    g.beginPath();
    g.moveTo(x - 26, y + h);
    g.lineTo(x + w + 26, y + h);
    g.lineTo(x + w + 36, y + h + 12);
    g.lineTo(x - 36, y + h + 12);
    g.closePath(); g.fill();
    g.fillStyle = 'rgba(205,200,185,.12)';
    g.fillRect(x - 25, y + h, w + 50, 1.5);
  }

  function drawSleeper(g, L, t, opts) {
    opts = opts || {};
    var breath = opts.breath == null ? Math.sin(t * .9) : opts.breath;
    var x = L.bedX, w = L.bedW, top = L.bedTop, h = L.bedH;
    var headX = L.headX, headY = L.headY + breath * .6, R = L.headR;

    /* pillow */
    g.save();
    g.translate(headX + R * .1, headY + R * .62);
    g.rotate(-.045);
    var pw = w * .31, ph = w * .088;
    g.fillStyle = '#c7c3b7';
    g.beginPath();
    g.ellipse(0, 0, pw / 2, ph, 0, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgba(45,48,60,.35)';
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(0, 0, pw / 2, ph, 0, 0, TAU);
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.18)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(-pw * .3, -ph * .15);
    g.quadraticCurveTo(0, ph * .28, pw * .32, -ph * .08);
    g.stroke();
    g.restore();

    /* hair behind head */
    g.fillStyle = '#2c2531';
    g.beginPath();
    g.ellipse(headX + R * .03, headY - R * .02, R * 1.16, R * 1.08, -.08, 0, TAU);
    g.fill();

    /* neck and shoulder */
    g.fillStyle = '#c6977f';
    g.beginPath();
    g.ellipse(headX + R * .42, headY + R * .82, R * .28, R * .38, -.25, 0, TAU);
    g.fill();

    /* face */
    var face = g.createLinearGradient(headX - R, headY - R, headX + R, headY + R);
    face.addColorStop(0, '#e3b79e');
    face.addColorStop(.58, '#f1c9ac');
    face.addColorStop(1, '#caa088');
    g.fillStyle = face;
    g.beginPath();
    g.ellipse(headX + R * .08, headY + R * .04, R * .92, R * .98, -.04, 0, TAU);
    g.fill();

    /* ear */
    g.fillStyle = '#d8a68d';
    g.beginPath();
    g.ellipse(headX + R * .95, headY + R * .08, R * .17, R * .25, -.2, 0, TAU);
    g.fill();
    g.fillStyle = 'rgba(110,70,62,.25)';
    g.beginPath();
    g.arc(headX + R * .97, headY + R * .09, R * .07, 0, TAU);
    g.fill();

    /* hair fringe with a moonlit rim */
    g.fillStyle = '#332a38';
    g.beginPath();
    g.moveTo(headX - R * .98, headY - R * .12);
    g.bezierCurveTo(headX - R * .98, headY - R * 1.02, headX + R * .1, headY - R * 1.18, headX + R * .82, headY - R * .78);
    g.bezierCurveTo(headX + R * .52, headY - R * .86, headX + R * .34, headY - R * .55, headX + R * .16, headY - R * .34);
    g.bezierCurveTo(headX + R * .06, headY - R * .62, headX - R * .35, headY - R * .72, headX - R * .52, headY - R * .34);
    g.bezierCurveTo(headX - R * .66, headY - R * .58, headX - R * .82, headY - R * .48, headX - R * .98, headY - R * .12);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(190,200,230,.16)';
    g.lineWidth = 1.3;
    g.beginPath();
    g.moveTo(headX - R * .9, headY - R * .55);
    g.bezierCurveTo(headX - R * .5, headY - R * 1.02, headX + R * .2, headY - R * 1.02, headX + R * .7, headY - R * .82);
    g.stroke();

    /* closed eyes, brows, nose, lips */
    g.strokeStyle = 'rgba(72,51,52,.8)';
    g.lineWidth = Math.max(1.2, R * .055);
    g.lineCap = 'round';
    g.beginPath(); g.arc(headX - R * .3, headY + R * .05, R * .16, .32, PI - .32); g.stroke();
    g.beginPath(); g.arc(headX + R * .38, headY + R * .04, R * .15, .32, PI - .32); g.stroke();
    g.strokeStyle = 'rgba(70,48,50,.35)';
    g.lineWidth = Math.max(1, R * .04);
    g.beginPath(); g.arc(headX - R * .3, headY - R * .11, R * .17, .45, PI - .45); g.stroke();
    g.beginPath(); g.arc(headX + R * .38, headY - R * .12, R * .16, .45, PI - .45); g.stroke();
    g.strokeStyle = 'rgba(100,66,60,.4)';
    g.lineWidth = Math.max(1, R * .04);
    g.beginPath();
    g.moveTo(headX + R * .06, headY + R * .16);
    g.quadraticCurveTo(headX + R * .16, headY + R * .3, headX + R * .04, headY + R * .34);
    g.stroke();
    g.strokeStyle = 'rgba(148,76,74,.6)';
    g.beginPath();
    g.arc(headX + R * .04, headY + R * .48, R * .13, .15, PI - .15);
    g.stroke();
    g.fillStyle = 'rgba(210,126,116,.2)';
    g.beginPath(); g.arc(headX - R * .5, headY + R * .3, R * .16, 0, TAU); g.fill();
    g.beginPath(); g.arc(headX + R * .64, headY + R * .27, R * .13, 0, TAU); g.fill();

    /* small ear cuff */
    g.strokeStyle = 'rgba(243,195,127,.5)';
    g.lineWidth = 1.2;
    g.beginPath();
    g.arc(headX + R * .97, headY + R * .23, R * .08, 0, PI);
    g.stroke();

    /* duvet */
    var dx = L.duvetX, dw = L.duvetW;
    var dTop = L.duvetTop + breath * 1.7;
    var dBot = L.duvetBottom;
    g.save();
    var duvet = g.createLinearGradient(dx, dTop, dx + dw * .3, dBot + h * .2);
    duvet.addColorStop(0, '#3e485f');
    duvet.addColorStop(.45, '#2f374a');
    duvet.addColorStop(1, '#1b2030');
    g.fillStyle = duvet;
    g.beginPath();
    g.moveTo(dx, dBot);
    g.lineTo(dx, top + w * .12);
    g.bezierCurveTo(dx + dw * .07, top + w * .015 + breath * 1.8, dx + dw * .3, top + w * .06 + breath * 2.2, dx + dw * .44, top + w * .015);
    g.bezierCurveTo(dx + dw * .6, top + w * .05, dx + dw * .82, top + w * .015 + breath * 1.3, dx + dw, top + w * .11);
    g.lineTo(dx + dw, dBot - w * .015);
    var scallops = 7;
    for (var q = scallops; q > 0; q--) {
      var x1 = dx + dw * (q / scallops);
      var x0 = dx + dw * ((q - 1) / scallops);
      g.quadraticCurveTo((x0 + x1) / 2, dBot + w * .033, x0, dBot);
    }
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(160,170,195,.12)';
    g.lineWidth = 1.3;
    g.stroke();

    /* duvet light from the window */
    var sheen = g.createLinearGradient(dx, dTop, dx + dw * .4, dBot);
    sheen.addColorStop(0, 'rgba(190,205,235,.12)');
    sheen.addColorStop(.45, 'rgba(190,205,235,.02)');
    sheen.addColorStop(1, 'rgba(10,12,20,.12)');
    g.fillStyle = sheen;
    g.beginPath();
    g.moveTo(dx, dBot);
    g.lineTo(dx, top + w * .12);
    g.bezierCurveTo(dx + dw * .07, top + w * .015 + breath * 1.8, dx + dw * .3, top + w * .06 + breath * 2.2, dx + dw * .44, top + w * .015);
    g.lineTo(dx + dw * .38, dBot);
    g.closePath();
    g.fill();

    /* folded sheet edge */
    g.fillStyle = '#8f8d8d';
    g.beginPath();
    g.moveTo(dx, top + w * .115);
    g.bezierCurveTo(dx + dw * .1, top + w * .03 + breath * 1.8, dx + dw * .3, top + w * .075 + breath * 2, dx + dw * .45, top + w * .028);
    g.lineTo(dx + dw * .44, top + w * .085);
    g.bezierCurveTo(dx + dw * .28, top + w * .13, dx + dw * .12, top + w * .1, dx + dw * .03, top + w * .19);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(30,34,46,.3)';
    g.lineWidth = 1;
    g.stroke();

    /* quilt lines + tiny embroidered stars */
    g.strokeStyle = 'rgba(180,190,210,.075)';
    g.lineWidth = 1;
    for (var qi = 1; qi < 4; qi++) {
      var qx = dx + dw * qi * .2;
      g.beginPath();
      g.moveTo(qx, top + w * .12);
      g.quadraticCurveTo(qx + w * .01, dTop + h * .25, qx - w * .005, dBot - w * .02);
      g.stroke();
    }
    for (var s = 0; s < 6; s++) {
      var sx = dx + dw * (.2 + (s % 3) * .24);
      var sy = dTop + h * (.3 + Math.floor(s / 3) * .25);
      g.fillStyle = 'rgba(196,204,222,.13)';
      U.drawStar(g, sx, sy, 4, 2.6, .8, .2);
      g.fill();
    }

    /* hand curled over the blanket edge */
    var hx = dx + w * .035, hy = top + w * .155;
    g.fillStyle = '#e2b69c';
    g.beginPath();
    g.ellipse(hx, hy, R * .26, R * .17, -.4, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgba(90,60,58,.28)';
    g.lineWidth = 1;
    g.beginPath();
    g.arc(hx + R * .05, hy, R * .13, -.2, PI - .5);
    g.stroke();
    g.restore();
  }

  function drawBedFrame(g, L) {
    var x = L.bedX, w = L.bedW, top = L.bedTop, h = L.bedH, floor = L.floorY;
    /* headboard, a low broken arch */
    var hbY = top - L.bedW * .135;
    var hbH = L.bedW * .235;
    g.fillStyle = '#252b39';
    g.beginPath();
    g.moveTo(x - 10, top + h * .2);
    g.lineTo(x - 10, hbY + hbH * .55);
    g.quadraticCurveTo(x + w * .18, hbY - hbH * .16, x + w * .38, hbY + hbH * .24);
    g.lineTo(x + w * .38, top + h * .2);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(196,186,168,.2)';
    g.lineWidth = 1.2;
    g.stroke();
    g.strokeStyle = 'rgba(196,186,168,.07)';
    for (var i = 1; i < 4; i++) {
      g.beginPath();
      g.moveTo(x + w * .06 * i, hbY + hbH * .3);
      g.lineTo(x + w * .06 * i, top - 2);
      g.stroke();
    }
    /* base + mattress */
    g.fillStyle = '#1b202c';
    U.roundRect(g, x - 8, top + h * .16, w + 16, h * .64, 7);
    g.fill();
    g.strokeStyle = 'rgba(190,180,162,.13)';
    g.lineWidth = 1.3;
    g.stroke();
    g.fillStyle = '#b9b4a8';
    U.roundRect(g, x, top, w, h * .3, h * .1);
    g.fill();
    g.fillStyle = 'rgba(24,28,38,.3)';
    g.fillRect(x + 4, top + h * .28, w - 8, 2);
    /* legs */
    g.fillStyle = '#171b25';
    g.fillRect(x + w * .06, top + h * .7, 9, Math.max(8, floor - top - h * .7));
    g.fillRect(x + w * .9, top + h * .7, 9, Math.max(8, floor - top - h * .7));
    /* a sword leaning at the foot of the bed */
    g.save();
    g.translate(x + w * .98, top + h * .12);
    g.rotate(.22);
    g.strokeStyle = '#7f8390';
    g.lineWidth = 2.2;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -L.bedW * .33); g.stroke();
    g.strokeStyle = 'rgba(230,230,235,.25)';
    g.lineWidth = .8;
    g.beginPath(); g.moveTo(-1, -2); g.lineTo(-1, -L.bedW * .32); g.stroke();
    g.strokeStyle = '#4c4438';
    g.lineWidth = 3;
    g.beginPath(); g.moveTo(-9, -6); g.lineTo(9, -6); g.stroke();
    g.beginPath(); g.moveTo(0, -6); g.lineTo(0, 9); g.stroke();
    g.restore();
  }

  function drawNightstand(g, L, w, h, t) {
    if (L.mobile) return;
    var tableW = Math.min(108, L.bedW * .19);
    var x = Math.min(w - tableW - 34, L.bedX + L.bedW + 24);
    var y = L.floorY - tableW * 1.18;
    g.save();
    /* shadow */
    g.fillStyle = 'rgba(3,4,8,.36)';
    g.beginPath(); g.ellipse(x + tableW / 2, L.floorY + 10, tableW * .62, 13, 0, 0, TAU); g.fill();
    /* table */
    g.fillStyle = '#262a34';
    U.roundRect(g, x, y, tableW, 11, 2); g.fill();
    g.fillStyle = '#1b1e27';
    U.roundRect(g, x + 6, y + 11, tableW - 12, 52, 2); g.fill();
    g.strokeStyle = 'rgba(190,180,162,.13)';
    g.lineWidth = 1;
    g.stroke();
    g.fillStyle = 'rgba(190,180,162,.07)';
    g.fillRect(x + 12, y + 30, tableW - 24, 1);
    g.fillStyle = '#161922';
    g.fillRect(x + 12, y + 63, 7, L.floorY - y - 55);
    g.fillRect(x + tableW - 19, y + 63, 7, L.floorY - y - 55);
    /* candle */
    var cx = x + tableW * .32, cy = y;
    g.globalCompositeOperation = 'lighter';
    U.softCircle(g, cx, cy - 34, 100, '#ffc476', .10 + Math.sin(t * 3.2) * .01);
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#d7d0c0';
    g.fillRect(cx - 3, cy - 27, 6, 25);
    g.fillStyle = '#a79e8c';
    g.fillRect(cx - 4, cy - 3, 8, 3);
    var flick = Math.sin(t * 10.3) * .6 + Math.sin(t * 4.1) * .4;
    g.fillStyle = '#ffdca2';
    g.beginPath();
    g.ellipse(cx + flick * .6, cy - 33, 2.4, 6.5 + flick, .12, 0, TAU);
    g.fill();
    g.fillStyle = 'rgba(255,255,240,.85)';
    g.beginPath(); g.ellipse(cx + flick * .4, cy - 34, 1, 3.2, 0, 0, TAU); g.fill();
    /* helmet on the table */
    var hx = x + tableW * .72, hy = y - 3;
    var hg = g.createLinearGradient(hx - 12, hy - 24, hx + 12, hy);
    hg.addColorStop(0, '#5a5f6b');
    hg.addColorStop(.45, '#383d49');
    hg.addColorStop(1, '#20242d');
    g.fillStyle = hg;
    g.beginPath();
    g.moveTo(hx - 13, hy);
    g.lineTo(hx - 13, hy - 13);
    g.quadraticCurveTo(hx, hy - 30, hx + 13, hy - 13);
    g.lineTo(hx + 13, hy);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(200,196,186,.2)';
    g.lineWidth = 1;
    g.stroke();
    g.fillStyle = 'rgba(4,5,9,.6)';
    g.fillRect(hx - 9, hy - 12, 18, 2.4);
    g.fillStyle = 'rgba(180,170,150,.16)';
    g.fillRect(hx - 11, hy - 4, 22, 1.4);
    /* tiny book */
    g.fillStyle = '#4e4148';
    U.roundRect(g, x + tableW * .08, y - 6, 20, 6, 1); g.fill();
    g.fillStyle = '#6a585d';
    U.roundRect(g, x + tableW * .1, y - 9, 17, 4, 1); g.fill();
    g.restore();
  }

  function drawDust(g, w, h, t, alpha) {
    var rng = U.mulberry32(7719);
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 26; i++) {
      var baseX = rng() * w;
      var baseY = rng() * h * .72;
      var speed = .006 + rng() * .014;
      var x = (baseX + Math.sin(t * speed * 12 + i) * 22 + t * speed * 46) % (w + 40) - 20;
      var y = (baseY + Math.cos(t * speed * 10 + i * 2) * 18 + t * speed * 26) % (h * .8);
      var r = .5 + rng() * 1.4;
      g.fillStyle = 'rgba(255,238,207,' + (alpha == null ? .16 : alpha) * (.4 + rng() * .6) + ')';
      g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    }
    g.restore();
  }

  function drawSleepScene(g, w, h, t, opts) {
    opts = opts || {};
    var L = sleepLayout(w, h);
    var alpha = opts.alpha == null ? 1 : opts.alpha;
    var dim = opts.dim || 0;
    g.save();
    g.globalAlpha = alpha;

    /* wall */
    var wall = g.createLinearGradient(0, 0, 0, L.floorY);
    wall.addColorStop(0, '#141a26');
    wall.addColorStop(.5, '#1b212e');
    wall.addColorStop(1, '#202633');
    g.fillStyle = wall;
    g.fillRect(0, 0, w, L.floorY);

    /* faint wallpaper pattern */
    var rng = U.mulberry32(5402);
    g.save();
    g.globalAlpha = .045;
    g.fillStyle = '#cfc8b6';
    for (var i = 0; i < Math.round(w * h / 22000); i++) {
      var px = rng() * w;
      var py = rng() * L.floorY;
      if (i % 5 === 0) {
        U.drawStar(g, px, py, 4, 2.2, .8, .2);
        g.fill();
      } else {
        g.beginPath(); g.arc(px, py, .8, 0, TAU); g.fill();
      }
    }
    g.restore();

    /* curtains and window */
    drawMoonWindow(g, L, t);
    var curtainW = L.winW * .15;
    g.fillStyle = 'rgba(23,28,40,.94)';
    g.beginPath();
    g.moveTo(L.winX - 34, L.winY - 30);
    g.bezierCurveTo(L.winX + curtainW * .4, L.winY + L.winH * .3, L.winX + curtainW * 1.1, L.winY + L.winH * .7, L.winX - 6, L.winY + L.winH + 16);
    g.lineTo(L.winX - 62, L.winY + L.winH + 16);
    g.lineTo(L.winX - 62, L.winY - 30);
    g.closePath(); g.fill();
    g.beginPath();
    g.moveTo(L.winX + L.winW + 34, L.winY - 30);
    g.bezierCurveTo(L.winX + L.winW - curtainW * .4, L.winY + L.winH * .3, L.winX + L.winW - curtainW * 1.1, L.winY + L.winH * .7, L.winX + L.winW + 6, L.winY + L.winH + 16);
    g.lineTo(L.winX + L.winW + 62, L.winY + L.winH + 16);
    g.lineTo(L.winX + L.winW + 62, L.winY - 30);
    g.closePath(); g.fill();
    g.strokeStyle = 'rgba(150,160,190,.08)';
    g.lineWidth = 1.4;
    for (var cu = 0; cu < 2; cu++) {
      g.beginPath();
      g.moveTo(L.winX - 23 + cu * 8, L.winY - 10);
      g.bezierCurveTo(L.winX + curtainW * .2, L.winY + L.winH * .35, L.winX - 12, L.winY + L.winH * .7, L.winX - 18 + cu * 5, L.winY + L.winH + 10);
      g.stroke();
    }

    /* moonlight shaft */
    g.save();
    g.globalCompositeOperation = 'screen';
    var shaft = g.createLinearGradient(L.winX, L.winY, L.bedX, L.floorY);
    shaft.addColorStop(0, 'rgba(198,208,232,.08)');
    shaft.addColorStop(.65, 'rgba(198,208,232,.025)');
    shaft.addColorStop(1, 'rgba(198,208,232,0)');
    g.fillStyle = shaft;
    g.beginPath();
    g.moveTo(L.winX + 8, L.winY + L.winH - 6);
    g.lineTo(L.winX + L.winW - 8, L.winY + L.winH - 6);
    g.lineTo(L.bedX + L.bedW * .92, L.floorY + 30);
    g.lineTo(L.bedX + L.bedW * .18, L.floorY + 30);
    g.closePath(); g.fill();
    g.restore();

    /* floor */
    var floor = g.createLinearGradient(0, L.floorY, 0, h);
    floor.addColorStop(0, '#252b38');
    floor.addColorStop(.5, '#1b202b');
    floor.addColorStop(1, '#0f121a');
    g.fillStyle = floor;
    g.fillRect(0, L.floorY, w, h - L.floorY);
    g.fillStyle = 'rgba(196,186,168,.08)';
    g.fillRect(0, L.floorY, w, 1.4);
    /* floorboards */
    g.strokeStyle = 'rgba(5,6,10,.35)';
    g.lineWidth = 1;
    for (var fl = 0; fl < 7; fl++) {
      var fy = L.floorY + (h - L.floorY) * Math.pow(fl / 7, 1.4);
      g.beginPath(); g.moveTo(0, fy); g.lineTo(w, fy); g.stroke();
    }
    g.strokeStyle = 'rgba(196,186,168,.035)';
    for (var fv = 0; fv < 9; fv++) {
      g.beginPath();
      g.moveTo(w * (fv / 8), L.floorY);
      g.lineTo(w * (fv / 8) * .82 + w * .09, h);
      g.stroke();
    }
    /* rug under the bed */
    g.save();
    g.translate(L.bedX + L.bedW * .55, L.floorY + 14);
    g.fillStyle = 'rgba(70,64,76,.5)';
    g.beginPath(); g.ellipse(0, 0, L.bedW * .57, L.bedW * .055, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(168,156,146,.1)';
    g.lineWidth = 2;
    g.beginPath(); g.ellipse(0, 0, L.bedW * .52, L.bedW * .044, 0, 0, TAU); g.stroke();
    g.restore();

    drawBedFrame(g, L);
    drawSleeper(g, L, t, opts);
    drawNightstand(g, L, w, h, t);
    drawDust(g, w, h, t, .12);

    /* window glow overlay */
    g.save();
    g.globalCompositeOperation = 'screen';
    U.softCircle(g, L.winX + L.winW * .55, L.winY + L.winH * .3, L.winW * 1.1, '#b7c5e4', .05);
    g.restore();

    if (dim > 0) {
      g.fillStyle = 'rgba(3,6,12,' + clamp(dim, 0, .9) + ')';
      g.fillRect(0, 0, w, h);
    }
    g.restore();
    return L;
  }

  /* ── dream orbs ───────────────────────────────────────────────────────── */
  function drawOrb(g, x, y, r, pal, t, opts) {
    opts = opts || {};
    pal = pal || PALETTES.darkknight;
    var alpha = opts.alpha == null ? 1 : opts.alpha;
    var glow = opts.glow == null ? 1 : opts.glow;
    var rot = opts.rot || 0;
    var seed = opts.seed || 1;
    g.save();
    g.globalAlpha = alpha;
    g.translate(x, y);

    /* halo */
    g.save();
    g.globalCompositeOperation = 'lighter';
    U.softCircle(g, 0, 0, r * 3.4, pal.glow, .11 * glow);
    U.softCircle(g, 0, 0, r * 1.85, pal.core, .10 * glow);
    g.restore();

    /* outer glass */
    var sphere = g.createRadialGradient(-r * .32, -r * .38, r * .05, 0, 0, r);
    sphere.addColorStop(0, '#fffaf0');
    sphere.addColorStop(.22, pal.core);
    sphere.addColorStop(.55, pal.mid);
    sphere.addColorStop(.82, pal.deep);
    sphere.addColorStop(1, 'rgba(10,10,20,.6)');
    g.fillStyle = sphere;
    g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill();

    /* inner nebulae / runes */
    g.save();
    g.beginPath(); g.arc(0, 0, r * .94, 0, TAU); g.clip();
    g.globalCompositeOperation = 'lighter';
    var rng = U.mulberry32(seed * 991 + 7);
    for (var i = 0; i < 3; i++) {
      var ang = rot * (.3 + i * .13) + i * 2.1 + seed;
      var rr = r * (.18 + i * .16);
      g.strokeStyle = rgba(pal.rune, .16 - i * .03);
      g.lineWidth = r * .05;
      g.beginPath();
      g.arc(Math.cos(ang) * rr * .35, Math.sin(ang) * rr * .3, rr, ang, ang + 2.1 + i * .5);
      g.stroke();
    }
    /* faint rune mark */
    g.translate(r * .04, r * .03);
    g.rotate(rot * .2 + seed);
    g.strokeStyle = rgba(pal.rune, .3);
    g.lineWidth = Math.max(.8, r * .035);
    g.beginPath();
    g.moveTo(0, -r * .33);
    g.lineTo(r * .2, 0);
    g.lineTo(0, r * .33);
    g.lineTo(-r * .2, 0);
    g.closePath();
    g.stroke();
    g.beginPath(); g.moveTo(0, -r * .17); g.lineTo(0, r * .17); g.stroke();
    g.restore();

    /* specular */
    var hi = g.createRadialGradient(-r * .38, -r * .44, 0, -r * .38, -r * .44, r * .58);
    hi.addColorStop(0, 'rgba(255,255,255,.56)');
    hi.addColorStop(.35, 'rgba(255,255,255,.12)');
    hi.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = hi;
    g.beginPath(); g.arc(-r * .38, -r * .44, r * .58, 0, TAU); g.fill();

    /* rim */
    g.strokeStyle = 'rgba(255,244,220,.14)';
    g.lineWidth = 1;
    g.beginPath(); g.arc(0, 0, r - .5, 0, TAU); g.stroke();
    if (opts.ring) {
      g.save();
      g.rotate(rot * .5);
      g.strokeStyle = rgba(pal.core, .35);
      g.lineWidth = 1;
      g.setLineDash([r * .2, r * .14]);
      g.beginPath(); g.ellipse(0, 0, r * 1.35, r * .42, -.38, 0, TAU); g.stroke();
      g.setLineDash([]);
      g.restore();
    }
    g.restore();
  }

  /* ── arena background cache ───────────────────────────────────────────── */
  var arenaCache = null;
  var arenaKey = '';

  function buildArenaCache(w, h, scale) {
    scale = scale || 1;
    var cv = document.createElement('canvas');
    cv.width = Math.max(2, Math.round(w * scale));
    cv.height = Math.max(2, Math.round(h * scale));
    var g = cv.getContext('2d');
    g.scale(scale, scale);

    var horizon = h * .7;

    /* sky */
    var sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#04060f');
    sky.addColorStop(.34, '#0a1224');
    sky.addColorStop(.64, '#141c33');
    sky.addColorStop(.82, '#23263b');
    sky.addColorStop(1, '#0c0f19');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);

    /* aurora-like nebula wash */
    g.save();
    g.globalCompositeOperation = 'lighter';
    U.softCircle(g, w * .66, h * .24, Math.min(w, h) * .55, '#3f4679', .11);
    U.softCircle(g, w * .22, h * .38, Math.min(w, h) * .42, '#522f5d', .07);
    U.softCircle(g, w * .5, h * .15, Math.min(w, h) * .3, '#283b66', .08);
    g.restore();

    /* stars */
    var rng = U.mulberry32(9182);
    g.save();
    for (var i = 0; i < 110; i++) {
      var sx = rng() * w;
      var sy = rng() * h * .66;
      var sr = .4 + rng() * 1.25;
      g.fillStyle = 'rgba(222,230,245,' + (.12 + rng() * .5) + ')';
      g.beginPath(); g.arc(sx, sy, sr, 0, TAU); g.fill();
    }
    g.restore();

    /* moon */
    var mx = w * .72, my = h * .22, mr = Math.min(w, h) * .105;
    g.save();
    g.globalCompositeOperation = 'lighter';
    U.softCircle(g, mx, my, mr * 5.4, '#aebbdc', .075);
    U.softCircle(g, mx, my, mr * 2.6, '#c7d2ec', .1);
    g.restore();
    var moonG = g.createRadialGradient(mx - mr * .34, my - mr * .38, mr * .05, mx, my, mr);
    moonG.addColorStop(0, '#fffdf0');
    moonG.addColorStop(.58, '#e6e4d8');
    moonG.addColorStop(1, '#aeb6ca');
    g.fillStyle = moonG;
    g.beginPath(); g.arc(mx, my, mr, 0, TAU); g.fill();
    g.fillStyle = 'rgba(98,104,128,.16)';
    g.beginPath(); g.arc(mx - mr * .28, my - mr * .22, mr * .18, 0, TAU); g.fill();
    g.beginPath(); g.arc(mx + mr * .25, my + mr * .2, mr * .12, 0, TAU); g.fill();
    g.beginPath(); g.arc(mx + mr * .1, my - mr * .4, mr * .07, 0, TAU); g.fill();

    /* thin cloud bands */
    g.save();
    g.globalCompositeOperation = 'screen';
    for (var c = 0; c < 4; c++) {
      var cy = h * (.2 + c * .075);
      var cg = g.createLinearGradient(0, cy, w, cy + 40);
      cg.addColorStop(0, 'rgba(140,152,185,0)');
      cg.addColorStop(.4, 'rgba(140,152,185,.055)');
      cg.addColorStop(.7, 'rgba(155,148,175,.04)');
      cg.addColorStop(1, 'rgba(140,152,185,0)');
      g.fillStyle = cg;
      g.beginPath();
      g.ellipse(w * (.5 + c * .09), cy, w * .4, 14 + c * 8, -.015, 0, TAU);
      g.fill();
    }
    g.restore();

    /* distant ruins / broken spires */
    g.fillStyle = '#090d17';
    g.beginPath();
    g.moveTo(0, horizon);
    g.lineTo(0, h * .5);
    g.lineTo(w * .035, h * .53);
    g.lineTo(w * .055, h * .44);
    g.lineTo(w * .07, h * .49);
    g.lineTo(w * .1, h * .4);
    g.lineTo(w * .13, h * .49);
    g.lineTo(w * .17, h * .53);
    g.lineTo(w * .24, h * .59);
    g.lineTo(w * .31, h * .55);
    g.lineTo(w * .4, h * .6);
    g.lineTo(w * .55, h * .56);
    g.lineTo(w * .66, h * .58);
    g.lineTo(w * .75, h * .54);
    g.lineTo(w * .81, h * .48);
    g.lineTo(w * .85, h * .55);
    g.lineTo(w * .9, h * .5);
    g.lineTo(w * .94, h * .56);
    g.lineTo(w, h * .52);
    g.lineTo(w, horizon);
    g.closePath();
    g.fill();

    /* a broken gothic window behind the arena */
    var ww = Math.min(w * .34, 380), wh = ww * 1.45;
    var wx = w * .5 - ww / 2, wy = h * .12;
    var glow = g.createRadialGradient(wx + ww * .5, wy + wh * .38, 10, wx + ww * .5, wy + wh * .38, wh * .55);
    glow.addColorStop(0, 'rgba(96,116,168,.14)');
    glow.addColorStop(1, 'rgba(96,116,168,0)');
    g.fillStyle = glow;
    g.fillRect(wx - 100, wy - 50, ww + 200, wh + 200);

    function gothicWindow(x, y, ww2, wh2) {
      var r = ww2 / 2;
      g.beginPath();
      g.moveTo(x, y + wh2);
      g.lineTo(x, y + r);
      g.arc(x + r, y + r, r, PI, 0);
      g.lineTo(x + ww2, y + wh2);
      g.closePath();
    }
    g.fillStyle = 'rgba(10,15,27,.84)';
    g.strokeStyle = 'rgba(166,176,202,.15)';
    g.lineWidth = 2;
    gothicWindow(wx, wy, ww, wh);
    g.fill(); g.stroke();
    /* tracery */
    g.strokeStyle = 'rgba(158,168,196,.18)';
    g.lineWidth = Math.max(2, ww * .012);
    g.beginPath();
    g.moveTo(wx + ww * .5, wy + ww * .4); g.lineTo(wx + ww * .5, wy + wh);
    g.stroke();
    g.beginPath();
    g.moveTo(wx, wy + wh * .55); g.lineTo(wx + ww, wy + wh * .55);
    g.stroke();
    g.beginPath();
    g.arc(wx + ww * .5, wy + ww * .5, ww * .3, PI + .16, TAU - .16);
    g.stroke();
    g.beginPath();
    g.arc(wx + ww * .27, wy + ww * .5, ww * .17, PI, TAU);
    g.stroke();
    g.beginPath();
    g.arc(wx + ww * .73, wy + ww * .5, ww * .17, PI, TAU);
    g.stroke();
    /* broken pane */
    g.fillStyle = 'rgba(5,8,15,.85)';
    g.beginPath();
    g.moveTo(wx + ww * .58, wy + ww * .63);
    g.lineTo(wx + ww, wy + ww * .8);
    g.lineTo(wx + ww, wy + wh);
    g.lineTo(wx + ww * .5, wy + wh);
    g.closePath();
    g.fill();

    /* cathedral side architecture */
    function pillar(x, top, width, bottom, lean) {
      g.fillStyle = '#070a12';
      g.beginPath();
      g.moveTo(x, bottom);
      g.lineTo(x + lean, top);
      g.lineTo(x + width + lean, top);
      g.lineTo(x + width, bottom);
      g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(146,158,186,.075)';
      g.lineWidth = 1;
      g.beginPath(); g.moveTo(x + width + lean, top); g.lineTo(x + width, bottom); g.stroke();
      /* capital */
      g.fillStyle = '#0a0e18';
      g.fillRect(x + lean - width * .12, top - width * .16, width * 1.24, width * .16);
    }
    pillar(w * .06, h * .16, w * .035, horizon + h * .06, w * .01);
    pillar(w * .15, h * .24, w * .026, horizon + h * .03, w * .005);
    pillar(w * .79, h * .2, w * .03, horizon + h * .04, -w * .008);
    pillar(w * .9, h * .12, w * .042, horizon + h * .07, -w * .012);

    /* broken arches */
    g.strokeStyle = 'rgba(8,11,19,.9)';
    g.lineWidth = w * .022;
    g.beginPath();
    g.arc(w * .2, h * .32, w * .16, PI * 1.08, PI * 1.66);
    g.stroke();
    g.lineWidth = w * .014;
    g.beginPath();
    g.arc(w * .8, h * .28, w * .18, PI * 1.34, PI * 1.92);
    g.stroke();

    /* hanging torn banners */
    function banner(x, y, bw, bh, col) {
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + bw, y);
      g.lineTo(x + bw * .92, y + bh * .82);
      g.lineTo(x + bw * .5, y + bh);
      g.lineTo(x + bw * .08, y + bh * .82);
      g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(0,0,0,.25)';
      g.lineWidth = 1;
      g.beginPath(); g.moveTo(x + bw * .5, y); g.lineTo(x + bw * .5, y + bh * .9); g.stroke();
      /* emblem */
      g.strokeStyle = 'rgba(243,195,127,.13)';
      g.lineWidth = 1.4;
      g.beginPath();
      g.arc(x + bw * .5, y + bh * .4, bw * .18, 0, TAU);
      g.stroke();
      g.beginPath();
      g.moveTo(x + bw * .5, y + bh * .27);
      g.lineTo(x + bw * .5, y + bh * .52);
      g.stroke();
    }
    banner(w * .36, h * .12, w * .034, h * .2, 'rgba(62,22,33,.62)');
    banner(w * .62, h * .16, w * .028, h * .15, 'rgba(45,30,63,.52)');

    /* bridge floor */
    var floorY = h * .68;
    var floor = g.createLinearGradient(0, floorY, 0, h);
    floor.addColorStop(0, '#141827');
    floor.addColorStop(.3, '#0e1220');
    floor.addColorStop(1, '#060810');
    g.fillStyle = floor;
    g.fillRect(0, floorY, w, h - floorY);
    /* perspective slabs */
    g.save();
    g.strokeStyle = 'rgba(170,180,205,.06)';
    g.lineWidth = 1;
    for (var p = 0; p < 12; p++) {
      var t0 = p / 12;
      var y0 = floorY + (h - floorY) * t0 * t0;
      g.beginPath(); g.moveTo(0, y0); g.lineTo(w, y0); g.stroke();
    }
    var vx = w * .5, vy = h * .44;
    for (var l = 0; l < 16; l++) {
      var bx = w * (l / 15);
      g.beginPath();
      g.moveTo(bx, h);
      g.lineTo(lerp(vx, bx, .32), floorY);
      g.stroke();
    }
    /* cracks */
    var rng2 = U.mulberry32(661);
    g.strokeStyle = 'rgba(120,150,190,.07)';
    for (var cr = 0; cr < 14; cr++) {
      var sx2 = w * .12 + rng2() * w * .76;
      var sy2 = floorY + 20 + rng2() * (h - floorY - 30);
      g.beginPath();
      g.moveTo(sx2, sy2);
      var px2 = sx2, py2 = sy2;
      for (var seg = 0; seg < 3; seg++) {
        px2 += (rng2() - .5) * 60;
        py2 += 8 + rng2() * 18;
        g.lineTo(px2, py2);
      }
      g.stroke();
    }
    g.restore();

    /* ritual circle under the boss */
    var cx = w * .5, cy = h * .51;
    var R = Math.min(w, h) * .29;
    g.save();
    g.translate(cx, cy);
    g.globalCompositeOperation = 'lighter';
    var ring = g.createRadialGradient(0, 0, R * .1, 0, 0, R * .72);
    ring.addColorStop(0, 'rgba(88,60,120,.25)');
    ring.addColorStop(.55, 'rgba(50,40,80,.12)');
    ring.addColorStop(1, 'rgba(20,20,40,0)');
    g.fillStyle = ring;
    g.beginPath(); g.arc(0, 0, R * .72, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(196,170,230,.13)';
    g.lineWidth = 1.3;
    g.beginPath(); g.arc(0, 0, R * .56, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(243,195,127,.11)';
    g.lineWidth = 1;
    g.beginPath(); g.arc(0, 0, R * .63, 0, TAU); g.stroke();
    for (var rn = 0; rn < 12; rn++) {
      var a = rn / 12 * TAU;
      g.save();
      g.rotate(a);
      g.translate(0, -R * .595);
      g.rotate(PI / 2);
      g.strokeStyle = 'rgba(220,200,245,.16)';
      g.beginPath();
      g.moveTo(-5, 4); g.lineTo(0, -5); g.lineTo(5, 4);
      g.stroke();
      g.restore();
    }
    g.restore();

    /* foreground railing silhouettes */
    g.fillStyle = '#04060c';
    g.beginPath();
    g.moveTo(0, h);
    g.lineTo(0, h * .9);
    for (var i2 = 0; i2 < 8; i2++) {
      var x2 = w * (i2 / 7);
      var peak = h * (.9 - (i2 % 2 === 0 ? .028 : .012));
      g.lineTo(x2 - 12, h * .9);
      g.lineTo(x2, peak);
      g.lineTo(x2 + 12, h * .9);
    }
    g.lineTo(w, h * .9);
    g.lineTo(w, h);
    g.closePath();
    g.fill();
    g.globalAlpha = .5;
    g.fillStyle = '#04060c';
    g.fillRect(0, h * .885, w, 5);

    /* bottom fade */
    var fade = g.createLinearGradient(0, h * .8, 0, h);
    fade.addColorStop(0, 'rgba(4,6,12,0)');
    fade.addColorStop(1, 'rgba(3,4,9,.75)');
    g.fillStyle = fade;
    g.fillRect(0, h * .8, w, h * .2);

    return cv;
  }

  function getArena(w, h, scale) {
    var key = Math.round(w) + 'x' + Math.round(h) + 'x' + (scale || 1);
    if (key !== arenaKey) {
      arenaCache = buildArenaCache(w, h, scale);
      arenaKey = key;
    }
    return arenaCache;
  }

  function drawArena(g, w, h, t, opts) {
    opts = opts || {};
    var scale = opts.scale || 1;
    var cache = getArena(w, h, scale);
    g.drawImage(cache, 0, 0, w, h);

    /* moon shimmer */
    g.save();
    g.globalCompositeOperation = 'lighter';
    U.softCircle(g, w * .72, h * .22, Math.min(w, h) * (.19 + Math.sin(t * .3) * .004), '#b8c5e8', .035);
    g.restore();

    /* fog banks */
    drawFog(g, w, h, t, opts.fogColor || '#6e7aa0', 1);
  }

  function drawFog(g, w, h, t, color, amount) {
    amount = amount == null ? 1 : amount;
    g.save();
    g.globalCompositeOperation = 'screen';
    for (var i = 0; i < 4; i++) {
      var y = h * (.55 + i * .095);
      var x = w * (.5 + Math.sin(t * (.035 + i * .01) + i * 2.2) * .28);
      var rw = w * (.32 + i * .09);
      var rh = h * (.045 + i * .012);
      var grad = g.createRadialGradient(x, y, 0, x, y, rw);
      grad.addColorStop(0, rgba(color, .075 * amount));
      grad.addColorStop(.55, rgba(color, .04 * amount));
      grad.addColorStop(1, rgba(color, 0));
      g.save();
      g.translate(x, y);
      g.scale(1, rh / rw);
      g.translate(-x, -y);
      g.fillStyle = grad;
      g.beginPath(); g.arc(x, y, rw, 0, TAU); g.fill();
      g.restore();
    }
    g.restore();
  }

  /* ── Sir Gloop ────────────────────────────────────────────────────────── */
  function drawSlime(g, x, y, r, t, opts) {
    opts = opts || {};
    var mode = opts.mode || 'defense';
    var hurt = clamp(opts.hurt || 0, 0, 1);
    var alpha = opts.alpha == null ? 1 : opts.alpha;
    var mass = opts.mass == null ? 1 : opts.mass;
    var locked = !!opts.locked;
    var shield = !!opts.shield;
    var minion = !!opts.minion;
    var dead = !!opts.dead;
    var auraCol = mode === 'defense' ? '#ff4b68' : '#ffb060';
    var seed = opts.seed || 1;
    var bob = Math.sin(t * 1.6 + seed * 2) * r * .035;
    var squashX = 1 + Math.sin(t * 1.75 + seed) * .02 + hurt * .09;
    var squashY = 1 - Math.sin(t * 1.75 + seed) * .015 - hurt * .07;

    g.save();
    g.globalAlpha = alpha;
    g.translate(x, y + bob);

    /* shadow + reflection */
    g.fillStyle = 'rgba(0,0,0,.4)';
    g.beginPath(); g.ellipse(0, r * .93, r * .78, r * .17, 0, 0, TAU); g.fill();

    /* aura */
    if (!dead) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      var auraR = r * (2.1 + Math.sin(t * 1.2) * .06);
      var ag = g.createRadialGradient(0, 0, r * .4, 0, 0, auraR);
      ag.addColorStop(0, rgba(auraCol, mode === 'defense' ? .12 : .16));
      ag.addColorStop(.6, rgba(auraCol, .045));
      ag.addColorStop(1, rgba(auraCol, 0));
      g.fillStyle = ag;
      g.beginPath(); g.arc(0, 0, auraR, 0, TAU); g.fill();
      g.restore();
    }

    /* bubble shield */
    if (shield) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.strokeStyle = 'rgba(172,150,255,' + (.22 + Math.sin(t * 2) * .05) + ')';
      g.lineWidth = 1.2;
      g.beginPath(); g.arc(0, r * .02, r * 1.3, 0, TAU); g.stroke();
      g.strokeStyle = 'rgba(172,150,255,.08)';
      g.beginPath(); g.arc(0, r * .02, r * 1.42, 0, TAU); g.stroke();
      g.fillStyle = 'rgba(172,150,255,.035)';
      g.beginPath(); g.arc(0, r * .02, r * 1.3, 0, TAU); g.fill();
      g.restore();
    }

    g.scale(squashX * mass, squashY * mass);

    /* jelly body: a wobbling blob */
    var pts = 14;
    var path = new Path2D();
    for (var i = 0; i <= pts; i++) {
      var a = i / pts * TAU - PI / 2;
      var wobble = Math.sin(a * 3 + t * 2.2 + seed) * .035 + Math.sin(a * 5 - t * 1.4) * .018;
      var rx = r * (1 + wobble);
      var ry = r * (1 + wobble * .7);
      var px = Math.cos(a) * rx;
      var py = Math.sin(a) * ry + r * .03;
      if (i === 0) path.moveTo(px, py); else path.lineTo(px, py);
    }
    path.closePath();

    var body = g.createRadialGradient(-r * .32, -r * .42, r * .08, 0, 0, r * 1.22);
    body.addColorStop(0, '#baffdf');
    body.addColorStop(.2, '#7cf0c0');
    body.addColorStop(.55, '#3fb78c');
    body.addColorStop(.82, '#1d6c5a');
    body.addColorStop(1, '#0e3530');
    g.fillStyle = body;
    g.fill(path);
    g.save();
    g.clip(path);
    /* inner dark depth */
    var depth = g.createLinearGradient(0, -r * .6, 0, r);
    depth.addColorStop(0, 'rgba(6,40,36,0)');
    depth.addColorStop(1, 'rgba(4,22,24,.7)');
    g.fillStyle = depth;
    g.fillRect(-r * 1.3, -r * 1.3, r * 2.6, r * 2.6);

    /* suspended bubbles */
    var rng = U.mulberry32(seed * 77 + 5);
    for (var b = 0; b < 7; b++) {
      var bx = (rng() - .5) * r * 1.4;
      var by = (rng() - .2) * r * 1.1;
      var br = r * (.04 + rng() * .09);
      g.strokeStyle = 'rgba(190,255,226,.24)';
      g.lineWidth = 1;
      g.beginPath(); g.arc(bx, by, br, 0, TAU); g.stroke();
      g.fillStyle = 'rgba(190,255,226,.07)';
      g.fill();
    }

    /* inner light */
    var core = g.createRadialGradient(-r * .1, r * .22, 0, -r * .1, r * .22, r * .72);
    core.addColorStop(0, 'rgba(255,233,160,' + (mode === 'attack' ? .18 : .09) + ')');
    core.addColorStop(1, 'rgba(255,233,160,0)');
    g.fillStyle = core;
    g.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4);

    /* wet highlight */
    var hl = g.createLinearGradient(-r * .7, -r * .9, -r * .1, -r * .2);
    hl.addColorStop(0, 'rgba(255,255,255,.32)');
    hl.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = hl;
    g.beginPath();
    g.ellipse(-r * .36, -r * .52, r * .3, r * .18, -.7, 0, TAU);
    g.fill();
    g.restore();

    /* rim light */
    g.strokeStyle = 'rgba(200,255,232,.22)';
    g.lineWidth = 1.2;
    g.stroke(path);

    /* slit eyes / mouth */
    var eyeGlow = mode === 'attack' ? 1 : .72;
    var blink = (Math.sin(t * .6 + seed * 3) > .97) ? .15 : 1;
    g.save();
    g.shadowBlur = r * .22;
    g.shadowColor = '#ffc879';
    g.fillStyle = 'rgba(255,222,152,' + (.9 * eyeGlow) + ')';
    g.translate(0, -r * .12);
    g.beginPath();
    g.ellipse(-r * .26, 0, r * .085, r * .13 * blink, .15, 0, TAU);
    g.fill();
    g.beginPath();
    g.ellipse(r * .26, 0, r * .085, r * .13 * blink, -.15, 0, TAU);
    g.fill();
    g.restore();

    if (!minion) {
      g.strokeStyle = 'rgba(8,38,34,.65)';
      g.lineWidth = Math.max(1.4, r * .025);
      g.lineCap = 'round';
      g.beginPath();
      if (mode === 'attack') {
        g.arc(0, r * .28, r * .2, .12, PI - .12);
      } else {
        g.arc(0, r * .2, r * .24, .2, PI - .2);
      }
      g.stroke();
      /* little teeth */
      g.fillStyle = 'rgba(235,240,224,.6)';
      g.beginPath();
      g.moveTo(-r * .12, r * .28); g.lineTo(-r * .08, r * .36); g.lineTo(-r * .04, r * .28); g.closePath(); g.fill();
      g.beginPath();
      g.moveTo(r * .08, r * .28); g.lineTo(r * .05, r * .35); g.lineTo(r * .01, r * .28); g.closePath(); g.fill();
    }

    /* helm */
    if (!minion) {
      var hy = -r * .72;
      var helm = g.createLinearGradient(0, hy - r * .5, 0, hy + r * .2);
      helm.addColorStop(0, '#4d5360');
      helm.addColorStop(.4, '#2e333e');
      helm.addColorStop(1, '#161a24');
      g.fillStyle = helm;
      g.beginPath();
      g.moveTo(-r * .5, hy + r * .18);
      g.lineTo(-r * .52, hy - r * .12);
      g.quadraticCurveTo(-r * .48, hy - r * .58, 0, hy - r * .6);
      g.quadraticCurveTo(r * .48, hy - r * .58, r * .52, hy - r * .12);
      g.lineTo(r * .5, hy + r * .18);
      g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(210,214,224,.24)';
      g.lineWidth = 1.2;
      g.stroke();
      /* visor */
      g.fillStyle = 'rgba(4,8,12,.82)';
      U.roundRect(g, -r * .38, hy - r * .18, r * .76, r * .16, r * .05);
      g.fill();
      g.strokeStyle = 'rgba(255,223,160,.18)';
      g.lineWidth = 1;
      g.stroke();
      /* plume */
      g.save();
      g.translate(0, hy - r * .58);
      g.fillStyle = '#7d2437';
      g.beginPath();
      g.moveTo(0, 0);
      g.bezierCurveTo(-r * .1, -r * .45, r * .22, -r * .6, r * .4, -r * .42);
      g.bezierCurveTo(r * .15, -r * .45, r * .18, -r * .22, 0, 0);
      g.fill();
      g.strokeStyle = 'rgba(255,120,110,.18)';
      g.lineWidth = 1;
      g.stroke();
      g.restore();
      /* rivets + dent */
      g.fillStyle = 'rgba(222,226,234,.22)';
      [-1, 1].forEach(function (side) {
        g.beginPath(); g.arc(side * r * .4, hy - r * .05, r * .028, 0, TAU); g.fill();
      });
      g.strokeStyle = 'rgba(0,0,0,.3)';
      g.lineWidth = r * .025;
      g.beginPath();
      g.moveTo(-r * .16, hy - r * .44);
      g.lineTo(r * .1, hy - r * .32);
      g.stroke();
    }

    /* hurt flash */
    if (hurt > .01) {
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = 'rgba(255,210,180,' + hurt * .32 + ')';
      g.fill(path);
      g.globalCompositeOperation = 'source-over';
    }

    /* lock reticle */
    if (locked) {
      g.save();
      g.rotate(t * .8);
      g.strokeStyle = 'rgba(243,195,127,.8)';
      g.lineWidth = 1.4;
      var rr2 = r * 1.42;
      for (var q = 0; q < 4; q++) {
        g.beginPath();
        g.arc(0, r * .03, rr2, q * PI / 2 + .16, q * PI / 2 + .54);
        g.stroke();
      }
      g.restore();
    }

    if (dead) {
      g.globalAlpha = 1;
    }
    g.restore();
  }

  /* ── Skarn's pack ───────────────────────────────────────────────────────
     A goblin reads as a hunched silhouette with long ears, a hooked nose and
     a crude cleaver. The chief gets the iron half-helm; the lackeys do not.
     `lunge` is filled by the battle renderer so the body actually travels
     toward the lane it is about to strike from. */
  /* Goblin paints are local-space and depend only on body radius, chief and
     phase. Cache them by those keys; gradients remain valid across the
     per-goblin translations, so the pack does not allocate paint every frame. */
  var goblinPaintCache = {};
  var goblinPaintCount = 0;

  function goblinPaint(g, bodyR, chief, mode) {
    var key = Math.round(bodyR * 10) + '|' + (chief ? 1 : 0) + '|' + mode;
    var p = goblinPaintCache[key];
    if (p) return p;
    if (goblinPaintCount++ > 24) {
      goblinPaintCache = {};
      goblinPaintCount = 0;
    }
    var pool = g.createRadialGradient(0, bodyR * .85, 0, 0, bodyR * .85, bodyR * 1.35);
    pool.addColorStop(0, 'rgba(255,166,92,.09)');
    pool.addColorStop(1, 'rgba(255,166,92,0)');
    var auraR = bodyR * 2.4;
    var aura = g.createRadialGradient(0, 0, bodyR * .35, 0, 0, auraR);
    aura.addColorStop(0, mode === 'defense' ? 'rgba(255,120,90,.10)' : 'rgba(255,190,100,.07)');
    aura.addColorStop(.62, 'rgba(255,120,90,.035)');
    aura.addColorStop(1, 'rgba(255,120,90,0)');
    var body = g.createLinearGradient(0, -bodyR * .75, 0, bodyR * .75);
    body.addColorStop(0, chief ? '#8f9a58' : '#72894f');
    body.addColorStop(.45, '#4e6440');
    body.addColorStop(1, '#25322a');
    var helm = null;
    if (chief) {
      var helmY = -bodyR * .84;
      helm = g.createLinearGradient(0, helmY - bodyR * .4, 0, helmY + bodyR * .12);
      helm.addColorStop(0, '#6f727c');
      helm.addColorStop(.55, '#3a3e49');
      helm.addColorStop(1, '#20242d');
    }
    p = { pool: pool, aura: aura, auraR: auraR, body: body, helm: helm };
    goblinPaintCache[key] = p;
    return p;
  }

  function drawGoblin(g, x, y, r, t, opts) {
    opts = opts || {};
    var mode = opts.mode || 'defense';
    var hurt = clamp(opts.hurt || 0, 0, 1);
    var alpha = opts.alpha == null ? 1 : opts.alpha;
    var chief = !!opts.chief;
    var locked = !!opts.locked;
    var ambush = !!opts.ambush;
    var seed = opts.seed || 1;
    var lunge = clamp(opts.lunge || 0, 0, 1);
    var crouch = clamp(opts.crouch || 0, 0, 1);
    var aim = opts.aim == null ? 0 : opts.aim;
    var bob = Math.sin(t * 2.4 + seed) * r * .028;
    var breathe = 1 + Math.sin(t * 2 + seed) * .015;
    var bodyR = r * (chief ? 1 : .86);
    var paint = goblinPaint(g, bodyR, chief, mode);

    g.save();
    g.globalAlpha = alpha;
    g.translate(x, y + bob + crouch * r * .12);

    /* shadow and a hot little camp-light pool */
    g.fillStyle = 'rgba(0,0,0,.42)';
    g.beginPath(); g.ellipse(0, bodyR * .98, bodyR * .8, bodyR * .16, 0, 0, TAU); g.fill();
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = paint.pool;
    g.beginPath(); g.arc(0, bodyR * .85, bodyR * 1.35, 0, TAU); g.fill();
    g.restore();

    /* aura: the pack's heat, crimson when it is about to strike */
    g.save();
    g.globalCompositeOperation = 'lighter';
    var auraR = bodyR * (1.8 + lunge * .3 + (ambush ? .3 : 0));
    var auraScale = auraR / paint.auraR;
    g.scale(auraScale, auraScale);
    g.fillStyle = paint.aura;
    g.beginPath(); g.arc(0, 0, paint.auraR, 0, TAU); g.fill();
    g.restore();

    g.save();
    g.scale(breathe, 2 - breathe);

    /* legs — bent, wide, ready to bolt */
    g.strokeStyle = '#2f3a2d';
    g.lineWidth = bodyR * .15;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-bodyR * .26, bodyR * .48);
    g.lineTo(-bodyR * .43, bodyR * .82);
    g.lineTo(-bodyR * .26, bodyR * .96);
    g.moveTo(bodyR * .26, bodyR * .48);
    g.lineTo(bodyR * .43, bodyR * .82);
    g.lineTo(bodyR * .26, bodyR * .96);
    g.stroke();

    /* hunched torso */
    g.fillStyle = paint.body;
    g.beginPath();
    g.moveTo(-bodyR * .52, bodyR * .5);
    g.bezierCurveTo(-bodyR * .78, -bodyR * .1, -bodyR * .38, -bodyR * .72, 0, -bodyR * .78);
    g.bezierCurveTo(bodyR * .38, -bodyR * .72, bodyR * .78, -bodyR * .1, bodyR * .52, bodyR * .5);
    g.quadraticCurveTo(0, bodyR * .68, -bodyR * .52, bodyR * .5);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(206,220,164,.18)';
    g.lineWidth = 1;
    g.stroke();

    /* leather harness and stolen buckle */
    g.strokeStyle = 'rgba(52,34,25,.85)';
    g.lineWidth = bodyR * .16;
    g.beginPath();
    g.moveTo(-bodyR * .48, -bodyR * .2);
    g.lineTo(bodyR * .4, bodyR * .18);
    g.stroke();
    g.fillStyle = 'rgba(198,158,82,.55)';
    g.fillRect(-bodyR * .06, -bodyR * .03, bodyR * .16, bodyR * .12);

    /* cleaver arm, aimed at the lane it will strike */
    var armX = Math.cos(aim) * bodyR * .58;
    var armY = Math.sin(aim) * bodyR * .46 + bodyR * .02;
    g.strokeStyle = '#3b4a33';
    g.lineWidth = bodyR * .13;
    g.beginPath();
    g.moveTo(bodyR * .3, -bodyR * .2);
    g.lineTo(armX, armY);
    g.stroke();
    if (mode === 'defense') {
      g.save();
      g.translate(armX, armY);
      g.rotate(aim + Math.sin(t * 2.1 + seed) * .05);
      /* crude cleaver */
      g.fillStyle = '#3e4148';
      g.beginPath();
      g.moveTo(bodyR * .04, -bodyR * .1);
      g.lineTo(bodyR * .74, -bodyR * .2);
      g.lineTo(bodyR * .82, bodyR * .12);
      g.lineTo(bodyR * .16, bodyR * .2);
      g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(255,196,120,.65)';
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(bodyR * .74, -bodyR * .2);
      g.lineTo(bodyR * .82, bodyR * .12);
      g.stroke();
      g.restore();
    } else {
      /* in the attack phase the pack cowers: the cleaver is hidden */
      g.strokeStyle = 'rgba(30,38,28,.7)';
      g.lineWidth = bodyR * .1;
      g.beginPath();
      g.moveTo(armX, armY);
      g.lineTo(armX * 1.25, armY + bodyR * .18);
      g.stroke();
    }

    /* head */
    var hy = -bodyR * .62;
    g.fillStyle = chief ? '#95a15d' : '#7a9053';
    g.beginPath();
    g.ellipse(0, hy, bodyR * .46, bodyR * .4, 0, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgba(214,228,172,.2)';
    g.lineWidth = 1;
    g.stroke();

    /* ears */
    g.fillStyle = '#6a824b';
    g.beginPath();
    g.moveTo(-bodyR * .36, hy - bodyR * .08);
    g.lineTo(-bodyR * 1.05, hy - bodyR * .32);
    g.lineTo(-bodyR * .4, hy + bodyR * .13);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(bodyR * .36, hy - bodyR * .08);
    g.lineTo(bodyR * 1.05, hy - bodyR * .32);
    g.lineTo(bodyR * .4, hy + bodyR * .13);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(255,180,140,.15)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(-bodyR * .52, hy - bodyR * .12);
    g.lineTo(-bodyR * .86, hy - bodyR * .25);
    g.moveTo(bodyR * .52, hy - bodyR * .12);
    g.lineTo(bodyR * .86, hy - bodyR * .25);
    g.stroke();

    /* hooked nose */
    g.fillStyle = '#5e7644';
    g.beginPath();
    g.moveTo(-bodyR * .08, hy - bodyR * .02);
    g.quadraticCurveTo(bodyR * .05, hy + bodyR * .24, bodyR * .2, hy + bodyR * .06);
    g.quadraticCurveTo(bodyR * .08, hy + bodyR * .04, -bodyR * .08, hy - bodyR * .02);
    g.closePath();
    g.fill();

    /* eyes — glow is painted as two soft fills rather than per-goblin
       shadowBlur state, keeping the pack cheap to draw. */
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = ambush ? 'rgba(255,120,90,.18)' : 'rgba(255,206,120,.14)';
    g.beginPath();
    g.ellipse(-bodyR * .16, hy - bodyR * .02, bodyR * .16, bodyR * .13, 0, 0, TAU);
    g.fill();
    g.beginPath();
    g.ellipse(bodyR * .13, hy - bodyR * .02, bodyR * .16, bodyR * .13, 0, 0, TAU);
    g.fill();
    g.restore();
    g.fillStyle = ambush ? 'rgba(255,150,120,.95)' : 'rgba(255,214,132,.92)';
    var eyeSquint = mode === 'attack' ? .7 : .9;
    g.beginPath();
    g.ellipse(-bodyR * .16, hy - bodyR * .02, bodyR * .06, bodyR * .055 * eyeSquint, .1, 0, TAU);
    g.fill();
    g.beginPath();
    g.ellipse(bodyR * .13, hy - bodyR * .02, bodyR * .06, bodyR * .055 * eyeSquint, -.1, 0, TAU);
    g.fill();

    /* tusks */
    g.fillStyle = 'rgba(238,232,202,.7)';
    g.beginPath();
    g.moveTo(-bodyR * .17, hy + bodyR * .19);
    g.lineTo(-bodyR * .12, hy + bodyR * .3);
    g.lineTo(-bodyR * .07, hy + bodyR * .18);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(bodyR * .14, hy + bodyR * .19);
    g.lineTo(bodyR * .1, hy + bodyR * .29);
    g.lineTo(bodyR * .05, hy + bodyR * .18);
    g.closePath();
    g.fill();

    /* chief's half-helm and plume */
    if (chief && paint.helm) {
      var helmY = hy - bodyR * .22;
      g.fillStyle = paint.helm;
      g.beginPath();
      g.moveTo(-bodyR * .44, helmY + bodyR * .1);
      g.quadraticCurveTo(-bodyR * .4, helmY - bodyR * .3, 0, helmY - bodyR * .34);
      g.quadraticCurveTo(bodyR * .4, helmY - bodyR * .3, bodyR * .44, helmY + bodyR * .1);
      g.lineTo(bodyR * .26, helmY + bodyR * .02);
      g.lineTo(-bodyR * .26, helmY + bodyR * .02);
      g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(218,222,230,.24)';
      g.lineWidth = 1;
      g.stroke();
      g.fillStyle = '#8c2c3c';
      g.beginPath();
      g.moveTo(-bodyR * .05, helmY - bodyR * .32);
      g.bezierCurveTo(bodyR * .1, helmY - bodyR * .8, bodyR * .55, helmY - bodyR * .78, bodyR * .58, helmY - bodyR * .4);
      g.bezierCurveTo(bodyR * .34, helmY - bodyR * .56, bodyR * .16, helmY - bodyR * .3, -bodyR * .05, helmY - bodyR * .32);
      g.fill();
    }

    /* hurt flash */
    if (hurt > .01) {
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = 'rgba(255,224,190,' + hurt * .28 + ')';
      g.beginPath();
      g.ellipse(0, -bodyR * .1, bodyR * .78, bodyR * .92, 0, 0, TAU);
      g.fill();
      g.globalCompositeOperation = 'source-over';
    }
    g.restore();

    /* ambush speed marks */
    if (ambush) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.strokeStyle = 'rgba(255,130,100,' + (.22 + lunge * .3) + ')';
      g.lineWidth = 1.2;
      for (var s = 0; s < 3; s++) {
        var off = (s - 1) * bodyR * .18;
        g.beginPath();
        g.moveTo(-bodyR * .9 - s * 4, off - bodyR * .12);
        g.lineTo(-bodyR * 1.45 - s * 7, off);
        g.stroke();
      }
      g.restore();
    }

    /* lock reticle */
    if (locked) {
      g.save();
      g.rotate(t * .8);
      g.strokeStyle = 'rgba(243,195,127,.8)';
      g.lineWidth = 1.4;
      var rr2 = bodyR * 1.5;
      for (var q = 0; q < 4; q++) {
        g.beginPath();
        g.arc(0, bodyR * .03, rr2, q * PI / 2 + .16, q * PI / 2 + .54);
        g.stroke();
      }
      g.restore();
    }
    g.restore();
  }

  /* Crude signs of the goblin toll: two stolen braziers and a torn pennant.
     Drawn behind the fighters so the bridge reads as occupied, not just lit. */
  function drawGoblinCamp(g, w, h, t) {
    var s = Math.min(w, h);
    g.save();
    /* hanging braziers */
    for (var i = 0; i < 2; i++) {
      var side = i === 0 ? -1 : 1;
      var x = w * (i === 0 ? .14 : .86) + Math.sin(t * .35 + i * 2) * 4;
      var y = h * .17 + Math.abs(Math.sin(t * .5 + i)) * 3;
      g.strokeStyle = 'rgba(210,200,176,.12)';
      g.lineWidth = 1;
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, y - s * .035); g.stroke();
      g.fillStyle = 'rgba(20,18,16,.8)';
      g.beginPath();
      g.moveTo(x - s * .028, y - s * .02);
      g.lineTo(x + s * .028, y - s * .02);
      g.lineTo(x + s * .018, y + s * .025);
      g.lineTo(x - s * .018, y + s * .025);
      g.closePath();
      g.fill();
      g.save();
      g.globalCompositeOperation = 'lighter';
      U.softCircle(g, x, y + s * .035, s * .11, '#ff9a58', .05 + .015 * Math.sin(t * 2 + i));
      g.fillStyle = 'rgba(255,174,96,' + (.55 + .2 * Math.sin(t * 5 + i)) + ')';
      g.beginPath();
      g.ellipse(x, y + s * .028, s * .012, s * .02, 0, 0, TAU);
      g.fill();
      g.restore();
      g.strokeStyle = 'rgba(255,170,100,.16)';
      g.beginPath();
      g.moveTo(x + side * s * .03, y + s * .03);
      g.lineTo(x + side * s * .01, y + s * .06);
      g.stroke();
    }

    /* toll pennant on a stolen spear */
    var px = w * .90, py = h * .42;
    g.strokeStyle = 'rgba(120,116,106,.35)';
    g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(px, py); g.lineTo(px, py - s * .17); g.stroke();
    g.fillStyle = 'rgba(103,32,42,.5)';
    g.beginPath();
    g.moveTo(px, py - s * .17);
    g.lineTo(px - s * .055, py - s * .155);
    g.lineTo(px - s * .012, py - s * .125);
    g.lineTo(px - s * .052, py - s * .105);
    g.lineTo(px, py - s * .11);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(200,180,150,.16)';
    g.lineWidth = .8;
    g.stroke();

    /* a little stack of stolen shields at the bridge edge */
    var sx = w * .06, sy = h * .63;
    g.strokeStyle = 'rgba(150,140,124,.18)';
    g.lineWidth = 1;
    for (var b = 0; b < 3; b++) {
      g.beginPath();
      g.ellipse(sx + b * s * .012, sy - b * s * .016, s * .035, s * .046, .2, 0, TAU);
      g.stroke();
    }
    g.restore();
  }

  /* ── Enemy III · The Bone Choir ─────────────────────────────────────────
     A hollow choir: one robe, one ribcage, two candle-voices. The skull and
     the candles are the only bright things in the nave, so the eye finds the
     fighter even when the arena is full of notes. */
  var bonePaintCache = {};
  var bonePaintCount = 0;
  function bonePaint(g, bodyR) {
    var key = Math.round(bodyR * 10);
    var p = bonePaintCache[key];
    if (p) return p;
    if (bonePaintCount++ > 18) { bonePaintCache = {}; bonePaintCount = 0; }
    var pool = g.createRadialGradient(0, bodyR * 1.45, 0, 0, bodyR * 1.45, bodyR * 1.5);
    pool.addColorStop(0, 'rgba(126,176,255,.13)');
    pool.addColorStop(.55, 'rgba(96,124,205,.05)');
    pool.addColorStop(1, 'rgba(96,124,205,0)');
    var auraR = bodyR * 2.5;
    var aura = g.createRadialGradient(0, 0, bodyR * .3, 0, 0, auraR);
    aura.addColorStop(0, 'rgba(156,196,255,.11)');
    aura.addColorStop(.55, 'rgba(122,144,232,.05)');
    aura.addColorStop(1, 'rgba(122,144,232,0)');
    var robe = g.createLinearGradient(0, -bodyR * .6, 0, bodyR * 1.55);
    robe.addColorStop(0, '#3d4768');
    robe.addColorStop(.45, '#262d48');
    robe.addColorStop(1, '#11141f');
    var skull = g.createLinearGradient(0, -bodyR * 1.1, 0, -bodyR * .42);
    skull.addColorStop(0, '#f4eedf');
    skull.addColorStop(.6, '#cac4b2');
    skull.addColorStop(1, '#8d897b');
    var flame = g.createRadialGradient(0, 0, 0, 0, 0, bodyR * .5);
    flame.addColorStop(0, 'rgba(214,238,255,.9)');
    flame.addColorStop(.35, 'rgba(152,202,255,.38)');
    flame.addColorStop(1, 'rgba(122,172,255,0)');
    p = { pool: pool, aura: aura, auraR: auraR, robe: robe, skull: skull, flame: flame };
    bonePaintCache[key] = p;
    return p;
  }

  function drawBone(g, x, y, r, t, opts) {
    opts = opts || {};
    var mode = opts.mode || 'defense';
    var hurt = clamp(opts.hurt || 0, 0, 1);
    var alpha = opts.alpha == null ? 1 : opts.alpha;
    var locked = !!opts.locked;
    var bodyR = r * .94;
    var bob = Math.sin(t * 1.35) * bodyR * .035;
    var sway = Math.sin(t * .9 + 1.2) * bodyR * .04;
    var breathe = 1 + Math.sin(t * 1.2) * .012;
    var attack = mode === 'attack';

    g.save();
    g.globalAlpha = alpha;
    g.translate(x + sway, y + bob);
    /* Gradients are in the translated local space: build them after the
       translate or the robe and skull sample the corner of the screen. */
    var p = bonePaint(g, bodyR);

    /* shadow and cold light under the hem */
    g.fillStyle = 'rgba(0,0,0,.42)';
    g.beginPath(); g.ellipse(0, bodyR * 1.5, bodyR * .8, bodyR * .13, 0, 0, TAU); g.fill();
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = p.pool;
    g.beginPath(); g.arc(0, bodyR * 1.45, bodyR * 1.5, 0, TAU); g.fill();
    g.restore();

    /* aura: the two voices warm the air when the choir is about to sing */
    g.save();
    g.globalCompositeOperation = 'lighter';
    var auraR = bodyR * (1.9 + (attack ? .3 : 0));
    var auraScale = auraR / p.auraR;
    g.scale(auraScale, auraScale);
    g.fillStyle = p.aura;
    g.beginPath(); g.arc(0, 0, p.auraR, 0, TAU); g.fill();
    g.restore();

    /* a broken halo behind the skull */
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.strokeStyle = attack ? 'rgba(196,224,255,.34)' : 'rgba(152,182,232,.2)';
    g.lineWidth = 1;
    g.setLineDash([3, 7]);
    g.beginPath(); g.arc(0, -bodyR * .82, bodyR * .64, t * .2, t * .2 + TAU); g.stroke();
    g.setLineDash([]);
    g.strokeStyle = 'rgba(190,220,255,.1)';
    g.beginPath(); g.arc(0, -bodyR * .82, bodyR * .8, -t * .14, -t * .14 + TAU); g.stroke();
    g.restore();

    /* robe — a bell of torn cloth, wider than the shoulders */
    g.save();
    g.scale(breathe, 2 - breathe);
    g.fillStyle = p.robe;
    g.beginPath();
    g.moveTo(-bodyR * .42, -bodyR * .38);
    g.quadraticCurveTo(-bodyR * .64, bodyR * .3, -bodyR * .72, bodyR * 1.3);
    for (var hi = 0; hi <= 6; hi++) {
      var hu = hi / 6;
      var hx = -bodyR * .72 + bodyR * 1.44 * hu;
      var hy = bodyR * (1.3 + (hi % 2 ? .13 : 0) - (hi === 3 ? .07 : 0));
      g.lineTo(hx, hy);
    }
    g.quadraticCurveTo(bodyR * .56, -bodyR * .08, bodyR * .42, -bodyR * .38);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(168,190,240,.14)';
    g.lineWidth = 1;
    g.stroke();
    /* folds */
    g.strokeStyle = 'rgba(10,13,24,.45)';
    g.lineWidth = bodyR * .04;
    g.beginPath();
    g.moveTo(-bodyR * .24, -bodyR * .2);
    g.quadraticCurveTo(-bodyR * .3, bodyR * .55, -bodyR * .4, bodyR * 1.2);
    g.moveTo(bodyR * .2, -bodyR * .2);
    g.quadraticCurveTo(bodyR * .28, bodyR * .55, bodyR * .36, bodyR * 1.2);
    g.stroke();
    g.restore();

    /* shoulder bones and arms; attack throws the arms wide */
    g.strokeStyle = 'rgba(230,224,208,.74)';
    g.lineWidth = bodyR * .062;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    var lift = attack ? 1 : .18;
    g.beginPath();
    g.moveTo(-bodyR * .34, -bodyR * .34);
    g.lineTo(-bodyR * (.6 + lift * .18), -bodyR * (.42 + lift * .24));
    g.lineTo(-bodyR * (.48 + lift * .42), -bodyR * (.16 + lift * .38));
    g.moveTo(bodyR * .34, -bodyR * .34);
    g.lineTo(bodyR * (.6 + lift * .18), -bodyR * (.42 + lift * .24));
    g.lineTo(bodyR * (.48 + lift * .42), -bodyR * (.16 + lift * .38));
    g.stroke();
    g.fillStyle = 'rgba(240,234,218,.8)';
    g.beginPath(); g.arc(-bodyR * (.48 + lift * .42), -bodyR * (.16 + lift * .38), bodyR * .055, 0, TAU); g.fill();
    g.beginPath(); g.arc(bodyR * (.48 + lift * .42), -bodyR * (.16 + lift * .38), bodyR * .055, 0, TAU); g.fill();

    /* ribcage — the only soft detail on the figure */
    g.strokeStyle = 'rgba(238,232,216,.5)';
    g.lineWidth = bodyR * .042;
    for (var ri = 0; ri < 4; ri++) {
      var ry = -bodyR * .18 + ri * bodyR * .16;
      g.beginPath();
      g.moveTo(-bodyR * .25, ry);
      g.quadraticCurveTo(0, ry + bodyR * .075, bodyR * .25, ry);
      g.stroke();
    }
    g.beginPath();
    g.moveTo(0, -bodyR * .22);
    g.lineTo(0, bodyR * .4);
    g.stroke();

    /* skull, backed by a little darkness so it reads against the nave */
    var hy = -bodyR * .8;
    g.fillStyle = 'rgba(5,7,14,.38)';
    g.beginPath();
    g.ellipse(0, hy + bodyR * .03, bodyR * .38, bodyR * .42, 0, 0, TAU);
    g.fill();
    g.fillStyle = p.skull;
    g.beginPath();
    g.ellipse(0, hy, bodyR * .33, bodyR * .37, 0, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgba(255,250,235,.22)';
    g.lineWidth = 1;
    g.stroke();
    /* cheekbones + jaw */
    g.fillStyle = '#c1bba9';
    g.beginPath();
    g.moveTo(-bodyR * .18, hy + bodyR * .2);
    g.quadraticCurveTo(0, hy + bodyR * .42, bodyR * .18, hy + bodyR * .2);
    g.lineTo(bodyR * .12, hy + bodyR * .06);
    g.lineTo(-bodyR * .12, hy + bodyR * .06);
    g.closePath();
    g.fill();
    /* sockets, then two cold sparks */
    g.fillStyle = 'rgba(14,18,30,.92)';
    g.beginPath(); g.ellipse(-bodyR * .115, hy + bodyR * .015, bodyR * .082, bodyR * .1, .08, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(bodyR * .115, hy + bodyR * .015, bodyR * .082, bodyR * .1, -.08, 0, TAU); g.fill();
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = attack ? 'rgba(206,234,255,.95)' : 'rgba(158,206,255,.82)';
    g.beginPath(); g.ellipse(-bodyR * .112, hy + bodyR * .018, bodyR * .028, bodyR * .036, 0, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(bodyR * .112, hy + bodyR * .018, bodyR * .028, bodyR * .036, 0, 0, TAU); g.fill();
    g.restore();
    /* nose and teeth */
    g.fillStyle = 'rgba(24,28,40,.8)';
    g.beginPath();
    g.moveTo(0, hy + bodyR * .075);
    g.lineTo(-bodyR * .036, hy + bodyR * .135);
    g.lineTo(bodyR * .036, hy + bodyR * .135);
    g.closePath();
    g.fill();
    g.fillStyle = 'rgba(242,236,220,.85)';
    for (var ti = 0; ti < 4; ti++) {
      var tx = (-1.5 + ti) * bodyR * .052;
      g.fillRect(tx, hy + bodyR * .175, bodyR * .038, bodyR * .05);
    }

    /* the two candle-voices */
    var flick = .82 + .18 * Math.sin(t * 5.2);
    for (var ci = 0; ci < 2; ci++) {
      var side = ci === 0 ? -1 : 1;
      var fx = side * bodyR * .93;
      var fy = bodyR * .2 + Math.sin(t * 3 + ci * 2) * bodyR * .03;
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.translate(fx, fy);
      g.fillStyle = p.flame;
      g.beginPath(); g.arc(0, 0, bodyR * .5, 0, TAU); g.fill();
      g.fillStyle = 'rgba(240,248,255,' + (.55 * flick) + ')';
      g.beginPath(); g.ellipse(0, -bodyR * .01, bodyR * .022, bodyR * .055, 0, 0, TAU); g.fill();
      g.restore();
      /* candle stub */
      g.fillStyle = 'rgba(218,212,196,.6)';
      g.fillRect(fx - bodyR * .022, fy + bodyR * .055, bodyR * .044, bodyR * .16);
    }

    /* hurt flash */
    if (hurt > .01) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = 'rgba(228,240,255,' + hurt * .26 + ')';
      g.beginPath(); g.ellipse(0, -bodyR * .12, bodyR * .8, bodyR * .95, 0, 0, TAU); g.fill();
      g.restore();
    }
    g.restore();

    /* lock reticle */
    if (locked) {
      g.save();
      g.rotate(t * .8);
      g.strokeStyle = 'rgba(243,195,127,.8)';
      g.lineWidth = 1.4;
      var rr = bodyR * 1.55;
      for (var q = 0; q < 4; q++) {
        g.beginPath();
        g.arc(0, bodyR * .03, rr, q * PI / 2 + .16, q * PI / 2 + .54);
        g.stroke();
      }
      g.restore();
    }
    g.restore();
  }

  /* The hollow nave: three blind arches, chains, and candle rows. Gradients
     are cached per viewport, never rebuilt while drawing. */
  var naveCache = {};
  function drawBoneNave(g, w, h, t) {
    var key = Math.round(w) + '|' + Math.round(h);
    var c = naveCache[key];
    if (!c) {
      if (Object.keys(naveCache).length > 4) naveCache = {};
      var win = g.createLinearGradient(0, h * .08, 0, h * .62);
      win.addColorStop(0, 'rgba(176,204,255,.11)');
      win.addColorStop(.55, 'rgba(132,164,232,.045)');
      win.addColorStop(1, 'rgba(112,140,210,0)');
      c = { win: win };
      naveCache[key] = c;
    }
    var s = Math.min(w, h);
    g.save();
    /* blind arches */
    for (var i = 0; i < 3; i++) {
      var aw = s * (i === 1 ? .19 : .15);
      var ah = s * (i === 1 ? .46 : .4);
      var ax = w * [.24, .5, .76][i] - aw / 2;
      var ay = h * (i === 1 ? .045 : .08);
      archPath(g, ax, ay, aw, ah);
      g.fillStyle = c.win;
      g.fill();
      g.strokeStyle = 'rgba(180,200,240,.11)';
      g.lineWidth = 1;
      g.stroke();
      /* mullions */
      g.strokeStyle = 'rgba(160,184,228,.08)';
      g.beginPath();
      g.moveTo(ax + aw / 2, ay + aw * .5);
      g.lineTo(ax + aw / 2, ay + ah);
      g.moveTo(ax + aw * .16, ay + ah * .62);
      g.lineTo(ax + aw * .84, ay + ah * .62);
      g.stroke();
    }
    /* chains from the vault */
    g.strokeStyle = 'rgba(196,208,232,.12)';
    g.lineWidth = 1;
    for (var ch = 0; ch < 3; ch++) {
      var cx = w * [.12, .88, .36][ch];
      var len = h * [.2, .26, .15][ch];
      g.beginPath(); g.moveTo(cx, 0); g.lineTo(cx, len); g.stroke();
      for (var li = 0; li < 4; li++) {
        g.beginPath();
        g.ellipse(cx, len * (li + 1) / 4, 1.6, 3.4, 0, 0, TAU);
        g.stroke();
      }
    }
    /* candle rows, low and warm against the cold stone */
    for (var side = 0; side < 2; side++) {
      var baseX = w * (side ? .9 : .1);
      for (var ci = 0; ci < 3; ci++) {
        var cx2 = baseX + (side ? -1 : 1) * ci * s * .035;
        var cy2 = h * .68 + (ci % 2) * s * .028;
        var flick = .7 + .3 * Math.sin(t * 4.2 + ci + side * 2);
        g.save();
        g.globalCompositeOperation = 'lighter';
        g.fillStyle = 'rgba(196,224,255,' + (.05 + .03 * flick) + ')';
        g.beginPath(); g.arc(cx2, cy2, s * .034, 0, TAU); g.fill();
        g.fillStyle = 'rgba(232,246,255,' + (.42 + .22 * flick) + ')';
        g.beginPath(); g.ellipse(cx2, cy2, s * .006, s * .016, 0, 0, TAU); g.fill();
        g.restore();
        g.strokeStyle = 'rgba(210,204,190,.32)';
        g.lineWidth = 1;
        g.beginPath(); g.moveTo(cx2, cy2 + s * .014); g.lineTo(cx2, cy2 + s * .05); g.stroke();
      }
    }
    /* a broken pew silhouette at the bottom edge */
    g.fillStyle = 'rgba(6,8,15,.5)';
    g.beginPath();
    g.moveTo(0, h * .8);
    g.lineTo(w * .12, h * .78);
    g.lineTo(w * .16, h * .86);
    g.lineTo(w * .06, h * .9);
    g.lineTo(0, h * .88);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(w, h * .76);
    g.lineTo(w * .88, h * .8);
    g.lineTo(w * .84, h * .88);
    g.lineTo(w * .95, h * .9);
    g.lineTo(w, h * .86);
    g.closePath();
    g.fill();
    g.restore();
  }

  /* ── the rest of the Dark Knight road ────────────────────────────────────
     Seven silhouettes built from the same primitives as the first three, so
     a new enemy costs a shape and a palette, not a second art engine. Every
     boss is readable at a glance: crown, bell, mirror, antler, lantern, veil,
     oath-ring. The small underlings use the same palette at a quarter size. */
  var FOE_STYLES = {
    widow:   { body: '#4a2a63', dark: '#24132f', accent: '#d99bff', glow: '#a96cff', eye: '#ffd3f1' },
    verger:  { body: '#6b6153', dark: '#302c25', accent: '#e8c07a', glow: '#ffcf87', eye: '#ffe6a8' },
    mirror:  { body: '#3d5a78', dark: '#16242f', accent: '#bfeaff', glow: '#8fdcff', eye: '#eaffff' },
    stag:    { body: '#3d4a2b', dark: '#1b2213', accent: '#c7e08a', glow: '#a8d47a', eye: '#eaffb0' },
    wraith:  { body: '#2c4a4f', dark: '#0e2023', accent: '#9ff2e2', glow: '#6fe0cf', eye: '#d6fff8' },
    duchess: { body: '#2b4a63', dark: '#102430', accent: '#bde8ff', glow: '#7fc6d8', eye: '#e6fbff' },
    oath:    { body: '#4a3a2b', dark: '#1e1710', accent: '#ffd9a0', glow: '#f0c98a', eye: '#fff0c8' }
  };

  function foeStyle(kind) { return FOE_STYLES[kind] || FOE_STYLES.oath; }

  /* The new boss silhouettes are drawn every frame. Their gradients depend on
     geometry, style colours and canvas size, not on wall-clock time, so cache
     them instead of allocating a fresh CanvasGradient in every draw. Sway is
     only a few pixels; a cached local gradient can stay put while the body
     rocks around it without a visible seam. */
  var FOE_GRAD_CACHE = {};
  var FOE_GRAD_COUNT = 0;
  var FOE_GRAD_CTX = null;
  function foeGradient(g, key, kind, args, stops) {
    /* A CanvasGradient belongs to the context that made it. A resize keeps the
       context but a replacement canvas does not. */
    if (FOE_GRAD_CTX !== g) {
      FOE_GRAD_CACHE = {};
      FOE_GRAD_COUNT = 0;
      FOE_GRAD_CTX = g;
    }
    var size = g.canvas ? g.canvas.width + 'x' + g.canvas.height : '';
    /* Scale is creation-time state for a CanvasGradient (mass changes when a
       split dies), so key it; translation is the stable battle stage and is
       intentionally not keyed, apart from the per-mote key above. */
    var m = g.getTransform ? g.getTransform() : null;
    var scale = m ? m.a.toFixed(2) + 'x' + m.d.toFixed(2) : '';
    var ck = key + '|' + kind + '|' + args.join(',') + '|' +
      stops.map(function (s) { return s[0] + ':' + s[1]; }).join(';') + '|' + size + '|' + scale;
    var grad = FOE_GRAD_CACHE[ck];
    if (!grad) {
      grad = kind === 'linear'
        ? g.createLinearGradient(args[0], args[1], args[2], args[3])
        : g.createRadialGradient(args[0], args[1], args[2], args[3], args[4], args[5]);
      for (var i = 0; i < stops.length; i++) grad.addColorStop(stops[i][0], stops[i][1]);
      /* Keep resize/quality experiments bounded; a battle only needs a few. */
      if (++FOE_GRAD_COUNT > 240) { FOE_GRAD_CACHE = {}; FOE_GRAD_COUNT = 1; }
      FOE_GRAD_CACHE[ck] = grad;
    }
    return grad;
  }

  function foeGlow(g, r, style, attack) {
    g.save();
    g.globalCompositeOperation = 'lighter';
    var auraR = r * (1.85 + (attack ? .22 : 0));
    /* Keep alpha out of the gradient: the caller's globalAlpha already fades
       the whole silhouette, and baking it here both missed the cache on every
       fade frame and squared the fade. */
    var aura = foeGradient(g, 'foe-aura', 'radial', [0, 0, r * .25, 0, 0, auraR], [
      [0, rgba(style.glow, attack ? .16 : .1)],
      [.6, rgba(style.glow, .035)],
      [1, rgba(style.glow, 0)]
    ]);
    g.fillStyle = aura;
    g.beginPath(); g.arc(0, 0, auraR, 0, TAU); g.fill();
    g.restore();
  }

  function foeEyes(g, x, y, spread, size, style, glow) {
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = rgba(style.eye, .92);
    if (glow) {
      g.beginPath(); g.arc(x - spread, y, size * 0.55, 0, TAU); g.fill();
      g.beginPath(); g.arc(x + spread, y, size * 0.55, 0, TAU); g.fill();
    } else {
      g.beginPath(); g.ellipse(x - spread, y, size, size * .72, -.18, 0, TAU); g.fill();
      g.beginPath(); g.ellipse(x + spread, y, size, size * .72, .18, 0, TAU); g.fill();
    }
    g.restore();
  }

  function drawWidow(g, r, t, style, attack) {
    var sway = Math.sin(t * 1.2) * r * .03;
    /* eight legs, four per side, jointed */
    g.save();
    g.strokeStyle = style.dark;
    g.lineCap = 'round';
    for (var side = -1; side <= 1; side += 2) {
      for (var l = 0; l < 4; l++) {
        var baseA = (-.65 + l * .42) * side;
        var kick = Math.sin(t * 1.6 + l * 1.3 + side) * r * .05;
        var kneeX = side * r * (.52 + l * .05);
        var kneeY = -r * .28 + l * r * .27 + kick;
        var footX = side * r * (.96 + l * .07);
        var footY = r * (.18 + l * .32) + kick * .5;
        g.lineWidth = r * .055;
        g.beginPath();
        g.moveTo(side * r * .16, -r * .34);
        g.lineTo(kneeX, kneeY);
        g.lineTo(footX, footY);
        g.stroke();
        g.lineWidth = r * .018;
        g.strokeStyle = rgba(style.accent, .2);
        g.beginPath();
        g.moveTo(side * r * .16, -r * .34);
        g.lineTo(kneeX, kneeY);
        g.stroke();
        g.strokeStyle = style.dark;
      }
    }
    g.restore();

    /* silk */
    g.save();
    g.strokeStyle = rgba(style.accent, .1);
    g.lineWidth = .8;
    g.setLineDash([2, 9]);
    for (var s = 0; s < 5; s++) {
      g.beginPath();
      g.moveTo(-r * .8 + s * r * .4, r * .45);
      g.quadraticCurveTo(-r * 1.4 + s * r * .7, r * 1.1, -r * 1.1 + s * r * .55, r * 1.6);
      g.stroke();
    }
    g.setLineDash([]);
    g.restore();

    /* abdomen */
    g.save();
    g.translate(sway * .4, r * .22);
    var ab = foeGradient(g, 'widow-ab', 'radial', [-r * .22, -r * .3, r * .1, 0, 0, r * .82], [
      [0, style.accent], [.28, style.body], [1, style.dark]
    ]);
    g.fillStyle = ab;
    g.beginPath(); g.ellipse(0, 0, r * .68, r * .78, 0, 0, TAU); g.fill();
    g.strokeStyle = rgba(style.dark, .8);
    g.lineWidth = r * .03;
    g.stroke();
    /* hourglass */
    g.fillStyle = rgba(style.glow, .55);
    g.beginPath();
    g.moveTo(-r * .2, -r * .12);
    g.lineTo(r * .2, -r * .12);
    g.lineTo(-r * .16, r * .2);
    g.lineTo(r * .16, r * .2);
    g.closePath(); g.fill();
    g.restore();

    /* cephalothorax and crown */
    g.translate(sway, -r * .38);
    var th = foeGradient(g, 'widow-th', 'radial', [-r * .12, -r * .14, r * .04, 0, 0, r * .46], [
      [0, style.accent], [.55, style.body], [1, style.dark]
    ]);
    g.fillStyle = th;
    g.beginPath(); g.ellipse(0, 0, r * .4, r * .34, 0, 0, TAU); g.fill();
    g.save();
    g.strokeStyle = rgba(style.accent, .8);
    g.lineWidth = r * .035;
    g.lineCap = 'round';
    for (var c = 0; c < 5; c++) {
      var ca = -PI * .78 + c * PI * .39;
      g.beginPath();
      g.moveTo(Math.cos(ca) * r * .24, Math.sin(ca) * r * .22 - r * .18);
      g.lineTo(Math.cos(ca) * r * .48, Math.sin(ca) * r * .5 - r * .38);
      g.stroke();
    }
    g.restore();
    foeEyes(g, 0, r * .02, r * .14, r * .055, style, false);
    /* tiny fangs */
    g.strokeStyle = rgba(style.eye, .7);
    g.lineWidth = r * .025;
    g.beginPath(); g.moveTo(-r * .08, r * .2); g.lineTo(-r * .14, r * .31); g.stroke();
    g.beginPath(); g.moveTo(r * .08, r * .2); g.lineTo(r * .14, r * .31); g.stroke();
  }

  function drawVerger(g, r, t, style, attack) {
    /* two arms */
    g.save();
    g.strokeStyle = style.dark;
    g.lineWidth = r * .13;
    g.lineCap = 'round';
    for (var side = -1; side <= 1; side += 2) {
      g.beginPath();
      g.moveTo(side * r * .42, -r * .18);
      g.quadraticCurveTo(side * r * .82, r * .1 + Math.sin(t * 1.4 + side) * r * .04, side * r * .7, r * .46);
      g.stroke();
      g.fillStyle = style.accent;
      g.beginPath(); g.arc(side * r * .7, r * .46, r * .1, 0, TAU); g.fill();
    }
    g.restore();

    /* bell body */
    var bell = foeGradient(g, 'verger-bell', 'linear', [-r * .4, -r * .6, r * .5, r * .9], [
      [0, style.accent], [.3, style.body], [.72, style.dark], [1, '#0c0b09']
    ]);
    g.fillStyle = bell;
    g.beginPath();
    g.moveTo(-r * .38, -r * .44);
    g.quadraticCurveTo(-r * .62, -r * .05, -r * .78, r * .72);
    g.quadraticCurveTo(-r * .55, r * .9, 0, r * .9);
    g.quadraticCurveTo(r * .55, r * .9, r * .78, r * .72);
    g.quadraticCurveTo(r * .62, -r * .05, r * .38, -r * .44);
    g.closePath(); g.fill();
    g.strokeStyle = rgba(style.accent, .35);
    g.lineWidth = r * .025;
    g.stroke();
    /* bands */
    g.strokeStyle = rgba(style.dark, .9);
    g.lineWidth = r * .045;
    g.beginPath(); g.moveTo(-r * .55, r * .2); g.quadraticCurveTo(0, r * .32, r * .55, r * .2); g.stroke();
    g.beginPath(); g.moveTo(-r * .68, r * .52); g.quadraticCurveTo(0, r * .64, r * .68, r * .52); g.stroke();
    /* clapper */
    var swing = Math.sin(t * 1.1) * r * .1;
    g.strokeStyle = style.accent;
    g.lineWidth = r * .04;
    g.beginPath(); g.moveTo(0, -r * .3); g.lineTo(swing, r * .5); g.stroke();
    g.fillStyle = style.accent;
    g.beginPath(); g.arc(swing, r * .56, r * .12, 0, TAU); g.fill();
    /* eye */
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = rgba(style.eye, .9);
    g.beginPath(); g.ellipse(0, -r * .2, r * .19, r * .05, 0, 0, TAU); g.fill();
    g.restore();
    /* rim */
    g.strokeStyle = rgba(style.accent, .55);
    g.lineWidth = r * .03;
    g.beginPath(); g.arc(0, r * .72, r * .72, .12, PI - .12); g.stroke();
    if (attack) {
      g.strokeStyle = rgba(style.glow, .4);
      g.lineWidth = 1.4;
      g.beginPath(); g.arc(0, r * .72, r * .84, .1, PI - .1); g.stroke();
    }
  }

  function drawMirror(g, r, t, style, attack) {
    /* afterimage */
    g.save();
    g.globalAlpha = .18;
    g.translate(-r * .22, r * .03);
    g.fillStyle = style.accent;
    g.beginPath();
    g.moveTo(-r * .2, -r * .7); g.lineTo(r * .3, -r * .55);
    g.lineTo(r * .34, r * .65); g.lineTo(-r * .2, r * .8);
    g.closePath(); g.fill();
    g.restore();

    /* cloak */
    g.fillStyle = style.dark;
    g.beginPath();
    g.moveTo(-r * .34, -r * .34);
    g.quadraticCurveTo(-r * .72, r * .42, -r * .46, r * .86);
    g.lineTo(r * .42, r * .86);
    g.quadraticCurveTo(r * .7, r * .28, r * .3, -r * .34);
    g.closePath(); g.fill();

    /* split plate */
    var plate = foeGradient(g, 'mirror-plate', 'linear', [-r * .3, 0, r * .35, r * .5], [
      [0, style.body], [.49, style.dark], [.51, style.accent], [1, '#eaf8ff']
    ]);
    g.fillStyle = plate;
    g.beginPath();
    g.moveTo(-r * .3, -r * .22);
    g.lineTo(r * .3, -r * .22);
    g.lineTo(r * .22, r * .58);
    g.lineTo(0, r * .72);
    g.lineTo(-r * .22, r * .58);
    g.closePath(); g.fill();
    g.strokeStyle = rgba(style.accent, .5);
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(0, -r * .2); g.lineTo(0, r * .66); g.stroke();

    /* helm */
    var helm = foeGradient(g, 'mirror-helm', 'linear', [-r * .24, -r * .86, r * .24, -r * .38], [
      [0, style.accent], [.5, style.body], [1, style.dark]
    ]);
    g.fillStyle = helm;
    g.beginPath();
    g.moveTo(-r * .24, -r * .66);
    g.quadraticCurveTo(0, -r * .94, r * .24, -r * .66);
    g.lineTo(r * .2, -r * .4);
    g.lineTo(-r * .2, -r * .4);
    g.closePath(); g.fill();
    g.strokeStyle = rgba(style.eye, .8);
    g.lineWidth = r * .03;
    g.beginPath(); g.moveTo(-r * .16, -r * .55); g.lineTo(0, -r * .49); g.lineTo(r * .16, -r * .55); g.stroke();
    /* crest */
    g.strokeStyle = rgba(style.accent, .8);
    g.lineWidth = r * .035;
    g.beginPath(); g.moveTo(0, -r * .9); g.quadraticCurveTo(r * .08, -r * 1.05, r * .02, -r * 1.12); g.stroke();

    /* sword */
    g.strokeStyle = rgba(style.eye, .75);
    g.lineWidth = r * .035;
    g.beginPath(); g.moveTo(r * .42, -r * .18); g.lineTo(r * .62, r * .72); g.stroke();
    g.strokeStyle = rgba(style.accent, .5);
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(r * .34, r * .02); g.lineTo(r * .5, r * .02); g.stroke();

    /* shards */
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 4; i++) {
      var a = t * .35 + i * TAU / 4;
      var rr = r * (1.02 + Math.sin(t + i) * .07);
      g.strokeStyle = rgba(style.accent, .22);
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      g.lineTo(Math.cos(a + .12) * rr * 1.16, Math.sin(a + .12) * rr * 1.16);
      g.stroke();
    }
    g.restore();
  }

  function drawStag(g, r, t, style, attack) {
    var step = Math.sin(t * 1.5) * r * .035;
    /* legs */
    g.strokeStyle = style.dark;
    g.lineCap = 'round';
    g.lineWidth = r * .09;
    for (var side = -1; side <= 1; side += 2) {
      for (var l = 0; l < 2; l++) {
        g.beginPath();
        g.moveTo(side * r * .22, r * .22 + l * r * .2);
        g.lineTo(side * (r * .34 + l * .03), r * .74 + step * (l ? -1 : 1));
        g.lineTo(side * (r * .28 - l * .03), r * .98);
        g.stroke();
      }
    }
    /* body */
    var body = foeGradient(g, 'stag-body', 'linear', [-r * .3, -r * .1, r * .2, r * .5], [
      [0, style.body], [.7, style.dark], [1, '#0c100a']
    ]);
    g.fillStyle = body;
    g.beginPath(); g.ellipse(0, r * .3, r * .48, r * .34, -.06, 0, TAU); g.fill();
    /* back thorns */
    g.save();
    g.strokeStyle = rgba(style.accent, .75);
    g.lineWidth = r * .028;
    for (var th = 0; th < 5; th++) {
      var tx = -r * .3 + th * r * .16;
      g.beginPath(); g.moveTo(tx, r * .06); g.lineTo(tx - r * .02, -r * .1); g.stroke();
    }
    g.restore();
    /* neck and head */
    g.strokeStyle = style.body;
    g.lineWidth = r * .22;
    g.beginPath(); g.moveTo(r * .28, r * .18); g.quadraticCurveTo(r * .5, -r * .1, r * .46, -r * .4); g.stroke();
    var head = foeGradient(g, 'stag-head', 'linear', [r * .2, -r * .6, r * .6, -r * .2], [
      [0, style.accent], [1, style.dark]
    ]);
    g.fillStyle = head;
    g.beginPath(); g.ellipse(r * .46, -r * .46, r * .22, r * .13, -.35, 0, TAU); g.fill();
    /* antlers */
    g.strokeStyle = style.accent;
    g.lineWidth = r * .035;
    g.lineCap = 'round';
    for (var side2 = -1; side2 <= 1; side2 += 2) {
      var bx = r * .42 + side2 * r * .02, by = -r * .56;
      g.beginPath();
      g.moveTo(bx, by);
      g.quadraticCurveTo(bx + side2 * r * .12, by - r * .3, bx + side2 * r * .26, by - r * .44);
      g.stroke();
      for (var b = 0; b < 3; b++) {
        var at = .33 + b * .22;
        var ax = bx + side2 * r * .26 * at;
        var ay = by - r * .44 * at;
        g.beginPath();
        g.moveTo(ax, ay);
        g.lineTo(ax + side2 * r * (.1 + b * .02), ay - r * .18);
        g.stroke();
      }
    }
    foeEyes(g, r * .46, -r * .48, r * .08, r * .03, style, true);
    /* breath */
    if (attack) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.strokeStyle = rgba(style.glow, .3);
      g.lineWidth = 1;
      for (var br = 0; br < 3; br++) {
        g.beginPath();
        g.arc(r * .62, -r * .36, r * (.14 + br * .1), -.7, .7);
        g.stroke();
      }
      g.restore();
    }
  }

  function drawWraith(g, r, t, style, attack) {
    var sway = Math.sin(t * .7) * r * .05;
    /* trailing robe */
    g.save();
    g.translate(sway, 0);
    var robe = foeGradient(g, 'wraith-robe', 'linear', [0, -r * .6, 0, r * 1.1], [
      [0, style.body], [.55, style.dark], [1, 'rgba(5,14,16,0)']
    ]);
    g.fillStyle = robe;
    g.beginPath();
    g.moveTo(-r * .34, -r * .5);
    g.quadraticCurveTo(-r * .7, r * .28, -r * .5, r * 1.08);
    for (var w = 0; w <= 6; w++) {
      var u = w / 6;
      var wx = -r * .5 + u * r * 1.0;
      var wy = r * (1.08 + (w % 2 ? .12 : 0));
      g.lineTo(wx, wy);
    }
    g.quadraticCurveTo(r * .7, r * .28, r * .34, -r * .5);
    g.closePath(); g.fill();
    /* hood */
    g.fillStyle = style.dark;
    g.beginPath();
    g.moveTo(-r * .34, -r * .62);
    g.quadraticCurveTo(0, -r * 1.06, r * .34, -r * .62);
    g.quadraticCurveTo(r * .2, -r * .38, 0, -r * .36);
    g.quadraticCurveTo(-r * .2, -r * .38, -r * .34, -r * .62);
    g.closePath(); g.fill();
    /* hollow face */
    g.fillStyle = '#050b0d';
    g.beginPath(); g.ellipse(0, -r * .6, r * .19, r * .23, 0, 0, TAU); g.fill();
    foeEyes(g, 0, -r * .62, r * .085, r * .028, style, true);

    /* lantern */
    g.save();
    g.globalCompositeOperation = 'lighter';
    var lg = foeGradient(g, 'wraith-lantern', 'radial', [0, r * .2, 0, 0, r * .2, r * .55], [
      [0, rgba(style.eye, .55)], [.35, rgba(style.glow, .2)], [1, rgba(style.glow, 0)]
    ]);
    g.fillStyle = lg;
    g.beginPath(); g.arc(0, r * .2, r * .55, 0, TAU); g.fill();
    g.restore();
    g.strokeStyle = rgba(style.accent, .85);
    g.lineWidth = r * .028;
    g.strokeRect(-r * .13, r * .06, r * .26, r * .3);
    g.beginPath(); g.moveTo(0, -r * .02); g.lineTo(0, r * .06); g.stroke();
    g.fillStyle = rgba(style.eye, .9);
    g.beginPath(); g.arc(0, r * .2, r * .07 + Math.sin(t * 3) * 1.2, 0, TAU); g.fill();

    /* floating motes */
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (var m = 0; m < 5; m++) {
      var a = t * .5 + m * TAU / 5;
      g.fillStyle = rgba(style.glow, .18 + .12 * Math.sin(t * 2 + m));
      g.beginPath();
      g.arc(Math.cos(a) * r * .8, r * .12 + Math.sin(a) * r * .42, 1.4, 0, TAU);
      g.fill();
    }
    g.restore();
    if (attack) {
      g.strokeStyle = rgba(style.glow, .35);
      g.lineWidth = 1.2;
      g.beginPath(); g.arc(0, r * .2, r * (.5 + Math.sin(t * 4) * .04), 0, TAU); g.stroke();
    }
  }

  function drawDuchess(g, r, t, style, attack) {
    var sway = Math.sin(t * .9) * r * .03;
    /* gown */
    var gown = foeGradient(g, 'duchess-gown', 'linear', [0, -r * .2, 0, r * 1.1], [
      [0, style.body], [.55, style.dark], [1, '#081720']
    ]);
    g.fillStyle = gown;
    g.beginPath();
    g.moveTo(-r * .3, -r * .2);
    g.quadraticCurveTo(-r * .72, r * .48, -r * .86, r * .96);
    for (var h = 0; h <= 8; h++) {
      var u = h / 8;
      g.lineTo(-r * .86 + u * r * 1.72, r * (.96 + (h % 2 ? .1 : 0) + Math.sin(t * 1.2 + h) * .015));
    }
    g.quadraticCurveTo(r * .72, r * .48, r * .3, -r * .2);
    g.closePath(); g.fill();
    /* hem tendrils */
    g.save();
    g.strokeStyle = rgba(style.accent, .28);
    g.lineWidth = 1.2;
    for (var td = 0; td < 5; td++) {
      var tx = -r * .62 + td * r * .31;
      g.beginPath();
      g.moveTo(tx, r * .92);
      g.quadraticCurveTo(tx + Math.sin(t + td) * r * .1, r * 1.1, tx + Math.sin(t * .8 + td) * r * .14, r * 1.2);
      g.stroke();
    }
    g.restore();
    /* bodice */
    g.fillStyle = style.body;
    g.beginPath();
    g.moveTo(-r * .26, -r * .24);
    g.quadraticCurveTo(0, -r * .34, r * .26, -r * .24);
    g.lineTo(r * .2, r * .1);
    g.quadraticCurveTo(0, r * .22, -r * .2, r * .1);
    g.closePath(); g.fill();
    g.strokeStyle = rgba(style.accent, .45);
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(-r * .2, -r * .08); g.quadraticCurveTo(0, r * .04, r * .2, -r * .08); g.stroke();
    /* shoulders and veil */
    g.strokeStyle = rgba(style.accent, .2);
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-r * .26, -r * .3);
    g.quadraticCurveTo(-r * .52, r * .1, -r * .3, r * .5);
    g.stroke();
    g.beginPath();
    g.moveTo(r * .26, -r * .3);
    g.quadraticCurveTo(r * .52, r * .1, r * .3, r * .5);
    g.stroke();
    /* head, crown, face */
    g.fillStyle = style.body;
    g.beginPath(); g.ellipse(0, -r * .48, r * .17, r * .2, 0, 0, TAU); g.fill();
    g.strokeStyle = style.accent;
    g.lineWidth = r * .025;
    g.lineCap = 'round';
    for (var c = 0; c < 5; c++) {
      var ca = -PI * .8 + c * PI * .4;
      g.beginPath();
      g.moveTo(Math.cos(ca) * r * .1, -r * .62 + Math.sin(ca) * r * .04);
      g.lineTo(Math.cos(ca) * r * .22, -r * .84 + Math.sin(ca) * r * .06);
      g.stroke();
    }
    foeEyes(g, 0, -r * .49, r * .065, r * .024, style, false);
    /* pearl fan */
    g.save();
    g.translate(r * .42, r * .18);
    g.rotate(.35);
    g.strokeStyle = rgba(style.accent, .5);
    g.lineWidth = 1;
    for (var f = 0; f < 4; f++) {
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r * (.26 + f * .03)); g.stroke();
      g.rotate(.16);
    }
    g.restore();
    if (attack) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.strokeStyle = rgba(style.glow, .28);
      g.lineWidth = 1.2;
      g.beginPath(); g.ellipse(0, r * .34, r * .8, r * .16, 0, 0, TAU); g.stroke();
      g.restore();
    }
  }

  function drawOath(g, r, t, style, attack) {
    /* cape */
    g.fillStyle = '#1b1510';
    g.beginPath();
    g.moveTo(-r * .3, -r * .4);
    g.quadraticCurveTo(-r * .76, r * .3, -r * .54, r * 1.0);
    g.lineTo(r * .5, r * 1.0);
    g.quadraticCurveTo(r * .72, r * .3, r * .3, -r * .4);
    g.closePath(); g.fill();
    /* legs / greaves */
    g.strokeStyle = style.dark;
    g.lineWidth = r * .13;
    g.lineCap = 'round';
    g.beginPath(); g.moveTo(-r * .14, r * .4); g.lineTo(-r * .18, r * .9); g.stroke();
    g.beginPath(); g.moveTo(r * .14, r * .4); g.lineTo(r * .18, r * .9); g.stroke();
    /* torso */
    var plate = foeGradient(g, 'oath-plate', 'linear', [-r * .32, -r * .3, r * .28, r * .5], [
      [0, style.accent], [.32, style.body], [1, style.dark]
    ]);
    g.fillStyle = plate;
    g.beginPath();
    g.moveTo(-r * .3, -r * .22);
    g.lineTo(r * .3, -r * .22);
    g.lineTo(r * .24, r * .46);
    g.lineTo(0, r * .58);
    g.lineTo(-r * .24, r * .46);
    g.closePath(); g.fill();
    g.strokeStyle = rgba(style.accent, .5);
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(-r * .16, -r * .06); g.lineTo(0, r * .2); g.lineTo(r * .16, -r * .06); g.stroke();
    /* arms */
    g.strokeStyle = style.body;
    g.lineWidth = r * .1;
    g.beginPath(); g.moveTo(-r * .3, -r * .14); g.lineTo(-r * .42, r * .26); g.stroke();
    g.beginPath(); g.moveTo(r * .3, -r * .14); g.lineTo(r * .42, r * .26); g.stroke();
    /* greatsword, point down */
    g.save();
    g.translate(r * .48, r * .2);
    g.rotate(.08);
    g.strokeStyle = rgba(style.eye, .85);
    g.lineWidth = r * .045;
    g.beginPath(); g.moveTo(0, -r * .46); g.lineTo(0, r * .78); g.stroke();
    g.strokeStyle = rgba(style.accent, .7);
    g.lineWidth = r * .035;
    g.beginPath(); g.moveTo(-r * .16, -r * .4); g.lineTo(r * .16, -r * .4); g.stroke();
    g.beginPath(); g.moveTo(0, r * .78); g.lineTo(-r * .07, r * .88); g.lineTo(r * .07, r * .88); g.closePath(); g.stroke();
    g.restore();
    /* helm */
    var helm = foeGradient(g, 'oath-helm', 'linear', [0, -r * .9, 0, -r * .4], [
      [0, style.accent], [.55, style.body], [1, style.dark]
    ]);
    g.fillStyle = helm;
    g.beginPath();
    g.moveTo(-r * .22, -r * .64);
    g.quadraticCurveTo(0, -r * .92, r * .22, -r * .64);
    g.lineTo(r * .18, -r * .38);
    g.lineTo(-r * .18, -r * .38);
    g.closePath(); g.fill();
    g.strokeStyle = rgba(style.eye, .8);
    g.lineWidth = r * .028;
    g.beginPath(); g.moveTo(-r * .13, -r * .52); g.lineTo(0, -r * .46); g.lineTo(r * .13, -r * .52); g.stroke();
    /* plume */
    g.strokeStyle = rgba(style.accent, .8);
    g.lineWidth = r * .03;
    g.beginPath(); g.moveTo(0, -r * .88); g.quadraticCurveTo(-r * .1, -r * 1.04, r * .04, -r * 1.16); g.stroke();
    /* oath halo */
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.strokeStyle = rgba(style.glow, attack ? .4 : .25);
    g.lineWidth = 1.2;
    g.setLineDash([4, 8]);
    g.beginPath(); g.arc(0, -r * .2, r * .96, t * .15, t * .15 + TAU); g.stroke();
    g.setLineDash([]);
    for (var s = 0; s < 4; s++) {
      var a = t * .2 + s * TAU / 4;
      g.fillStyle = rgba(style.glow, .35);
      g.beginPath(); g.arc(Math.cos(a) * r * .96, -r * .2 + Math.sin(a) * r * .96, 1.6, 0, TAU); g.fill();
    }
    g.restore();
    foeEyes(g, 0, -r * .53, r * .08, r * .022, style, true);
  }

  function drawFoe(g, x, y, r, t, opts) {
    opts = opts || {};
    var kind = opts.kind || 'widow';
    var style = foeStyle(kind);
    var mode = opts.mode || 'defense';
    var attack = mode === 'attack';
    var alpha = opts.alpha == null ? 1 : opts.alpha;
    var hurt = clamp(opts.hurt || 0, 0, 1);
    var locked = !!opts.locked;
    var bob = Math.sin(t * 1.3 + (opts.seed || 0)) * r * .025;
    var mass = opts.mass == null ? 1 : opts.mass;

    g.save();
    g.globalAlpha = alpha;
    g.translate(x, y + bob);
    g.fillStyle = 'rgba(0,0,0,.38)';
    g.beginPath(); g.ellipse(0, r * .92, r * .72, r * .14, 0, 0, TAU); g.fill();
    foeGlow(g, r, style, attack);
    g.save();
    g.scale(mass * (1 + hurt * .05), mass * (1 - hurt * .04));
    if (kind === 'widow') drawWidow(g, r, t, style, attack);
    else if (kind === 'verger') drawVerger(g, r, t, style, attack);
    else if (kind === 'mirror') drawMirror(g, r, t, style, attack);
    else if (kind === 'stag') drawStag(g, r, t, style, attack);
    else if (kind === 'wraith') drawWraith(g, r, t, style, attack);
    else if (kind === 'duchess') drawDuchess(g, r, t, style, attack);
    else drawOath(g, r, t, style, attack);
    g.restore();

    if (locked) {
      g.strokeStyle = 'rgba(243,195,127,.5)';
      g.lineWidth = 1;
      g.setLineDash([3, 6]);
      g.beginPath(); g.arc(0, 0, r * 1.18, 0, TAU); g.stroke();
      g.setLineDash([]);
    }
    if (hurt > .02) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = hurt * .3;
      g.fillStyle = '#ffd9c0';
      g.beginPath(); g.arc(0, 0, r * 1.02, 0, TAU); g.fill();
      g.restore();
    }
    g.restore();
  }

  /* One small body per underling kind. Same palette as its keeper, quarter
     the size, with a cold ring so its thrown beats can be recognised before
     the note even leaves its hands. */
  function drawFoeMinion(g, x, y, r, t, opts) {
    opts = opts || {};
    var kind = opts.kind || 'widowling';
    var style = foeStyle(opts.style || 'widow');
    var bob = Math.sin(t * 2.2 + (opts.seed || 0)) * r * .06;
    var alpha = opts.alpha == null ? 1 : opts.alpha;
    g.save();
    g.globalAlpha = alpha;
    g.translate(x, y + bob);
    g.fillStyle = 'rgba(0,0,0,.32)';
    g.beginPath(); g.ellipse(0, r * .9, r * .65, r * .13, 0, 0, TAU); g.fill();
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = .3;
    g.fillStyle = rgba(style.glow, .22);
    g.beginPath(); g.arc(0, 0, r * 1.8, 0, TAU); g.fill();
    g.restore();

    if (kind === 'widowling') {
      g.strokeStyle = style.dark;
      g.lineWidth = Math.max(1, r * .07);
      g.lineCap = 'round';
      for (var s = -1; s <= 1; s += 2) {
        for (var l = 0; l < 3; l++) {
          g.beginPath();
          g.moveTo(s * r * .2, 0);
          g.lineTo(s * r * .8, -r * .1 + l * r * .22 + Math.sin(t * 2 + l) * r * .05);
          g.stroke();
        }
      }
      g.fillStyle = style.body;
      g.beginPath(); g.ellipse(0, r * .16, r * .4, r * .48, 0, 0, TAU); g.fill();
      g.fillStyle = rgba(style.accent, .5);
      g.beginPath(); g.arc(0, -r * .18, r * .32, 0, TAU); g.fill();
      foeEyes(g, 0, -r * .2, r * .1, r * .035, style, true);
    } else if (kind === 'bell') {
      g.fillStyle = style.body;
      g.beginPath();
      g.moveTo(-r * .36, -r * .3);
      g.quadraticCurveTo(-r * .56, r * .4, 0, r * .52);
      g.quadraticCurveTo(r * .56, r * .4, r * .36, -r * .3);
      g.quadraticCurveTo(0, -r * .5, -r * .36, -r * .3);
      g.closePath(); g.fill();
      g.strokeStyle = rgba(style.accent, .5);
      g.lineWidth = Math.max(1, r * .04);
      g.beginPath(); g.moveTo(-r * .4, r * .2); g.quadraticCurveTo(0, r * .3, r * .4, r * .2); g.stroke();
      g.fillStyle = rgba(style.eye, .8);
      g.beginPath(); g.arc(0, -r * .1, r * .05, 0, TAU); g.fill();
    } else if (kind === 'reflection') {
      g.fillStyle = style.dark;
      g.beginPath();
      g.moveTo(0, -r * .6); g.lineTo(r * .34, 0); g.lineTo(0, r * .6); g.lineTo(-r * .34, 0);
      g.closePath(); g.fill();
      g.strokeStyle = rgba(style.eye, .7);
      g.lineWidth = 1;
      g.stroke();
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = rgba(style.accent, .18);
      g.beginPath();
      g.moveTo(0, -r * .42); g.lineTo(r * .2, 0); g.lineTo(0, r * .42); g.lineTo(-r * .2, 0);
      g.closePath(); g.fill();
      g.restore();
    } else if (kind === 'thorn') {
      g.fillStyle = style.body;
      g.beginPath(); g.ellipse(0, r * .1, r * .42, r * .34, 0, 0, TAU); g.fill();
      g.strokeStyle = rgba(style.accent, .8);
      g.lineWidth = Math.max(1, r * .035);
      for (var th = 0; th < 5; th++) {
        var a = -PI + th * PI / 4;
        g.beginPath(); g.moveTo(Math.cos(a) * r * .24, Math.sin(a) * r * .18); g.lineTo(Math.cos(a) * r * .55, Math.sin(a) * r * .5); g.stroke();
      }
      foeEyes(g, 0, r * .04, r * .11, r * .026, style, true);
    } else if (kind === 'mote') {
      g.save();
      g.globalCompositeOperation = 'lighter';
      /* Two motes share a kind but not a screen position; keep their cached
         glows distinct. */
      var mm = g.getTransform ? g.getTransform() : { e: 0, f: 0 };
      var mg = foeGradient(g, 'mote-glow-' + Math.round(mm.e) + '-' + Math.round(mm.f), 'radial', [0, 0, 0, 0, 0, r * .7], [
        [0, rgba(style.eye, .8)], [.4, rgba(style.glow, .3)], [1, rgba(style.glow, 0)]
      ]);
      g.fillStyle = mg;
      g.beginPath(); g.arc(0, 0, r * .7, 0, TAU); g.fill();
      g.restore();
      g.strokeStyle = rgba(style.accent, .4);
      g.lineWidth = 1;
      g.beginPath(); g.arc(0, 0, r * .32, t, t + TAU * .7); g.stroke();
    } else if (kind === 'handmaiden') {
      g.fillStyle = style.body;
      g.beginPath();
      g.moveTo(-r * .26, -r * .2);
      g.quadraticCurveTo(-r * .5, r * .4, -r * .4, r * .66);
      g.lineTo(r * .4, r * .66);
      g.quadraticCurveTo(r * .5, r * .4, r * .26, -r * .2);
      g.closePath(); g.fill();
      g.fillStyle = style.dark;
      g.beginPath(); g.ellipse(0, -r * .38, r * .2, r * .24, 0, 0, TAU); g.fill();
      g.strokeStyle = rgba(style.accent, .6);
      g.lineWidth = 1;
      g.beginPath(); g.arc(0, -r * .38, r * .28, -PI * .8, -PI * .2); g.stroke();
      foeEyes(g, 0, -r * .38, r * .07, r * .022, style, false);
    } else {
      /* oathshade */
      g.fillStyle = style.dark;
      g.beginPath();
      g.moveTo(-r * .3, -r * .5);
      g.lineTo(r * .3, -r * .5);
      g.lineTo(r * .36, r * .6);
      g.lineTo(-r * .36, r * .6);
      g.closePath(); g.fill();
      g.strokeStyle = rgba(style.accent, .6);
      g.lineWidth = Math.max(1, r * .04);
      g.beginPath(); g.moveTo(-r * .2, -r * .3); g.lineTo(0, -r * .24); g.lineTo(r * .2, -r * .3); g.stroke();
      g.beginPath(); g.moveTo(r * .4, -r * .2); g.lineTo(r * .5, r * .55); g.stroke();
      foeEyes(g, 0, -r * .34, r * .08, r * .022, style, true);
    }

    /* the cold underling ring, always visible */
    g.strokeStyle = 'rgba(159,232,255,.34)';
    g.lineWidth = 1;
    g.setLineDash([2, 4]);
    g.beginPath(); g.arc(0, 0, r * 1.12, t * .4, t * .4 + TAU); g.stroke();
    g.setLineDash([]);
    g.restore();
  }

  /* Biome dressing. Deliberately cheap: silhouettes and fog, no gradients in
     the loop, so the seven later arenas cost less than the slime's bubbles. */
  function drawFoeBiome(g, w, h, t, kind) {
    g.save();
    if (kind === 'web') {
      g.strokeStyle = 'rgba(217,155,255,.085)';
      g.lineWidth = 1;
      for (var i = 0; i < 6; i++) {
        g.beginPath();
        g.moveTo(w * .5, -10);
        g.quadraticCurveTo(w * (.1 + i * .16), h * .3, w * (.04 + i * .18), h * .62);
        g.stroke();
      }
      for (var r = 1; r <= 4; r++) {
        g.beginPath();
        g.ellipse(w * .5, h * .26, w * r * .11, h * r * .045, 0, 0, TAU);
        g.stroke();
      }
    } else if (kind === 'bell') {
      g.fillStyle = 'rgba(12,14,20,.55)';
      for (var b = 0; b < 3; b++) {
        var bx = w * (.18 + b * .32);
        g.beginPath();
        g.moveTo(bx - w * .05, h);
        g.lineTo(bx - w * .05, h * .36);
        g.quadraticCurveTo(bx, h * .24, bx + w * .05, h * .36);
        g.lineTo(bx + w * .05, h);
        g.closePath(); g.fill();
      }
      g.strokeStyle = 'rgba(232,192,122,.12)';
      g.lineWidth = 2;
      g.beginPath(); g.moveTo(w * .5, -20); g.lineTo(w * .5, h * .34); g.stroke();
      g.fillStyle = 'rgba(232,192,122,.12)';
      g.beginPath(); g.arc(w * .5, h * .36, 8 + Math.sin(t * 1.4) * 5, 0, TAU); g.fill();
    } else if (kind === 'glass') {
      for (var s = 0; s < 7; s++) {
        var sx = w * (.08 + s * .14);
        g.fillStyle = 'rgba(143,220,255,' + (.025 + (s % 3) * .012) + ')';
        g.beginPath();
        g.moveTo(sx, h * .12);
        g.lineTo(sx + w * .03, h * .12);
        g.lineTo(sx + w * .015, h * .8);
        g.closePath(); g.fill();
      }
      g.strokeStyle = 'rgba(191,234,255,.08)';
      g.lineWidth = 1;
      g.beginPath(); g.moveTo(0, h * .74); g.lineTo(w, h * .62); g.stroke();
    } else if (kind === 'thistle') {
      g.fillStyle = 'rgba(20,28,15,.7)';
      for (var th = 0; th < 9; th++) {
        var tx = w * (.04 + th * .12);
        var th2 = h * (.5 + (th % 3) * .06);
        g.beginPath();
        g.moveTo(tx, h);
        g.lineTo(tx + w * .02, th2);
        g.lineTo(tx + w * .05, h);
        g.closePath(); g.fill();
      }
      g.strokeStyle = 'rgba(199,224,138,.10)';
      g.lineWidth = 1.4;
      for (var b2 = 0; b2 < 5; b2++) {
        g.beginPath();
        g.moveTo(w * (.08 + b2 * .2), h * .66);
        g.lineTo(w * (.1 + b2 * .2), h * .54);
        g.lineTo(w * (.13 + b2 * .2), h * .66);
        g.stroke();
      }
    } else if (kind === 'fen') {
      g.fillStyle = 'rgba(4,12,14,.5)';
      g.fillRect(0, h * .58, w, h * .42);
      g.strokeStyle = 'rgba(143,224,208,.10)';
      g.lineWidth = 1;
      for (var f = 0; f < 5; f++) {
        g.beginPath();
        g.ellipse(w * (.2 + f * .16), h * (.64 + f * .05), w * .1, 5, 0, 0, TAU);
        g.stroke();
      }
      for (var l = 0; l < 6; l++) {
        var lx = w * (.08 + l * .17) + Math.sin(t * .3 + l) * 8;
        var ly = h * (.5 + (l % 3) * .08);
        g.fillStyle = 'rgba(214,255,248,' + (.1 + .05 * Math.sin(t + l)) + ')';
        g.beginPath(); g.arc(lx, ly, 1.6, 0, TAU); g.fill();
      }
    } else if (kind === 'court') {
      g.fillStyle = 'rgba(10,28,40,.55)';
      g.fillRect(0, h * .6, w, h * .4);
      g.fillStyle = 'rgba(18,36,48,.8)';
      for (var c = 0; c < 4; c++) {
        var cx2 = w * (.1 + c * .26);
        g.fillRect(cx2, h * .18, w * .035, h * .56);
        g.fillRect(cx2 - w * .018, h * .16, w * .07, h * .025);
      }
      g.strokeStyle = 'rgba(189,232,255,.09)';
      g.lineWidth = 1;
      for (var w2 = 0; w2 < 4; w2++) {
        g.beginPath(); g.ellipse(w * .5, h * (.7 + w2 * .06), w * (.28 - w2 * .03), 6, 0, 0, TAU); g.stroke();
      }
    } else if (kind === 'gate') {
      g.fillStyle = 'rgba(12,10,8,.7)';
      g.beginPath();
      g.moveTo(w * .26, h);
      g.lineTo(w * .26, h * .3);
      g.quadraticCurveTo(w * .5, h * .06, w * .74, h * .3);
      g.lineTo(w * .74, h);
      g.lineTo(w * .66, h);
      g.lineTo(w * .66, h * .34);
      g.quadraticCurveTo(w * .5, h * .16, w * .34, h * .34);
      g.lineTo(w * .34, h);
      g.closePath(); g.fill();
      g.strokeStyle = 'rgba(240,201,138,' + (.12 + .04 * Math.sin(t * .8)) + ')';
      g.lineWidth = 1.4;
      g.setLineDash([4, 9]);
      g.beginPath(); g.ellipse(w * .5, h * .44, w * .2, h * .155, 0, 0, TAU); g.stroke();
      g.setLineDash([]);
      for (var o = 0; o < 8; o++) {
        var a2 = o / 8 * TAU + t * .04;
        g.fillStyle = 'rgba(240,201,138,' + (.14 + .08 * Math.sin(t + o)) + ')';
        g.beginPath(); g.arc(w * .5 + Math.cos(a2) * w * .2, h * .44 + Math.sin(a2) * h * .155, 1.4, 0, TAU); g.fill();
      }
    }
    g.restore();
    /* DrawArena owns the fog pass; adding another here would double the cost
       and wash out the silhouette the biome is built to frame. */
  }

  /* ── arena dressing ───────────────────────────────────────────────────── */
  function drawRuneRing(g, x, y, r, t, color, alpha) {
    g.save();
    g.translate(x, y);
    g.globalCompositeOperation = 'lighter';
    g.strokeStyle = rgba(color, alpha == null ? .18 : alpha);
    g.lineWidth = 1;
    g.beginPath(); g.arc(0, 0, r, t * .05, t * .05 + TAU); g.stroke();
    g.setLineDash([6, 18]);
    g.strokeStyle = rgba(color, (alpha == null ? .18 : alpha) * .6);
    g.beginPath(); g.arc(0, 0, r * .88, -t * .08, -t * .08 + TAU); g.stroke();
    g.setLineDash([]);
    for (var i = 0; i < 8; i++) {
      var a = i / 8 * TAU + t * .06;
      g.strokeStyle = rgba(color, (alpha == null ? .18 : alpha) * .75);
      g.beginPath();
      g.moveTo(Math.cos(a) * r * .94, Math.sin(a) * r * .94);
      g.lineTo(Math.cos(a) * r * 1.02, Math.sin(a) * r * 1.02);
      g.stroke();
    }
    g.restore();
  }

  function drawVignette(g, w, h, strength) {
    var grad = g.createRadialGradient(w * .5, h * .48, Math.min(w, h) * .25, w * .5, h * .5, Math.max(w, h) * .74);
    grad.addColorStop(0, 'rgba(2,3,8,0)');
    grad.addColorStop(1, 'rgba(2,3,8,' + (strength == null ? .55 : strength) + ')');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  }

  window.SYN.Art = {
    PALETTES: PALETTES,
    sleepLayout: sleepLayout,
    drawSleepScene: drawSleepScene,
    drawOrb: drawOrb,
    drawArena: drawArena,
    drawFog: drawFog,
    drawSlime: drawSlime,
    drawGoblin: drawGoblin,
    drawGoblinCamp: drawGoblinCamp,
    drawBone: drawBone,
    drawBoneNave: drawBoneNave,
    drawFoe: drawFoe,
    drawFoeMinion: drawFoeMinion,
    drawFoeBiome: drawFoeBiome,
    FOE_STYLES: FOE_STYLES,
    drawRuneRing: drawRuneRing,
    drawVignette: drawVignette,
    drawMoon: drawMoon,
    drawDust: drawDust
  };
})();
