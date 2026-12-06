/* ══════════════════════════════════════════════════════════════════════════
   BATTLE RENDER — the visible half of the rhythm engine.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var U = window.SYN.U;
  var Art = window.SYN.Art;
  var Chart = window.SYN.Chart;
  var UI = window.SYN.UI;
  var BattleScene = window.SYN.BattleScene;
  var TAU = U.TAU, PI = U.PI;

  /* ── HUD ─────────────────────────────────────────────────────────────── */
  BattleScene.prototype.syncHUD = function () {
    var h = this.hud;
    if (!h) return;
    var now = this.now();
    var beat = this.timeline ? (now - this.startAt) / this.spb : 0;
    var phase = this.section ? this.section.type : 'intro';
    var rel = this.section && this.section.start != null ? beat - this.section.start : 0;

    /* energy — one bar solo, one per hand in a split fight. The solo bar is
       hidden in co-op, so do not write to it every frame. */
    if (this.coop) {
      this.syncSideEnergy('p1');
      this.syncSideEnergy('p2');
    } else {
      var soloEnergy = this.energy;
      if (h.energyFill) {
        h.energyFill.style.transform = 'scaleX(' + U.clamp(soloEnergy / 100, 0, 1) + ')';
        h.energyFill.classList.toggle('is-warn', soloEnergy <= 66 && soloEnergy > 25);
        h.energyFill.classList.toggle('is-critical', soloEnergy <= 25);
      }
      U.setText(h.energyValue, String(Math.ceil(soloEnergy)));
      U.setText(h.energyState, soloEnergy <= 25 ? 'Critical' : soloEnergy <= 66 ? 'Flickering' : 'Steady');
    }
    U.setText(h.defenseValue, String(Math.round(this.defense)));
    if (h.defenseFill) h.defenseFill.style.transform = 'scaleX(' + U.clamp(this.defense / 100, 0, 1) + ')';


    /* mana */
    if (h.manaFill) h.manaFill.style.transform = 'scaleX(' + U.clamp(this.mana / 100, 0, 1) + ')';
    U.setText(h.manaValue, String(Math.round(this.mana)));
    if (h.manaRow) h.manaRow.classList.toggle('is-full', this.mana >= 100);

    /* phase */
    var pname = phase === 'attack' ? 'Attack' : phase === 'defense' ? 'Defense' : 'Overture';
    U.setText(h.phaseName, pname);
    if (h.phasePanel) h.phasePanel.classList.toggle('is-attack', phase === 'attack');
    var barText;
    if (phase === 'intro') barText = 'Read in';
    else if (phase === 'attack' || phase === 'defense') {
      barText = rel < 4 ? 'Read in' : 'Bar ' + (1 + Math.floor((rel - 4) / 4)) + ' / 3';
      if (rel < 0) barText = 'Read in';
    } else barText = '—';
    U.setText(h.phaseBeat, barText);
    var pips = h.phasePips;
    if (pips) {
      if (pips.children.length !== 8) {
        var html = '';
        for (var i = 0; i < 8; i++) html += '<i></i>';
        pips.innerHTML = html;
      }
      var len = this.section ? this.section.len : 4;
      var filled = U.clamp(Math.floor((rel / len) * 8), 0, 8);
      if (phase === 'intro') filled = 0;
      for (var p = 0; p < pips.children.length; p++) {
        pips.children[p].classList.toggle('on', p < filled);
      }
    }

    /* boss */
    var bossShield = this.aliveMinions().length > 0;
    U.setText(h.bossKicker, this.enc.kicker || 'Moonlit ruin');
    U.setText(h.bossName, this.boss.name);
    if (h.bossTitle) U.setText(h.bossTitle, this.boss.title || '');
    U.setText(h.bossHp, Math.ceil(this.boss.hp) + ' / ' + this.boss.maxHp);
    h.bossFill.style.transform = 'scaleX(' + U.clamp(this.boss.hp / this.boss.maxHp, 0, 1) + ')';
    h.bossFill.classList.toggle('is-shielded', bossShield);
    if (h.bossShield) {
      h.bossShield.classList.toggle('hidden', !bossShield);
      h.bossShield.textContent = this.enc.shieldLabel || ('Shielded · −' + (this.enc.shieldPct || 20) + '%');
    }
    if (h.bossSplits) {
      if (this.enc.lackeys && this.enc.lackeys.length) {
        var guards = this.aliveMinions().length;
        U.setText(h.bossSplits, guards
          ? (this.model === 'goblin' ? 'Pack ' + (guards + 1) : 'Guard ' + guards)
          : (this.model === 'goblin' ? 'Chief alone' : 'Alone'));
      } else if (this.enc.voiceLabel) {
        U.setText(h.bossSplits, this.enc.voiceLabel);
      } else {
        U.setText(h.bossSplits, this.splits === 0 ? 'Whole' : this.splits === 1 ? 'Split I' : 'Split II');
      }
    }
    if (h.bossSplitsLabel) {
      U.setText(h.bossSplitsLabel, bossShield
        ? (this.enc.shieldHint || 'Splinters hold the core')
        : (this.enc.splitHint || 'Splits at 50% & 25%'));
    }

    /* combo / loot */
    U.setText(h.comboValue, String(this.combo));
    U.setText(h.comboMult, '×' + this.mult.toFixed(2));
    if (h.comboWrap) h.comboWrap.classList.toggle('is-live', this.combo > 0 || this.mult > 1);

    this.syncMinions();
    this.syncLock();
  };

  /* One hand's bar in the shared HUD. A downed hand prints DOWN at zero and
     never borrows the other hand's colour or value. */
  BattleScene.prototype.syncSideEnergy = function (side) {
    var h = this.hud;
    if (!h) return;
    var tag = side === 'p1' ? 'P1' : 'P2';
    var fill = h['energyFill' + tag];
    var value = h['energyValue' + tag];
    var state = h['energyState' + tag];
    var row = h['coopEnergy' + tag];
    var energy = this.energyOf(side);
    var down = this.isDown(side);
    if (fill) {
      fill.style.transform = 'scaleX(' + U.clamp(energy / 100, 0, 1) + ')';
      fill.classList.toggle('is-warn', !down && energy <= 66 && energy > 25);
      fill.classList.toggle('is-critical', down || energy <= 25);
    }
    if (value) U.setText(value, down ? '0' : String(Math.ceil(energy)));
    if (state) U.setText(state, down ? 'Down' : energy <= 25 ? 'Critical' : energy <= 66 ? 'Flickering' : 'Steady');
    if (row) row.classList.toggle('is-down', down);
  };

  BattleScene.prototype.syncMinions = function () {
    var h = this.hud;
    if (!h || !h.minionRail) return;
    var noRail = this.model === 'bone';
    if (h.minionRail.hidden !== noRail) {
      h.minionRail.hidden = noRail;
      if (noRail) h.minionRail.setAttribute('aria-hidden', 'true');
      else h.minionRail.removeAttribute('aria-hidden');
    }
    h.minionRail.setAttribute('aria-label', this.enc.railLabel || (this.model === 'goblin' ? 'The goblin pack' : 'Enemy guards'));
    var alive = this.aliveMinions();
    /* The set of living chips changes only on spawn/split/death; those paths
       mark the rail dirty instead of rebuilding an id signature every frame. */
    if (this._minionRailDirty) {
      this._minionRailDirty = false;
      h.minionRail.innerHTML = '';
      this.minionFills = {};
      for (var i = 0; i < alive.length; i++) {
        var m = alive[i];
        var chip = document.createElement('button');
        chip.className = 'minion-chip' + (this.model === 'goblin' ? ' is-goblin' : ' is-brood');
        chip.setAttribute('data-target', m.id);
        chip.setAttribute('aria-label', 'Lock onto ' + (m.label || m.name));
        var dot = document.createElement('span');
        dot.className = 'mc-dot';
        var name = document.createElement('span');
        name.className = 'mc-name';
        name.textContent = m.label || (this.enc.minionWord || 'Gloopling');
        var bar = document.createElement('span');
        bar.className = 'mc-bar';
        var fill = document.createElement('i');
        bar.appendChild(fill);
        chip.appendChild(dot);
        chip.appendChild(name);
        chip.appendChild(bar);
        h.minionRail.appendChild(chip);
        this.minionFills[m.id] = fill;
      }
    }
    for (var j = 0; j < alive.length; j++) {
      var mm = alive[j];
      var f = this.minionFills[mm.id];
      if (f) f.style.transform = 'scaleX(' + U.clamp(mm.hp / mm.maxHp, 0, 1) + ')';
    }
    var shield = alive.length > 0;
    if (h.bossShield) h.bossShield.classList.toggle('hidden', !shield);
    if (h.bossFill) h.bossFill.classList.toggle('is-shielded', shield);
  };

  BattleScene.prototype.syncLock = function () {
    var h = this.hud;
    if (!h) return;
    if (this.targetId !== 'boss') {
      var alive = this.aliveMinions();
      var still = alive.some(function (m) { return m.id === this.targetId; }, this);
      if (!still) this.targetId = alive.length ? alive[0].id : 'boss';
    }
    var t = this.getTarget();
    var name = t.id === 'boss' ? t.name : (t.label || (this.enc.minionWord || 'Gloopling'));
    U.setText(h.lockName, name);
    if (h.minionRail) {
      /* No per-frame selector walk: the rail only has a handful of live
         children, and we already own them. */
      for (var c = 0; c < h.minionRail.children.length; c++) {
        var chip = h.minionRail.children[c];
        chip.classList.toggle('is-target', chip.getAttribute('data-target') === this.targetId);
      }
    }
    if (h.lockPanel) h.lockPanel.classList.toggle('is-target-minion', this.targetId !== 'boss');
  };

  /* A hand's name and live streak, above its own ring. The shared HUD shows
     the hotter streak; this is how each player knows which one is theirs. */
  BattleScene.prototype.drawCoopHead = function (g, side) {
    if (!this.coop) return;
    var geom = this.geomFor(side);
    var left = side === 'p1';
    var down = this.isDown(side);
    var col = down ? '#ff8d9c' : left ? '#f5d6a0' : '#b9d7e6';
    /* On a short landscape phone the top HUD reaches down; keep the name
       plate under it rather than behind the energy panel. */
    var y = Math.max(96, geom.cy - geom.R - geom.bossR - 24);
    var combo = down ? 0 : (this.comboBySide[side] || 0);
    var label = (left ? 'LEFT HAND · P1' : 'RIGHT HAND · P2') + (down ? ' · DOWN' : '');
    var comboText = '×' + combo;
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    /* A small dark plate keeps both names legible over the moon and the fog,
       not only over a dark half. */
    g.font = '9px "SFMono-Regular", "Cascadia Mono", monospace';
    var lw = g.measureText(label).width;
    g.font = '600 12px "Palatino Linotype", Georgia, serif';
    var cw = combo > 0 ? g.measureText(comboText).width : 0;
    var boxW = Math.max(lw, cw) + 20;
    var boxH = combo > 0 ? 34 : 18;
    g.fillStyle = 'rgba(6,9,16,.5)';
    U.roundRect(g, geom.cx - boxW / 2, y - 10, boxW, boxH, 4);
    g.fill();
    g.shadowColor = 'rgba(0,0,0,.7)';
    g.shadowBlur = 4;
    g.font = '9px "SFMono-Regular", "Cascadia Mono", monospace';
    g.fillStyle = U.rgba(col, .88);
    g.fillText(label, geom.cx, y);
    if (combo > 0) {
      g.font = '600 12px "Palatino Linotype", Georgia, serif';
      g.fillStyle = U.rgba(col, .98);
      g.fillText(comboText, geom.cx, y + 17);
    }
    g.restore();
  };

  /* The fallen half: the shared core is still visible, but the ring and its
     stream are gone under a dark scrim, so nobody mistakes a downed hand for
     a hand that is merely quiet. */
  BattleScene.prototype.drawDownHalf = function (g, side) {
    var geom = this.geomFor(side);
    var x0 = side === 'p1' ? 0 : geom.w / 2;
    var label = side === 'p1' ? 'LEFT HAND DOWN' : 'RIGHT HAND DOWN';
    var other = side === 'p1' ? 'RIGHT' : 'LEFT';
    g.save();
    g.fillStyle = 'rgba(3,5,10,.54)';
    g.fillRect(x0, 0, geom.w / 2, geom.h);
    g.strokeStyle = 'rgba(255,107,133,.34)';
    g.lineWidth = 1.5;
    g.setLineDash([3, 8]);
    g.beginPath();
    g.arc(geom.cx, geom.cy, geom.R, 0, TAU);
    g.stroke();
    g.setLineDash([]);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '600 15px "Palatino Linotype", Georgia, serif';
    g.fillStyle = '#ff8d9c';
    g.fillText(label, geom.cx, geom.cy - 10);
    g.font = '8.5px "SFMono-Regular", "Cascadia Mono", monospace';
    g.fillStyle = 'rgba(255,214,220,.62)';
    g.fillText(other + ' HAND STILL FIGHTING', geom.cx, geom.cy + 12);
    g.restore();
  };

  /* ── effects ─────────────────────────────────────────────────────────── */
  BattleScene.prototype.updateEffects = function (dt) {
    var i;
    for (i = this.particles.length - 1; i >= 0; i--) {
      var p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.grav || 0) * dt;
      p.vx *= Math.pow(.55, dt);
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (i = this.floaters.length - 1; i >= 0; i--) {
      var f = this.floaters[i];
      f.life -= dt;
      f.y += (f.vy || -26) * dt;
      if (f.life <= 0) this.floaters.splice(i, 1);
    }
    for (i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].life -= dt;
      if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
    }
    for (i = this.whips.length - 1; i >= 0; i--) {
      this.whips[i].life -= dt;
      if (this.whips[i].life <= 0) this.whips.splice(i, 1);
    }
    for (i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].life -= dt;
      if (this.rings[i].life <= 0) this.rings.splice(i, 1);
    }
  };

  /* ── main draw ───────────────────────────────────────────────────────── */
  BattleScene.prototype.draw = function (g, view) {
    this.view = view;
    if (!this.geom || Math.abs(this.geom.w - view.w) > .5 || Math.abs(this.geom.h - view.h) > .5) {
      this.computeGeometry();
    }
    var w = view.w, h = view.h, now = this.now();

    if (this.failing) {
      this.drawFailure(g, view, now);
      return;
    }

    /* Build the screen-space glow gradients before the shake transform, so a
       shaken frame cannot bake its offset into a cached gradient. */
    this.ensureGlowCaches(g);
    var shake = (this.shake > 0 && !UI.gentle()) ? this.shake : 0;
    g.save();
    if (shake) g.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake * .7);

    if (this.coop) {
      /* Split screen: one shared arena backdrop, then a complete ring, boss
         and beat stream per hand, clipped to its own half by geometry rather
         than by a canvas clip (the two rings never overlap). Effects are
         absolute already, so they are painted once after both halves. */
      this.drawArenaBackdrop(g, view, now);
      for (var ci = 0; ci < 2; ci++) {
        var side = ci ? 'p2' : 'p1';
        this._side = side;
        this.geom = this.geomFor(side);
        var down = this.isDown(side);
        this.drawArenaRitual(g, now);
        if (!down) this.drawTelegraphs(g, now);
        this.drawBosses(g, now);
        if (down) {
          /* The fallen half keeps the shared core in view under a dark scrim;
             its ring, stream and lock are gone, not merely quiet. */
          this.drawDownHalf(g, side);
        } else {
          if (!this.won) this.drawAnchors(g, now);
          if (!this.won && !this.finished) this.drawNotes(g, now);
          if (!this.won) this.drawLock(g, now);
        }
        this.drawCoopHead(g, side, now);
      }
      this._side = null;
      this.geom = this.geomFor('p1');
      this.drawEffects(g, now);
    } else {
      this.drawArena(g, view, now);
      this.drawTelegraphs(g, now);
      this.drawBosses(g, now);
      if (!this.won) this.drawAnchors(g, now);
      if (!this.won && !this.finished) this.drawNotes(g, now);
      this.drawEffects(g, now);
      if (!this.won) this.drawLock(g, now);
    }
    g.restore();

    /* screen darkening for the intro, and the fragility flicker */
    var introFade = 0;
    if (this.timeline) {
      var tb = (now - this.startAt) / this.spb;
      introFade = U.clamp01(1 - tb / 2.2) * .3;
    }
    if (introFade > .001) {
      g.fillStyle = 'rgba(3,5,10,' + introFade + ')';
      g.fillRect(0, 0, w, h);
    }
    if (this.flickerUntil && now < this.flickerUntil && !UI.gentle()) {
      var fa = .05 + Math.abs(Math.sin(now * 36)) * .16;
      g.fillStyle = 'rgba(2,3,7,' + fa + ')';
      g.fillRect(0, 0, w, h);
    }
    if (this.won) {
      var gl = U.clamp01((now - this.victoryAt) / 1.2);
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = .14 * (1 - gl * .4);
      var glowSize = Math.min(w, h) * (.6 + gl);
      g.drawImage(this._victoryGlow, w / 2 - glowSize / 2, h * .48 - glowSize / 2, glowSize, glowSize);
      g.restore();
    }
    Art.drawVignette(g, w, h, .48);
  };

  BattleScene.prototype.drawArena = function (g, view, now) {
    this.drawArenaBackdrop(g, view, now);
    this.drawArenaRitual(g, now);
  };

  /* The room itself: one backdrop for the whole screen, even in split
     screen. Embers and fog belong to the place, not to a hand. */
  BattleScene.prototype.drawArenaBackdrop = function (g, view, now) {
    var w = view.w, h = view.h;
    var goblin = this.model === 'goblin';
    var bone = this.model === 'bone';
    var slime = this.model === 'slime';
    var foe = !goblin && !bone && !slime;
    Art.drawArena(g, w, h, this.t, {
      scale: view.dpr,
      fogColor: bone ? '#5d6885' : goblin ? '#786b72' : foe ? (this.enc.fogColor || '#5d6b84') : '#65749b'
    });
    if (goblin) Art.drawGoblinCamp(g, w, h, this.t);
    else if (bone) Art.drawBoneNave(g, w, h, this.t);
    else if (foe) Art.drawFoeBiome(g, w, h, this.t, this.enc.arena || 'web');
    this.drawEmbers(g, view, .55);
    Art.drawFog(g, w, h, this.t * .7 + 4, bone ? '#4a5470' : goblin ? '#6a5b60' : '#495b7e', .8);
  };

  /* The ritual beneath one fighter. In co-op this is called once per hand
     with `this.geom` swapped to that hand's ring. */
  BattleScene.prototype.drawArenaRitual = function (g, now) {
    var goblin = this.model === 'goblin';
    var bone = this.model === 'bone';
    var slime = this.model === 'slime';
    var foe = !goblin && !bone && !slime;
    var style = foe && Art.FOE_STYLES ? Art.FOE_STYLES[this.model] : null;
    var gx = this.geom.cx, gy = this.geom.cy;
    var runeCol = bone
      ? (this.phase === 'attack' ? '#b9d4ff' : '#8ea7d8')
      : goblin
        ? (this.phase === 'attack' ? '#ffb36c' : '#d6a45c')
        : foe && style
          ? (this.phase === 'attack' ? style.accent : style.glow)
          : (this.phase === 'attack' ? '#f3b36c' : '#b493ff');
    Art.drawRuneRing(g, gx, gy, this.geom.bossR * 2.45, this.t, runeCol, bone ? .16 : goblin ? .11 : foe ? .13 : .14);
    /* The halo is anchored to the arena, so build it once per model/phase
       and reuse it; a gradient per frame is exactly what the perf rule bans. */
    var haloKey = this.haloKey(this.coop ? this._side : null);
    if (!this._arenaHalo || !this._arenaHalo[haloKey]) this.ensureGlowCaches(g);
    g.fillStyle = this._arenaHalo[haloKey];
    g.beginPath(); g.arc(gx, gy, this.geom.bossR * 3.4, 0, TAU); g.fill();

    /* A metronome you can see: one ring per beat, born at the ritual circle. */
    if (this.timeline) {
      var beatNow = (now - this.startAt) / this.spb;
      if (beatNow >= 0) {
        var bf = beatNow - Math.floor(beatNow);
        g.save();
        g.globalCompositeOperation = 'lighter';
        g.strokeStyle = U.rgba(runeCol, (1 - bf) * (1 - bf) * .14);
        g.lineWidth = 1 + (1 - bf) * 1.6;
        g.beginPath();
        g.arc(gx, gy, this.geom.bossR * (2.35 + bf * .38), 0, TAU);
        g.stroke();
        g.restore();
      }
    }
  };

  /* One halo per (model, phase, hand): the gradient is anchored to a ring
     centre, so a split screen cannot share one. */
  BattleScene.prototype.haloKey = function (side) {
    var goblin = this.model === 'goblin';
    var bone = this.model === 'bone';
    var slime = this.model === 'slime';
    var foe = !goblin && !bone && !slime;
    return (bone ? 'b' : goblin ? 'g' : foe ? 'f' + this.model : 's') +
      (this.phase === 'attack' ? 'a' : 'd') + '|' + (side || 'solo');
  };

  BattleScene.prototype.drawEmbers = function (g, view, alphaScale) {
    var lv = U.QUALITY_LEVELS[U.quality] || U.QUALITY_LEVELS.high;
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (var i = 0; i < this.embers.length; i++) {
      var e = this.embers[i];
      var tw = .4 + .6 * (Math.sin(this.t * 1.8 + e.phase) * .5 + .5);
      g.fillStyle = 'rgba(255,211,150,' + (e.alpha * tw * (alphaScale == null ? 1 : alphaScale)) + ')';
      g.beginPath(); g.arc(e.x, e.y, e.r, 0, TAU); g.fill();
      if (lv.glowEvery && i % lv.glowEvery === 0) {
        g.save();
        g.globalAlpha = e.alpha * .12;
        g.drawImage(this._emberGlow, e.x - e.r * 6, e.y - e.r * 6, e.r * 12, e.r * 12);
        g.restore();
      }
    }
    g.restore();
  };

  /* Particle count follows quality so a weak GPU loses sparkle, not timing. */
  BattleScene.prototype.fxCount = function (n) {
    var lv = U.QUALITY_LEVELS[U.quality] || U.QUALITY_LEVELS.high;
    return Math.max(1, Math.round(n * lv.fx));
  };

  BattleScene.prototype.drawTelegraphs = function (g, now) {
    if (this.phase !== 'defense' || this.failing) return;
    var ownSide = this.coop ? this._side : null;
    for (var i = 0; i < this.active.length; i++) {
      var n = this.active[i];
      if (n.judged || n.kind !== 'defense') continue;
      if (this.coop && n.side !== ownSide) continue;
      var p = (now - (n.time - n.approach)) / n.approach;
      if (p < .28 || p > 1.05) continue;
      var a = this.geom.anchors[n.lane];
      var origin = this.telegraphOrigin(n, now);
      /* Underling throws are cold blue and dashed; the chief's are the lane
         colour and solid. The player can see whose hand is moving. */
      var under = this.isUnderlingNote(n);
      var laneCol = under ? '#9fe8ff' : n.ambush ? '#ff8a6a' : Chart.LANES[n.lane].color;
      var alpha = U.clamp((p - .28) / .72, 0, 1) * (under ? .17 : n.ambush ? .21 : .12);
      var midX = (origin.x + a.x) / 2 + (Math.random() - .5) * 2;
      var midY = (origin.y + a.y) / 2 + Math.sin(this.t * 3 + i) * 14;
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.strokeStyle = U.rgba(laneCol, alpha);
      g.lineWidth = this.geom.bossR * .28 * p * (n.ambush ? 1.3 : 1);
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(origin.x + (a.x - origin.x) * .12, origin.y + (a.y - origin.y) * .12);
      g.quadraticCurveTo(midX, midY, a.x + (origin.x - a.x) * .18, a.y + (origin.y - a.y) * .18);
      g.stroke();
      g.strokeStyle = U.rgba(laneCol, alpha * .9);
      g.lineWidth = under ? 1.1 : n.ambush ? 1.5 : 1;
      if (under) g.setLineDash([3, 5]);
      g.beginPath();
      g.moveTo(origin.x, origin.y);
      g.quadraticCurveTo(midX, midY, a.x, a.y);
      g.stroke();
      if (under) g.setLineDash([]);
      if (n.ambush) {
        /* Two chevrons pile toward the lane: the second beat of the pair is
           coming, and the ring will not slow down to hide it. */
        var dx = a.x - origin.x, dy = a.y - origin.y;
        var len = Math.max(1, Math.hypot(dx, dy));
        var ux = dx / len, uy = dy / len;
        g.strokeStyle = U.rgba('#ff9f7f', alpha * 1.4);
        g.lineWidth = 1.4;
        for (var c = 0; c < 2; c++) {
          var at = .62 + c * .12;
          var cx = origin.x + dx * at;
          var cy = origin.y + dy * at;
          g.beginPath();
          g.moveTo(cx - ux * 5 + uy * 6, cy - uy * 5 - ux * 6);
          g.lineTo(cx + ux * 5, cy + uy * 5);
          g.lineTo(cx - ux * 5 - uy * 6, cy - uy * 5 + ux * 6);
          g.stroke();
        }
      }
      g.restore();
    }
  };

  /* Where a strike physically begins. The boss throws from its core; a pack
     goblin from its pose; a Gloop splinter from its own small body. */
  BattleScene.prototype.telegraphOrigin = function (note, now) {
    if (!this._telOrigin) this._telOrigin = { x: 0, y: 0 };
    var actor = this.actorForNote(note);
    var geom = this.geomFor(note.side);
    if (!actor || actor.id === 'boss') {
      this._telOrigin.x = geom.cx;
      this._telOrigin.y = geom.cy;
      return this._telOrigin;
    }
    if (this.model === 'goblin') {
      var pose = this.goblinPose(actor, now);
      this._telOrigin.x = pose.x;
      this._telOrigin.y = pose.y - pose.r * .22;
      return this._telOrigin;
    }
    var live = this.coop ? this.minionPos(actor, null, note.side)
      : (this.actorPositions[actor.id] || this.minionPos(actor));
    this._telOrigin.x = live.x;
    this._telOrigin.y = live.y - (live.r || geom.bossR * .43) * .2;
    return this._telOrigin;
  };

  /* The pack's staging. Each goblin drifts, skitters and then travels toward
     the lane whose beat it is about to throw. Poses are reused objects: no
     per-frame allocation, and the lock/slash aim reads the same position the
     player sees. */
  BattleScene.prototype.goblinPose = function (actor, now) {
    var key = actor.id || 'boss';
    var P = this._poses[key] || (this._poses[key] = {});
    var g = this.geom;
    var base = this._poseBase || (this._poseBase = { x: 0, y: 0, r: 0 });
    var r, seed;
    if (key === 'boss') {
      base.x = g.cx; base.y = g.cy - g.bossR * .04; base.r = g.bossR;
      r = g.bossR;
      seed = 0;
    } else {
      this.minionPos(actor, base);
      r = base.r;
      seed = 2 + (actor.slot || 0) * 1.7;
    }
    var x = base.x, y = base.y;
    if (this.phase === 'attack') {
      x += Math.sin(this.t * 1.5 + seed) * g.bossR * .06;
      y += Math.abs(Math.sin(this.t * 2.1 + seed)) * g.bossR * .04;
    } else {
      x += Math.sin(this.t * .8 + seed * 1.7) * g.bossR * .1;
      y += Math.cos(this.t * 1.05 + seed) * g.bossR * .04;
    }
    var lunge = 0, lane = null, ambush = false, best = -Infinity;
    for (var i = 0; i < this.active.length; i++) {
      var n = this.active[i];
      if (n.judged || n.kind !== 'defense') continue;
      if (this.actorForNote(n) !== actor) continue;
      var p = (now - (n.time - n.approach)) / n.approach;
      if (p < -.25 || p > 1.15) continue;
      var score = -Math.abs(n.time - now);
      if (score > best) {
        best = score;
        lane = n.lane;
        ambush = !!n.ambush;
        lunge = U.clamp01(p * 1.08);
      }
    }
    var aim = key === 'boss' ? PI * .5 : 0;
    if (lane) {
      var a = g.anchors[lane];
      var reach = (key === 'boss' ? .34 : .42) * U.easeOut(lunge);
      x += (a.x - base.x) * reach;
      y += (a.y - base.y) * reach;
      aim = Math.atan2(a.y - base.y, a.x - base.x);
    }
    P.x = x;
    P.y = y;
    P.r = r;
    P.lunge = lunge;
    P.crouch = U.clamp01(lunge * .6);
    P.lane = lane;
    P.aim = aim;
    P.ambush = ambush;
    var ap = this.actorPositions[key];
    if (!ap) ap = this.actorPositions[key] = { x: 0, y: 0, r: 0 };
    ap.x = x; ap.y = y; ap.r = r;
    return P;
  };

  BattleScene.prototype.drawBosses = function (g, now) {
    if (this.model === 'goblin') {
      this.drawPack(g, now);
      return;
    }
    if (this.enc.lackeys && this.enc.lackeys.length) {
      this.drawFoeFight(g, now);
      return;
    }
    var gx = this.geom.cx, gy = this.geom.cy;
    if (this.model === 'bone') {
      var boneAlpha = this.won ? U.clamp01(1 - (now - this.victoryAt) / 1.5) : 1;
      Art.drawBone(g, gx, gy, this.geom.bossR, this.t, {
        mode: this.phase === 'attack' ? 'attack' : 'defense',
        hurt: U.clamp(this.hitFlash, 0, 1),
        alpha: boneAlpha,
        locked: this.targetId === 'boss' && !this.won
      });
      return;
    }
    var bossShield = this.aliveMinions().length > 0;
    var bossAlpha = 1;
    if (this.won) bossAlpha = U.clamp01(1 - (now - this.victoryAt) / 1.3);
    var hurt = U.clamp(this.hitFlash, 0, 1);
    var mode = this.phase === 'attack' ? 'attack' : 'defense';
    if (this.won && bossAlpha <= .01) {
      /* leave only a puddle */
      g.save();
      g.fillStyle = 'rgba(49,160,127,.18)';
      g.beginPath();
      g.ellipse(gx, gy + this.geom.bossR * .65, this.geom.bossR * 1.5, this.geom.bossR * .28, 0, 0, TAU);
      g.fill();
      g.restore();
    } else {
      Art.drawSlime(g, gx, gy, this.geom.bossR, this.t, {
        mode: mode,
        hurt: hurt,
        alpha: bossAlpha,
        mass: 1 - this.splits * .045,
        shield: bossShield,
        locked: this.targetId === 'boss' && !this.won
      });
    }

    /* little glooplings */
    var alive = this.aliveMinions();
    for (var i = 0; i < alive.length; i++) {
      var m = alive[i];
      var pos = this.minionPos(m);
      var born = U.clamp01((now - m.bornAt) / .45);
      var bob = Math.sin(this.t * 2.1 + m.slot) * 2;
      var mHurt = U.clamp(this.hitFlash * .8, 0, 1);
      Art.drawSlime(g, pos.x, pos.y + bob, pos.r, this.t + m.slot, {
        mode: mode,
        hurt: mHurt,
        alpha: 1,
        mass: U.easeOutBack(born) * .95 + .05,
        shield: false,
        minion: true,
        locked: this.targetId === m.id && !this.won,
        seed: 4 + m.slot
      });
      /* health ribbon */
      var bobY = pos.y + bob - pos.r * 1.5;
      g.save();
      g.fillStyle = 'rgba(5,7,12,.5)';
      U.roundRect(g, pos.x - 28, bobY, 56, 3, 2);
      g.fill();
      g.fillStyle = 'rgba(180,147,255,.85)';
      U.roundRect(g, pos.x - 28, bobY, 56 * U.clamp01(m.hp / m.maxHp), 3, 2);
      g.fill();
      g.font = '7px "Avenir Next", "Segoe UI", sans-serif';
      g.textAlign = 'center';
      g.fillStyle = 'rgba(226,214,244,.55)';
      g.fillText((m.label || 'GLOOPLING').toUpperCase(), pos.x, bobY - 6);
      g.restore();
    }
  };

  BattleScene.prototype.drawPack = function (g, now) {
    var alive = this.aliveMinions();
    var bossPose = this.goblinPose(this.boss, now);
    var bossAlpha = this.won ? U.clamp01(1 - (now - this.victoryAt) / 1.4) : 1;
    var hurt = U.clamp(this.hitFlash, 0, 1);
    var mode = this.phase === 'attack' ? 'attack' : 'defense';

    /* The pack guard is physical: a tether runs from every living lackey to
       the chief, and it dies with the lackey. That is why his bar is plated. */
    if (alive.length && !this.won) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      for (var t = 0; t < alive.length; t++) {
        var tp = this.goblinPose(alive[t], now);
        var mx = (tp.x + bossPose.x) / 2;
        var my = (tp.y + bossPose.y) / 2 - this.geom.bossR * .35;
        g.strokeStyle = 'rgba(243,195,127,.10)';
        g.lineWidth = 1;
        g.setLineDash([2, 7]);
        g.beginPath();
        g.moveTo(tp.x, tp.y - tp.r * .25);
        g.quadraticCurveTo(mx, my, bossPose.x, bossPose.y);
        g.stroke();
        g.setLineDash([]);
        g.fillStyle = 'rgba(243,195,127,.16)';
        g.beginPath();
        g.arc(mx, my, 1.5, 0, TAU);
        g.fill();
      }
      g.restore();
    }

    /* chief, then the pack in front of him */
    if (bossAlpha > .01) {
      Art.drawGoblin(g, bossPose.x, bossPose.y, bossPose.r, this.t, {
        mode: mode,
        hurt: hurt,
        alpha: bossAlpha,
        chief: true,
        locked: this.targetId === 'boss' && !this.won,
        lunge: bossPose.lunge,
        crouch: bossPose.crouch,
        aim: bossPose.aim,
        ambush: bossPose.ambush,
        seed: 1
      });
    }
    for (var i = 0; i < alive.length; i++) {
      var m = alive[i];
      var pose = this.goblinPose(m, now);
      Art.drawGoblin(g, pose.x, pose.y, pose.r, this.t + m.slot * .7, {
        mode: mode,
        hurt: hurt,
        alpha: 1,
        chief: false,
        locked: this.targetId === m.id && !this.won,
        lunge: pose.lunge,
        crouch: pose.crouch,
        aim: pose.aim,
        ambush: pose.ambush,
        seed: 4 + m.slot
      });
      var bobY = pose.y - pose.r * 1.55;
      g.save();
      g.fillStyle = 'rgba(5,7,12,.5)';
      U.roundRect(g, pose.x - 27, bobY, 54, 3, 2);
      g.fill();
      g.fillStyle = 'rgba(243,195,127,.82)';
      U.roundRect(g, pose.x - 27, bobY, 54 * U.clamp01(m.hp / m.maxHp), 3, 2);
      g.fill();
      g.font = '7px "Avenir Next", "Segoe UI", sans-serif';
      g.textAlign = 'center';
      g.fillStyle = 'rgba(240,224,196,.58)';
      g.fillText(String(m.label || 'GOBLIN').toUpperCase(), pose.x, bobY - 6);
      g.restore();
    }
  };

  /* The later bosses share one staging: a big silhouette at the ritual
     centre, two small ones in front of it, and a tether for every living
     guard. Positions are cached for the lock, the slash and the telegraph. */
  var MINION_ART = {
    widow: 'widowling', verger: 'bell', mirror: 'reflection', stag: 'thorn',
    wraith: 'mote', duchess: 'handmaiden', oath: 'oathshade'
  };

  BattleScene.prototype.drawFoeFight = function (g, now) {
    var gx = this.geom.cx, gy = this.geom.cy;
    var mode = this.phase === 'attack' ? 'attack' : 'defense';
    var hurt = U.clamp(this.hitFlash, 0, 1);
    var alpha = this.won ? U.clamp01(1 - (now - this.victoryAt) / 1.4) : 1;
    var alive = this.aliveMinions();
    var style = Art.FOE_STYLES && Art.FOE_STYLES[this.model];
    var accent = style ? style.glow : '#f3c37f';

    var ap = this.actorPositions.boss || (this.actorPositions.boss = { x: 0, y: 0, r: 0 });
    ap.x = gx; ap.y = gy; ap.r = this.geom.bossR;

    /* the guard tether: shield made visible */
    if (alive.length && !this.won) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.strokeStyle = U.rgba(accent, .13);
      g.lineWidth = 1;
      g.setLineDash([2, 7]);
      for (var t = 0; t < alive.length; t++) {
        var mp = this.minionPos(alive[t]);
        g.beginPath();
        g.moveTo(mp.x, mp.y - mp.r * .3);
        g.quadraticCurveTo((mp.x + gx) / 2, (mp.y + gy) / 2 - this.geom.bossR * .3, gx, gy);
        g.stroke();
      }
      g.setLineDash([]);
      g.restore();
    }

    if (alpha > .01) {
      Art.drawFoe(g, gx, gy, this.geom.bossR, this.t, {
        kind: this.model,
        mode: mode,
        hurt: hurt,
        alpha: alpha,
        mass: 1 - this.splits * .04,
        locked: this.targetId === 'boss' && !this.won,
        seed: 1
      });
    }

    var artKind = MINION_ART[this.model] || 'thorn';
    for (var i = 0; i < alive.length; i++) {
      var m = alive[i];
      var pos = this.minionPos(m);
      var born = U.clamp01((now - m.bornAt) / .45);
      var bob = Math.sin(this.t * 2.1 + m.slot) * 2;
      var mp2 = this.actorPositions[m.id] || (this.actorPositions[m.id] = { x: 0, y: 0, r: 0 });
      mp2.x = pos.x; mp2.y = pos.y + bob; mp2.r = pos.r;
      Art.drawFoeMinion(g, pos.x, pos.y + bob, pos.r, this.t + m.slot, {
        kind: artKind,
        style: this.model,
        alpha: U.easeOutBack(born) * .95 + .05,
        seed: 2 + m.slot
      });
      var bobY = pos.y + bob - pos.r * 1.5;
      g.save();
      g.fillStyle = 'rgba(5,7,12,.5)';
      U.roundRect(g, pos.x - 28, bobY, 56, 3, 2);
      g.fill();
      g.fillStyle = U.rgba(accent, .85);
      U.roundRect(g, pos.x - 28, bobY, 56 * U.clamp01(m.hp / m.maxHp), 3, 2);
      g.fill();
      g.font = '7px "Avenir Next", "Segoe UI", sans-serif';
      g.textAlign = 'center';
      g.fillStyle = U.rgba(accent, .58);
      g.fillText(String(m.label || 'GUARD').toUpperCase(), pos.x, bobY - 6);
      g.restore();
    }
  };

  BattleScene.prototype.ensureGlowCaches = function (g) {
    if (!this.geom) return;
    if (!this._laneGlow) {
      this._laneGlow = {};
      var glowSides = this.coop ? this.sides : [null];
      for (var gs = 0; gs < glowSides.length; gs++) {
        var glowSide = glowSides[gs];
        var glowGeom = this.geomFor(glowSide);
        var prefix = glowSide ? glowSide + '|' : 'solo|';
        for (var gi = 0; gi < Chart.LANE_ORDER.length; gi++) {
          var gid = Chart.LANE_ORDER[gi];
          var ga = glowGeom.anchors[gid];
          var gg = g.createRadialGradient(ga.x, ga.y, 0, ga.x, ga.y, glowGeom.ar * 3.15);
          gg.addColorStop(0, U.rgba(Chart.LANES[gid].color, .1));
          gg.addColorStop(.45, U.rgba(Chart.LANES[gid].color, .045));
          gg.addColorStop(1, U.rgba(Chart.LANES[gid].color, 0));
          this._laneGlow[prefix + gid] = gg;
        }
      }
    }
    if (!this._emberGlow) {
      var ec = document.createElement('canvas');
      ec.width = 32; ec.height = 32;
      var eg = ec.getContext('2d');
      var er = eg.createRadialGradient(16, 16, 0, 16, 16, 16);
      er.addColorStop(0, 'rgba(255,201,133,.55)');
      er.addColorStop(.5, 'rgba(255,201,133,.14)');
      er.addColorStop(1, 'rgba(255,201,133,0)');
      eg.fillStyle = er;
      eg.fillRect(0, 0, 32, 32);
      this._emberGlow = ec;
    }
    if (!this._victoryGlow) {
      var vc = document.createElement('canvas');
      vc.width = 64; vc.height = 64;
      var vg = vc.getContext('2d');
      var vr = vg.createRadialGradient(32, 32, 0, 32, 32, 32);
      vr.addColorStop(0, 'rgba(255,230,181,.9)');
      vr.addColorStop(.5, 'rgba(255,230,181,.3)');
      vr.addColorStop(1, 'rgba(255,230,181,0)');
      vg.fillStyle = vr;
      vg.fillRect(0, 0, 64, 64);
      this._victoryGlow = vc;
    }
    if (!this._noteGlow) {
      this._noteGlow = {};
      for (var si = 0; si < Chart.LANE_ORDER.length; si++) {
        var sid = Chart.LANE_ORDER[si];
        var sc = document.createElement('canvas');
        sc.width = 64; sc.height = 64;
        var sg = sc.getContext('2d');
        var sr = sg.createRadialGradient(32, 32, 0, 32, 32, 32);
        sr.addColorStop(0, U.rgba(Chart.LANES[sid].color, .55));
        sr.addColorStop(.45, U.rgba(Chart.LANES[sid].color, .16));
        sr.addColorStop(1, U.rgba(Chart.LANES[sid].color, 0));
        sg.fillStyle = sr;
        sg.fillRect(0, 0, 64, 64);
        this._noteGlow[sid] = sc;
      }
    }
    var bone = this.model === 'bone', goblin = this.model === 'goblin';
    var slime = this.model === 'slime';
    var foe = !bone && !goblin && !slime;
    var style = foe && Art.FOE_STYLES ? Art.FOE_STYLES[this.model] : null;
    var haloList = this.coop ? this.sides : [null];
    if (!this._arenaHalo) this._arenaHalo = {};
    for (var hs = 0; hs < haloList.length; hs++) {
      var hsSide = haloList[hs];
      var haloKey = this.haloKey(hsSide);
      if (this._arenaHalo[haloKey]) continue;
      var hg = this.geomFor(hsSide);
      var halo = g.createRadialGradient(hg.cx, hg.cy, 0, hg.cx, hg.cy, hg.bossR * 3.4);
      halo.addColorStop(0, bone
        ? (this.phase === 'attack' ? 'rgba(168,208,255,.12)' : 'rgba(138,166,220,.09)')
        : goblin
          ? (this.phase === 'attack' ? 'rgba(255,153,88,.11)' : 'rgba(214,164,92,.07)')
          : foe && style
            ? U.rgba(style.glow, this.phase === 'attack' ? .13 : .08)
            : (this.phase === 'attack' ? 'rgba(255,153,88,.10)' : 'rgba(176,112,255,.08)'));
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      this._arenaHalo[haloKey] = halo;
    }
  };

  BattleScene.prototype.drawAnchors = function (g, now) {
    if (!this._laneGlow) this.ensureGlowCaches(g);
    var gx = this.geom.cx, gy = this.geom.cy;
    var ar = this.geom.ar;
    var wonFade = this.won ? U.clamp01(1 - (now - this.victoryAt) / .6) : 1;
    var anchorBeat = this.timeline ? (now - this.startAt) / this.spb : -1;
    var ownSide = this.coop ? this._side : null;
    var flashes = this.flashFor(ownSide);
    for (var li = 0; li < Chart.LANE_ORDER.length; li++) {
      var laneId = Chart.LANE_ORDER[li];
      var lane = Chart.LANES[laneId];
      var a = this.geom.anchors[laneId];
      var flash = flashes[laneId];
      var col = lane.color;

      /* The lane is a countdown, not only a target. It fills while the
         nearest note approaches and goes white-hot inside the hit window,
         so "when do I press?" is answered by the circle itself. */
      var laneUntil = 99, laneAmbush = false, laneNote = null;
      for (var ai = 0; ai < this.active.length; ai++) {
        var cand = this.active[ai];
        if (cand.judged || cand.lane !== laneId) continue;
        if (this.coop && cand.side !== ownSide) continue;
        var until = cand.time - now;
        if (until < laneUntil) {
          laneUntil = until;
          laneAmbush = !!cand.ambush;
          laneNote = cand;
        }
      }
      var charge = laneUntil <= 0 ? .55 : U.clamp01(1 - laneUntil / .62);
      /* The gate is the visible promise of judgment. It reads the same
         noteWindows() object as `handleLane`, so it stays lit through the
         whole late window instead of turning off at a fixed ±180 ms. */
      var laneWin = Chart.noteWindows(laneNote, this.windowScale);
      var niceWin = laneWin.nice / 1000;
      var perfectWin = laneWin.perfect / 1000;
      var inWindow = laneUntil > -niceWin && laneUntil < niceWin;
      var inPerfect = laneUntil > -perfectWin && laneUntil < perfectWin;

      g.save();
      g.globalAlpha = wonFade;

      /* spoke */
      g.strokeStyle = U.rgba(col, .045 + flash * .1);
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(gx + (a.x - gx) * .15, gy + (a.y - gy) * .15);
      g.stroke();

      /* Soft bed of light, cached per lane and view: its centre never moves,
         so one gradient per lane replaces four allocations every frame. */
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = .55 + flash * .55 + charge * .55;
      g.fillStyle = this._laneGlow[(ownSide || 'solo') + '|' + laneId];
      g.beginPath(); g.arc(a.x, a.y, ar * 3.15, 0, TAU); g.fill();
      g.restore();

      /* the beat breathes through every lane */
      if (anchorBeat >= 0) {
        var abf = anchorBeat - Math.floor(anchorBeat);
        g.strokeStyle = U.rgba(col, (1 - abf) * (1 - abf) * .13);
        g.lineWidth = 1 + (1 - abf);
        g.beginPath(); g.arc(a.x, a.y, ar * (1 + abf * .5), 0, TAU); g.stroke();
      }

      /* the incoming note fills the circle */
      if (charge > .01) {
        g.fillStyle = U.rgba(col, .025 + charge * .11 + (inWindow ? .055 : 0));
        g.beginPath(); g.arc(a.x, a.y, ar * 1.01, 0, TAU); g.fill();
      }

      /* target circle */
      g.strokeStyle = U.rgba(col, .26 + flash * .5 + charge * .38);
      g.lineWidth = 1.5 + flash * 1.4 + charge * 2.2;
      g.beginPath(); g.arc(a.x, a.y, ar, 0, TAU); g.stroke();

      /* hit window: a bright, breathing gate just outside the target */
      if (inWindow) {
        g.save();
        g.globalCompositeOperation = 'lighter';
        var gate = .5 + .32 * (Math.sin(now * 34) * .5 + .5);
        g.strokeStyle = U.rgba(laneAmbush ? '#ffd2c2' : col, inPerfect ? gate + .3 : gate);
        g.lineWidth = inPerfect ? 3.2 : 2;
        g.beginPath(); g.arc(a.x, a.y, ar * 1.085, 0, TAU); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,' + (inPerfect ? .5 : .26) + ')';
        g.lineWidth = 1;
        g.beginPath(); g.arc(a.x, a.y, ar * 1.16, 0, TAU); g.stroke();
        g.restore();
      }

      /* notched second ring */
      g.save();
      g.strokeStyle = U.rgba(col, .1 + flash * .22);
      g.lineWidth = .8;
      g.setLineDash([2, 6]);
      g.beginPath(); g.arc(a.x, a.y, ar * 1.24, -this.t * .06, -this.t * .06 + TAU); g.stroke();
      g.setLineDash([]);
      g.restore();

      /* inner sigil */
      g.strokeStyle = U.rgba(col, .3 + flash * .3);
      g.lineWidth = 1;
      U.drawStar(g, a.x, a.y, 4, ar * .22, ar * .08, now * .2 + li);
      g.stroke();
      if (!U.isTouch) {
        g.font = '8px "SFMono-Regular", "Cascadia Mono", monospace';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = U.rgba(col, .32 + flash * .3);
        g.fillText(this.laneLabelFor(ownSide, laneId), a.x, a.y + ar * .55);
      }

      /* a hit leaves a bright halo */
      if (flash > .01) {
        g.save();
        g.globalCompositeOperation = 'lighter';
        g.strokeStyle = U.rgba(col, flash * .7);
        g.lineWidth = 2;
        g.beginPath();
        g.arc(a.x, a.y, ar * (1.18 + (1 - flash) * .35), 0, TAU);
        g.stroke();
        g.restore();
      }
      g.restore();
    }
  };

  BattleScene.prototype.drawNotes = function (g, now) {
    if (!this.timeline) return;
    if (!this._noteGlow) this.ensureGlowCaches(g);
    var ar = this.geom.ar;
    var ownSide = this.coop ? this._side : null;
    for (var i = 0; i < this.active.length; i++) {
      var n = this.active[i];
      if (n.judged) continue;
      /* A hand draws only its own stream; the other half never draws it. */
      if (this.coop && n.side !== ownSide) continue;
      var p = (now - (n.time - n.approach)) / n.approach;
      var late = now - n.time;
      var niceWin = Chart.noteWindows(n, this.windowScale).nice / 1000;
      /* Keep drawing through the whole late window (plus a short fade), not
         only to p=1.12. A press can still be judged Nice until `niceWin`. */
      if (p < -.02 || late > niceWin + .06) continue;
      var pp = U.clamp(p, 0, 1);
      var lane = Chart.LANES[n.lane];
      var a = this.geom.anchors[n.lane];
      var outwardX = Math.cos(lane.angle);
      var outwardY = Math.sin(lane.angle);
      var dist = ar * 2.25 * (1 - pp);
      var sx = a.x + outwardX * dist;
      var sy = a.y + outwardY * dist;
      var ringR = ar * (1 + 1.05 * (1 - pp));
      var alpha = p < .1 ? .2 + p * 5 : .95;
      /* Hold full opacity through the late window, then fade over 60 ms. */
      if (late > niceWin) alpha *= U.clamp01(1 - (late - niceWin) / .06);
      var near = U.clamp01((p - .82) / .18);
      var under = this.isUnderlingNote(n);
      var edge = under ? '#9fe8ff' : n.splinter ? '#8ff3d5' : n.ambush ? '#ff8a6a' : lane.color;

      /* trail into the target — a solid stroke, not a fresh gradient per note */
      g.save();
      g.globalAlpha = .28 + near * .32;
      g.strokeStyle = edge;
      g.lineWidth = 1.4 + near * 2 + (n.ambush ? .8 : 0);
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(a.x, a.y);
      g.stroke();
      g.restore();

      /* approach ring — the hand that closes on the beat */
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.strokeStyle = U.rgba(edge, .34 + .3 * (1 - Math.abs(pp - .5) * 1.2) + near * .26);
      g.lineWidth = n.ambush ? 2.8 : 2.2;
      g.beginPath();
      g.arc(a.x, a.y, ringR, 0, TAU);
      g.stroke();
      g.restore();

      /* a second fine ring close to the target circle */
      g.strokeStyle = U.rgba(edge, .2 + near * .34);
      g.lineWidth = .9;
      g.beginPath();
      g.arc(a.x, a.y, ringR * 1.055, 0, TAU);
      g.stroke();

      /* ambush: a broken outer ring that says "there is a second beat" */
      if (n.ambush) {
        g.save();
        g.globalCompositeOperation = 'lighter';
        g.strokeStyle = U.rgba('#ff8a6a', .18 + near * .34);
        g.lineWidth = 1;
        g.setLineDash([2, 5]);
        g.beginPath();
        g.arc(a.x, a.y, ringR * 1.13, now * .4, now * .4 + TAU);
        g.stroke();
        g.setLineDash([]);
        g.restore();
      }

      /* The beat is a circle, not a blade. It does not spin and it has no
         arrow: the edge that meets the target ring is the edge the player
         judges, which is what makes the timing readable at a glance. The
         old stretched-sigil bug came from scaling this pixel path; every
         radius below is already in pixels. */
      g.save();
      g.globalAlpha = alpha;
      var size = ar * (.56 + (n.accent ? .1 : 0) + near * .08) * (n.forgive || 1);
      g.translate(sx, sy);
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = .55 + near * .35;
      g.drawImage(this._noteGlow[n.lane], -size * 3.1, -size * 3.1, size * 6.2, size * 6.2);
      g.restore();
      /* The underling is not a white boss note with a blue frame: it is a
         dark, hollow diamond, read as a colder hand before it reaches the
         ring. The boss keeps the warm filled circle. */
      g.fillStyle = under ? 'rgba(6,18,27,.92)' : 'rgba(255,248,232,.97)';
      /* Issue #6: each foe throws its own shape, so the fight has a
         silhouette even with the eyes half closed. Slime = round drop,
         bone choir = seated square, goblin pack = a wide beating. */
      var shape = this.model === 'bone' ? 'bone' : this.model === 'goblin' ? 'goblin' : 'round';
      if (shape !== 'round' && !under) {
        g.beginPath();
        if (shape === 'bone') {
          var half = size * .84;
          g.moveTo(-half, -half); g.lineTo(half, -half); g.lineTo(half, half); g.lineTo(-half, half); g.closePath();
        } else {
          g.ellipse(0, 0, size * 1.16, size * .86, 0, 0, TAU);
        }
      } else {
        g.beginPath();
        g.arc(0, 0, size, 0, TAU);
      }
      g.fill();
      g.strokeStyle = under ? 'rgba(159,232,255,.95)' : 'rgba(6,8,14,.9)';
      g.lineWidth = under ? 2.2 : (n.ambush ? 2.6 : 1.9);
      g.stroke();
      if (!under) {
        g.strokeStyle = U.rgba(edge, .95);
        g.lineWidth = n.ambush ? 1.6 : 1.1;
        g.stroke();
        /* A small off-centre core and highlight keep the circle from reading
           as a flat dot, without turning it into a direction glyph. */
        g.fillStyle = U.rgba(lane.color, .5);
        g.beginPath();
        g.arc(-size * .1, -size * .12, size * .34, 0, TAU);
        g.fill();
        g.fillStyle = 'rgba(255,255,255,.72)';
        g.beginPath();
        g.arc(-size * .24, -size * .3, size * .15, 0, TAU);
        g.fill();
      }
      /* An underling throw is a cold hollow diamond. The big enemy's beat is
         the warm white circle; the shape says which hand is attacking before
         the note even reaches the ring. */
      if (under) {
        g.save();
        g.rotate(PI / 4);
        g.strokeStyle = 'rgba(159,232,255,.92)';
        g.lineWidth = 1.7;
        g.strokeRect(-size * 1.24, -size * 1.24, size * 2.48, size * 2.48);
        g.strokeStyle = 'rgba(159,232,255,.28)';
        g.lineWidth = 1;
        g.strokeRect(-size * 1.55, -size * 1.55, size * 3.1, size * 3.1);
        g.restore();
      }
      /* Two beats on the same instant are one gesture: a small double-pip
         tells the player to press both lanes together. */
      if (n.chord) {
        g.fillStyle = 'rgba(255,255,255,.82)';
        g.beginPath(); g.arc(-size * .72, -size * 1.7, size * .16, 0, TAU); g.fill();
        g.beginPath(); g.arc(-size * .4, -size * 1.7, size * .16, 0, TAU); g.fill();
      }
      /* accent and ambush are still rings, never spinning stars */
      if (n.accent) {
        g.strokeStyle = U.rgba(under ? '#9fe8ff' : lane.color, .5);
        g.lineWidth = 1.2;
        g.beginPath(); g.arc(0, 0, size * 1.32, 0, TAU); g.stroke();
      }
      if (n.ambush) {
        g.strokeStyle = U.rgba('#ff9a7a', .6);
        g.lineWidth = 1.1;
        g.beginPath(); g.arc(0, 0, size * 1.55, 0, TAU); g.stroke();
      }
      /* a bright arrival collar, so the circle reads over a busy arena */
      if (near > .01) {
        g.strokeStyle = U.rgba('#fff4e2', .2 + near * .5);
        g.lineWidth = 1.2 + near * 1.2;
        g.beginPath(); g.arc(0, 0, size * (1.5 + near * .22), 0, TAU); g.stroke();
      }
      g.restore();

      /* The chord link: one dashed thread between the two sigils, drawn only
         by the earlier lane so a pair never doubles its own opacity. */
      if (n.chord) {
        var mate = null;
        for (var mi = 0; mi < this.active.length; mi++) {
          var cand = this.active[mi];
          if (cand !== n && cand.noteId === n.chordMate && cand.side === n.side) { mate = cand; break; }
        }
        if (mate && !mate.judged && Chart.LANE_ORDER.indexOf(n.lane) < Chart.LANE_ORDER.indexOf(mate.lane)) {
          var mp = (now - (mate.time - mate.approach)) / mate.approach;
          if (mp >= -.02 && now - mate.time <= Chart.noteWindows(mate, this.windowScale).nice / 1000 + .06) {
            var mpp = U.clamp(mp, 0, 1);
            var ma = this.geom.anchors[mate.lane];
            var ml = Chart.LANES[mate.lane];
            var mdist = ar * 2.25 * (1 - mpp);
            var msx = ma.x + Math.cos(ml.angle) * mdist;
            var msy = ma.y + Math.sin(ml.angle) * mdist;
            g.save();
            g.strokeStyle = 'rgba(255,244,226,.28)';
            g.lineWidth = 1;
            g.setLineDash([3, 5]);
            g.beginPath();
            g.moveTo(sx, sy);
            g.quadraticCurveTo(this.geom.cx, this.geom.cy - ar * .5, msx, msy);
            g.stroke();
            g.setLineDash([]);
            g.restore();
          }
        }
      }

      /* hit point spark at the exact moment */
      if (p > .94 && p < 1.04) {
        g.save();
        g.globalCompositeOperation = 'lighter';
        g.globalAlpha = n.ambush ? .2 : .14;
        g.fillStyle = edge;
        g.beginPath(); g.arc(a.x, a.y, ar * (n.ambush ? 1.8 : 1.5), 0, TAU); g.fill();
        g.restore();
      }
    }
  };

  BattleScene.prototype.drawLock = function (g, now) {
    var target = this.getTarget();
    if (!target) return;
    var side = this.coop ? this._side : null;
    var pos = this.targetPosition(target, side);
    var r = (target.id === 'boss' ? this.geom.bossR : this.minionPos(target, null, side).r) * 1.35;
    g.save();
    g.translate(pos.x, pos.y);
    g.rotate(now * .55);
    g.strokeStyle = 'rgba(243,195,127,.28)';
    g.lineWidth = 1;
    g.setLineDash([3, 8]);
    g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke();
    g.setLineDash([]);
    for (var i = 0; i < 4; i++) {
      g.rotate(PI / 2);
      g.strokeStyle = 'rgba(243,195,127,.8)';
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(-r * .13, -r);
      g.lineTo(r * .13, -r);
      g.lineTo(r * .13, -r * .83);
      g.stroke();
    }
    g.restore();
    /* tiny lock tag */
    g.save();
    g.font = '7px "Avenir Next", "Segoe UI", sans-serif';
    g.textAlign = 'center';
    g.fillStyle = 'rgba(243,195,127,.6)';
    g.fillText('LOCK', pos.x, pos.y - r - 10);
    g.restore();
  };

  BattleScene.prototype.drawEffects = function (g, now) {
    var i;

    /* expanding rings */
    for (i = 0; i < this.rings.length; i++) {
      var ring = this.rings[i];
      var t = 1 - ring.life / ring.max;
      var r = U.lerp(ring.r, ring.to, U.easeOut(t));
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = (1 - t) * .6;
      g.strokeStyle = ring.color;
      g.lineWidth = ring.width * (1 - t * .5);
      g.beginPath(); g.arc(ring.x, ring.y, r, 0, TAU); g.stroke();
      g.restore();
    }

    /* slime whips (missed defence) */
    for (i = 0; i < this.whips.length; i++) {
      var wh = this.whips[i];
      var wt = 1 - wh.life / wh.max;
      var wg = this.geomFor(wh.side);
      var a = wg.anchors[wh.lane];
      var gx = wg.cx, gy = wg.cy;
      var mx = (gx + a.x) / 2 + Math.sin(wt * 6) * 30;
      var my = (gy + a.y) / 2;
      g.save();
      g.globalAlpha = (1 - wt) * .65;
      g.strokeStyle = this.enc.whipColor || '#57b38d';
      g.lineWidth = 10 * (1 - wt * .6);
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(gx, gy);
      g.quadraticCurveTo(mx, my, a.x, a.y);
      g.stroke();
      g.strokeStyle = 'rgba(255,83,111,.7)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(gx, gy);
      g.quadraticCurveTo(mx, my, a.x, a.y);
      g.stroke();
      g.fillStyle = 'rgba(120,230,190,.35)';
      for (var d = 0; d < 4; d++) {
        var dt = ((wt + d * .15) % 1);
        var qx = (1 - dt) * (1 - dt) * gx + 2 * (1 - dt) * dt * mx + dt * dt * a.x;
        var qy = (1 - dt) * (1 - dt) * gy + 2 * (1 - dt) * dt * my + dt * dt * a.y;
        g.beginPath(); g.arc(qx, qy, 2.6 * (1 - dt), 0, TAU); g.fill();
      }
      g.restore();
    }

    /* attack slashes */
    for (i = 0; i < this.slashes.length; i++) {
      var s = this.slashes[i];
      var st = 1 - s.life / s.max;
      var e = U.easeOut(st);
      var x1 = s.x1, y1 = s.y1;
      var x2 = U.lerp(s.x1, s.x2, U.easeInOut(Math.min(1, st * 1.4)));
      var y2 = U.lerp(s.y1, s.y2, U.easeInOut(Math.min(1, st * 1.4)));
      var cxp = (x1 + x2) / 2 + Math.sin(now * 20 + i) * 4;
      var cyp = (y1 + y2) / 2 - 26;
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = Math.sin(Math.min(1, st * 1.6) * PI) * .95;
      /* The lane still owns the attack; the equipped weapon owns the trail
         colour and the sparks it leaves. */
      g.strokeStyle = U.rgba(s.laneColor || s.color, .16);
      g.lineWidth = s.wide ? 22 : 13;
      g.lineCap = 'round';
      g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(cxp, cyp, x2, y2); g.stroke();
      g.strokeStyle = U.rgba(s.color, .62);
      g.lineWidth = s.wide ? 5 : 3;
      g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(cxp, cyp, x2, y2); g.stroke();
      g.strokeStyle = 'rgba(255,250,236,.9)';
      g.lineWidth = 1.2;
      g.beginPath();
      var sx1 = U.lerp(x1, x2, .25), sy1 = U.lerp(y1, y2, .25);
      g.moveTo(sx1, sy1);
      g.quadraticCurveTo((sx1 + x2) / 2 + 8, (sy1 + y2) / 2 - 10, x2, y2);
      g.stroke();
      if (s.sparks) {
        g.fillStyle = U.rgba(s.color, .75);
        var sparks = s.sparks * 3;
        for (var sp = 0; sp < sparks; sp++) {
          var st2 = (st + sp / sparks) % 1;
          var qx = (1 - st2) * (1 - st2) * x1 + 2 * (1 - st2) * st2 * cxp + st2 * st2 * x2;
          var qy = (1 - st2) * (1 - st2) * y1 + 2 * (1 - st2) * st2 * cyp + st2 * st2 * y2;
          g.beginPath(); g.arc(qx, qy, 1.1 + (sp % 3) * .5, 0, TAU); g.fill();
        }
      }
      g.restore();
    }

    /* particles */
    g.save();
    for (i = 0; i < this.particles.length; i++) {
      var p = this.particles[i];
      var pt = U.clamp01(p.life / p.max);
      if (p.shatter) {
        g.globalCompositeOperation = 'lighter';
        g.globalAlpha = pt;
        var rr = p.size * (1.2 - pt * .2);
        for (var sh = 0; sh < 5; sh++) {
          var sa = sh / 5 * TAU + this.t;
          g.strokeStyle = U.rgba(p.color, .5);
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(p.x + Math.cos(sa) * rr * .3, p.y + Math.sin(sa) * rr * .3);
          g.lineTo(p.x + Math.cos(sa) * rr, p.y + Math.sin(sa) * rr);
          g.stroke();
        }
        continue;
      }
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = pt;
      g.fillStyle = p.color;
      g.beginPath(); g.arc(p.x, p.y, Math.max(.4, p.size * pt), 0, TAU); g.fill();
    }
    g.restore();

    /* damage numbers and calls */
    /* Text shadows are one shadowBlur for the whole batch rather than a
       canvas state change per number. */
    g.save();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.shadowColor = 'rgba(0,0,0,.65)';
    g.shadowBlur = 6;
    for (i = 0; i < this.floaters.length; i++) {
      var fl = this.floaters[i];
      var ft = U.clamp01(fl.life / fl.max);
      g.globalAlpha = ft < .2 ? ft / .2 : 1;
      g.font = '400 ' + (fl.size || 15) + 'px "Palatino Linotype", Georgia, serif';
      g.fillStyle = fl.color || '#f6ecdd';
      g.fillText(fl.text, fl.x, fl.y);
    }
    g.restore();
  };

  /* ── failure: the dream zooms out to the sleeper ─────────────────────── */
  BattleScene.prototype.drawFailure = function (g, view, now) {
    var w = view.w, h = view.h;
    var L = Art.sleepLayout(w, h);
    Art.drawSleepScene(g, w, h, this.t, { alpha: 1, dim: .12, breath: Math.sin(this.t * .8) * 1.4 });

    var p = U.easeInOut(this.failT);
    var targetR = U.clamp(Math.min(w, h) * .135, 52, 102);
    var startR = Math.max(w, h) * .78;
    var bubbleR = U.lerp(startR, targetR, p);
    var cx = U.lerp(w / 2, L.headX + L.bedW * .18, p);
    var cy = U.lerp(h / 2, L.bedTop - h * .22, p);

    /* the remembered dream */
    g.save();
    if (this.failStill) {
      g.beginPath();
      g.arc(cx, cy, bubbleR, 0, TAU);
      g.clip();
      /* Cover the bubble at every zoom level: a rectangular snapshot edge
         must never float over the bedroom. */
      var cover = Math.max((bubbleR * 2) / w, (bubbleR * 2) / h) * 1.02;
      var dw = w * cover, dh = h * cover;
      g.drawImage(this.failStill, cx - dw / 2, cy - dh / 2, dw, dh);
      /* darken as it becomes a memory, with a soft rim fade */
      g.fillStyle = 'rgba(6,9,17,' + (p * .36) + ')';
      g.fillRect(cx - bubbleR, cy - bubbleR, bubbleR * 2, bubbleR * 2);
      /* darken the edge without a per-frame gradient; the snapshot already
         carries the inner darkness */
      g.strokeStyle = 'rgba(6,9,17,' + (p * .5) + ')';
      g.lineWidth = Math.max(2, bubbleR * .14);
      g.beginPath(); g.arc(cx, cy, bubbleR * .93, 0, TAU); g.stroke();
    } else {
      g.fillStyle = 'rgba(8,14,24,.8)';
      g.beginPath(); g.arc(cx, cy, bubbleR, 0, TAU); g.fill();
    }
    g.restore();

    /* bubble rim and thread */
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.strokeStyle = 'rgba(208,198,238,' + (.15 + p * .25) + ')';
    g.lineWidth = 1.2;
    g.beginPath(); g.arc(cx, cy, bubbleR, 0, TAU); g.stroke();
    g.setLineDash([3, 10]);
    g.strokeStyle = 'rgba(243,195,127,' + (.1 + p * .2) + ')';
    g.beginPath(); g.arc(cx, cy, bubbleR + 7, -this.t * .1, -this.t * .1 + TAU); g.stroke();
    g.setLineDash([]);
    /* the thread back to the dreamer's temple */
    var hx = L.headX + L.headR * .6, hy = L.headY - L.headR * .3;
    g.strokeStyle = 'rgba(207,215,240,' + (p * .22) + ')';
    g.lineWidth = .9;
    g.beginPath();
    g.moveTo(hx, hy);
    g.quadraticCurveTo((hx + cx) / 2, Math.min(hy, cy) - 40, cx, cy + bubbleR * .8);
    g.stroke();
    /* fading embers around the sleeper */
    for (var i = 0; i < 10; i++) {
      var aa = this.t * .14 + i * TAU / 10;
      g.fillStyle = 'rgba(243,195,127,' + (.04 + .03 * Math.sin(this.t + i)) + ')';
      g.beginPath();
      g.arc(cx + Math.cos(aa) * bubbleR * 1.5, cy + Math.sin(aa) * bubbleR * 1.1, 1.1, 0, TAU);
      g.fill();
    }
    g.restore();

    /* slow grey fade, as though waking */
    g.fillStyle = 'rgba(4,7,13,' + (p * .18) + ')';
    g.fillRect(0, 0, w, h);
    Art.drawVignette(g, w, h, .55);
  };

  /* ── small utility for DOM labels that need to exist ─────────────────── */
  (function ensureHudBits() {
    var rail = document.getElementById('boss-kicker');
    if (rail) rail.textContent = 'Moonlit ruin';
  })();

  window.SYN.BATTLE_RENDER_READY = true;
})();
