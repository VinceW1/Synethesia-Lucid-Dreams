/* ══════════════════════════════════════════════════════════════════════════
   CALM ART — Dream 02 · Harvest & Hearth.

   Everything here is drawn in code like the rest of the game, but it is
   deliberately the opposite of the arenas: a long golden dusk over six rows
   of soil, and a warm lamplit kitchen with a pot and a bench. No rim light,
   no embers, no fog of war. Gradients that never move are built once per
   canvas size and cached; the moving parts are paths and strokes only.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var U = window.SYN.U;
  var TAU = U.TAU, PI = U.PI;
  var rgba = U.rgba;

  var SKY = { top: '#2c3459', mid: '#7a5f7e', low: '#d79a86', glow: '#ffcf9a', ridge: '#1b2038' };
  var ROOM = { wall: '#3a2c29', wall2: '#4d3730', floor: '#2a1f1c', lamp: '#ffd9a0', pot: '#b5553a' };

  var cache = { key: '', sky: null, room: null };

  function scaledCanvas(w, h, dpr) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * dpr));
    c.height = Math.max(1, Math.round(h * dpr));
    var g = c.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { c: c, g: g };
  }

  /* ── the field: a dusk that will not finish setting ─────────────────── */
  function buildField(w, h, dpr) {
    var out = scaledCanvas(w, h, dpr);
    var g = out.g;
    var horizon = h * .56;

    var sky = g.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, SKY.top);
    sky.addColorStop(.45, SKY.mid);
    sky.addColorStop(.86, SKY.low);
    sky.addColorStop(1, SKY.glow);
    g.fillStyle = sky;
    g.fillRect(0, 0, w, horizon + 2);

    /* a low sun behind the hills, half willingness half sleep */
    var sunX = w * .68, sunY = horizon - Math.min(w, h) * .085;
    var sunR = Math.min(w, h) * .11;
    var halo = g.createRadialGradient(sunX, sunY, sunR * .2, sunX, sunY, sunR * 4.2);
    halo.addColorStop(0, 'rgba(255,226,178,.55)');
    halo.addColorStop(.35, 'rgba(255,196,140,.2)');
    halo.addColorStop(1, 'rgba(255,180,130,0)');
    g.fillStyle = halo;
    g.fillRect(0, 0, w, horizon + 2);
    g.fillStyle = '#ffe2b4';
    g.beginPath();
    g.arc(sunX, sunY, sunR, 0, TAU);
    g.fill();

    /* soft cloud bands, warm underneath */
    for (var c = 0; c < 4; c++) {
      var cy = h * (.1 + c * .09);
      var cw = w * (.34 + c * .1);
      var cx = w * (.26 + (c % 2) * .4);
      var cg = g.createLinearGradient(cx - cw, cy, cx + cw, cy + 18);
      cg.addColorStop(0, 'rgba(255,220,200,0)');
      cg.addColorStop(.5, 'rgba(255,214,186,' + (.1 - c * .018) + ')');
      cg.addColorStop(1, 'rgba(255,220,200,0)');
      g.fillStyle = cg;
      g.beginPath();
      g.ellipse(cx, cy, cw, 12 + c * 5, -.03, 0, TAU);
      g.fill();
    }

    /* first stars come out where the sky is darkest */
    var rng = U.mulberry32(1206);
    for (var s = 0; s < 46; s++) {
      var sx = rng() * w;
      var sy = rng() * horizon * .5;
      g.fillStyle = 'rgba(255,246,230,' + (.12 + rng() * .38) + ')';
      g.beginPath();
      g.arc(sx, sy, .6 + rng() * .9, 0, TAU);
      g.fill();
    }

    /* two layers of hills, the far one hazy */
    g.fillStyle = 'rgba(58,52,86,.75)';
    g.beginPath();
    g.moveTo(0, horizon);
    for (var x1 = 0; x1 <= w; x1 += w / 12) {
      g.lineTo(x1, horizon - 26 - Math.sin(x1 / w * 5.2 + .4) * 22 - Math.cos(x1 / w * 9) * 8);
    }
    g.lineTo(w, horizon + 4);
    g.closePath();
    g.fill();

    g.fillStyle = SKY.ridge;
    g.beginPath();
    g.moveTo(0, horizon + 6);
    for (var x2 = 0; x2 <= w; x2 += w / 10) {
      g.lineTo(x2, horizon - 6 - Math.sin(x2 / w * 4.1 + 1.6) * 16);
    }
    g.lineTo(w, horizon + 10);
    g.closePath();
    g.fill();

    /* the field itself: furrows going away from you */
    var field = g.createLinearGradient(0, horizon, 0, h);
    field.addColorStop(0, '#4b3b34');
    field.addColorStop(.35, '#3f2f29');
    field.addColorStop(1, '#241a18');
    g.fillStyle = field;
    g.fillRect(0, horizon, w, h - horizon);

    /* six rows of soil, as landscape bands, each with its own slight bend */
    var rows = 6;
    for (var r = 0; r < rows; r++) {
      var t = (r + 1) / (rows + 1);
      var y = horizon + Math.pow(t, 1.55) * (h - horizon) * 1.02;
      var thick = 5 + t * 26;
      g.fillStyle = r % 2 ? 'rgba(76,58,46,.5)' : 'rgba(60,45,37,.55)';
      g.beginPath();
      g.moveTo(-20, y);
      g.quadraticCurveTo(w * .5, y - thick * .6, w + 20, y + thick * .12);
      g.lineTo(w + 20, y + thick);
      g.quadraticCurveTo(w * .5, y + thick * .45, -20, y + thick * 1.04);
      g.closePath();
      g.fill();
      /* the furrow line catches the last of the sun */
      g.strokeStyle = 'rgba(255,196,140,' + (.12 + t * .1) + ')';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(-20, y);
      g.quadraticCurveTo(w * .5, y - thick * .6, w + 20, y + thick * .12);
      g.stroke();
    }

    /* a fence far left, a tree far right: place, not obstacle */
    g.strokeStyle = 'rgba(28,22,26,.85)';
    g.lineWidth = 2;
    for (var f = 0; f < 7; f++) {
      var fx = w * .02 + f * w * .022;
      var fy = horizon + 8 + Math.sin(f) * 3;
      g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx, fy - 26 - f % 2 * 4); g.stroke();
    }
    g.beginPath();
    g.moveTo(w * .01, horizon - 8);
    g.lineTo(w * .16, horizon - 8);
    g.stroke();
    g.strokeStyle = 'rgba(20,16,22,.9)';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(w * .9, horizon + 16);
    g.lineTo(w * .9, horizon - 54);
    g.stroke();
    g.fillStyle = 'rgba(22,20,34,.92)';
    g.beginPath();
    g.ellipse(w * .9, horizon - 66, 46, 30, 0, 0, TAU);
    g.fill();
    g.beginPath();
    g.ellipse(w * .855, horizon - 56, 26, 20, 0, 0, TAU);
    g.fill();
    g.beginPath();
    g.ellipse(w * .945, horizon - 58, 24, 18, 0, 0, TAU);
    g.fill();

    return out.c;
  }

  /* ── the hearth: a small kitchen, lamp on, night in the window ──────── */
  function buildHearth(w, h, dpr) {
    var out = scaledCanvas(w, h, dpr);
    var g = out.g;
    var bench = h * .6;

    var wall = g.createLinearGradient(0, 0, 0, bench);
    wall.addColorStop(0, '#2b211f');
    wall.addColorStop(.55, ROOM.wall);
    wall.addColorStop(1, ROOM.wall2);
    g.fillStyle = wall;
    g.fillRect(0, 0, w, bench);

    /* board lines in the wall */
    g.strokeStyle = 'rgba(20,14,13,.25)';
    g.lineWidth = 1;
    for (var b = 0; b < 9; b++) {
      var by = bench * (b / 9);
      g.beginPath(); g.moveTo(0, by); g.lineTo(w, by + 2); g.stroke();
    }

    /* the window: night pressing gently at the glass */
    var winW = Math.min(w * .3, 300);
    var winX = w * .52 - winW / 2;
    var winY = h * .12;
    var winH = winW * .72;
    var night = g.createLinearGradient(0, winY, 0, winY + winH);
    night.addColorStop(0, '#141c33');
    night.addColorStop(.7, '#22304f');
    night.addColorStop(1, '#3a4a64');
    g.fillStyle = night;
    g.fillRect(winX, winY, winW, winH);
    var wrng = U.mulberry32(77);
    for (var st = 0; st < 22; st++) {
      g.fillStyle = 'rgba(255,248,225,' + (.2 + wrng() * .5) + ')';
      g.beginPath();
      g.arc(winX + wrng() * winW, winY + wrng() * winH * .7, .5 + wrng(), 0, TAU);
      g.fill();
    }
    /* the moon, small and familiar */
    g.fillStyle = 'rgba(255,244,214,.9)';
    g.beginPath();
    g.arc(winX + winW * .68, winY + winH * .3, Math.min(winW, winH) * .1, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgba(30,20,18,.9)';
    g.lineWidth = 4;
    g.strokeRect(winX, winY, winW, winH);
    g.beginPath();
    g.moveTo(winX + winW / 2, winY); g.lineTo(winX + winW / 2, winY + winH);
    g.moveTo(winX, winY + winH / 2); g.lineTo(winX + winW, winY + winH / 2);
    g.lineWidth = 3;
    g.stroke();
    /* curtains, half open */
    g.fillStyle = 'rgba(122,78,62,.85)';
    g.beginPath();
    g.moveTo(winX - 16, winY - 10);
    g.quadraticCurveTo(winX + 18, winY + winH * .5, winX - 4, winY + winH + 12);
    g.lineTo(winX - 26, winY + winH + 12);
    g.lineTo(winX - 26, winY - 10);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(winX + winW + 16, winY - 10);
    g.quadraticCurveTo(winX + winW - 18, winY + winH * .5, winX + winW + 4, winY + winH + 12);
    g.lineTo(winX + winW + 26, winY + winH + 12);
    g.lineTo(winX + winW + 26, winY - 10);
    g.closePath();
    g.fill();

    /* one hanging lamp, warm pool of light on the bench */
    var lampX = w * .2, lampY = h * .16;
    g.strokeStyle = 'rgba(20,14,12,.9)';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(lampX, 0);
    g.lineTo(lampX, lampY - 18);
    g.stroke();
    var pool = g.createRadialGradient(lampX, lampY, 4, lampX, lampY, Math.min(w, h) * .5);
    pool.addColorStop(0, 'rgba(255,214,150,.3)');
    pool.addColorStop(.45, 'rgba(255,190,130,.1)');
    pool.addColorStop(1, 'rgba(255,190,130,0)');
    g.fillStyle = pool;
    g.fillRect(0, 0, w, bench + 40);
    g.fillStyle = 'rgba(46,32,28,.95)';
    g.beginPath();
    g.moveTo(lampX - 20, lampY - 8);
    g.lineTo(lampX + 20, lampY - 8);
    g.lineTo(lampX + 13, lampY + 14);
    g.lineTo(lampX - 13, lampY + 14);
    g.closePath();
    g.fill();
    g.fillStyle = 'rgba(255,226,166,.95)';
    g.beginPath();
    g.ellipse(lampX, lampY + 12, 12, 6, 0, 0, TAU);
    g.fill();

    /* shelf of jars, right of the window */
    var shelfY = h * .34;
    g.fillStyle = 'rgba(70,48,38,.9)';
    g.fillRect(w * .82, shelfY, w * .16, 5);
    var jarCols = ['#c98a52', '#a8b56a', '#b4644a', '#d3c48c'];
    for (var j = 0; j < 4; j++) {
      var jx = w * .835 + j * w * .037;
      g.fillStyle = jarCols[j];
      U.roundRect(g, jx, shelfY - 22, w * .022, 22, 4);
      g.fill();
      g.fillStyle = 'rgba(255,240,210,.35)';
      g.fillRect(jx + 2, shelfY - 19, 2, 14);
    }

    /* the bench */
    var benchG = g.createLinearGradient(0, bench, 0, h);
    benchG.addColorStop(0, '#6b4b38');
    benchG.addColorStop(.12, '#563b2d');
    benchG.addColorStop(1, '#2a1d19');
    g.fillStyle = benchG;
    g.fillRect(0, bench, w, h - bench);
    g.strokeStyle = 'rgba(255,214,160,.18)';
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(0, bench + 1); g.lineTo(w, bench + 1); g.stroke();
    /* grain */
    g.strokeStyle = 'rgba(30,20,16,.18)';
    for (var gr = 0; gr < 5; gr++) {
      var gy = bench + 14 + gr * 26;
      g.beginPath();
      g.moveTo(0, gy);
      g.quadraticCurveTo(w * .5, gy + 4, w, gy - 2);
      g.stroke();
    }

    /* a chopping board, a knife, a cup: the world implies the meal */
    g.fillStyle = 'rgba(150,112,78,.65)';
    U.roundRect(g, w * .07, bench + 26, Math.min(w * .16, 120), 16, 5);
    g.fill();
    g.fillStyle = 'rgba(210,214,220,.7)';
    g.fillRect(w * .1, bench + 30, Math.min(w * .1, 76), 2);
    g.fillStyle = 'rgba(214,190,150,.8)';
    g.beginPath();
    g.ellipse(w * .88, bench + 34, 13, 16, 0, 0, TAU);
    g.fill();

    return out.c;
  }

  function backdrop(g, w, h, dpr, kind) {
    var key = kind + '|' + Math.round(w) + 'x' + Math.round(h) + '@' + dpr;
    if (cache.key !== key) {
      cache.sky = buildField(Math.max(1, w), Math.max(1, h), dpr);
      cache.room = buildHearth(Math.max(1, w), Math.max(1, h), dpr);
      cache.key = key;
    }
    g.drawImage(kind === 'kitchen' ? cache.room : cache.sky, 0, 0, w, h);
  }

  /* ── the pot / basket at the heart of the ring ──────────────────────── */
  function drawPot(g, x, y, r, t, opts) {
    opts = opts || {};
    var kitchen = !!opts.kitchen;
    var glow = opts.glow == null ? .5 : opts.glow;
    var warm = opts.warm == null ? .5 : opts.warm;

    /* soft warmth under it */
    g.save();
    g.globalCompositeOperation = 'lighter';
    U.softCircle(g, x, y, r * (kitchen ? 2.6 : 2.9), kitchen ? '#ffb877' : '#ffcf8e', .05 + glow * .12);
    g.restore();

    if (!kitchen) {
      /* a woven basket of the day's harvest */
      g.save();
      g.translate(x, y + r * .28);
      g.fillStyle = '#7b5836';
      g.beginPath();
      g.moveTo(-r * .86, 0);
      g.quadraticCurveTo(-r * .7, r * .62, 0, r * .66);
      g.quadraticCurveTo(r * .7, r * .62, r * .86, 0);
      g.closePath();
      g.fill();
      g.strokeStyle = 'rgba(255,222,170,.22)';
      g.lineWidth = 1;
      for (var wv = 1; wv <= 3; wv++) {
        var wy = r * wv * .17;
        g.beginPath();
        g.moveTo(-r * .78, wy);
        g.quadraticCurveTo(0, wy + r * .16, r * .78, wy);
        g.stroke();
      }
      /* the rim */
      g.fillStyle = '#8d6740';
      g.beginPath();
      g.ellipse(0, 0, r * .9, r * .22, 0, 0, TAU);
      g.fill();
      g.fillStyle = 'rgba(40,26,18,.85)';
      g.beginPath();
      g.ellipse(0, 0, r * .78, r * .16, 0, 0, TAU);
      g.fill();
      /* the day's harvest, a handful at a time — never a crowd */
      g.fillStyle = '#f2b45e';
      g.beginPath(); g.arc(-r * .3, -r * .04, r * .2, 0, TAU); g.fill();
      g.fillStyle = '#8fd07e';
      g.beginPath(); g.arc(r * .12, -r * .08, r * .17, 0, TAU); g.fill();
      g.fillStyle = '#a98ce0';
      g.beginPath(); g.arc(r * .44, -r * .02, r * .13, 0, TAU); g.fill();
      g.restore();
    } else {
      /* a stone pot on the fire */
      g.save();
      g.translate(x, y + r * .18);
      g.fillStyle = '#3b2b26';
      g.beginPath();
      g.ellipse(0, r * .66, r * .82, r * .16, 0, 0, TAU);
      g.fill();
      var body = g.createLinearGradient(-r, 0, r, r);
      body.addColorStop(0, '#8d4a36');
      body.addColorStop(.5, ROOM.pot);
      body.addColorStop(1, '#6a3428');
      g.fillStyle = body;
      g.beginPath();
      g.moveTo(-r * .82, -r * .1);
      g.quadraticCurveTo(-r * .9, r * .66, 0, r * .7);
      g.quadraticCurveTo(r * .9, r * .66, r * .82, -r * .1);
      g.closePath();
      g.fill();
      g.fillStyle = '#4a2a22';
      g.beginPath();
      g.ellipse(0, -r * .1, r * .84, r * .24, 0, 0, TAU);
      g.fill();
      /* simmering surface with slow steam */
      g.fillStyle = 'rgba(255,206,140,' + (.35 + warm * .35) + ')';
      g.beginPath();
      g.ellipse(0, -r * .1, r * .7, r * .18, 0, 0, TAU);
      g.fill();
      for (var s = 0; s < 3; s++) {
        var ph = (t * .35 + s * .33) % 1;
        g.strokeStyle = 'rgba(255,238,208,' + (1 - ph) * .18 + ')';
        g.lineWidth = 1.4;
        g.beginPath();
        g.moveTo(-r * .3 + s * r * .3, -r * .22 - ph * r * .8);
        g.quadraticCurveTo(-r * .2 + s * r * .3, -r * .5 - ph * r * .8, -r * .34 + s * r * .3, -r * .8 - ph * r * .8);
        g.stroke();
      }
      /* handles */
      g.strokeStyle = '#5a3128';
      g.lineWidth = Math.max(2, r * .07);
      g.beginPath();
      g.arc(-r * .86, r * .08, r * .16, PI * .55, PI * 1.45);
      g.stroke();
      g.beginPath();
      g.arc(r * .86, r * .08, r * .16, -PI * .45, PI * .45);
      g.stroke();
      /* fire beneath */
      g.save();
      g.globalCompositeOperation = 'lighter';
      for (var f = 0; f < 5; f++) {
        var fx = (f - 2) * r * .24;
        var fh = r * (.18 + Math.sin(t * 2.4 + f) * .06);
        g.fillStyle = 'rgba(255,' + (140 + f * 8) + ',90,.35)';
        g.beginPath();
        g.moveTo(fx - r * .1, r * .74);
        g.quadraticCurveTo(fx, r * .74 - fh * 2.2, fx + r * .1, r * .74);
        g.closePath();
        g.fill();
      }
      g.restore();
      g.restore();
    }
  }

  /* ── the tender band ────────────────────────────────────────────────────
     The ring closes toward the beat and turns gold exactly while the beat can
     be answered. Band width, gold window and the closing sweep are read from
     the same Chart.harvestWindows numbers the judgment uses. */
  function ringTint(p, step) {
    var a = ((p * .18 + step * .37 + .15) % 1 + 1) % 1;
    var b = ((Math.cos(a * TAU) + 1) / 2) * .7;
    var r = Math.round(212 + b * 40);
    var gg = Math.round(226 + b * 18);
    var bb = Math.round(196 - b * 30);
    return 'rgba(' + r + ',' + gg + ',' + bb + ',1)';
  }

  /* ── petals from a good answer, leaves from a hot one ───────────────── */
  function drawSwirls(g, swirls) {
    for (var i = 0; i < swirls.length; i++) {
      var s = swirls[i];
      var t = 1 - s.life / s.max;
      var alpha = (1 - t) * .8;
      var spread = 18 + t * 54;
      for (var p = 0; p < s.petals; p++) {
        var a = s.seed + p / s.petals * TAU + t * 2.4;
        var d = spread * (.55 + (p % 3) * .22);
        var px = s.x + Math.cos(a) * d;
        var py = s.y + Math.sin(a) * d - t * 28;
        g.fillStyle = rgba(s.color, alpha * .85);
        g.beginPath();
        g.ellipse(px, py, 2.4, 1.4, a, 0, TAU);
        g.fill();
      }
    }
  }

  function drawRings(g, rings) {
    for (var i = 0; i < rings.length; i++) {
      var r = rings[i];
      var t = 1 - r.life / r.max;
      var rad = U.lerp(r.r, r.to, U.easeOut(t));
      g.strokeStyle = rgba(r.color, (1 - t) * .7);
      g.lineWidth = r.width;
      g.beginPath();
      g.arc(r.x, r.y, rad, 0, TAU);
      g.stroke();
    }
  }

  window.SYN.CalmArt = {
    SKY: SKY,
    ROOM: ROOM,
    backdrop: backdrop,
    drawPot: drawPot,
    ringTint: ringTint,
    drawSwirls: drawSwirls,
    drawRings: drawRings
  };
})();
