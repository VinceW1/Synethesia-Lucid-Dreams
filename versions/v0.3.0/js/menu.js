/* ══════════════════════════════════════════════════════════════════════════
   MENU — the sleep state. Grey light, a sleeper, and orbs that remember
   being other worlds.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var U = window.SYN.U;
  var Art = window.SYN.Art;
  var TAU = U.TAU;

  function MenuScene(app) {
    this.app = app;
    this.t = 0;
    this.orbs = [];
    this.hovered = null;
    this.layout = null;
    this.palKeys = ['carousel', 'umbral', 'darkknight', 'clockwork', 'harvest'];
    this.dreamIds = ['carousel', 'umbral', 'darkknight', 'clockwork', 'harvest'];
    this.layoutOrbs();
  }

  MenuScene.prototype.enter = function () {
    this.t = 0;
    this.hovered = null;
    this.layoutOrbs();
    if (this.app.canvas) this.app.canvas.style.cursor = 'default';
  };

  MenuScene.prototype.resize = function () {
    this.layoutOrbs();
  };

  MenuScene.prototype.layoutOrbs = function () {
    var v = this.app.view;
    if (!v || !v.w) return;
    var w = v.w, h = v.h;
    var L = Art.sleepLayout(w, h);
    this.layout = L;
    var old = {};
    for (var i = 0; i < this.orbs.length; i++) old[this.orbs[i].id] = { x: this.orbs[i].x, y: this.orbs[i].y };

    /* Five dreams on the shelf now (issue #6: the fantasy dream is one of
       several). The two that are playable float in front and larger. */
    var positions = [
      { fx: .55, fy: .155, r: 25 },
      { fx: .77, fy: .245, r: 19 },
      { fx: .36, fy: .27, r: 31 },
      { fx: .94, fy: .10, r: 17 },
      { fx: .66, fy: .33, r: 28 }
    ];
    var rng = U.mulberry32(4212);
    this.orbs = [];
    for (var d = 0; d < positions.length; d++) {
      var p = positions[d];
      var id = this.dreamIds[d];
      this.orbs.push({
        id: id,
        dreamId: id,
        pal: Art.PALETTES[this.palKeys[d]],
        x: L.bedX + L.bedW * (p.fx - .28),
        y: L.bedTop - h * p.fy * .58,
        baseX: L.bedX + L.bedW * (p.fx - .28),
        baseY: L.bedTop - h * p.fy * .58,
        r: p.r,
        phase: d * 1.7 + .4,
        drift: .55 + d * .16,
        alpha: .9,
        seed: d + 2,
        dream: true
      });
    }
    for (var k = 0; k < 7; k++) {
      var fx = .18 + rng() * .78;
      var fy = .16 + rng() * .57;
      var orbId = 'amb' + k;
      var px = w * fx;
      var py = h * fy;
      /* keep ambient orbs out of the brand and action panels on wide screens */
      if (w > 900 && fx < .36 && fy > .52) py = h * (.12 + rng() * .3);
      if (w > 900 && fx < .4 && fy < .2) px = w * (.4 + rng() * .55);
      this.orbs.push({
        id: orbId,
        dream: false,
        pal: Art.PALETTES[this.palKeys[k % 4]],
        x: px, baseX: px,
        y: py, baseY: py,
        r: 4 + rng() * 8,
        phase: rng() * TAU,
        drift: .4 + rng() * .8,
        alpha: .18 + rng() * .4,
        seed: 8 + k,
        dream: false
      });
    }
    /* if the layout is brand new, settle immediately; on resize, ease later */
    if (!this._laidOut) {
      this._laidOut = true;
    }
  };

  MenuScene.prototype.getTransitionOrbs = function () {
    var out = [];
    for (var i = 0; i < this.orbs.length; i++) {
      var o = this.orbs[i];
      if (!o.dream) continue;
      out.push({
        id: o.id,
        x: o.x,
        y: o.y,
        r: o.r,
        pal: o.pal,
        seed: o.seed,
        dreamId: o.dreamId
      });
    }
    return out;
  };

  MenuScene.prototype.update = function (dt) {
    this.t += dt;
    var w = this.app.view.w, h = this.app.view.h;
    if (!w) return;
    for (var i = 0; i < this.orbs.length; i++) {
      var o = this.orbs[i];
      var bob = Math.sin(this.t * .55 + o.phase) * (o.dream ? 7 : 4);
      var sway = Math.sin(this.t * .33 + o.phase * 1.7) * (o.dream ? 11 : 17);
      o.x = o.baseX + sway;
      o.y = o.baseY + bob - (this.t * (o.dream ? .65 : 1.3) % (h * .06));
      if (o.y < h * .06) o.y = o.baseY + h * .06;
      if (!o.dream) {
        o.alpha = .13 + (Math.sin(this.t * 1.6 + o.phase) * .5 + .5) * .24;
      }
    }
    if (this.hovered) {
      var hov = this.orbById(this.hovered);
      if (hov && hov.dream) {
        hov.alpha = .96;
        this.app.canvas.style.cursor = 'pointer';
      } else {
        this.hovered = null;
        this.app.canvas.style.cursor = 'default';
      }
    }
  };

  MenuScene.prototype.orbById = function (id) {
    for (var i = 0; i < this.orbs.length; i++) if (this.orbs[i].id === id) return this.orbs[i];
    return null;
  };

  MenuScene.prototype.pick = function (x, y) {
    var best = null, bestD = Infinity;
    for (var i = 0; i < this.orbs.length; i++) {
      var o = this.orbs[i];
      if (!o.dream) continue;
      var d = Math.hypot(x - o.x, y - o.y);
      if (d < o.r + 20 && d < bestD) { best = o; bestD = d; }
    }
    return best;
  };

  MenuScene.prototype.pointerMove = function (x, y) {
    var o = this.pick(x, y);
    this.hovered = o ? o.id : null;
    if (this.app.canvas) this.app.canvas.style.cursor = o ? 'pointer' : 'default';
  };

  MenuScene.prototype.pointerDown = function (x, y) {
    var o = this.pick(x, y);
    if (o) {
      this.app.beginFromMenu();
      return true;
    }
    return false;
  };

  MenuScene.prototype.draw = function (g, view) {
    var w = view.w, h = view.h, t = this.t;
    var L = Art.drawSleepScene(g, w, h, t, { alpha: 1 });
    this.layout = L;

    /* z z z */
    g.save();
    var hr = L.headR;
    g.font = 'italic 700 ' + Math.max(11, hr * .55) + 'px "Palatino Linotype", Georgia, serif';
    g.textAlign = 'center';
    g.fillStyle = 'rgba(232,226,210,.5)';
    for (var z = 0; z < 3; z++) {
      var za = (t * .18 + z * .33) % 1;
      g.globalAlpha = .45 * (1 - za);
      g.fillText('z', L.headX + hr * (1.5 + za * 1.4), L.headY - hr * (1.0 + za * 1.3));
    }
    g.restore();

    /* dream threads from the sleeper's temple to the four orbs */
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (var i = 0; i < this.orbs.length; i++) {
      var o = this.orbs[i];
      if (!o.dream) continue;
      var ox = o.x, oy = o.y;
      var hx = L.headX + L.headR * .8, hy = L.headY - L.headR * .5;
      var mx = (hx + ox) / 2 + Math.sin(t * .3 + o.phase) * 28;
      var my = (hy + oy) / 2 - 38;
      var grad = g.createLinearGradient(hx, hy, ox, oy);
      grad.addColorStop(0, 'rgba(214,224,255,.16)');
      grad.addColorStop(.55, 'rgba(214,224,255,.035)');
      grad.addColorStop(1, 'rgba(214,224,255,.10)');
      g.strokeStyle = grad;
      g.lineWidth = .8;
      g.beginPath();
      g.moveTo(hx, hy);
      g.quadraticCurveTo(mx, my, ox, oy);
      g.stroke();
      /* little motes along the thread */
      for (var m = 0; m < 2; m++) {
        var mt = (t * .12 + m * .5 + o.seed * .13) % 1;
        var it = 1 - mt;
        var x1 = (1 - it) * (1 - it) * hx + 2 * (1 - it) * it * mx + it * it * ox;
        var y1 = (1 - it) * (1 - it) * hy + 2 * (1 - it) * it * my + it * it * oy;
        g.fillStyle = 'rgba(255,240,210,' + (.35 * (1 - Math.abs(mt - .5) * 2)) + ')';
        g.beginPath(); g.arc(x1, y1, 1.1, 0, TAU); g.fill();
      }
    }
    g.restore();

    /* orbs, smallest first for depth */
    this.orbs.slice().sort(function (a, b) { return a.r - b.r; }).forEach(function (o) {
      var hover = this.hovered === o.id;
      var alpha = o.alpha == null ? 1 : o.alpha;
      Art.drawOrb(g, o.x, o.y, o.r * (hover ? 1.07 : 1), o.pal, t, {
        alpha: alpha,
        glow: o.dream ? (hover ? 1.5 : 1) : .5,
        rot: t * (o.dream ? .18 : .1) + o.phase,
        seed: o.seed,
        ring: o.dream
      });
      if (o.dream && hover) {
        g.save();
        g.strokeStyle = 'rgba(243,195,127,.32)';
        g.lineWidth = 1;
        g.beginPath();
        g.arc(o.x, o.y, o.r + 10 + Math.sin(t * 2) * 2, 0, TAU);
        g.stroke();
        g.font = '9px "Avenir Next", "Segoe UI", sans-serif';
        g.fillStyle = 'rgba(243,233,214,.62)';
        g.textAlign = 'center';
        g.letterSpacing = '2px';
        g.fillText('ENTER THE DREAM', o.x, o.y + o.r + 28);
        g.restore();
      }
    }, this);

    /* a faint wisp of grey light across the room */
    g.save();
    g.globalCompositeOperation = 'screen';
    U.softCircle(g, w * .55, h * .28, Math.min(w, h) * .42, '#8d97ad', .035);
    g.restore();
  };

  window.SYN.MenuScene = MenuScene;
})();
