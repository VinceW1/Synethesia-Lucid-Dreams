/* ==========================================================================
   COZY UI — flat sticker orbs, the bedroom menu, gallery and map backdrop
   ========================================================================== */

  function menuOrbLayout() {
    var t = state.appT;
    var mobile = VW < 760;
    var cx = VW * 0.5;
    var cy = VH * (mobile ? 0.40 : 0.49);
    var offX = Math.min(VW * 0.36, mobile ? 150 : 510);
    var offY = Math.min(VH * (mobile ? 0.065 : 0.10), mobile ? 55 : 90);
    var r = clamp(Math.min(VW, VH) * 0.05, mobile ? 21 : 25, 44);
    var pts = [
      [cx - offX, cy - offY],
      [cx - offX, cy + offY],
      [cx + offX, cy - offY],
      [cx + offX, cy + offY]
    ];
    var arr = [];
    for (var i = 0; i < 4; i++) {
      var driftX = Math.sin(t * 0.24 + i * 1.9) * (mobile ? 4 : 8);
      var driftY = Math.cos(t * 0.7 + i * 1.3) * (mobile ? 3 : 6);
      arr.push({
        x: pts[i][0] + driftX,
        y: pts[i][1] + driftY,
        r: r * (1 + Math.sin(t * 1.1 + i * 1.4) * 0.022),
        world: i
      });
    }
    return { cx: cx, cy: cy, orbs: arr };
  }

  function drawOrb(g, x, y, r, world, t, opt) {
    opt = opt || {};
    var hover = opt.hover ? 1 : 0;
    var selected = opt.selected ? 1 : 0;
    var alpha = typeof opt.alpha === 'number' ? opt.alpha : 1;
    if (alpha <= 0.01 || r <= 0) return;
    var pulse = 1 + Math.sin(t * 1.3 + world.bpm * 0.01) * 0.012 + hover * 0.045 + selected * 0.055;
    r *= pulse;
    var o = world.orb;

    g.save();
    g.globalAlpha = alpha;

    /* a very soft paper halo, not a neon bloom */
    softCircle(g, x, y, r * 1.85, o.glow, 0.09 + selected * 0.04);

    /* printed sticker shadow */
    g.fillStyle = 'rgba(47,41,56,.25)';
    g.beginPath(); g.ellipse(x + r * 0.05, y + r * 0.1, r * 0.99, r * 0.97, 0, 0, TAU); g.fill();

    /* flat pastel body */
    var body = g.createLinearGradient(x - r, y - r, x + r, y + r);
    body.addColorStop(0, o.core);
    body.addColorStop(0.52, o.mid);
    body.addColorStop(1, o.deep);
    g.fillStyle = body;
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.strokeStyle = COZY_INK;
    g.lineWidth = Math.max(2.2, r * 0.075);
    g.stroke();

    /* a big, simple crescent of light on the shoulder */
    g.save();
    g.beginPath(); g.arc(x, y, r - 1, 0, TAU); g.clip();
    g.fillStyle = 'rgba(255,248,234,.28)';
    g.beginPath(); g.ellipse(x - r * 0.4, y - r * 0.44, r * 0.6, r * 0.31, -0.62, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,248,234,.35)';
    g.lineWidth = Math.max(1, r * 0.04);
    g.setLineDash([r * 0.09, r * 0.15]);
    g.beginPath(); g.arc(x, y, r * 0.78, 0, TAU); g.stroke();
    g.setLineDash([]);
    g.restore();

    /* ink glyph, like a stamped illustration */
    drawWorldGlyph(g, world.id, x, y + r * 0.02, r * 0.52, COZY_INK, 0.8);

    /* a single cream highlight */
    g.fillStyle = 'rgba(255,248,234,.72)';
    g.beginPath(); g.arc(x - r * 0.35, y - r * 0.4, Math.max(1.6, r * 0.1), 0, TAU); g.fill();

    /* hanging paper stars */
    for (var sat = 0; sat < 3; sat++) {
      var sa = t * 0.28 + sat * 2.1 + world.mapX * 4;
      var sr = r * 1.42 + Math.sin(t * 0.6 + sat) * r * 0.05;
      var sx = x + Math.cos(sa) * sr;
      var sy = y + Math.sin(sa) * sr * 0.8;
      var ss = sat === 0 ? r * 0.12 : r * 0.07;
      g.fillStyle = sat === 0 ? COZY_MUSTARD : COZY_CREAM;
      drawStar(g, sx, sy, 4, ss, ss * 0.38, 0.2 + sat);
      g.fill();
    }

    /* hand-drawn orbit for selected */
    if (hover || selected) {
      g.save();
      g.translate(x, y);
      g.rotate(t * 0.12);
      g.strokeStyle = selected ? COZY_MUSTARD : COZY_CREAM;
      g.lineWidth = selected ? 2.4 : 1.7;
      g.setLineDash([4, 7]);
      g.beginPath(); g.arc(0, 0, r * 1.3, 0, TAU); g.stroke();
      g.setLineDash([]);
      drawStar(g, 0, -r * 1.3, 4, r * 0.13, r * 0.05, 0);
      g.fillStyle = selected ? COZY_CORAL : COZY_CREAM;
      g.fill();
      g.restore();
    }

    g.restore();
  }

  function drawPaperTag(g, x, y, text, active, sub) {
    setFont(g, active ? 10 : 9, 700, '"Trebuchet MS","Segoe UI",system-ui,sans-serif', '0.08em');
    var tw = g.measureText(text).width;
    var w = tw + 20;
    var h = 21;
    g.save();
    g.fillStyle = active ? COZY_MUSTARD : COZY_CREAM;
    g.strokeStyle = COZY_INK;
    g.lineWidth = 1.8;
    roundRect(g, x - w / 2, y, w, h, 5);
    g.fill(); g.stroke();
    g.fillStyle = COZY_INK;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, x, y + h / 2 + 0.5);
    if (active && sub) {
      g.fillStyle = 'rgba(47,41,56,.62)';
      setFont(g, 6.5, 700, '"Trebuchet MS","Segoe UI",system-ui,sans-serif');
      g.fillText(sub, x, y + h + 9);
    }
    g.restore();
  }

  /* ---------------------------------------------------------------- */
  /*  Menu                                                             */
  /* ---------------------------------------------------------------- */
  function drawMenuScene(t) {
    var theme = THEMES[save.equipped.theme] || THEMES.aurora;
    var room = drawBedroom(t);
    var L = menuOrbLayout();

    /* companion tucked near the sleeper */
    var comp = itemById(save.equipped.companion);
    if (comp) {
      var ca = t * 0.6;
      drawCompanion(
        sc, comp.id,
        room.headX + Math.cos(ca) * 48 + 30,
        room.headY - 54 + Math.sin(ca * 1.2) * 12,
        0.7, t, comp.color
      );
    }

    drawMotes(t, theme.spark || COZY_MUSTARD, theme.accent2 || COZY_TEAL, 0.55);

    var order = [1, 0, 2, 3];
    for (var oi = 0; oi < order.length; oi++) {
      var idx = order[oi];
      var orb = L.orbs[idx];
      var w = WORLDS[idx];
      var hover = state.hoverOrb === idx;
      drawOrb(sc, orb.x + mousePar.x * 8, orb.y + mousePar.y * 5, orb.r, w, t, {
        hover: hover,
        selected: hover,
        alpha: 1
      });
      if (VW >= 820 && VH > 700) {
        drawPaperTag(sc, orb.x, orb.y + orb.r + 17, w.name.toUpperCase(), hover, hover ? 'CLICK TO DREAM' : '');
      }
    }

    /* foreground sparkle, kept sparse */
    sc.save();
    for (var s = 0; s < 7; s++) {
      var px = VW * (0.08 + s * 0.14) + Math.sin(t * 0.3 + s) * 18;
      var py = VH * (0.42 + (s % 3) * 0.12) + Math.cos(t * 0.4 + s * 2) * 12;
      sc.fillStyle = 'rgba(255,248,234,' + (0.12 + 0.15 * (0.5 + 0.5 * Math.sin(t + s))) + ')';
      drawStar(sc, px, py, 4, 2.2, 0.8, 0.3);
      sc.fill();
    }
    sc.restore();
  }

  /* ---------------------------------------------------------------- */
  /*  Gallery                                                          */
  /* ---------------------------------------------------------------- */
  function drawSelectScene(t) {
    var world = WORLDS[state.selected];
    var theme = THEMES[save.equipped.theme] || THEMES.aurora;
    drawCozySky(t * 0.85, save.equipped.theme, 0.1, { moonX: VW * 0.82, moonY: VH * 0.17, face: true });

    var L = selectOrbLayout();
    var ease = easeInOutCubic(state.selectEase);
    var menuL = menuOrbLayout();

    /* paper portal */
    var pr = L.R * 0.54;
    sc.save();
    sc.translate(L.cx, L.cy + Math.sin(t * 0.8) * 2);
    sc.fillStyle = 'rgba(47,41,56,.22)';
    sc.beginPath(); sc.arc(5, 7, pr, 0, TAU); sc.fill();
    sc.fillStyle = COZY_CREAM;
    sc.strokeStyle = COZY_INK;
    sc.lineWidth = 3.4;
    sc.beginPath(); sc.arc(0, 0, pr, 0, TAU); sc.fill(); sc.stroke();
    sc.strokeStyle = rgba(world.orb.mid, 0.9);
    sc.lineWidth = 7;
    sc.beginPath(); sc.arc(0, 0, pr * 0.84, -0.3, Math.PI * 1.5); sc.stroke();
    sc.strokeStyle = 'rgba(47,41,56,.3)';
    sc.lineWidth = 1.4;
    sc.setLineDash([4, 6]);
    sc.beginPath(); sc.arc(0, 0, pr * 0.72, 0, TAU); sc.stroke();
    sc.setLineDash([]);
    drawWorldGlyph(sc, world.id, 0, 0, pr * 0.47, COZY_INK, 0.78);
    /* small sleeping cat on the disc, just because */
    drawBedroomCat(sc, pr * 0.42, pr * 0.66, clampi(pr * 0.006, 0.2, 0.38), t);
    sc.restore();

    /* orbit ring and tick marks */
    sc.save();
    sc.translate(L.cx, L.cy);
    sc.rotate(t * 0.035);
    sc.strokeStyle = 'rgba(255,248,234,.22)';
    sc.lineWidth = 1.4;
    sc.setLineDash([2, 9]);
    sc.beginPath(); sc.arc(0, 0, L.R * 1.16, 0, TAU); sc.stroke();
    sc.setLineDash([]);
    for (var ti = 0; ti < 24; ti++) {
      var ang = ti / 24 * TAU;
      var rr = L.R * 1.16;
      sc.strokeStyle = ti % 6 === 0 ? 'rgba(255,248,234,.55)' : 'rgba(255,248,234,.18)';
      sc.lineWidth = ti % 6 === 0 ? 2 : 1;
      sc.beginPath();
      sc.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      sc.lineTo(Math.cos(ang) * (rr + (ti % 6 === 0 ? 9 : 4)), Math.sin(ang) * (rr + (ti % 6 === 0 ? 9 : 4)));
      sc.stroke();
    }
    sc.restore();

    /* orbs fly in from their bedroom places */
    var drawOrder = [];
    for (var i = 0; i < 4; i++) {
      var from = menuL.orbs[i];
      var to = L.orbs[i];
      drawOrder.push({
        i: i,
        x: lerp(from.x, to.x, ease) + Math.sin(t * 0.6 + i * 1.6) * 3,
        y: lerp(from.y, to.y, ease) + Math.cos(t * 0.5 + i) * 3,
        r: lerp(from.r, to.r * (i === state.selected ? 1.1 : 0.86), ease)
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
        alpha: isSel ? 1 : 0.7
      });
      if (L.desktop) {
        drawPaperTag(sc, od.x, od.y + od.r + 16, w.name.toUpperCase(), isSel || isHover, '');
      }
    }

    /* companion circles the chosen orb */
    var comp = itemById(save.equipped.companion);
    if (comp) {
      var chosen = L.orbs[state.selected];
      var ca = t * 0.5;
      drawCompanion(sc, comp.id, chosen.x + Math.cos(ca) * (L.r * 1.8), chosen.y + Math.sin(ca) * (L.r * 1.25), 0.78, t, comp.color);
    }

    if (L.desktop) {
      setFont(sc, 8, 700, '"Trebuchet MS","Segoe UI",system-ui,sans-serif', '0.3em');
      sc.fillStyle = 'rgba(255,248,234,.5)';
      sc.textAlign = 'center';
      sc.textBaseline = 'middle';
      sc.fillText('DREAM ' + ('0' + (state.selected + 1)).slice(-2) + ' / 04', L.cx, L.cy + L.R + L.r + 58);
    }

    drawMotes(t * 0.8, world.orb.core, world.orb.glow, 0.35);
  }

  function clampi(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* ---------------------------------------------------------------- */
  /*  Map backdrop                                                     */
  /* ---------------------------------------------------------------- */
  function drawMapScene(t) {
    var wi = clamp((state.mapWorld == null ? state.selected : state.mapWorld) | 0, 0, WORLDS.length - 1);
    var world = WORLDS[wi];
    drawCozySky(t * 0.6, save.equipped.theme, 0.26, { moonX: VW * 0.88, moonY: VH * 0.11, face: false });

    sc.save();
    sc.globalAlpha = 0.075;
    drawWorldGlyph(sc, world.id, VW * 0.83, VH * 0.62, Math.min(VW, VH) * 0.24, COZY_CREAM, 0.9);
    sc.restore();

    drawFlatCloud(sc, VW * 0.12, VH * 0.86, 340, 52, '#f7d7c6', 0.1);
    drawFlatCloud(sc, VW * 0.72, VH * 0.8, 300, 46, '#d8c8e8', 0.09);

    var rng = mulberry32(3221 + wi * 17);
    sc.save();
    for (var i = 0; i < 24; i++) {
      var x = rng() * VW;
      var y = VH * (0.2 + rng() * 0.75);
      var a = 0.08 + 0.2 * (0.5 + 0.5 * Math.sin(t * 0.7 + i));
      sc.fillStyle = 'rgba(255,248,234,' + a + ')';
      drawStar(sc, x, y, 4, 1.6, 0.6, 0.4);
      sc.fill();
    }
    sc.restore();

    drawMotes(t * 0.6, world.orb.core, world.orb.glow, 0.25);
  }
