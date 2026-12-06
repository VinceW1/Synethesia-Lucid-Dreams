/* ══════════════════════════════════════════════════════════════════════════
   CALM RENDER — the visible half of the harvest ring.

   The language here is deliberately not the battle's. The ring is a clock,
   not a threat: four pale circles at the compass points, each filling from
   inside as its beat approaches, going gold for exactly the tender band.
   The beat is a leaf-shaped note that drifts in and stops on the ring; the
   pot in the middle glows while the band is open. Nothing shakes, nothing
   flashes red, and there is no enemy to telegraph.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var U = window.SYN.U;
  var Chart = window.SYN.Chart;
  var UI = window.SYN.UI;
  var Art = window.SYN.Art;
  var CalmArt = window.SYN.CalmArt;
  var SCENE = window.SYN.CalmDream;
  /* The renderer extends this prototype, so the scene file only has to load
     before this one; load order lives in index.html. */
  var TAU = U.TAU, PI = U.PI;

  var RING_COLOR = { U: '#f5d6a0', D: '#c9d9ac', L: '#f3b6a0', R: '#b9d7e6' };
  var NATIVE = {
    energyFill: ['transform', 'style'],
    defenseFill: ['transform', 'style'],
    manaFill: ['transform', 'style'],
    bossFill: ['transform', 'style'],
    energyValue: ['textContent'], energyState: ['textContent'],
    defenseValue: ['textContent'], manaValue: ['textContent'],
    manaState: ['textContent'],
    bossKicker: ['textContent'], bossName: ['textContent'], bossTitle: ['textContent'],
    bossHp: ['textContent'], bossSplits: ['textContent'], bossSplitsLabel: ['textContent'],
    phaseName: ['textContent'], phaseBeat: ['textContent'],
    comboValue: ['textContent'], comboMult: ['textContent'], lockName: ['textContent']
  };

  /* The battle HUD is shared, so the labels this scene rewrites have to be put
     back exactly as they were when the next dream opens it. */
  function restoreHud() {
    var saved = window.SYN.__battleHudCopy;
    if (saved) {
      for (var id in saved) {
        var el = U.$id(id);
        if (el) el.innerHTML = saved[id];
      }
    }
    /* Class names for the chrome wrappers, and the exact text of the few
       labels that are rewritten in place rather than rebuilt. */
    var classes = window.SYN.__battleHudClasses;
    if (classes) {
      for (var q in classes) {
        var node = document.querySelector(q);
        if (node) node.className = classes[q];
      }
    }
    var words = window.SYN.__battleHudText;
    if (words) {
      for (var w in words) {
        var target = document.querySelector(w);
        if (target) target.textContent = words[w];
      }
    }
    /* Ward and Mana are rebuilt with different labels by the calm dream, so
       restore their original markup and title, not just the values. */
    var chrome = window.SYN.__battleHudChrome;
    if (chrome) {
      for (var cq in chrome) {
        var chromeNode = document.querySelector(cq);
        if (chromeNode) {
          chromeNode.innerHTML = chrome[cq].html;
          if (chrome[cq].title) chromeNode.setAttribute('title', chrome[cq].title);
          else chromeNode.removeAttribute('title');
        }
      }
    }
    var spoon = document.querySelector('.key-cluster.compact .key-single');
    if (spoon) spoon.removeAttribute('title');
    var screen = U.$id('screen-battle');
    if (screen) {
      screen.classList.remove('is-calm', 'is-kitchen');
      Array.prototype.forEach.call(screen.querySelectorAll('.is-calm-touched'), function (n) {
        n.classList.remove('is-calm-touched');
      });
    }
    document.body.classList.remove('is-hearth');
  }
  if (window.SYN.UI) window.SYN.UI.restoreBattleHud = restoreHud;

  /* ── HUD ───────────────────────────────────────────────────────────────
     Two jobs: write only what changed, and write through the battle's own
     cache functions when they exist so the two HUDs never disagree about a
     fill. The first call after enter() marks every field dirty. */
  SCENE.prototype.syncHUD = function (force) {
    var h = this.hud;
    if (!h) return;
    var last = this._hudLast;
    if (force || !last) {
      this._hudLast = this.readHud();
      this.writeHud(this._hudLast, true);
      this.syncPromptOnly();
      return;
    }
    var now = this.now();
    var beat = this.timeline ? (now - this.startAt) / this.spb : 0;

    var next = this.readHud();
    if (this.writeHud(next, false)) this._hudLast = next;
    this.syncPromptOnly();
  };

  SCENE.prototype.readHud = function () {
    var now = this.now();
    var row = Math.max(0, this.rowIndex);
    var left = Math.max(0, this.rows - Math.max(0, this.rowIndex));
    /* Harmony: the long, slow feeling of the evening. It dips a little on a
       nudge and comes back as rows ripen. It is a mood, not a meter to fail. */
    var harmony = U.clamp(.62 + (this.rows - left) * .06 + (this.temper || 0) * .18, 0, 1);
    /* how long until the next answerable beat (the prompt) */
    var barText = this.won ? 'Home' : 'Rest';
    var n2 = null;
    for (var i = 0; i < this.active.length; i++) {
      var n = this.active[i];
      if (n.judged || n.kind === 'open' || n.kind === 'close') continue;
      if (n.time - now < -this.windows.good / 1000 - .1) continue;
      n2 = n;
      var d = n.time - now;
      barText = d > .15 ? 'In ' + d.toFixed(1) + 's' : 'Now';
      break;
    }
    var prompt = this.won ? 'the evening is kept' : !n2 ? 'listen for the band' :
      n2.kind === 'spoon' ? 'the spoon-beat — press ' + (this.bindings ? this.bindings.tenderLabel : 'F') : 'press ' + labelFor(n2.lane);
    return {
      harmony: harmony,
      left: String(left),
      state: this.won ? 'Home' : this.rowIndex < 0 ? 'Dusk' : left <= 1 ? 'Nearly home' : 'Settling',
      temper: U.clamp(this.temper || 0, 0, 1),
      temperText: String(Math.round((this.temper || 0) * 100)),
      dish: U.clamp(this.dish / 100, 0, 1),
      dishText: String(Math.round(this.dish)) + '%',
      kicker: this.kitchen ? 'The hearth' : 'The field',
      name: (this.stations[row] && this.stations[row].name) || (this.kitchen ? 'Hearth Stew' : 'The last row'),
      title: this.kitchen ? 'on the bench' : 'in the row',
      hp: Math.min(this.rowMade || 0, this.perRow) + ' / ' + this.perRow + ' tender',
      rowFill: U.clamp((this.rowMade || 0) / this.perRow, 0, 1),
      splits: 'Row ' + (row + 1) + ' / ' + this.rows,
      splitsLabel: (this.rowHot || 0) + ' of them tender' + (this.rowHot >= 2 ? ' · will bloom' : ''),
      phase: this.kitchen ? (this.spoonDone ? 'Simmer' : 'Prep') : (this.spoonDone ? 'Growing' : 'Sowing'),
      beat: barText,
      made: Math.min(this.rowMade || 0, this.perRow),
      combo: String(this.combo || 0),
      mult: this.kitchen ? 'stir' : 'grow',
      prompt: prompt,
      prompter: !!n2
    };
  };

  SCENE.prototype.writeHud = function (d, force) {
    var h = this.hud;
    var changed = force;
    var last = this._hudLast;
    function diff(key) {
      if (force || !last || last[key] !== d[key]) { changed = true; return true; }
      return false;
    }
    if (diff('harmony') && h.energyFill) {
      h.energyFill.style.transform = 'scaleX(' + d.harmony + ')';
      h.energyFill.classList.remove('is-warn', 'is-critical');
    }
    if (diff('left')) U.setText(h.energyValue, d.left);
    if (diff('state')) U.setText(h.energyState, d.state);
    if (diff('temper')) {
      if (h.defenseFill) h.defenseFill.style.transform = 'scaleX(' + d.temper + ')';
      U.setText(h.defenseValue, d.temperText);
    }
    if (diff('dish')) {
      if (h.manaFill) h.manaFill.style.transform = 'scaleX(' + d.dish + ')';
      U.setText(h.manaValue, d.dishText);
      if (h.manaState) U.setText(h.manaState, this.dish >= 100 ? 'ready' : this.dish > 0 ? 'warm' : 'cool');
      if (h.manaRow) h.manaRow.classList.toggle('is-full', this.dish >= 100);
    }
    if (diff('kicker')) U.setText(h.bossKicker, d.kicker);
    if (diff('name')) U.setText(h.bossName, d.name);
    if (diff('title')) U.setText(h.bossTitle, d.title);
    if (diff('hp')) U.setText(h.bossHp, d.hp);
    if (diff('rowFill') && h.bossFill) h.bossFill.style.transform = 'scaleX(' + d.rowFill + ')';
    if (force && h.bossFill) h.bossFill.classList.add('is-calm-fill');
    if (force && h.bossShield) h.bossShield.classList.add('hidden');
    if (diff('splits')) U.setText(h.bossSplits, d.splits);
    if (diff('splitsLabel')) U.setText(h.bossSplitsLabel, d.splitsLabel);
    if (diff('phase')) U.setText(h.phaseName, d.phase);
    if (diff('beat')) U.setText(h.phaseBeat, d.beat);
    if (diff('made') && h.phasePips) {
      var pips = h.phasePips;
      if (pips.children.length !== this.perRow) {
        for (var c = pips.children.length - 1; c >= 0; c--) pips.removeChild(pips.children[c]);
        for (var p = 0; p < this.perRow; p++) pips.appendChild(document.createElement('i'));
      }
      for (var q = 0; q < pips.children.length; q++) pips.children[q].classList.toggle('on', q < d.made);
    }
    if (diff('combo')) U.setText(h.comboValue, d.combo);
    if (diff('mult')) U.setText(h.comboMult, d.mult);
    if (force && h.comboWrap) h.comboWrap.classList.toggle('is-live', (this.combo || 0) > 0);
    if (diff('prompt')) U.setText(h.lockName, d.prompt);
    if (diff('prompter') && h.lockPanel) h.lockPanel.classList.toggle('is-target-minion', d.prompter);
    return changed;
  };

  /* Called every frame after the main sync: the countdown ticks at ~10 Hz so
     the DOM is not rewritten sixty times a second for a decimal. */
  SCENE.prototype.syncPromptOnly = function () {
    var h = this.hud;
    if (!h) return;
    var now = this.now();
    if (this._promptAt && now - this._promptAt < .1) return;
    this._promptAt = now;
    var d = this.readHud();
    var last = this._hudLast;
    if (last && last.beat !== d.beat) {
      U.setText(h.phaseBeat, d.beat);
      last.beat = d.beat;
    }
    if (last && last.prompt !== d.prompt) {
      U.setText(h.lockName, d.prompt);
      last.prompt = d.prompt;
      if (h.lockPanel) h.lockPanel.classList.toggle('is-target-minion', d.prompter);
    }
  };

  SCENE.prototype.syncMinions = function () {};
  SCENE.prototype.syncLock = function () {};

  function labelFor(lane) {
    var k = (window.SYN.BATTLE_KEYS && window.SYN.BATTLE_KEYS.lanes && window.SYN.BATTLE_KEYS.lanes[lane]) || '';
    if (k === 'arrowup') return '↑';
    if (k === 'arrowdown') return '↓';
    if (k === 'arrowleft') return '←';
    if (k === 'arrowright') return '→';
    return (k || lane).toUpperCase();
  }

  /* ── the arena ───────────────────────────────────────────────────────── */
  SCENE.prototype.drawArena = function (g, view, now) {
    CalmArt.backdrop(g, view.w, view.h, view.dpr || 1, this.kitchen ? 'kitchen' : 'field');
    /* a slow drift of pollen / steam motes, warm and sparse */
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (var i = 0; i < this.motes.length; i++) {
      var m = this.motes[i];
      var tw = .45 + .55 * (Math.sin(this.t * 1.2 + m.phase) * .5 + .5);
      g.fillStyle = this.kitchen ? 'rgba(255,214,160,' + (m.alpha * tw * .7) + ')' : 'rgba(255,240,208,' + (m.alpha * tw * .8) + ')';
      g.beginPath();
      g.arc(m.x, m.y, m.r, 0, TAU);
      g.fill();
    }
    g.restore();
  };

  /* The ring itself. One function of the clock, so the visuals cannot drift
     from judgment: the gold band appears exactly when a note is answerable. */
  SCENE.prototype.drawAnchors = function (g, now) {
    var gx = this.geom.cx, gy = this.geom.cy, ar = this.geom.ar;
    var wonFade = this.won ? U.clamp01(1 - (now - this.victoryAt) / .9) : 1;
    var nearest = null, nearestD = Infinity;
    for (var i = 0; i < this.active.length; i++) {
      var n = this.active[i];
      if (n.judged || n.kind === 'open' || n.kind === 'close') continue;
      var d = n.time - now;
      if (d > this.windows.band + this.windows.good / 1000) continue;
      if (Math.abs(d) < Math.abs(nearestD)) { nearest = n; nearestD = d; }
    }
    var band = this.windows.band;
    for (var li = 0; li < Chart.LANE_ORDER.length; li++) {
      var lane = Chart.LANE_ORDER[li];
      var a = this.geom.anchors[lane];
      var col = RING_COLOR[lane] || '#f5d6a0';
      var flash = this.laneFlash[lane];
      var active = nearest && nearest.lane === lane;
      var near = active ? U.clamp01(1 - Math.max(0, nearestD) / (band + .3)) : 0;
      var inBand = active && Math.abs(nearestD) <= this.windows.good / 1000;

      g.save();
      g.globalAlpha = wonFade;

      /* spoke, pale and short */
      g.strokeStyle = U.rgba(col, .07 + near * .08);
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(gx + (a.x - gx) * .22, gy + (a.y - gy) * .22);
      g.stroke();

      /* the golden tender band: a filled annulus that grows with the beat */
      if (active) {
        var bandAlpha = inBand ? .22 : near * .10;
        g.fillStyle = inBand ? 'rgba(255,220,150,' + bandAlpha + ')' : U.rgba(col, bandAlpha);
        g.beginPath();
        g.arc(a.x, a.y, ar * (inBand ? 1.42 : 1.22), 0, TAU);
        g.fill();
      }

      /* the pulse of the bar, gentle */
      var beatNow = (now - this.startAt) / this.spb;
      if (beatNow >= 0) {
        var bf = beatNow - Math.floor(beatNow);
        g.strokeStyle = U.rgba(col, (1 - bf) * (1 - bf) * .1);
        g.lineWidth = 1;
        g.beginPath();
        g.arc(a.x, a.y, ar * (1.1 + bf * .4), 0, TAU);
        g.stroke();
      }

      /* the target circle */
      g.strokeStyle = U.rgba(inBand ? '#ffe4ae' : col, .3 + near * .3 + flash * .4);
      g.lineWidth = inBand ? 2.6 : 1.4 + near * 1.2 + flash * 1.6;
      g.beginPath();
      g.arc(a.x, a.y, ar, 0, TAU);
      g.stroke();

      /* a filled inner disc while the band is open */
      if (inBand) {
        g.fillStyle = 'rgba(255,228,174,.16)';
        g.beginPath();
        g.arc(a.x, a.y, ar * .98, 0, TAU);
        g.fill();
      }

      /* the little four-point leaf */
      g.strokeStyle = U.rgba(col, .3 + near * .3);
      g.lineWidth = 1;
      U.drawStar(g, a.x, a.y, 4, ar * .2, ar * .06, now * .12 + li);
      g.stroke();

      if (!U.isTouch) {
        g.font = '9px "SFMono-Regular", "Cascadia Mono", monospace';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = U.rgba(col, .3 + near * .3);
        g.fillText(this.laneLabels && this.laneLabels[lane] ? this.laneLabels[lane] : lane, a.x, a.y + ar * .56);
      }

      /* a hit leaves a warm halo */
      if (flash > .01) {
        g.strokeStyle = U.rgba('#fff0c8', flash * .6);
        g.lineWidth = 1.6;
        g.beginPath();
        g.arc(a.x, a.y, ar * (1.16 + (1 - flash) * .4), 0, TAU);
        g.stroke();
      }
      g.restore();
    }
  };

  SCENE.prototype.drawNotes = function (g, now) {
    var ar = this.geom.ar;
    var band = this.windows.band;
    var good = this.windows.good / 1000;
    for (var i = 0; i < this.active.length; i++) {
      var n = this.active[i];
      if (n.judged) continue;
      if (n.kind === 'open' || n.kind === 'close') continue;
      var a = this.geom.anchors[n.lane];
      var left = n.time - now;
      var total = band + good;
      if (left > total + .25 || left < -good - .1) continue;
      var p = U.clamp01(1 - (left + good) / (total + good));
      var lane = Chart.LANES[n.lane];
      var outX = Math.cos(lane.angle), outY = Math.sin(lane.angle);
      var dist = ar * 2.4 * (1 - p);
      var sx = a.x + outX * dist;
      var sy = a.y + outY * dist;
      var answerable = Math.abs(left) <= good && left >= -good;
      var spoon = n.kind === 'spoon';
      var col = answerable ? '#ffe4ae' : spoon ? '#ffd8a0' : RING_COLOR[n.lane] || '#f5d6a0';
      var alpha = U.clamp01((1 - p) * 1.4);

      /* the approach band: a ring closing onto the target */
      g.save();
      g.globalAlpha = .3 + p * .55;
      g.strokeStyle = U.rgba(col, answerable ? .95 : .55);
      g.lineWidth = answerable ? 2.6 : 1.6;
      var ringR = ar * (1 + 1.15 * (1 - p));
      g.beginPath();
      g.arc(a.x, a.y, ringR, 0, TAU);
      g.stroke();
      g.restore();

      /* the note: a leaf, not a circle */
      g.save();
      g.globalAlpha = alpha;
      g.translate(sx, sy);
      g.rotate(Math.atan2(outY, outX) + (spoon ? 0 : PI / 4));
      var size = ar * .48 * (spoon ? .82 : 1);
      g.fillStyle = answerable ? 'rgba(255,246,222,.98)' : 'rgba(255,240,214,.86)';
      g.beginPath();
      g.ellipse(0, 0, size * 1.25, size, 0, 0, TAU);
      g.fill();
      g.strokeStyle = U.rgba(col, .9);
      g.lineWidth = 1.4;
      g.stroke();
      /* a vein down the leaf */
      g.strokeStyle = U.rgba(col, .45);
      g.lineWidth = .9;
      g.beginPath();
      g.moveTo(-size * .9, 0);
      g.lineTo(size * .9, 0);
      g.stroke();
      /* the spoon-beat: a small ladle handle over the leaf */
      if (spoon) {
        g.strokeStyle = 'rgba(255,214,150,.9)';
        g.lineWidth = 1.6;
        g.beginPath();
        g.arc(0, 0, size * .55, 0, TAU);
        g.stroke();
        g.beginPath();
        g.moveTo(0, size * .5);
        g.lineTo(0, size * 1.6);
        g.stroke();
      }
      g.restore();
    }
  };

  SCENE.prototype.drawPot = function (g, now) {
    if (!this.geom) return;
    var band = this.windows.band;
    var glow = 0;
    for (var i = 0; i < this.active.length; i++) {
      var n = this.active[i];
      if (n.judged) continue;
      var d = n.time - now;
      if (Math.abs(d) <= this.windows.good / 1000) glow = Math.max(glow, .9);
      else if (d > 0 && d < band) glow = Math.max(glow, .45 * (1 - d / band));
    }
    var fade = this.won ? U.clamp01(1 - (now - this.victoryAt) / 1.1) : 1;
    g.save();
    g.globalAlpha = fade;
    CalmArt.drawPot(g, this.geom.cx, this.geom.cy, this.geom.bossR, this.t, {
      kitchen: this.kitchen,
      glow: glow,
      warm: U.clamp01(this.dish / 100)
    });
    g.restore();
  };

  /* The six rows of the field, marked above the pot: a stem is drawn for
     each row that has been picked, a bloom for each good one. */
  SCENE.prototype.drawRows = function (g) {
    var gx = this.geom.cx, gy = this.geom.cy - this.geom.bossR * 2.1;
    var n = this.rows;
    var stepX = Math.min(30, this.geom.w / (n + 3));
    var x0 = gx - (n - 1) * stepX / 2;
    for (var i = 0; i < n; i++) {
      var x = x0 + i * stepX;
      var got = this.grown[i];
      var here = i === this.rowIndex && !got;
      g.save();
      g.globalAlpha = got ? .95 : here ? .7 : .28;
      if (got) {
        g.strokeStyle = U.rgba(got.hot >= 2 ? '#ffe2a0' : '#c8d8b0', .9);
        g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(x, gy + 8);
        g.quadraticCurveTo(x + 3, gy - 2, x, gy - 10);
        g.stroke();
        g.fillStyle = got.hot >= 2 ? '#ffe2a0' : '#c8d8b0';
        g.beginPath();
        g.ellipse(x + 4, gy - 10, 4.6, 3.2, -.5, 0, TAU);
        g.fill();
      } else {
        g.fillStyle = here ? 'rgba(255,238,200,.8)' : 'rgba(220,222,210,.4)';
        g.beginPath();
        g.arc(x, gy, here ? 2.6 : 1.8, 0, TAU);
        g.fill();
      }
      g.restore();
    }
  };

  SCENE.prototype.drawReveal = function (g) {
    /* A warm cream wash that dissolves in, so a calm dream never cuts. */
    var t = (this.now() - (this.enterAt || this.now()));
    if (t > 1.1) return;
    var a = U.clamp01(1 - t / 1.1) * .5;
    g.fillStyle = 'rgba(255,236,200,' + a + ')';
    g.fillRect(0, 0, this.geom.w, this.geom.h);
  };

  SCENE.prototype.drawEffects = function (g, now) {
    var i;
    for (i = 0; i < this.rings.length; i++) {
      var r = this.rings[i];
      var rt = 1 - r.life / r.max;
      g.strokeStyle = U.rgba(r.color, (1 - rt) * .7);
      g.lineWidth = r.width;
      g.beginPath();
      g.arc(r.x, r.y, U.lerp(r.r, r.to, U.easeOut(rt)), 0, TAU);
      g.stroke();
    }
    for (i = 0; i < this.swirls.length; i++) {
      var s = this.swirls[i];
      var st = 1 - s.life / s.max;
      var sa = (1 - st) * .8;
      var spread = 18 + st * 54;
      for (var p = 0; p < s.petals; p++) {
        var ang = s.seed + p / s.petals * TAU + st * 2.4;
        var d = spread * (.55 + (p % 3) * .22);
        g.fillStyle = U.rgba(s.color, sa * .85);
        g.beginPath();
        g.ellipse(s.x + Math.cos(ang) * d, s.y + Math.sin(ang) * d - st * 28, 2.4, 1.4, ang, 0, TAU);
        g.fill();
      }
    }
    for (i = 0; i < this.floaters.length; i++) {
      var f = this.floaters[i];
      var a = U.clamp01(f.life / (f.max || 1));
      g.save();
      g.globalAlpha = a;
      g.font = '500 ' + (f.size || 10) + 'px "Avenir Next","Segoe UI",sans-serif';
      g.textAlign = 'center';
      g.fillStyle = f.color;
      g.fillText(f.text, f.x, f.y);
      g.restore();
    }
  };

  SCENE.prototype.draw = function (g, view) {
    /* The first frame can arrive before enter() has measured anything (a
       fade, a throttled tab); geometry is cheap to build, so build it. */
    if (!this.view) this.view = view;
    if (!this.geom || Math.abs(this.geom.w - view.w) > .5 || Math.abs(this.geom.h - view.h) > .5) {
      this.view = view;
      this.computeGeometry();
    }
    var w = view.w, h = view.h, now = this.now();
    this.drawArena(g, view, now);
    this.drawPot(g, now);
    this.drawRows(g);
    if (!this.won) this.drawAnchors(g, now);
    if (!this.won) this.drawNotes(g, now);
    this.drawEffects(g, now);
    this.drawReveal(g);
    if (this.won) {
      var gl = U.clamp01((now - this.victoryAt) / 1.4);
      g.save();
      g.globalAlpha = .1 * (1 - gl * .3);
      var gr = g.createRadialGradient(this.geom.cx, this.geom.cy, 10, this.geom.cx, this.geom.cy, Math.min(w, h) * (.4 + gl * .5));
      gr.addColorStop(0, 'rgba(255,226,170,.9)');
      gr.addColorStop(1, 'rgba(255,226,170,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
      g.restore();
    }
    Art.drawVignette(g, w, h, .34);
  };
})();
