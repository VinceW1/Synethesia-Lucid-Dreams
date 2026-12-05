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

    /* energy */
    var e = this.energy / 100;
    h.energyFill.style.transform = 'scaleX(' + U.clamp(e, 0, 1) + ')';
    h.energyFill.classList.toggle('is-warn', this.energy <= 66 && this.energy > 25);
    h.energyFill.classList.toggle('is-critical', this.energy <= 25);
    U.setText(h.energyValue, String(Math.ceil(this.energy)));
    U.setText(h.energyState, this.energy <= 25 ? 'Critical' : this.energy <= 66 ? 'Flickering' : 'Steady');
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
      if (this.model === 'goblin') {
        var pack = this.aliveMinions().length;
        U.setText(h.bossSplits, pack ? 'Pack ' + (pack + 1) : 'Chief alone');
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

  BattleScene.prototype.syncMinions = function () {
    var h = this.hud;
    if (!h || !h.minionRail) return;
    h.minionRail.setAttribute('aria-label', this.model === 'goblin' ? 'The goblin pack' : 'Splintered slimes');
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
        chip.className = 'minion-chip' + (this.model === 'goblin' ? ' is-goblin' : '');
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

    var shake = (this.shake > 0 && !UI.gentle()) ? this.shake : 0;
    g.save();
    if (shake) g.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake * .7);

    this.drawArena(g, view, now);
    this.drawTelegraphs(g, now);
    this.drawBosses(g, now);
    if (!this.won) this.drawAnchors(g, now);
    if (!this.won && !this.finished) this.drawNotes(g, now);
    this.drawEffects(g, now);
    if (!this.won) this.drawLock(g, now);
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
      U.softCircle(g, w / 2, h * .48, Math.min(w, h) * (.3 + gl * .5), '#ffe6b5', .12 * (1 - gl * .4));
      g.restore();
    }
    Art.drawVignette(g, w, h, .48);
  };

  BattleScene.prototype.drawArena = function (g, view, now) {
    var w = view.w, h = view.h;
    var goblin = this.model === 'goblin';
    Art.drawArena(g, w, h, this.t, {
      scale: view.dpr,
      fogColor: goblin ? '#786b72' : '#65749b'
    });
    if (goblin) Art.drawGoblinCamp(g, w, h, this.t);

    /* the ritual beneath the fighter */
    var gx = this.geom.cx, gy = this.geom.cy;
    var runeCol = goblin
      ? (this.phase === 'attack' ? '#ffb36c' : '#d6a45c')
      : (this.phase === 'attack' ? '#f3b36c' : '#b493ff');
    Art.drawRuneRing(g, gx, gy, this.geom.bossR * 2.45, this.t, runeCol, goblin ? .11 : .14);
    var halo = g.createRadialGradient(gx, gy, 0, gx, gy, this.geom.bossR * 3.4);
    halo.addColorStop(0, goblin
      ? (this.phase === 'attack' ? 'rgba(255,153,88,.11)' : 'rgba(214,164,92,.07)')
      : (this.phase === 'attack' ? 'rgba(255,153,88,.10)' : 'rgba(176,112,255,.08)'));
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = halo;
    g.beginPath(); g.arc(gx, gy, this.geom.bossR * 3.4, 0, TAU); g.fill();

    this.drawEmbers(g, view, .55);
    /* low fog across the bridge */
    Art.drawFog(g, w, h, this.t * .7 + 4, goblin ? '#6a5b60' : '#495b7e', .8);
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
      if (lv.glowEvery && i % lv.glowEvery === 0) U.softCircle(g, e.x, e.y, e.r * 6, '#ffc985', e.alpha * .2);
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
    for (var i = 0; i < this.active.length; i++) {
      var n = this.active[i];
      if (n.judged || n.kind !== 'defense') continue;
      var p = (now - (n.time - n.approach)) / n.approach;
      if (p < .28 || p > 1.05) continue;
      var a = this.geom.anchors[n.lane];
      var origin = this.telegraphOrigin(n, now);
      var laneCol = n.ambush ? '#ff8a6a' : Chart.LANES[n.lane].color;
      var alpha = U.clamp((p - .28) / .72, 0, 1) * (n.ambush ? .21 : .12);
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
      g.lineWidth = n.ambush ? 1.5 : 1;
      g.beginPath();
      g.moveTo(origin.x, origin.y);
      g.quadraticCurveTo(midX, midY, a.x, a.y);
      g.stroke();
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

  /* Where a strike physically begins. For the slime it is the core; for the
     pack it is the goblin that is currently throwing the beat. */
  BattleScene.prototype.telegraphOrigin = function (note, now) {
    if (!this._telOrigin) this._telOrigin = { x: 0, y: 0 };
    if (this.model === 'goblin') {
      var pose = this.goblinPose(this.actorForNote(note), now);
      this._telOrigin.x = pose.x;
      this._telOrigin.y = pose.y - pose.r * .22;
      return this._telOrigin;
    }
    this._telOrigin.x = this.geom.cx;
    this._telOrigin.y = this.geom.cy;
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
    var gx = this.geom.cx, gy = this.geom.cy;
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

  BattleScene.prototype.drawAnchors = function (g, now) {
    var gx = this.geom.cx, gy = this.geom.cy;
    var R = this.geom.R, ar = this.geom.ar;
    var wonFade = this.won ? U.clamp01(1 - (now - this.victoryAt) / .6) : 1;
    for (var li = 0; li < Chart.LANE_ORDER.length; li++) {
      var laneId = Chart.LANE_ORDER[li];
      var lane = Chart.LANES[laneId];
      var a = this.geom.anchors[laneId];
      var flash = this.laneFlash[laneId];
      var col = lane.color;
      g.save();
      g.globalAlpha = wonFade;

      /* spoke */
      g.strokeStyle = U.rgba(col, .045 + flash * .1);
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(gx + (a.x - gx) * .15, gy + (a.y - gy) * .15);
      g.stroke();

      /* soft bed of light */
      g.save();
      g.globalCompositeOperation = 'lighter';
      U.softCircle(g, a.x, a.y, ar * (2.6 + flash * .5), col, .035 + flash * .07);
      g.restore();

      /* target circle */
      g.strokeStyle = U.rgba(col, .22 + flash * .5);
      g.lineWidth = 1.3 + flash * 1.4;
      g.beginPath(); g.arc(a.x, a.y, ar, 0, TAU); g.stroke();

      /* notched second ring */
      g.save();
      g.rotate(0);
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
        g.fillText(this.laneLabels && this.laneLabels[laneId] ? this.laneLabels[laneId] : lane.key.toUpperCase(), a.x, a.y + ar * .55);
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
    var ar = this.geom.ar;
    var gx = this.geom.cx, gy = this.geom.cy;
    for (var i = 0; i < this.active.length; i++) {
      var n = this.active[i];
      if (n.judged) continue;
      var p = (now - (n.time - n.approach)) / n.approach;
      if (p < -.02 || p > 1.12) continue;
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
      var near = U.clamp01((p - .82) / .18);
      var edge = n.ambush ? '#ff8a6a' : lane.color;

      /* trail into the target */
      var trail = g.createLinearGradient(sx, sy, a.x, a.y);
      trail.addColorStop(0, U.rgba(edge, 0));
      trail.addColorStop(1, U.rgba(edge, .18 + near * .25));
      g.strokeStyle = trail;
      g.lineWidth = 1 + near * 1.6 + (n.ambush ? .5 : 0);
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(a.x, a.y);
      g.stroke();

      /* approach ring */
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.strokeStyle = U.rgba(edge, .18 + .32 * (1 - Math.abs(pp - .5) * 1.2) + near * .2);
      g.lineWidth = n.ambush ? 2 : 1.4;
      g.beginPath();
      g.arc(a.x, a.y, ringR, 0, TAU);
      g.stroke();
      g.restore();

      /* a second fine ring close to the target circle */
      g.strokeStyle = U.rgba(edge, .12 + near * .25);
      g.lineWidth = .7;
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

      /* the beat sigil */
      g.save();
      g.globalAlpha = alpha;
      /* Per-lane gradients are cached: building one per note per frame is a
         steady allocation cost on low-end GPUs. */
      if (!this._noteGrad) this._noteGrad = {};
      var grad = this._noteGrad[n.lane];
      if (!grad) {
        grad = g.createLinearGradient(0, -1, 0, 1);
        grad.addColorStop(0, U.rgba(lane.color, .94));
        grad.addColorStop(.5, U.rgba(lane.deep, .9));
        grad.addColorStop(1, U.rgba(lane.deep, .65));
        this._noteGrad[n.lane] = grad;
      }
      var size = ar * (.5 + (n.accent ? .11 : 0) + near * .08);
      g.translate(sx, sy);
      g.rotate((n.accent ? now * .7 : 0) + Math.atan2(outwardY, outwardX) + PI / 2);
      g.scale(1, size);
      g.save();
      g.globalCompositeOperation = 'lighter';
      U.softCircle(g, 0, 0, size * 2.4, lane.color, .12 + near * .08);
      g.restore();
      g.fillStyle = grad;
      g.beginPath();
      /* diamond body */
      g.moveTo(0, -size);
      g.quadraticCurveTo(size * .86, -size * .2, size * .62, size * .5);
      g.quadraticCurveTo(0, size * .78, -size * .62, size * .5);
      g.quadraticCurveTo(-size * .86, -size * .2, 0, -size);
      g.closePath();
      g.fill();
      g.strokeStyle = U.rgba(edge, .75);
      g.lineWidth = n.ambush ? 1.8 : 1.2;
      g.stroke();
      /* inner sheen */
      g.fillStyle = 'rgba(255,255,255,.12)';
      g.beginPath();
      g.ellipse(-size * .18, -size * .3, size * .34, size * .18, -.7, 0, TAU);
      g.fill();
      /* undo the vertical scale before the glyph and halo are drawn */
      g.scale(1, 1 / size);
      /* arrow glyph */
      g.fillStyle = 'rgba(255,250,238,.92)';
      g.font = '600 ' + Math.round(size * .74) + 'px "Avenir Next", "Segoe UI", sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(lane.glyph, 0, 1);
      /* accent halo */
      if (n.accent) {
        g.strokeStyle = U.rgba(lane.color, .5);
        g.lineWidth = 1;
        U.drawStar(g, 0, 0, 6, size * 1.55, size * 1.12, now * .4);
        g.stroke();
      }
      if (n.ambush) {
        g.strokeStyle = U.rgba('#ff9a7a', .6);
        g.lineWidth = 1.1;
        U.drawStar(g, 0, 0, 8, size * 1.78, size * 1.4, -now * .55);
        g.stroke();
      }
      g.restore();

      /* hit point spark at the exact moment */
      if (p > .94 && p < 1.04) {
        g.save();
        g.globalCompositeOperation = 'lighter';
        U.softCircle(g, a.x, a.y, ar * (n.ambush ? 1.8 : 1.5), edge, n.ambush ? .2 : .14);
        g.restore();
      }
    }
  };

  BattleScene.prototype.drawLock = function (g, now) {
    var target = this.getTarget();
    if (!target) return;
    var pos = this.targetPosition(target);
    var r = (target.id === 'boss' ? this.geom.bossR : this.minionPos(target).r) * 1.35;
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
      var a = this.geom.anchors[wh.lane];
      var gx = this.geom.cx, gy = this.geom.cy;
      var mx = (gx + a.x) / 2 + Math.sin(wt * 6) * 30;
      var my = (gy + a.y) / 2;
      g.save();
      g.globalAlpha = (1 - wt) * .65;
      g.strokeStyle = '#57b38d';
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
      var shade = g.createRadialGradient(cx, cy, bubbleR * .45, cx, cy, bubbleR);
      shade.addColorStop(0, 'rgba(6,9,17,0)');
      shade.addColorStop(.72, 'rgba(6,9,17,.16)');
      shade.addColorStop(1, 'rgba(6,9,17,.62)');
      g.fillStyle = shade;
      g.fillRect(cx - bubbleR, cy - bubbleR, bubbleR * 2, bubbleR * 2);
    } else {
      g.fillStyle = 'rgba(8,14,24,.8)';
      g.beginPath(); g.arc(cx, cy, bubbleR, 0, TAU); g.fill();
      U.softCircle(g, cx, cy, bubbleR, '#8d79c8', .16);
    }
    g.restore();

    /* bubble rim and thread */
    g.save();
    g.globalCompositeOperation = 'lighter';
    U.softCircle(g, cx, cy, bubbleR * 1.6, '#8b9ec7', .05);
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
