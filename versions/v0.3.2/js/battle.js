/* ══════════════════════════════════════════════════════════════════════════
   BATTLE — the four-direction rhythm engine. Authored notes, real windows,
   a slime that splits, and a lock that matters.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var U = window.SYN.U;
  var Chart = window.SYN.Chart;
  var UI = window.SYN.UI;
  var Art = window.SYN.Art;
  var Enemies = window.SYN.Enemies;
  var Gear = window.SYN.Gear;
  var TAU = U.TAU, PI = U.PI;

  /* Active bindings are rebuilt from the player's input mode in app.js. */
  var KEY_TO_LANE = {};
  var LANE_KEYS = {};

  function setBindings(mode) {
    /* `auto` is a policy, not a layout: resolve it to the device's real
       controls before building a key map. Otherwise a fresh desktop player
       has an empty lane map and cannot play. */
    mode = U.resolveInputMode ? U.resolveInputMode(mode) : (mode === 'auto' ? (U.isTouch ? 'touch' : 'wasd') : mode);
    /* Touch is additive, never exclusive. A hybrid laptop that asks for the
       on-screen controls must still answer W/A/S/D + F, and an iPad with a
       keyboard must not go dead because its screen is the chosen surface. */
    if (mode === 'touch') mode = 'wasd';
    var def = (U.INPUT_MODES || {})[mode] || { lanes: {}, lock: [] };
    /* Clear in place: `SYN.BATTLE_KEYS` keeps a reference to these maps, and
       replacing them would leave that debug view permanently empty. */
    for (var oldKey in KEY_TO_LANE) delete KEY_TO_LANE[oldKey];
    for (var oldLane in LANE_KEYS) delete LANE_KEYS[oldLane];
    for (var code in (def.lanes || {})) {
      var lane = def.lanes[code];
      var key = code === 'ArrowUp' ? 'arrowup' : code === 'ArrowDown' ? 'arrowdown' :
        code === 'ArrowLeft' ? 'arrowleft' : code === 'ArrowRight' ? 'arrowright' : code.slice(-1).toLowerCase();
      /* The app sends physical codes (`keyi`, `arrowup`); the label map is
         keyed by the visible letter. Accept both so a missing e.code still
         falls back to e.key without losing the lane. */
      KEY_TO_LANE[key] = lane;
      KEY_TO_LANE[code.toLowerCase()] = lane;
      LANE_KEYS[lane] = key;
    }
    var lockCodes = (def.lock || []).map(function (c) { return c.toLowerCase(); });
    var lockKey = (def.lock || [])[0] || 'KeyF';
    var lockShort = lockKey === 'Space' ? 'space' : lockKey.slice(-1).toLowerCase();
    return {
      lane: KEY_TO_LANE, lanes: LANE_KEYS, lockKey: lockShort, lockCodes: lockCodes,
      isLock: function (key) { return lockCodes.indexOf(key) >= 0 || key === lockShort; }
    };
  }

  /* Fallback values for Enemy I. The live numbers are in `enemies.js`; these
     must match it so a missing encounter can never silently harden the first
     fight. Tuned to be clearable by a first-time player. */
  var BOSS_HP = 800;
  var MINION_HP = [140, 100];          /* split I, split II */
  var BOSS_SHIELD = .8;                /* damage kept while splinters live */
  /* A missed beat should sting and teach, not erase a run. The unguarded hit
     is still the expensive one; a broken block with Ward banked is cheaper. */
  var MISS_COST = { defense: 4, attack: 3, unguarded: 2 };
  /* Two hands throw twice as many beats at one core, so the co-op core is
     plated to keep the same fight length. The boss is still one boss: one
     HP pool, one shield, one death. */
  var COOP_HP_SCALE = 1.9;

  /* The starter kit is neutral by design: Enemy I's tuned balance must not
     move when the gear system is introduced. */
  var NEUTRAL_GEAR = {
    weapon: { dmg: 1, trail: '#cfc7b4', sparks: 0 },
    armour: { guard: 0, cut: 0 },
    charm: { energy: 0, mana: 0, mult: 0 }
  };

  function BattleScene(app, dream, encounter) {
    this.app = app;
    this.dream = dream || { id: 'darkknight', name: 'Dark Knight Fantasy', bpm: 112 };
    /* Issue #8: one scene, two hands. Each hand gets its own half of the
       screen, its own ring, its own authored beat stream and (since v0.3.2)
       its own lucid energy; both blades land on the same core. */
    this.coop = !!(window.SYN.Coop && window.SYN.Coop.enabled());
    this.sides = this.coop ? ['p1', 'p2'] : ['p1'];
    this.audio = window.SYN.audio;
    this.view = app.view;
    this.encounter = encounter || (Enemies && Enemies.byId('gloop'));
    this.enc = this.encounter || {};
    this.encId = this.enc.id || 'gloop';
    this.model = this.enc.model || 'slime';
    this.bpm = this.enc.bpm || this.dream.bpm || 112;
    this.spb = 60 / this.bpm;
    this.gear = Gear ? Gear.loadout() : NEUTRAL_GEAR;
    this.actorPositions = {};
    this._poses = {};
    this.maxHP = this.enc.bossHp || BOSS_HP;
    if (this.coop) this.maxHP = Math.round(this.maxHP * COOP_HP_SCALE);
    this.shieldFactor = this.enc.shield == null ? BOSS_SHIELD : this.enc.shield;
    /* Easier ranks open the ring wider; every window and catch radius below
       reads this, so the difficulty ladder is one number, not five. */
    this.windowScale = Chart.windowScaleFor ? Chart.windowScaleFor(this.enc.tier) : 1;
    /* The first three ranks are the tutorial road, not the wall. A missed
       beat still stings, but it costs roughly a third less energy there, so
       one shaky phrase cannot end a first run. */
    this.energyScale = (this.enc.tier || 0) <= 2 ? .65 : 1;
    this.boss = {
      id: 'boss',
      name: this.enc.bossName || this.enc.name || 'Sir Gloop',
      title: this.enc.title || 'the Moat Knight',
      hp: this.maxHP, maxHp: this.maxHP, boss: true, model: this.model
    };
    this.minions = [];
    this._aliveCache = null;
    this.targetId = 'boss';
    this.lastTargetCycleAt = -1;
    this._minionSeq = 0;

    this.energy = 100;
    /* Each hand has its own lucid energy in co-op; `energy` remains the solo
       bar and, in a pair, the healthier hand's value for legacy reads. */
    this.energyBySide = { p1: 100, p2: 100 };
    this.downBySide = { p1: false, p2: false };
    this.warned66BySide = { p1: false, p2: false };
    this.warned25BySide = { p1: false, p2: false };
    this.defense = 0;
    this.mana = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.counts = { perfect: 0, good: 0, nice: 0, miss: 0 };
    this.score = 0;
    this.mult = 1;
    this.kills = 0;
    this.waves = 0;
    this.splits = 0;

    this.comboHeal = 0;
    this.notes = [];
    this.active = [];
    this.noteNext = 0;
    this.timeline = null;
    this.section = null;
    this.phase = 'intro';
    this.t = 0;
    this.startAt = 0;
    this.useAudioClock = !!(this.audio.ctx && this.audio.ctx.state !== 'closed');
    this.clockOffset = 0;
    this.pauseWall = 0;

    this.laneFlash = { U: 0, D: 0, L: 0, R: 0 };
    this.laneFlashBySide = {
      p1: { U: 0, D: 0, L: 0, R: 0 },
      p2: { U: 0, D: 0, L: 0, R: 0 }
    };
    this.comboBySide = { p1: 0, p2: 0 };
    this.countsBySide = {
      p1: { perfect: 0, good: 0, nice: 0, miss: 0 },
      p2: { perfect: 0, good: 0, nice: 0, miss: 0 }
    };
    this.locks = {};
    this.particles = [];
    this.slashes = [];
    this.floaters = [];
    this.whips = [];
    this.rings = [];
    this.embers = [];
    this.shake = 0;
    this.flickerUntil = 0;
    this.hitFlash = 0;

    this.pointerState = null;

    this.paused = false;
    this.failing = false;
    this.failHandedOff = false;
    this.won = false;
    this.finished = false;
    this.loops = 0;
    this.failStill = null;
    this.failStarted = 0;
    this.failT = 0;
    this.victoryAt = 0;

    this.warned66 = false;
    this.warned25 = false;
    this.warningUntil = 0;
    this.wardNotified = false;
    this.manaNotified = false;
    this.ambushShown = 0;
    this.lastHeart = 0;
    this.lastWarningText = null;
    this.shieldNoticeAt = 0;
    this.lastResourceMsgAt = 0;
    this._minionRailDirty = true;
    this.minionFills = {};
    this.geom = null;
    this.geoms = null;
    this.frame = 0;
    this._railHandler = null;

  }

  BattleScene.prototype.now = function () {
    if (this.useAudioClock && this.audio.ctx && this.audio.ctx.state !== 'closed') return this.audio.ctx.currentTime;
    return performance.now() / 1000 + this.clockOffset;
  };

  /* The on-screen key caps show whatever layout the player picked. */
  BattleScene.prototype.applyKeyLabels = function () {
    if (!this.keyEls) {
      this.keyEls = {};
      U.$qa('#screen-battle [data-key]').forEach(function (el) {
        this.keyEls[el.getAttribute('data-key')] = el;
      }, this);
    }
    if (!this.laneEls) {
      this.laneEls = {};
      U.$qa('#screen-battle [data-lane]').forEach(function (el) {
        this.laneEls[el.getAttribute('data-lane')] = el;
      }, this);
    }
    var hint = document.querySelector('#lock-panel .lock-hint');
    var fEl = this.keyEls.F;
    if (this.coop) {
      /* The bottom key row belongs to one layout; a split fight has two. The
         rings carry their own caps, and the legend names both hands. */
      for (var laneC in this.laneEls) this.laneEls[laneC].textContent = this.laneLabelFor('p1', laneC);
      if (fEl) fEl.textContent = 'F';
      if (hint) hint.innerHTML = 'Tap <kbd>LOCK</kbd> · <kbd>F</kbd> left hand · <kbd>H</kbd> right hand';
      return;
    }
    for (var lane in LANE_KEYS) {
      var el = this.laneEls[lane];
      if (el) el.textContent = this.keyLabelFor(lane);
    }
    var lockLabel = (this.bindings && this.bindings.lockKey === 'space') ? '␣' : (this.bindings ? this.bindings.lockKey.toUpperCase() : 'F');
    if (fEl) fEl.textContent = lockLabel;
    if (hint) {
      hint.innerHTML = 'Tap <kbd>LOCK</kbd> or <kbd>' + lockLabel + '</kbd> to cycle · hold to return';
    }
  };

  /* The cap printed inside a lane's ring. In co-op each half prints its own
     hand's letters, so W and I never stand for the same circle. */
  BattleScene.prototype.laneLabelFor = function (side, lane) {
    if (this.coop) {
      var Coop = window.SYN.Coop;
      if (Coop && Coop.enabled() && side) {
        var code = Coop.lanesFor(side)[lane];
        if (code) return Coop.prettyCode(code);
      }
    }
    if (this.laneLabels && this.laneLabels[lane]) return this.laneLabels[lane];
    return Chart.LANES[lane] && Chart.LANES[lane].key ? Chart.LANES[lane].key.toUpperCase() : String(lane);
  };

  BattleScene.prototype.resetInputState = function () {
    this.pointerState = null;
    this.pointerStates = { p1: null, p2: null };
    this.locks = {};
    if (this.keyEls) {
      for (var k in this.keyEls) this.keyEls[k].classList.remove('is-down');
    }
    if (this.laneEls) {
      for (var l in this.laneEls) this.laneEls[l].classList.remove('is-down');
    }
    if (this.hud && this.hud.touchLock) this.hud.touchLock.classList.remove('is-held');
  };

  BattleScene.prototype.enter = function () {
    /* Co-op is chosen before the descent; re-read it before geometry, key
       labels or notes are built so the scene cannot keep a stale layout. */
    this.coop = !!(window.SYN.Coop && window.SYN.Coop.enabled());
    this.sides = this.coop ? ['p1', 'p2'] : ['p1'];
    this.maxHP = Math.round((this.enc.bossHp || BOSS_HP) * (this.coop ? COOP_HP_SCALE : 1));
    this.view = this.app.view;
    UI.showScreen('battle');
    /* The seam, the legend and the two judges follow the scene's actual
       layout, not whatever the menu last painted. */
    if (UI.syncCoopCopy) UI.syncCoopCopy();
    var battleEl = U.$id('screen-battle');
    if (battleEl) battleEl.classList.remove('is-failing', 'is-breathe', 'is-won');
    document.body.classList.remove('is-breathing');
    this.cacheHud();
    this.computeGeometry();
    this.bindRail();
    this.seedEmbers();
    /* New run: never inherit splinter chips or held key styling. */
    if (this.hud.minionRail) {
      this.hud.minionRail.innerHTML = '';
      this.minionFills = {};
      this._minionRailDirty = true;
    }
    this.applyInputMode();
    this.applyKeyLabels();
    if (UI.syncInputUI) UI.syncInputUI();
    this.resetInputState();
    this.energy = 100;
    this.energyBySide = { p1: 100, p2: 100 };
    this.downBySide = { p1: false, p2: false };
    this.warned66BySide = { p1: false, p2: false };
    this.warned25BySide = { p1: false, p2: false };
    this.defense = 0;
    this.mana = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.comboHeal = 0;
    this.comboBySide = { p1: 0, p2: 0 };
    this.counts = { perfect: 0, good: 0, nice: 0, miss: 0 };
    this.countsBySide = {
      p1: { perfect: 0, good: 0, nice: 0, miss: 0 },
      p2: { perfect: 0, good: 0, nice: 0, miss: 0 }
    };
    this.laneFlash = { U: 0, D: 0, L: 0, R: 0 };
    this.laneFlashBySide = {
      p1: { U: 0, D: 0, L: 0, R: 0 },
      p2: { U: 0, D: 0, L: 0, R: 0 }
    };
    this.locks = {};
    this.score = 0;
    this.mult = 1;
    this.kills = 0;
    this.waves = 0;
    this.splits = 0;
    this.boss.hp = this.maxHP;
    this.boss.maxHp = this.maxHP;
    this.minions = [];
    this._aliveCache = null;
    this._minionSeq = 0;
    this.targetId = 'boss';
    this.lastTargetCycleAt = -1;
    this.paused = false;
    this.failing = false;
    this.won = false;
    this.finished = false;
    this.loops = 0;
    this.warned66 = false;
    this.warned25 = false;
    this.wardNotified = false;
    this.manaNotified = false;
    this.ambushShown = 0;
    this.actorPositions = {};
    this._poses = {};
    this.gear = Gear ? Gear.loadout() : NEUTRAL_GEAR;
    this.active = [];
    this.particles = [];
    this.slashes = [];
    this.floaters = [];
    this.whips = [];
    this.rings = [];
    this.shake = 0;
    this.failT = 0;
    this.failStill = null;
    this.section = null;
    this.phase = 'intro';
    this.lastPulseBeat = -1;
    this.audio.intensity = 0;
    this.audio.unlock();
    this.useAudioClock = !!(this.audio.ctx && this.audio.ctx.state !== 'closed');
    this.clockOffset = 0;
    this.startAt = 0;
    if (this.enc.lackeys && this.enc.lackeys.length) this.spawnPack();
    this.syncHUD(true);
    this.startTimeline();
    this.audio.setFilter(16000, .2);
    this.audio.setMusicScale(1, .4);
    UI.callout(this.enc.introTitle || 'SIR GLOOP', this.enc.introSub || 'The Moat Knight rises. Read the ring.', 'defense', 1500);
    this.audio.sfx(this.enc.introSfx || 'bossLine');
    this.audio.sfx('level');
    this.audio.sfx('ignite', { gain: .8 });
    this.clearBattleChrome();
    this.live('Battle begins. Defend on the ring, then strike when ' + (this.boss.name || 'the enemy') + ' pauses.');
    var tipText = this.enc.patternHint
      ? (this.enc.patternName ? this.enc.patternName + ' — ' : '') + this.enc.patternHint
      : '';
    if (this.enc.resourceTip) tipText += (tipText ? ' ' : '') + this.enc.resourceTip;
    if (U.isTouch) {
      tipText = (tipText ? tipText + ' ' : '') +
        'Swipe toward a lane — or tap its target ring. LOCK cycles targets; hold to snap back.';
    } else if (U.inputMode === 'ijkl') {
      tipText = (tipText ? tipText + ' ' : '') + 'IJKL strike · H locks. Change controls any time in Settings.';
    }
    if (this.coop) {
      tipText = 'Split screen: left W/A/S/D + F, right I/J/K/L + H, each with its own ring and its own lucid energy. If one hand falls, the other fights the same core.';
    }
    if (tipText) UI.toast(tipText, 5600);
  };

  /* Two underlings on the bridge, from the first beat. They are not a split:
     they are the pack, and the chief is guarded while either one breathes. */
  BattleScene.prototype.spawnPack = function () {
    var enc = this.enc;
    var lackeys = enc.lackeys || [];
    if (!lackeys.length) return;
    var hp = Math.round((enc.lackeyHp || 300) * (this.coop ? COOP_HP_SCALE : 1));
    var now = this.now();
    for (var i = 0; i < lackeys.length; i++) {
      var n = i + 1;
      this.minions.push({
        id: 'm' + n,
        name: lackeys[i].name || ('Goblin ' + n),
        label: lackeys[i].label || lackeys[i].name || ('Goblin ' + n),
        hp: hp, maxHp: hp,
        slot: i,
        bornAt: now - 2,
        bob: i * 2.1
      });
    }
    this._minionSeq = lackeys.length;
    this._aliveCache = null;
    this._minionRailDirty = true;
    this.autoTargetShield();
    this.syncMinions();
    this.syncLock();
  };

  BattleScene.prototype.startTimeline = function () {
    var start;
    if (this.useAudioClock && this.audio.ctx) {
      start = this.audio.playScene('battle', {
        bpm: this.bpm, variant: this.enc.audioVariant || null,
        startAt: this.audio.now() + 1.45
      });
      if (!start) start = this.audio.now() + 1.45;
    } else {
      start = performance.now() / 1000 + this.clockOffset + 1.45;
    }
    this.startAt = start;
    this.timeline = Chart.buildTimeline({ bpm: this.bpm, cycles: 40, chart: this.enc.chart || 'slime' });
    /* Each hand reads the same authored song, but on its own ring: every
       beat is copied per hand, with its own judgment and its own `side`.
       No note is ever shared, so one hand can never steal the other's press. */
    var authored = this.timeline.notes;
    var streams = this.coop ? this.sides : ['p1'];
    this.notes = [];
    for (var ai = 0; ai < authored.length; ai++) {
      for (var st = 0; st < streams.length; st++) {
        this.notes.push(this.noteFromAuthored(authored[ai], streams[st], ai));
      }
    }
    this.noteNext = 0;
    this.active = [];
    this.section = null;
    this.phase = 'intro';
    this.t = 0;
    this.lastBeat = -2;
    this.lastPulseBeat = -1;
  };

  /* One authored beat becomes one hand's beat. In co-op the note id carries
     the side so a chord's mate and a splinter's late beat can never answer
     for the other hand. */
  BattleScene.prototype.noteFromAuthored = function (n, side, index) {
    var tag = this.coop ? '@' + side : '';
    return {
      beat: n.beat, lane: n.lane, kind: n.kind, approach: n.approach, accent: n.accent,
      ambush: !!n.ambush, who: n.who == null ? 0 : n.who,
      source: n.source || ((n.who || 0) > 0 ? 'minion' : 'boss'),
      chord: !!n.chord, chordId: n.chordId || null,
      chordMate: n.chordMate == null ? null : String(n.chordMate) + tag,
      chordSize: n.chordSize || 1,
      /* `source` is the single owner marker; `who` only selects which
         living minion throws it. A lackey's beat is a bigger, softer
         circle than the chief's. */
      forgive: n.forgive || (n.source === 'minion' ? 1.12 : 1),
      splinter: !!n.splinter,
      section: n.section, tier: n.tier,
      noteId: String(n.noteId == null ? 'n' + index : n.noteId) + tag,
      side: side,
      time: this.startAt + n.beat * this.spb,
      judged: false, result: null, judgedAt: 0, missAt: 0, alpha: 1, pulse: 0
    };
  };

  BattleScene.prototype.cacheHud = function () {
    var g = U.$id.bind(null);
    this.hud = {
      energyValue: g('energy-value'), energyFill: g('energy-fill'), energyState: g('energy-state'),
      energyValueP1: g('energy-value-p1'), energyFillP1: g('energy-fill-p1'),
      energyStateP1: g('energy-state-p1'), coopEnergyP1: g('coop-energy-p1'),
      energyValueP2: g('energy-value-p2'), energyFillP2: g('energy-fill-p2'),
      energyStateP2: g('energy-state-p2'), coopEnergyP2: g('coop-energy-p2'),
      defenseValue: g('defense-value'), defenseFill: g('defense-fill'),
      manaFill: g('mana-fill'), manaValue: g('mana-value'),
      manaRow: g('mana-row'), bossName: g('boss-name'), bossTitle: g('boss-title'),
      bossFill: g('boss-fill'), bossHp: g('boss-hp'), bossShield: g('boss-shield'),
      bossSplits: g('boss-splits'), bossSplitsLabel: g('boss-splits-label'),
      bossKicker: g('boss-kicker'), minionRail: g('minion-rail'),
      phaseName: g('phase-name'), phaseBeat: g('phase-beat'), phasePips: g('phase-pips'),
      phasePanel: document.querySelector('.phase-panel'),
      comboValue: g('combo-value'), comboWrap: g('combo-wrap'), comboMult: g('combo-mult'),
      lockName: g('lock-name'), lockPanel: g('lock-panel'),
      judge: g('judge'), warning: g('warning'), warningEdge: g('warning-edge'),
      screen: g('screen-battle'), battleScreen: g('screen-battle'),
      touchLock: g('btn-touch-lock'), pause: g('btn-pause')
    };
    if (!this.keyEls) {
      this.keyEls = {};
      U.$qa('#screen-battle [data-key]').forEach(function (el) {
        this.keyEls[el.getAttribute('data-key')] = el;
      }, this);
    }
  };

  BattleScene.prototype.clearBattleChrome = function () {
    if (this.hud) {
      if (this.hud.warning) this.hud.warning.classList.remove('is-on', 'is-critical');
      if (this.hud.warningEdge) this.hud.warningEdge.classList.remove('is-on');
    }
    var w = U.$id('warning-edge');
    if (w) w.classList.remove('is-on');
  };

  BattleScene.prototype.bindRail = function () {
    var rail = this.hud && this.hud.minionRail;
    if (!rail) return;
    if (this._railHandler) rail.removeEventListener('click', this._railHandler);
    var self = this;
    this._railHandler = function (e) {
      var chip = e.target.closest('.minion-chip');
      if (!chip) return;
      var id = chip.getAttribute('data-target');
      if (!id) return;
      if (self.minions.some(function (m) { return m.id === id && m.hp > 0; })) {
        self.targetId = id;
        self.audio.sfx('lock');
        self.flashLock();
        self.syncLock();
      }
    };
    rail.addEventListener('click', this._railHandler);
  };

  BattleScene.prototype.computeGeometry = function () {
    var v = this.view;
    var w = v.w, h = v.h;
    /* Split screen: each hand owns a full ring in its own half, and the same
       core is drawn at the centre of both. The rings never overlap, so two
       people can read their own beats without sharing a lane. */
    if (this.coop) {
      var half = w / 2;
      var compactC = half < 390 || h < 660;
      var cyC = h * .54 + (compactC ? 12 : 0);
      var RC = U.clamp(Math.min(half, h) * .235, 52, 166);
      var arC = U.clamp(RC * .23, 16, 38);
      var bossRC = U.clamp(Math.min(half, h) * .105, 26, 72);
      var geomsC = {};
      for (var si = 0; si < 2; si++) {
        var sideC = si ? 'p2' : 'p1';
        var cxC = si ? w * .75 : w * .25;
        geomsC[sideC] = {
          cx: cxC, cy: cyC, R: RC, ar: arC, bossR: bossRC, half: half, w: w, h: h,
          anchors: {
            U: { x: cxC, y: cyC - RC, angle: -PI / 2 },
            D: { x: cxC, y: cyC + RC, angle: PI / 2 },
            L: { x: cxC - RC, y: cyC, angle: PI },
            R: { x: cxC + RC, y: cyC, angle: 0 }
          }
        };
      }
      this.geoms = geomsC;
      this.geom = geomsC.p1;
      /* Screen-space gradients belong to one half; never reuse them across. */
      this._laneGlow = null;
      this._arenaHalo = null;
      return;
    }
    this.geoms = null;
    /* Short phones need the ring below the stacked HUD; otherwise the Up
       anchor sits under the boss panel. */
    var compact = w < 390 || h < 660;
    /* The sigil starts 2.25 ring-radii outside its anchor, so the whole travel
       envelope has to clear the stacked HUD, not just the anchor. */
    var cy = h * .515 + (compact ? (w < 340 ? 44 : 20) : 0);
    var R = U.clamp(Math.min(w, h) * .225, compact ? 80 : 94, 216);
    var ar = U.clamp(R * .225, 22, 42);
    var bossR = U.clamp(Math.min(w, h) * .102, 42, 82);
    var anchors = {
      U: { x: w / 2, y: cy - R, angle: -PI / 2 },
      D: { x: w / 2, y: cy + R, angle: PI / 2 },
      L: { x: w / 2 - R, y: cy, angle: PI },
      R: { x: w / 2 + R, y: cy, angle: 0 }
    };
    this.geom = { cx: w / 2, cy: cy, R: R, ar: ar, bossR: bossR, anchors: anchors, w: w, h: h };
    /* Screen-space gradients made for the old anchors must not survive a resize. */
    this._laneGlow = null;
    this._arenaHalo = null;
  };

  /* One geometry per hand in co-op; the solo arena otherwise. */
  BattleScene.prototype.geomFor = function (side) {
    if (this.coop && side && this.geoms && this.geoms[side]) return this.geoms[side];
    return this.geom;
  };
  BattleScene.prototype.flashFor = function (side) {
    if (!this.laneFlashBySide) return this.laneFlash;
    if (this.coop && side && this.laneFlashBySide[side]) return this.laneFlashBySide[side];
    return this.laneFlash;
  };
  /* A banner that belongs to the pair, not to one half. */
  BattleScene.prototype.stageCenter = function () {
    if (!this.coop) return { x: this.geom.cx, y: this.geom.cy };
    return { x: this.view.w / 2, y: this.geom.cy };
  };

  /* ── lucid energy, one bar per hand ──────────────────────────────────────
     The boss is shared; the dreamer is not. Every energy read and write in a
     split fight names its hand, so one bad phrase can only take the hand
     that played it. `energy` stays the solo bar (and the healthier hand's
     value) for the HUD, results and any older call path. */
  BattleScene.prototype.energyOf = function (side) {
    if (this.coop && side && this.energyBySide) {
      var v = this.energyBySide[side];
      return v == null ? 100 : v;
    }
    return this.energy;
  };

  BattleScene.prototype.setEnergy = function (side, value) {
    value = U.clamp(value, 0, 100);
    if (this.coop && side) {
      if (!this.energyBySide) this.energyBySide = { p1: 100, p2: 100 };
      this.energyBySide[side] = value;
      this.energy = Math.max(this.energyBySide.p1 || 0, this.energyBySide.p2 || 0);
      if (!this.warned66BySide) this.warned66BySide = { p1: false, p2: false };
      if (!this.warned25BySide) this.warned25BySide = { p1: false, p2: false };
      if (value > 66) this.warned66BySide[side] = false;
      if (value > 25) this.warned25BySide[side] = false;
    } else {
      this.energy = value;
      if (this.energy > 66) this.warned66 = false;
      if (this.energy > 25) this.warned25 = false;
    }
    /* A critical hand that heals past 25 must not leave the banner pinned at
       Infinity. */
    if (value > 25 && this.warningUntil === Infinity) this.warningUntil = 0;
    return value;
  };

  BattleScene.prototype.isDown = function (side) {
    return !!(this.coop && side && this.downBySide && this.downBySide[side]);
  };

  BattleScene.prototype.activeSides = function () {
    if (!this.coop) return ['p1'];
    return this.sides.filter(function (s) { return !this.downBySide[s]; }, this);
  };

  BattleScene.prototype.resize = function () {
    this.view = this.app.view;
    this.computeGeometry();
    /* Ember density follows quality, so a live downgrade takes effect at once. */
    if (this.embers.length) this.seedEmbers();
  };

  /* Called by the app when automatic quality steps down mid-battle. */
  BattleScene.prototype.onQualityChange = function () {
    this.seedEmbers();
  };

  BattleScene.prototype.seedEmbers = function () {
    var v = this.view;
    var rng = U.mulberry32(991);
    this.embers = [];
    var lv = U.QUALITY_LEVELS[U.quality] || U.QUALITY_LEVELS.high;
    var count = Math.round((v.w < 700 ? 28 : 44) * (U.isTouch ? .8 : 1) * lv.embers);
    for (var i = 0; i < count; i++) {
      this.embers.push({
        x: rng() * v.w,
        y: rng() * v.h,
        vy: -(5 + rng() * 17),
        vx: (rng() - .5) * 8,
        r: .5 + rng() * 1.8,
        phase: rng() * TAU,
        alpha: .06 + rng() * .22
      });
    }
  };

  /* ── the clock / main update ─────────────────────────────────────────── */
  BattleScene.prototype.update = function (dt) {
    this.t += dt;
    this.frame++;
    this.updateAmbient(dt);
    if (this.paused) return;
    var now = this.now();
    /* Shared decay, so the victory freeze does not leave the arena shaking. */
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 28);
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt * 2.6);
    if (this.flickerUntil && now > this.flickerUntil) this.flickerUntil = 0;
    if (this.failing) {
      this.updateFail(dt);
      this.updateEffects(dt);
      return;
    }
    if (this.won) {
      this.updateEffects(dt);
      if (!this.resultsShown && now - this.victoryAt > 1.5) {
        this.showResults();
      }
      return;
    }
    if (this.finished) {
      this.updateEffects(dt);
      return;
    }
    var beat = (now - this.startAt) / this.spb;
    /* The authored chart has an outro. Never let a patient defender stand in
       a silent arena after it: the dream loops with boss HP intact. */
    if (this.timeline && beat > this.timeline.totalBeats + 1.5) {
      this.loops++;
      this.startTimeline();
      this.restoreSplinterNotes();
      this.syncHUD(true);
      UI.callout('THE DREAM TURNS', this.enc.loopSub || 'The dream reprises. The song is not finished with you.', 'defense', 1600);
      return;
    }
    var sec = Chart.sectionAtBeat(this.timeline, Math.max(0, beat));
    if (!this.section || sec.index !== this.section.index) this.onSection(sec);
    this.lastBeat = beat;
    /* One quiet tick on every beat, from the first bar. It is the same clock
       the notes use, so it cannot drift from the music. */
    var pulseBeat = Math.floor(beat);
    if (pulseBeat !== this.lastPulseBeat && beat >= 0) {
      this.lastPulseBeat = pulseBeat;
      if (UI.settings.beatGuide !== false) this.audio.sfx('beat', { gain: .35 });
    }

    this.activateNotes(now);
    this.announceAmbushes(now);
    this.announceChords(now);
    this.announceUnderlings(now);
    this.autoMiss(now);
    this.syncHUD();
    this.syncLock();
    this.updateWarning(now);
    this.updateEffects(dt);
    for (var lane in this.laneFlash) this.laneFlash[lane] = Math.max(0, this.laneFlash[lane] - dt * 4.5);
    if (this.laneFlashBySide) {
      for (var fs = 0; fs < 2; fs++) {
        var fmap = this.laneFlashBySide[fs ? 'p2' : 'p1'];
        for (var fl in fmap) fmap[fl] = Math.max(0, fmap[fl] - dt * 4.5);
      }
    }
  };

  BattleScene.prototype.updateAmbient = function (dt) {
    var v = this.view;
    for (var i = 0; i < this.embers.length; i++) {
      var e = this.embers[i];
      e.x += e.vx * dt + Math.sin(this.t * .5 + e.phase) * dt * 4;
      e.y += e.vy * dt;
      if (e.y < -8) { e.y = v.h + 8; e.x = Math.random() * v.w; }
      if (e.x < -8) e.x = v.w + 8;
      if (e.x > v.w + 8) e.x = -8;
    }
  };

  BattleScene.prototype.onSection = function (sec) {
    this.section = sec;
    this.phase = sec.type;
    this.audio.intensity = sec.type === 'attack' ? 1 : 0;
    if (this.hud && this.hud.phasePips) {
      var pips = '';
      for (var i = 0; i < 8; i++) pips += '<i class="' + (sec.type === 'attack' ? 'attack' : '') + '"></i>';
      this.hud.phasePips.innerHTML = pips;
    }
    if (sec.type === 'defense') {
      UI.callout('DEFENSE', this.enc.defenseSub || 'Block the four sides. Build Defence and Mana.', 'defense', 1700);
      this.audio.sfx('level');
    } else if (sec.type === 'attack') {
      UI.callout('ATTACK', this.enc.attackSub || 'The slime is open. Answer in kind.', 'attack', 1700);
      this.audio.sfx('level');
    }
  };

  /* An ambush pair is authored as two fast beats. The sting and the lane
     flare fire once per pair, not once per note, and never pretend the beat
     is slower than it is. */
  BattleScene.prototype.announceAmbushes = function (now) {
    if (this.model !== 'goblin') return;
    for (var i = 0; i < this.active.length; i++) {
      var n = this.active[i];
      if (!n.ambush || n.called || n.judged) continue;
      if (now < n.time - n.approach * .62) continue;
      n.called = true;
      if (now - this.ambushShown < .28) continue;
      this.ambushShown = now;
      var a = this.geomFor(n.side).anchors[n.lane];
      this.floaters.push({
        x: a.x, y: a.y - this.geomFor(n.side).ar * 1.75, text: 'AMBUSH', color: '#ff9a7a',
        life: .8, max: .8, size: 10, vy: -15
      });
      this.audio.sfx('ambush', { gain: .7 });
      this.shake = Math.max(this.shake, 2.5);
    }
  };

  /* A chord is two lanes on one instant. Announce it once, at the midpoint
     between the two anchors, and give it its own two-tone call — the player
     should hear "together" before they have to press it. */
  BattleScene.prototype.announceChords = function (now) {
    for (var i = 0; i < this.active.length; i++) {
      var n = this.active[i];
      if (!n.chord || n.chordCalled || n.judged) continue;
      if (now < n.time - n.approach * .58) continue;
      for (var j = 0; j < this.active.length; j++) {
        if (this.active[j].side === n.side && this.active[j].chordId === n.chordId) this.active[j].chordCalled = true;
      }
      this.audio.sfx('chordCall', { gain: .55 });
      var geom = this.geomFor(n.side);
      var a = geom.anchors[n.lane];
      var mate = null;
      for (var k = 0; k < this.active.length; k++) {
        if (this.active[k].side === n.side && this.active[k].noteId === n.chordMate) { mate = this.active[k]; break; }
      }
      var b = mate ? geom.anchors[mate.lane] : a;
      this.floaters.push({
        x: (a.x + b.x) / 2,
        y: (a.y + b.y) / 2 - (mate ? geom.ar * .4 : geom.ar * 1.4),
        text: 'TOGETHER ×2', color: '#ffe9c2', life: .8, max: .8, size: 9, vy: -12
      });
    }
  };

  /* Underling throws get their own soft double-tick. The boss's beat keeps
     the warm block voice; the small hands are colder and higher. */
  BattleScene.prototype.announceUnderlings = function (now) {
    for (var i = 0; i < this.active.length; i++) {
      var n = this.active[i];
      if (!this.isUnderlingNote(n) || n.underlingCalled || n.judged) continue;
      if (now < n.time - n.approach * .66) continue;
      n.underlingCalled = true;
      /* A chord of two underling notes is one small gesture, not two
         overlapping cues. */
      if (this._underlingSfxAt && now - this._underlingSfxAt < .12) continue;
      this._underlingSfxAt = now;
      this.audio.sfx('underling', { gain: .32, pitch: 1 + ((n.who || 1) % 3) * .05 });
    }
  };

  BattleScene.prototype.activateNotes = function (now) {
    while (this.noteNext < this.notes.length && this.notes[this.noteNext].time - 2.3 <= now) {
      var nextNote = this.notes[this.noteNext];
      /* A fallen hand's stream is retired without a miss: it never reaches
         the surviving hand's ring and never costs the pair a point. */
      if (this.coop && nextNote.side && this.isDown(nextNote.side)) {
        nextNote.judged = true;
        nextNote.result = 'down';
      } else {
        this.active.push(nextNote);
      }
      this.noteNext++;
    }
    /* drop long-dead visual notes */
    if (this.active.length > 3) {
      var keep = [];
      for (var i = 0; i < this.active.length; i++) {
        var n = this.active[i];
        if (!n.judged || now < n.judgedAt + 1.0) keep.push(n);
        else if (now < n.time + 1.75) keep.push(n);
      }
      this.active = keep;
    }
  };

  BattleScene.prototype.inputTime = function () {
    return this.now() - UI.settings.offset / 1000;
  };

  BattleScene.prototype.findNote = function (lane, time, side) {
    var best = null, bestD = Infinity;
    for (var i = 0; i < this.active.length; i++) {
      var n = this.active[i];
      if (n.judged || n.lane !== lane) continue;
      /* In co-op the same lane exists on both rings, so the hand's own
         stream is part of the note's identity. */
      if (this.coop && side && n.side !== side) continue;
      var catchRange = Chart.noteWindows(n, this.windowScale).miss / 1000;
      var d = Math.abs(n.time - time);
      if (d <= catchRange && d < bestD) { best = n; bestD = d; }
    }
    return best;
  };

  /* Each hand's streak is its own in co-op; the HUD shows the hotter of the
     two so neither hand's clean phrase is erased by the other's miss. */
  BattleScene.prototype.bumpCombo = function (side) {
    var c;
    if (this.coop && side) {
      this.comboBySide[side] = (this.comboBySide[side] || 0) + 1;
      c = this.comboBySide[side];
      this.combo = Math.max(this.comboBySide.p1 || 0, this.comboBySide.p2 || 0);
    } else {
      c = ++this.combo;
    }
    if (c > this.maxCombo) this.maxCombo = c;
    return c;
  };
  BattleScene.prototype.dropCombo = function (side) {
    if (this.coop && side) this.comboBySide[side] = 0;
    else this.combo = 0;
    if (this.coop) this.combo = Math.max(this.comboBySide.p1 || 0, this.comboBySide.p2 || 0);
  };

  BattleScene.prototype.handleLane = function (lane, side) {
    if (this.paused || this.failing || this.finished || this.won) return;
    /* A hand that has fallen has no ring left to answer. Its keys go inert
       here rather than turning into ghost taps against its partner. */
    if (this.coop && side && this.isDown(side)) return;
    var now = this.now();
    this.flashFor(side)[lane] = 1;
    var note = this.findNote(lane, this.inputTime(), side);
    if (!note) {
      this.ghostPenalty(lane, side);
      return;
    }
    var mine = side || note.side || 'p1';
    var delta = (this.inputTime() - note.time) * 1000;
    var win = Chart.judgeOffset(delta, Chart.noteWindows(note, this.windowScale).scale);
    if (!win) {
      /* Inside the catch radius but outside every window: this is a real
         mistimed beat, so let missNote see it while it is still unjudged. */
      this.missNote(note, false);
      return;
    }
    note.judged = true;
    note.judgedAt = now;
    note.delta = delta;
    note.result = win.id;
    this.counts[win.id]++;
    if (this.coop) this.countsBySide[mine][win.id]++;
    var combo = this.bumpCombo(mine);
    this.score += Math.round((win.score + Math.min(220, combo * 2)) * this.mult);
    UI.judge(win.name, win.id, this.coop ? mine : null);
    this.audio.sfx(win.id === 'perfect' ? 'perfect' : win.id === 'good' ? 'good' : 'nice', {
      pitch: 1 + Math.min(combo, 18) * .008
    });
    this.audio.sfx(win.id === 'perfect' ? 'block' : 'blockWeak', { gain: win.id === 'perfect' ? .8 : .5 });
    this.weaponSfx(lane, win.id === 'perfect');
    this.comboEnergy(mine);
    this.laneHitEffect(lane, win, note);
    if (note.kind === 'defense') {
      this.gainDefense(win, lane, mine);
    } else {
      this.strike(note, win);
    }
    this.syncHUD();
  };

  /* Every lane carries its own blade: a different voice per direction, so a
     clean note sounds like the weapon that made it. */
  BattleScene.prototype.weaponSfx = function (lane, perfect) {
    var id = lane === 'U' ? 'bladeUp' : lane === 'D' ? 'bladeDown' : lane === 'L' ? 'bladeLeft' : 'bladeRight';
    this.audio.sfx(id, { gain: perfect ? .9 : .62, pitch: perfect ? 1 : .94 });
  };

  /* Misses hurt less than a whole bar. A clean streak gives energy back. */
  BattleScene.prototype.comboEnergy = function (side) {
    var combo = this.coop && side ? (this.comboBySide[side] || 0) : this.combo;
    if (combo < 8 || combo % 8 !== 0) return;
    if (this.coop && side && this.isDown(side)) return;
    this.setEnergy(side, this.energyOf(side) + 2);
    var cg = this.geomFor(side);
    var a = cg.anchors.U;
    this.floaters.push({
      x: a.x, y: a.y - cg.ar - 10, text: 'FLOW +2', color: '#bfe7c9',
      life: .9, max: .9, size: 10, vy: -20
    });
  };

  BattleScene.prototype.gainDefense = function (win, lane, side) {
    var armor = this.gear.armour || {};
    var charm = this.gear.charm || {};
    var defenseGain = (win.id === 'perfect' ? 10 : win.id === 'good' ? 6 : 3) + (armor.guard || 0);
    var manaGain = (win.id === 'perfect' ? 14 : win.id === 'good' ? 9 : 4) + (charm.mana || 0);
    var wasDefense = this.defense;
    var wasMana = this.mana;
    this.defense = U.clamp(this.defense + defenseGain, 0, 100);
    this.mana = U.clamp(this.mana + manaGain, 0, 100);
    this.hitFlash = Math.max(this.hitFlash, win.id === 'perfect' ? .3 : .15);
    var geom = this.geomFor(side);
    var a = geom.anchors[lane];
    this.rings.push({
      x: a.x, y: a.y, r: geom.ar, to: geom.ar * 2.5,
      life: .5, max: .5, color: Chart.LANES[lane].color, width: 2
    });
    /* Crossing a threshold is the moment the resource needs to speak. */
    if (this.defense >= 100 && wasDefense < 100 && !this.wardNotified) {
      this.wardNotified = true;
      var mid = this.stageCenter();
      this.floaters.push({
        x: mid.x, y: mid.y - geom.bossR - 22,
        text: 'WARD FULL · NEXT BREAK ABSORBED', color: '#cfeaff', life: 1.5, max: 1.5, size: 10, vy: -10
      });
      this.audio.sfx('level', { gain: .6 });
    } else if (this.defense < 100) {
      this.wardNotified = false;
    }
    if (this.mana >= 100 && wasMana < 100 && !this.manaNotified) {
      this.manaNotified = true;
      var midM = this.stageCenter();
      this.floaters.push({
        x: midM.x, y: midM.y - geom.bossR - 40,
        text: 'LUCENT WAVE READY', color: '#ffe3a8', life: 1.4, max: 1.4, size: 10, vy: -10
      });
    } else if (this.mana < 100) {
      this.manaNotified = false;
    }
  };

  BattleScene.prototype.strike = function (note, win) {
    var lane = note.lane;
    var side = note.side;
    var geom = this.geomFor(side);
    var target = this.getTarget();
    var targetPos = this.targetPosition(target, side);
    var base = win.damage;
    var weapon = this.gear.weapon || {};
    var combo = this.coop && side ? (this.comboBySide[side] || 0) : this.combo;
    var dmg = Math.round(base * (1 + Math.min(combo, 70) * .006) * this.mult * (weapon.dmg || 1));
    var laneColor = Chart.LANES[lane].color;
    var trail = weapon.trail || laneColor;
    this.slashes.push({
      lane: lane,
      side: side,
      x1: geom.anchors[lane].x,
      y1: geom.anchors[lane].y,
      x2: targetPos.x,
      y2: targetPos.y,
      life: .38,
      max: .38,
      color: trail,
      laneColor: laneColor,
      sparks: weapon.sparks || 0,
      wide: note.accent || win.id === 'perfect'
    });
    this.damageTarget(target.id, dmg, { color: trail, perfect: win.id === 'perfect', side: side });
    this.audio.sfx('slash', { gain: win.id === 'perfect' ? .95 : .7 });
    this.audio.sfx('impact', { gain: win.id === 'perfect' ? .9 : .6 });
    this.audio.sfx('squish', { gain: .55 });
    if (win.id === 'perfect') this.audio.sfx('perfect', { gain: .7 });
    if (this.mana >= 100 && !this.won) {
      this.lucentWave();
    }
    if (!this.won) this.checkVictory();
  };

  BattleScene.prototype.spawnGhostTap = function (lane, side) {
    var geom = this.geomFor(side);
    var a = geom.anchors[lane];
    this.rings.push({
      x: a.x, y: a.y, r: geom.ar * .9, to: geom.ar * 1.4,
      life: .32, max: .32, color: Chart.LANES[lane].color, width: 1
    });
    this.audio.sfx('ui', { gain: .2, pitch: 1.6 });
  };

  BattleScene.prototype.ghostPenalty = function (lane, side) {
    this.spawnGhostTap(lane, side);
    this.dropCombo(side);
    /* A stray tap is information, not a wound. The combo is the real price. */
    this.setEnergy(side, this.energyOf(side) - 1);
    this.defense = Math.max(0, this.defense - 1);
    this.score = Math.max(0, this.score - 10);
    var a = this.geomFor(side).anchors[lane];
    var ar = this.geomFor(side).ar;
    this.floaters.push({
      x: a.x, y: a.y - ar - 6, text: 'OFF BEAT', color: '#ff9aa8',
      life: .8, max: .8, size: 9, vy: -18
    });
    this.audio.sfx('miss', { gain: .25 });
    this.shake = Math.max(this.shake, 2);
    this.checkEnergyState(side);
    this.syncHUD();
  };

  BattleScene.prototype.laneHitEffect = function (lane, win, note) {
    var geom = this.geomFor(note && note.side);
    var a = geom.anchors[lane];
    var color = Chart.LANES[lane].color;
    for (var i = 0, n = this.fxCount(win.id === 'perfect' ? 8 : 4); i < n; i++) {
      var ang = Math.atan2(geom.cy - a.y, geom.cx - a.x) + (Math.random() - .5) * 1.3;
      var sp = 40 + Math.random() * 120;
      this.particles.push({
        x: a.x + (Math.random() - .5) * 14,
        y: a.y + (Math.random() - .5) * 14,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp,
        life: .35 + Math.random() * .35,
        max: .7,
        size: 1 + Math.random() * 2.4,
        color: color,
        grav: 20
      });
    }
  };

  BattleScene.prototype.missNote = function (note, automatic) {
    if (!note || note.judged) return;
    note.judged = true;
    note.judgedAt = this.now();
    note.result = 'miss';
    this.counts.miss++;
    if (this.coop && note.side) this.countsBySide[note.side].miss++;
    this.dropCombo(note.side);
    this.audio.sfx('miss');
    UI.judge('Miss', 'miss', this.coop ? note.side : null);
    this.shake = Math.max(this.shake, 5);
    var geom = this.geomFor(note.side);
    var a = geom.anchors[note.lane];
    this.rings.push({
      x: a.x, y: a.y, r: geom.ar * 1.4, to: geom.ar * .5,
      life: .4, max: .4, color: '#ff506e', width: 2
    });
    this.particles.push({
      x: a.x, y: a.y, vx: 0, vy: 0, life: .5, max: .5,
      size: geom.ar * 1.1, color: '#ff506e', grav: 0, shatter: true
    });
    var isDefense = note.kind === 'defense';
    var armor = this.gear.armour || {};
    var energyLoss = 0;
    var absorbed = false;
    if (isDefense) {
      if (this.defense >= 100) {
        /* A fully charged ward eats the break whole. This is the pay-off for
           banking perfect blocks, and it is never silent. */
        this.defense = 60;
        absorbed = true;
        this.wardNotified = false;
        this.audio.sfx('guardAbsorb', { gain: .8 });
        var wardAt = this.stageCenter();
        this.rings.push({
          x: wardAt.x, y: wardAt.y, r: geom.bossR * .7,
          to: geom.bossR * 3.1, life: .75, max: .75, color: '#cfeaff', width: 3
        });
        this.floaters.push({ x: wardAt.x, y: wardAt.y - 24, text: 'WARD ABSORBED · −40 CHARGE', color: '#cfeaff', life: 1.35, max: 1.35, size: 11, vy: -18 });
      } else if (this.defense >= 12) {
        this.defense -= 12;
        this.wardNotified = false;
        energyLoss = MISS_COST.defense;
        this.resourceMessage('GUARD BROKEN · −12 WARD', '#b8c4d8', -18, 1);
      } else {
        energyLoss = MISS_COST.defense + Math.max(1, MISS_COST.unguarded - (armor.cut || 0));
        this.whips.push({ lane: note.lane, side: note.side, life: .44, max: .44 });
        this.resourceMessage('INSUFFICIENT DEFENCE-CHARGE', '#ff6b85', 10, 1.25);
        this.audio.sfx('warning', { gain: .55 });
      }
      if (!absorbed && !automatic) {
        this.audio.sfx('blockWeak', { gain: .4 });
      }
    } else {
      /* A failed answer is a failed spell. It costs the mana it was going to
         spend, or it says plainly that there was not enough. */
      if (this.mana >= 10) {
        this.mana -= 10;
        energyLoss = MISS_COST.attack;
        this.resourceMessage('SPELL FIZZLED · −10 MANA', '#c9b7ff', -18, 1.1);
      } else {
        energyLoss = MISS_COST.attack + 2;
        this.resourceMessage('INSUFFICIENT MANA', '#ff6b85', -18, 1.25);
        this.audio.sfx('warning', { gain: .45 });
      }
      this.audio.sfx('blockWeak', { gain: .35 });
    }
    if (note.ambush && !absorbed) {
      energyLoss += 1;
      var ambushAt = this.stageCenter();
      this.floaters.push({ x: ambushAt.x, y: ambushAt.y + 32, text: 'AMBUSH PAID', color: '#ff9a7a', life: .9, max: .9, size: 9, vy: -14 });
    }
    if (this.energyScale < 1) energyLoss = Math.ceil(energyLoss * this.energyScale);
    this.setEnergy(note.side, this.energyOf(note.side) - energyLoss);
    this.score = Math.max(0, this.score - 25);
    this.checkEnergyState(note.side);
    this.syncHUD();
  };

  /* A miss still applies every cost; only the repeated banner is throttled.
     Without this, a player who stops pressing gets a wall of identical text
     over the arena — the opposite of telling them when to press. */
  BattleScene.prototype.resourceMessage = function (text, color, yOff, life) {
    var now = this.now();
    if (now - this.lastResourceMsgAt < .7) return;
    this.lastResourceMsgAt = now;
    var mid = this.stageCenter();
    this.floaters.push({
      x: mid.x, y: mid.y + yOff, text: text, color: color,
      life: life, max: life, size: 11, vy: -18
    });
  };

  BattleScene.prototype.autoMiss = function (now) {
    if (this.failing || this.finished || this.won) return;
    var judgedNow = now - UI.settings.offset / 1000;
    for (var i = 0; i < this.active.length; i++) {
      var n = this.active[i];
      if (this.coop && n.side && !n.judged && this.isDown(n.side)) { n.judged = true; n.result = 'down'; continue; }
      var late = Chart.noteWindows(n, this.windowScale).miss / 1000;
      if (!n.judged && judgedNow > n.time + late) {
        this.missNote(n, true);
        if (this.failing) return;
      }
    }
  };

  /* Solo checks its one bar. Co-op checks only the hand(s) named, so a miss
     on one ring can never take the other hand's energy with it. */
  BattleScene.prototype.checkEnergyState = function (side) {
    if (this.coop) {
      var list = side ? [side] : this.activeSides();
      for (var i = 0; i < list.length; i++) this.checkEnergySide(list[i]);
      return;
    }
    if (this.energy <= 0) {
      this.beginFail();
      return;
    }
    var now = this.now();
    if (!this.warned66 && this.energy <= 66) {
      this.warned66 = true;
      this.shake = Math.max(this.shake, 9);
      this.flickerUntil = now + .55;
      this.warningUntil = now + 2.4;
      this.audio.sfx('warning');
      if (!UI.gentle()) UI.flash();
    }
    if (!this.warned25 && this.energy <= 25) {
      this.warned25 = true;
      this.warningUntil = Infinity;
      this.lastHeart = 0;
      this.audio.sfx('warning');
      this.shake = Math.max(this.shake, 12);
      this.flickerUntil = now + .4;
    }
  };

  BattleScene.prototype.checkEnergySide = function (side) {
    if (this.isDown(side)) return;
    var e = this.energyOf(side);
    if (e <= 0) {
      this.downSide(side);
      return;
    }
    var now = this.now();
    var warned = this.warned66BySide || (this.warned66BySide = { p1: false, p2: false });
    var warned25 = this.warned25BySide || (this.warned25BySide = { p1: false, p2: false });
    if (!warned[side] && e <= 66) {
      warned[side] = true;
      this.shake = Math.max(this.shake, 7);
      this.flickerUntil = now + .45;
      this.warningUntil = now + 2.4;
      this.audio.sfx('warning', { gain: .7 });
      if (!UI.gentle()) UI.flash();
    }
    if (!warned25[side] && e <= 25) {
      warned25[side] = true;
      this.warningUntil = Infinity;
      this.lastHeart = 0;
      this.audio.sfx('warning', { gain: .8 });
      this.shake = Math.max(this.shake, 9);
      this.flickerUntil = now + .4;
    }
  };

  /* A hand at zero lucid energy is out of the dream, not out of the pair's
     fight: its ring goes dark, its stream retires, and the other hand keeps
     striking the same core. Only both hands down ends the run. */
  BattleScene.prototype.downSide = function (side) {
    if (!this.coop || !side || !this.downBySide || this.downBySide[side]) return;
    if (this.failing || this.finished || this.won) return;
    this.downBySide[side] = true;
    this.setEnergy(side, 0);
    this.comboBySide[side] = 0;
    this.combo = Math.max(this.comboBySide.p1 || 0, this.comboBySide.p2 || 0);
    if (this.locks) delete this.locks[side];
    if (this.pointerStates) this.pointerStates[side] = null;
    UI.judge('', '', side);
    var now = this.now();
    for (var i = 0; i < this.active.length; i++) {
      var n = this.active[i];
      if (n.side === side && !n.judged) {
        n.judged = true;
        n.judgedAt = now;
        n.result = 'down';
      }
    }
    var g = this.geomFor(side);
    this.shake = Math.max(this.shake, 10);
    this.audio.sfx('warning', { gain: .8 });
    this.audio.sfx('fail', { gain: .3 });
    this.rings.push({
      x: g.cx, y: g.cy, r: g.ar, to: g.R * 1.35,
      life: .9, max: .9, color: '#ff6b85', width: 2
    });
    for (var p = 0; p < this.fxCount(18); p++) {
      var a = Math.random() * TAU;
      this.particles.push({
        x: g.cx, y: g.cy,
        vx: Math.cos(a) * (30 + Math.random() * 110),
        vy: Math.sin(a) * (30 + Math.random() * 110) - 20,
        life: .45 + Math.random() * .4, max: .85,
        size: 1 + Math.random() * 2.4, color: '#ff8d9c', grav: 40
      });
    }
    var standing = this.activeSides();
    /* The old hand's infinite critical banner must not keep firing at the
       hand still in the fight. Keep it only if the survivor is critical. */
    var bestE = 100;
    for (var si = 0; si < standing.length; si++) bestE = Math.min(bestE, this.energyOf(standing[si]));
    this.warningUntil = bestE <= 25 ? Infinity : bestE <= 66 ? now + 2.4 : 0;
    this.lastWarningText = null;
    if (standing.length) {
      UI.callout(
        side === 'p1' ? 'LEFT HAND FALLS' : 'RIGHT HAND FALLS',
        'Its lucid energy is gone. The ' + (standing[0] === 'p1' ? 'left' : 'right') +
          ' hand fights on against the same core.',
        'farewell', 2800
      );
      this.live((side === 'p1' ? 'Left' : 'Right') + ' hand is down. The other hand fights on.');
      this.syncHUD(true);
      return;
    }
    this.syncHUD(true);
    this.beginFail();
  };

  BattleScene.prototype.updateWarning = function (now) {
    if (!this.hud) return;
    var el = this.hud.warning;
    var edge = U.$id('warning-edge');
    if (!el) return;
    var text = null, critical = false;
    if (this.coop) {
      var worst = null, worstE = 101;
      var list = this.activeSides();
      for (var i = 0; i < list.length; i++) {
        var e = this.energyOf(list[i]);
        if (e < worstE) { worstE = e; worst = list[i]; }
      }
      if (worst && worstE <= 25) {
        text = (worst === 'p1' ? 'Left hand' : 'Right hand') + ' critical — lucid energy is nearly gone';
        critical = true;
      } else if (this.warningUntil !== Infinity && now < this.warningUntil) {
        text = 'The dream flickers — a hand is below two-thirds';
      }
    } else if (this.energy <= 25) {
      text = 'Critical — lucid energy is nearly gone';
      critical = true;
    } else if (this.warningUntil !== Infinity && now < this.warningUntil) {
      text = this.warned66 ? 'The dream flickers — lucid energy below two-thirds' : '';
    }
    if (text !== this.lastWarningText) {
      this.lastWarningText = text;
      if (!text) el.classList.remove('is-on', 'is-critical');
      else {
        el.textContent = text;
        el.classList.add('is-on');
        el.classList.toggle('is-critical', critical);
      }
    }
    if (edge) edge.classList.toggle('is-on', critical);
    if (critical) {
      if (now - this.lastHeart > 1.25) {
        this.lastHeart = now;
        this.audio.sfx('heart', { gain: .65 });
      }
    }
  };

  BattleScene.prototype.gainEnergy = function (amount, reason) {
    if (this.coop) {
      /* A kill feeds the hands still in the fight; it never resurrects a
         fallen one. */
      for (var i = 0; i < this.sides.length; i++) {
        var side = this.sides[i];
        if (!this.isDown(side)) this.setEnergy(side, this.energyOf(side) + amount);
      }
    } else {
      this.setEnergy(null, this.energy + amount);
    }
    var best = this.coop ? Math.max(this.energyOf('p1'), this.energyOf('p2')) : this.energy;
    if (best > 25) {
      var edge = U.$id('warning-edge');
      if (edge) edge.classList.remove('is-on');
      if (this.warningUntil === Infinity) this.warningUntil = this.now() + 1.3;
    }
    if (reason) UI.potionMessage(reason);
    this.syncHUD();
  };

  /* ── targets, slime splits, damage ───────────────────────────────────── */
  BattleScene.prototype.aliveMinions = function () {
    /* The HUD, the lock and the renderer all ask for this several times a
       frame. Keep the filtered list until a minion is spawned, hurt or
       removed; the array is read-only to callers. */
    if (this._aliveCache) return this._aliveCache;
    this._aliveCache = this.minions.filter(function (m) { return m.hp > 0; });
    return this._aliveCache;
  };

  BattleScene.prototype.getTarget = function () {
    if (this.targetId !== 'boss') {
      var m = this.minions.find(function (min) { return min.id === this.targetId && min.hp > 0; }, this);
      if (m) return m;
    }
    return this.boss;
  };

  /* A shielded core cannot be finished. Rather than let a player batter a
     1-HP boss behind an unbroken guard, the blade defaults to the nearest
     living guard. An explicit boss lock is respected until the next guard
     arrives: the player can always snap back, and the lock panel tells them. */
  BattleScene.prototype.autoTargetShield = function () {
    if (this.targetId !== 'boss') return;
    var alive = this.aliveMinions();
    if (!alive.length) return;
    var pick = alive[0];
    for (var i = 1; i < alive.length; i++) {
      if (alive[i].hp < pick.hp) pick = alive[i];
    }
    this.targetId = pick.id;
    /* The lock panel changes by itself; say why, where the eye is. */
    var mid = this.stageCenter();
    this.floaters.push({
      x: mid.x, y: mid.y - this.geom.bossR - 56,
      text: 'LOCK → ' + String(pick.label || pick.name || 'GUARD').toUpperCase(),
      color: '#cfeaff', life: 1.7, max: 1.7, size: 10, vy: -9
    });
  };

  BattleScene.prototype.availableTargets = function () {
    return [this.boss].concat(this.aliveMinions());
  };

  /* A note's authored `who` is re-mapped onto the living pack, so killing a
     lackey changes who throws the beat, never when the beat arrives. */
  BattleScene.prototype.actorForNote = function (note) {
    /* Splinters are minions too. Gating this on enc.lackeys made a Gloop
       splinter's throw belong to the boss even though the note rendered as a
       cold diamond. Ask the live field, not the encounter's pack list. */
    if (!note || note.source !== 'minion') return this.boss;
    var alive = this.aliveMinions();
    if (!alive.length) return this.boss;
    return alive[((note.who || 1) - 1) % alive.length];
  };

  /* A note keeps its authored `who`, but once every guard is dead the boss has
     absorbed the phrase: it should read as a boss beat again, not as a small
     hand that is no longer on the field. */
  BattleScene.prototype.isUnderlingNote = function (note) {
    return !!(note && note.source === 'minion' && this.aliveMinions().length > 0);
  };

  BattleScene.prototype.targetPosition = function (target, side) {
    /* In co-op every strike lands on the copy of the core in the striker's
       own half, so both hands see their blade connect. */
    if (!this.coop && target && this.actorPositions && this.actorPositions[target.id]) {
      var live = this.actorPositions[target.id];
      return { x: live.x, y: live.y };
    }
    var g = this.geomFor(side);
    if (!target || target.id === 'boss') return { x: g.cx, y: g.cy - g.bossR * .06 };
    var pos = this.minionPos(target, null, side);
    return { x: pos.x, y: pos.y };
  };

  BattleScene.prototype.minionPos = function (minion, out, side) {
    var g = this.geomFor(side);
    var offs = [[-1.72, .62], [1.72, .62], [-.88, 1.36], [.88, 1.36]];
    var o = offs[minion.slot % 4];
    var x = g.cx + o[0] * g.bossR;
    var y = g.cy + o[1] * g.bossR;
    var r = g.bossR * .43;
    if (out) { out.x = x; out.y = y; out.r = r; return out; }
    return { x: x, y: y, r: r };
  };

  BattleScene.prototype.damageTarget = function (id, amount, opts) {
    opts = opts || {};
    var target = id === 'boss' ? this.boss : this.minions.find(function (m) { return m.id === id; });
    if (!target || target.hp <= 0) return;
    var shield = id === 'boss' && this.aliveMinions().length > 0;
    var dealt = Math.max(0, Math.round(shield ? amount * this.shieldFactor : amount));
    target.hp = Math.max(0, target.hp - dealt);
    if (id !== 'boss') this._aliveCache = null;
    if (id === 'boss' && shield && target.hp < 1) {
      target.hp = 1;
      if (this.now() - this.shieldNoticeAt > 2.2) {
        this.shieldNoticeAt = this.now();
        var shieldAt = this.stageCenter();
        this.floaters.push({
          x: shieldAt.x, y: shieldAt.y + this.geomFor(opts.side).bossR + 30,
          text: this.enc.coreHeld || 'CORE HELD BY SPLINTERS', color: '#c0a8ff', life: 1.5, max: 1.5, size: 10, vy: -14
        });
      }
    }
    var pos = this.targetPosition(target, opts.side);
    this.floaters.push({
      x: pos.x + (Math.random() - .5) * 26,
      y: pos.y - this.geomFor(opts.side).bossR * .5,
      text: (shield ? '−' : '') + dealt,
      color: shield ? '#c9b7ff' : (opts.perfect ? '#ffe2a5' : '#f8ede0'),
      life: .95, max: .95, size: opts.perfect ? 20 : 16, vy: -34
    });
    this.hitFlash = Math.max(this.hitFlash, .2);
    this.spawnImpact(pos, opts.color || '#f3c37f', opts.perfect ? 16 : 9);
    this.shake = Math.max(this.shake, opts.perfect ? 4 : 2);
    if (id === 'boss') {
      this.checkSplits();
    } else if (target.hp <= 0) {
      this.killMinion(target);
    }
    this.syncHUD();
  };

  BattleScene.prototype.spawnImpact = function (pos, color, n) {
    n = this.fxCount(n);
    for (var i = 0; i < n; i++) {
      var a = Math.random() * TAU;
      var sp = 40 + Math.random() * 190;
      this.particles.push({
        x: pos.x, y: pos.y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 20,
        life: .3 + Math.random() * .5, max: .8,
        size: 1 + Math.random() * 3,
        color: i % 4 === 0 ? '#fff2d6' : color,
        grav: 90
      });
    }
  };

  BattleScene.prototype.checkSplits = function () {
    if (!this.enc.splits) return;
    if (this.boss.hp <= 0) return;
    var frac = this.boss.hp / this.boss.maxHp;
    if (this.splits === 0 && frac <= .5) this.splitSlime(1);
    if (this.splits === 1 && frac <= .25) this.splitSlime(2);
  };

  BattleScene.prototype.splitSlime = function (level) {
    this.splits = level;
    var now = this.now();
    this.audio.sfx('split');
    UI.callout('IT SPLITS', level === 1 ? 'Two glooplings shield the core until they are gone.' : 'The core splits again. Four splinters guard it now.', 'defense', 2100);
    this.shake = Math.max(this.shake, 13);
    this.boss.hp = Math.max(1, this.boss.hp);
    this._aliveCache = null;
    this._minionRailDirty = true;
    var splitHp = this.enc.splitHp || MINION_HP;
    var hp = Math.round((level === 1 ? splitHp[0] : splitHp[1]) * (this.coop ? COOP_HP_SCALE : 1));
    var minionName = this.enc.minionName || 'Gloopling';
    for (var i = 0; i < 2; i++) {
      this._minionSeq++;
      var m = {
        id: 'm' + this._minionSeq,
        name: minionName,
        label: minionName + ' ' + ['I', 'II', 'III', 'IV'][this._minionSeq - 1],
        hp: hp, maxHp: hp,
        slot: (level === 1 ? 0 : 2) + i,
        bornAt: now,
        bob: Math.random() * TAU
      };
      this.minions.push(m);
      for (var ss = 0; ss < this.sides.length; ss++) {
        var sideSplit = this.sides[ss];
        var pos = this.minionPos(m, null, sideSplit);
        var sg = this.geomFor(sideSplit);
        for (var p = 0; p < 12; p++) {
          var a = Math.random() * TAU;
          this.particles.push({
            x: sg.cx, y: sg.cy,
            vx: Math.cos(a) * (80 + Math.random() * 130),
            vy: Math.sin(a) * (80 + Math.random() * 130) - 40,
            life: .4 + Math.random() * .5, max: .9,
            size: 1.5 + Math.random() * 3, color: '#6fe3b4', grav: 80
          });
        }
        this.rings.push({
          x: pos.x, y: pos.y, r: 8, to: sg.bossR * 1.1,
          life: .6, max: .6, color: '#b493ff', width: 2
        });
      }
    }
    this.autoTargetShield();
    this.addSplinterNotes(level);
    this.syncMinions();
    this.syncHUD(true);
    this.syncLock();
  };

  /* The split does not just add targets: the splinters start throwing their
     own beats. They join the authored chart late, on free lanes, and each
     one is tagged `forgive` so its circle is wider than the knight's. That
     is the trade the first fight is built on: more hands, softer hands. */
  BattleScene.prototype.addSplinterNotes = function (level, quiet) {
    var now = this.now();
    var count = level === 1 ? 3 : 4;
    var lanes = ['U', 'D', 'L', 'R'];
    var start = now + Math.max(2.6, this.spb * 3);
    /* A splinter beat must not share a moment with ANY authored or
       previously-added note, on any lane: the first fight promises one
       direction at a time. If the first slot is busy, walk it forward in
       quarter-beats until the whole timeline is clear. If even 32 steps are
       blocked, drop that beat rather than force a chord. */
    var gap = Math.max(.3, this.spb * .4);
    var placed = 0;
    var streams = this.coop ? this.sides : ['p1'];
    for (var i = 0; i < count; i++) {
      for (var s = 0; s < streams.length; s++) {
        var side = streams[s];
        var time = start + i * this.spb * 1.5;
        var lane = lanes[(level + i) % lanes.length];
        var freeAt = false;
        for (var tries = 0; tries < 32 && !freeAt; tries++) {
          freeAt = true;
          for (var j = 0; j < this.notes.length; j++) {
            var cand = this.notes[j];
            /* A hand's stream only has to be clear on that hand's own ring. */
            if (this.coop && cand.side !== side) continue;
            if (Math.abs(cand.time - time) < gap) { freeAt = false; break; }
          }
          if (!freeAt) time += this.spb * .25;
        }
        if (!freeAt) continue;
        var note = {
          beat: (time - this.startAt) / this.spb,
          lane: lane, kind: 'defense', approach: 1.9,
          accent: false, ambush: false,         who: 1, source: 'minion',
          section: this.section ? this.section.index : 0,
          tier: this.enc.tier || 0,
          noteId: 'splinter' + level + '-' + i + (this.coop ? '@' + side : ''),
          side: side,
          time: time, judged: false, result: null, judgedAt: 0, missAt: 0, alpha: 1, pulse: 0,
          forgive: 1.25, splinter: true
        };
        /* Insert in time order after the notes already activated. The new
           times are in the future, so this can never rewind noteNext. */
        var at = this.noteNext;
        while (at < this.notes.length && this.notes[at].time < time) at++;
        this.notes.splice(at, 0, note);
        placed++;
      }
    }
    if (placed && !quiet) {
      var mid = this.stageCenter();
      this.floaters.push({
        x: mid.x, y: mid.y - this.geom.bossR - 34,
        text: 'SPLINTERS JOIN THE RINGS', color: '#8ff3d5', life: 1.6, max: 1.6, size: 10, vy: -10
      });
    }
  };

  /* Breathing and the reprise both rebuild the authored timeline from scratch.
     The splinters are still alive, so their beats must be re-inserted too; the
     quiet flag avoids repeating the "join" floater on every recovery. */
  BattleScene.prototype.restoreSplinterNotes = function () {
    for (var level = 1; level <= this.splits; level++) this.addSplinterNotes(level, true);
  };

  BattleScene.prototype.killMinion = function (minion) {
    minion.hp = 0;
    this._aliveCache = null;
    this._minionRailDirty = true;
    this.kills++;
    var charm = this.gear.charm || {};
    this.mult = Math.min(2.2, 1 + this.kills * (.25 + (charm.mult || 0)));
    var energyGain = 12 + (charm.energy || 0);
    this.audio.sfx('squish');
    this.audio.sfx('potion');
    for (var ks = 0; ks < this.sides.length; ks++) {
      var kside = this.sides[ks];
      var kgeom = this.geomFor(kside);
      var pos = this.coop ? this.minionPos(minion, null, kside)
        : (this.actorPositions[minion.id] || this.minionPos(minion));
      this.spawnImpact(pos, '#7de3c3', 22);
      this.rings.push({ x: pos.x, y: pos.y, r: 12, to: kgeom.R * .9, life: .7, max: .7, color: '#7de3c3', width: 2 });
    }
    this.gainEnergy(energyGain, (minion.name || 'Lackey') + ' falls · +' + energyGain + ' energy · loot ×' + this.mult.toFixed(2));
    if (this.targetId === minion.id) {
      var remaining = this.aliveMinions();
      this.targetId = remaining.length ? remaining[0].id : 'boss';
      this.audio.sfx(remaining.length ? 'lock' : 'lockBoss');
      this.flashLock();
    }
    this.syncMinions();
  };

  BattleScene.prototype.lucentWave = function () {
    this.mana = 0;
    this.waves++;
    this.audio.sfx('wave');
    UI.callout('LUCENT WAVE', 'The dream answers. Every target takes the light.', 'attack', 1600);
    var waveScale = Math.max(this.view.w, this.view.h);
    for (var ws = 0; ws < this.sides.length; ws++) {
      var wg = this.geomFor(this.sides[ws]);
      var reach = this.coop ? waveScale * .3 : waveScale * .6;
      this.rings.push({ x: wg.cx, y: wg.cy, r: 10, to: reach, life: 1.05, max: 1.05, color: '#ffe3a8', width: 4 });
      this.rings.push({ x: wg.cx, y: wg.cy, r: 10, to: reach * .75, life: .9, max: .9, color: '#8ff3e4', width: 2 });
      this.spawnImpact({ x: wg.cx, y: wg.cy }, '#ffe9b5', 30);
    }
    var alive = this.availableTargets();
    for (var i = 0; i < alive.length; i++) {
      var t = alive[i];
      this.damageTarget(t.id, 190, { color: '#ffe3a8', perfect: true });
    }
    this.checkEnergyState();
    this.syncHUD();
    if (!this.won) this.checkVictory();
  };

    BattleScene.prototype.cycleTarget = function (side) {
    if (this.paused || this.failing || this.finished || this.won) return;
    var list = this.availableTargets();
    if (list.length <= 1) {
      this.audio.sfx('lock', { gain: .5 });
      this.flashLock();
      return;
    }
    var idx = list.findIndex(function (t) { return t.id === this.targetId; }, this);
    var next = list[(idx + 1) % list.length];
    this.targetId = next.id;
    this.lastTargetCycleAt = this.now();
    this.audio.sfx('lock');
    this.flashLock();
    this.syncLock();
    if (this.coop) {
      var g = this.geomFor(side);
      this.floaters.push({
        x: g.cx, y: g.cy - g.bossR - 46, text: 'LOCK → ' + String(next.label || next.name || 'TARGET').toUpperCase(),
        color: '#cfeaff', life: .9, max: .9, size: 9, vy: -10
      });
    }
  };

  BattleScene.prototype.snapToBoss = function (side) {
    if (this.paused || this.failing || this.finished || this.won) return;
    this.targetId = 'boss';
    this.audio.sfx('lockBoss');
    this.flashLock();
    this.syncLock();
    var g = this.geomFor(side);
    this.floaters.push({ x: g.cx, y: g.cy - g.bossR - 30, text: 'LOCK // ' + String(this.boss.name || 'CHIEF').toUpperCase(), color: '#f3c37f', life: 1, max: 1, size: 10, vy: -12 });
  };

  /* Each hand has its own lock key; a held F and a held H are two locks, not
     one shared flag. */
  BattleScene.prototype.lockDown = function (side) {
    if (this.paused || this.failing || this.finished || this.won) return;
    this.locks = this.locks || {};
    this.locks[side || 'p1'] = this.now();
    if (this.keyEls && this.keyEls.F) this.keyEls.F.classList.add('is-down');

    if (this.hud && this.hud.touchLock) this.hud.touchLock.classList.add('is-held');
  };

  BattleScene.prototype.lockUp = function (side) {
    if (this.hud && this.hud.touchLock) this.hud.touchLock.classList.remove('is-held');
    if (this.keyEls && this.keyEls.F) this.keyEls.F.classList.remove('is-down');
    this.locks = this.locks || {};
    var key = side || 'p1';
    var downAt = this.locks[key];
    if (!downAt) return;
    delete this.locks[key];
    if (this.paused || this.failing || this.finished || this.won) return;
    var held = this.now() - downAt;
    if (held >= .24) this.snapToBoss(side);
    else this.cycleTarget(side);
  };

  BattleScene.prototype.flashLock = function () {
    var p = this.hud && this.hud.lockPanel;
    if (!p) return;
    p.classList.remove('is-flash');
    void p.offsetWidth;
    p.classList.add('is-flash');
  };

  /* ── victory / failure / resume ──────────────────────────────────────── */
  BattleScene.prototype.checkVictory = function () {
    if (this.won) return;
    if (this.boss.hp <= 0 && this.aliveMinions().length === 0) {
      this.victory();
    }
  };

  BattleScene.prototype.victory = function () {
    if (this.won) return;
    this.won = true;
    this.phase = 'victory';
    var screen = U.$id('screen-battle');
    if (screen) screen.classList.add('is-won');
    this.victoryAt = this.now();
    this.resultsShown = false;
    this.audio.intensity = 0;
    this.audio.sfx('bossDie');
    if (this.enc.victorySfx) this.audio.sfx(this.enc.victorySfx, { gain: .38 });
    this.audio.sfx('victory');
    this.audio.stopScene(1.4);
    var winSub = this.enc.winSub || 'The moat goes still. Sir Gloop salutes with a dented helm.';
    if (this.coop) {
      var still = this.activeSides();
      if (still.length === 1) {
        winSub = 'The ' + (still[0] === 'p1' ? 'left' : 'right') +
          ' hand held — the other fell, but the shared core is broken.';
      } else if (still.length === 2) {
        winSub = 'Two hands, one core. Both dreamers are still standing.';
      }
    }
    UI.callout(this.enc.winTitle || 'DREAM CLEARED', winSub, 'attack', 2600);
    this.shake = Math.max(this.shake, 10);
    for (var vs = 0; vs < this.sides.length; vs++) {
      var vg = this.geomFor(this.sides[vs]);
      this.spawnImpact({ x: vg.cx, y: vg.cy }, '#ffe4b0', this.coop ? 28 : 48);
    }
    var self = this;
    setTimeout(function () {
      if (self.audio) self.audio.playScene('results');
    }, 1400);
    this.audio.setFilter(16000, .7);
    this.clearBattleChrome();
    var edge = U.$id('warning-edge');
    if (edge) edge.classList.remove('is-on');
    UI.warning(null);
    this.syncHUD();
  };

  BattleScene.prototype.showResults = function () {
    if (this.resultsShown) return;
    this.resultsShown = true;
    var acc = Chart.accuracy(this.counts);
    var grade = Chart.grade(acc, this.counts.miss);
    var stars = Math.max(1, Chart.stars(acc, true));
    /* Gear owns best/clear records; one store means the result screen and the
       selector can never disagree. `progress` also migrates Step 1's old
       dream-id record for the moat. */
    var previous = Gear && this.encounter ? Gear.progress(this.encId).best : null;
    var newBest = !previous || this.score > (previous.score || 0);

    /* Clear the rank first, then open its next spoil. Both are persisted even
       if the player closes the results panel immediately. */
    var earned = null;
    if (Gear && this.encounter) {
      Gear.markCleared(this.encId, this.score, acc, grade);
      earned = Gear.award(this.encounter);
    }
    if (earned) this.audio.sfx('gear', { gain: .8 });

    UI.showScreen('battle');
    var battleEl0 = U.$id('screen-battle');
    if (battleEl0) battleEl0.classList.remove('is-failing');
    var fallbackNotes = {
      S: 'You were lucid the whole time. The dream bows to the dreamer.',
      A: 'Your timing never wavered. The dream steps back.',
      B: 'A brave and mortal victory. The dream will remember it.',
      C: 'You held the line. Barely, but you held it.',
      D: 'The dream carried you through. Next time, lead the way.',
      E: 'You woke in the dark. The dream saved your place.'
    };
    var notes = this.enc.gradeNotes || fallbackNotes;
    var gradeNote = notes[grade] || notes.C;
    var coopLine = null;
    if (this.coop) {
      /* The pair's grade is one grade, but each hand gets its own number and
         its own fate so nobody has to guess who carried the evening. */
      var p1acc = Chart.accuracy(this.countsBySide.p1);
      var p2acc = Chart.accuracy(this.countsBySide.p2);
      gradeNote += ' Two hands, one core — left ' + p1acc.toFixed(1) + '%, right ' + p2acc.toFixed(1) + '%.';
      var leftDown = !!this.downBySide.p1, rightDown = !!this.downBySide.p2;
      if (leftDown && !rightDown) gradeNote += ' The left hand fell; the right carried the core.';
      else if (rightDown && !leftDown) gradeNote += ' The right hand fell; the left carried the core.';
      coopLine = 'Left ' + Math.round(this.energyOf('p1')) + ' lucid · ' + (leftDown ? 'down' : 'standing') +
        '  —  Right ' + Math.round(this.energyOf('p2')) + ' lucid · ' + (rightDown ? 'down' : 'standing');
    }
    var lootInfo = earned ? {
      name: earned.name, rank: earned.rank, slot: Gear.SLOT_NAMES[earned.slot] || earned.slot,
      effect: Gear.effectText(earned)
    } : null;
    UI.openResults({
      title: this.dream.name || 'Dark Knight Fantasy',
      enemyLine: 'Enemy ' + (this.enc.index || 1) + ' · ' + (this.enc.rank || 'F') + ' · ' +
        (this.enc.encounterName || this.enc.name || 'Sir Gloop'),
      grade: grade, stars: stars, score: this.score,
      accuracy: acc, maxCombo: this.maxCombo, counts: this.counts,
      energy: this.energy, splits: this.kills,
      coop: this.coop, coopLine: coopLine,
      extraLabel: this.enc.resultsLabel || 'Splinters felled',
      extraValue: this.enc.resultsValue,
      waves: this.waves,
      loot: lootInfo, spoilsDone: !earned,
      newBest: newBest, note: gradeNote
    });
    this.live('Dream cleared.');
  };

  BattleScene.prototype.beginFail = function () {
    if (this.failing || this.finished || this.won) return;
    this.energy = 0;
    if (this.coop) {
      this.energyBySide = { p1: 0, p2: 0 };
      this.downBySide = { p1: true, p2: true };
      this.warned66BySide = { p1: true, p2: true };
      this.warned25BySide = { p1: true, p2: true };
    }
    this.failing = true;
    this.failStarted = this.now();
    this.failT = 0;
    this.failHandedOff = false;
    var screen = U.$id('screen-battle');
    if (screen) {
      screen.classList.remove('is-won');
      screen.classList.add('is-failing');
    }
    this.captureFailStill();
    UI.warning(null);
    UI.judge('', '');
    UI.judge('', '', 'p1');
    UI.judge('', '', 'p2');
    var edge = U.$id('warning-edge');
    if (edge) edge.classList.remove('is-on');
    this.audio.intensity = 0;
    this.audio.sfx('fail');
    this.audio.sfx('bossLine');
    this.audio.setFilter(340, 1.2);
    this.audio.setMusicScale(.58, 1.2);
    this.shake = Math.max(this.shake, 12);
    this.flickerUntil = this.now() + .3;
    this.audio.sfx(this.enc.introSfx || 'bossLine');
    if (this.coop) {
      /* Only both hands down reaches here; one hand down keeps fighting. */
      UI.callout('“Both hands slip from the dream.”', 'Two rings go dark together. The dream will keep your place.', 'farewell', 3000);
      this.live('Both hands are out of lucid energy. The dream lets go.');
    } else {
      UI.callout(this.enc.failTitle || '“Rest now, little flame.”', this.enc.failSub || 'Sir Gloop bows. The dream will keep your place.', 'farewell', 3000);
      this.live('Your lucid energy is gone. The dream lets go.');
    }
  };

  BattleScene.prototype.captureFailStill = function () {
    try {
      var src = this.app.canvas;
      var cv = document.createElement('canvas');
      cv.width = src.width;
      cv.height = src.height;
      var cg = cv.getContext('2d');
      cg.drawImage(src, 0, 0);
      this.failStill = cv;
    } catch (e) {
      this.failStill = null;
    }
  };

  BattleScene.prototype.updateFail = function () {
    var now = this.now();
    this.failT = U.clamp01((now - this.failStarted) / 2.85);
    if (this.failT >= 1 && !this.failHandedOff) {
      this.failHandedOff = true;
      this.app.beginBreathing(this);
    }
  };

  BattleScene.prototype.resumeAfterBreath = function () {
    this.failing = false;
    this.finished = false;
    this.won = false;
    this.failHandedOff = false;
    this.failStill = null;
    this.failT = 0;
    this.energy = 60;
    this.energyBySide = { p1: 60, p2: 60 };
    this.downBySide = { p1: false, p2: false };
    this.warned66BySide = { p1: true, p2: true };
    this.warned25BySide = { p1: false, p2: false };
    this.combo = 0;
    this.comboHeal = 0;
    this.comboBySide = { p1: 0, p2: 0 };
    this.locks = {};
    this.defense = Math.max(this.defense, 30);
    this.mana = Math.min(this.mana, 50);
    this.warned25 = false;
    this.warned66 = true;
    this.warningUntil = 0;
    this.lastWarningText = null;
    this.paused = false;
    this.audio.unlock();
    this.useAudioClock = !!(this.audio.ctx && this.audio.ctx.state !== 'closed');
    this.clockOffset = 0;
    this.resetInputState();
    var screen = U.$id('screen-battle');
    if (screen) screen.classList.remove('is-failing', 'is-breathe', 'is-won');
    document.body.classList.remove('is-breathing');
    this.clearBattleChrome();
    this.audio.setFilter(16000, .6);
    this.audio.setMusicScale(1, .6);
    this.audio.intensity = 0;
    this.wardNotified = this.defense >= 100;
    this.manaNotified = this.mana >= 100;
    this.ambushShown = 0;
    this.startTimeline();
    this.active = [];
    this.noteNext = 0;
    this.section = null;
    this.restoreSplinterNotes();
    this.syncHUD(true);
    this.syncMinions();
    this.syncLock();
    UI.warning(null);
    UI.callout('SECOND WIND', this.enc.resumeSub || '60 lucid energy. The dream has not finished with you.', 'defense', 2100);
    this.audio.sfx('level');
    this.live('Back in the dream. ' + Math.round(this.energy) + ' lucid energy.');
  };

  BattleScene.prototype.pause = function () {
    if (this.paused || this.failing || this.won) return false;
    this.paused = true;
    this.resetInputState();
    if (!this.useAudioClock) this.pauseWall = performance.now() / 1000;
    /* Suspend audio even on the wall-clock fallback so the score stops. */
    this.audio.suspend();
    return true;
  };

  BattleScene.prototype.resume = function () {
    if (!this.paused) return;
    this.paused = false;
    this.resetInputState();
    if (!this.useAudioClock) {
      this.clockOffset += performance.now() / 1000 - this.pauseWall;
    }
    this.audio.resume();
  };

  BattleScene.prototype.exit = function () {
    this.audio.intensity = 0;
    this.audio.stopScene(.5);
    this.audio.setFilter(16000, .2);
    this.audio.setMusicScale(1, .2);
    document.body.classList.remove('is-breathing');
    var screen = U.$id('screen-battle');
    if (screen) screen.classList.remove('is-failing', 'is-breathe', 'is-won');
    this.clearBattleChrome();
    if (this.hud && this.hud.minionRail && this._railHandler) {
      this.hud.minionRail.removeEventListener('click', this._railHandler);
    }
  };

  BattleScene.prototype.live = function (msg) {
    var el = U.$id('battle-live');
    if (el) el.textContent = msg;
  };

  /* ── input ───────────────────────────────────────────────────────────── */
  /* Issue #8, split-screen form: the left hand owns W/A/S/D + F and plays
     the left ring; the right hand owns I/J/K/L + H and plays the right ring.
     A key resolves to one hand and one lane on that hand's own ring, so two
     presses can never collide and no press is ever "the other half". */
  BattleScene.prototype.laneForHand = function (key, side) {
    var Coop = window.SYN.Coop;
    if (this.coop && Coop && side) {
      return Coop.laneFor(side, key) || null;
    }
    return KEY_TO_LANE[key] || null;
  };
  BattleScene.prototype.handOwnsLock = function (key, side) {
    var Coop = window.SYN.Coop;
    if (!this.coop || !Coop) return this.isLockKey(key);
    return Coop.isLockFor(side, key);
  };

  BattleScene.prototype.keyDown = function (key, repeat, side) {
    if (this.paused || this.failing || this.finished || this.won) return false;
    var Coop = window.SYN.Coop;
    /* The scene, not the menu setting, decides how input is read: toggling
       co-op in Settings mid-fight must not reinterpret the keys under the
       player. The next fight picks the new setting up. */
    var coop = !!this.coop;
    if (coop && !side && Coop) side = Coop.owner(key);
    if (coop && !side) return false;
    /* A fallen hand's keys are consumed but do nothing: no ghost tap, no
       lock, no drain on the hand still fighting. */
    if (coop && side && this.isDown(side)) return true;
    var lane = this.laneForHand(key, side);
    if (lane) {
      if (!repeat) this.handleLane(lane, side);
      var k = this.laneEls && this.laneEls[lane];
      if (k) k.classList.add('is-down');
      return true;
    }
    if (this.handOwnsLock(key, side)) {
      this.lockSide = side || null;
      if (!repeat) this.lockDown(side);
      return true;
    }
    return false;
  };

  BattleScene.prototype.keyUp = function (key, side) {
    var Coop = window.SYN.Coop;
    var coop = !!this.coop;
    if (coop && !side && Coop) side = Coop.owner(key);
    if (coop && !side) return false;
    var lane = this.laneForHand(key, side);
    if (lane) {
      var k = this.laneEls && this.laneEls[lane];
      if (k) k.classList.remove('is-down');
      return true;
    }
    if (this.handOwnsLock(key, side)) {
      this.lockUp(side);
      return true;
    }
    return false;
  };

  BattleScene.prototype.isLockKey = function (key) {
    if (!this.bindings) return key === 'f' || key === 'keyf';
    return this.bindings.isLock ? this.bindings.isLock(key) : key === this.bindings.lockKey;
  };

  /* Rebuild the lane and lock bindings after a settings change. */
  BattleScene.prototype.applyInputMode = function () {
    this.bindings = setBindings(U.inputMode);
    this.laneLabels = {};
    /* On a touch surface the ring speaks in colours, not key letters. The
       keys still work; they are just not the instruction being shown. */
    if (!U.isTouch) {
      for (var lane in LANE_KEYS) this.laneLabels[lane] = this.keyLabelFor(lane);
    }
    /* Switching controls mid-battle must not carry a held lock or lane key
       into the new map. */
    this.resetInputState();
  };

  /* One place turns a physical key into the label the player should see, so
     the canvas, the HUD caps and the lock hint never disagree. */
  BattleScene.prototype.keyLabelFor = function (lane) {
    var k = LANE_KEYS[lane] || '';
    if (k === 'arrowup') return '↑';
    if (k === 'arrowdown') return '↓';
    if (k === 'arrowleft') return '←';
    if (k === 'arrowright') return '→';
    return k.toUpperCase();
  };

  BattleScene.prototype.pointerDown = function (x, y, id, pointerType) {
    if (this.paused || this.failing || this.finished || this.won) return;
    /* With touch disabled, rhythm input is the keys only. Touch and pen taps
       and swipes work whenever the player has touch input on; a mouse does
       too, so Touch mode can be tried (and tested) on a desktop. */
    if (!U.isTouch) return;
    /* On a split screen the thumb's half decides the hand, and the tap only
       has to meet that hand's ring. */
    if (this.coop) {
      var side = x < this.view.w / 2 ? 'p1' : 'p2';
      if (this.isDown(side)) return;
      var cg = this.geomFor(side);
      for (var clane in cg.anchors) {
        var ca = cg.anchors[clane];
        if (Math.hypot(x - ca.x, y - ca.y) <= cg.ar + 28) {
          this.handleLane(clane, side);
          return;
        }
      }
      /* One swipe per hand: a second thumb never overwrites the first. */
      this.pointerStates[side] = { x0: x, y0: y, x: x, y: y, triggered: false, id: id, side: side };
      return;
    }
    var g = this.geom;
    for (var lane in g.anchors) {
      var a = g.anchors[lane];
      if (Math.hypot(x - a.x, y - a.y) <= g.ar + 28) {
        this.handleLane(lane);
        return;
      }
    }
    this.pointerState = { x0: x, y0: y, x: x, y: y, triggered: false, id: id };
  };

  BattleScene.prototype.pointerMove = function (x, y, id) {
    var st = this.pointerState;
    if (this.coop && this.pointerStates) {
      /* Each half owns its pointer, so two simultaneous swipes are two
         gestures, not one state being overwritten by the other. */
      var p1 = this.pointerStates.p1, p2 = this.pointerStates.p2;
      st = (p1 && (id == null || p1.id === id)) ? p1
        : (p2 && (id == null || p2.id === id)) ? p2 : null;
    }
    if (!st || st.triggered) return;
    if (this.paused || this.failing || this.finished || this.won) return;
    if (id != null && st.id != null && id !== st.id) return;
    st.x = x;
    st.y = y;
    var dx = x - st.x0;
    var dy = y - st.y0;
    if (Math.hypot(dx, dy) > 28) {
      st.triggered = true;
      this.handleLane(Chart.laneForDirection(dx, dy), st.side);
    }
  };

  BattleScene.prototype.pointerUp = function (x, y, id) {
    if (this.coop && this.pointerStates) {
      ['p1', 'p2'].forEach(function (side) {
        var st = this.pointerStates[side];
        if (st && (id == null || st.id == null || st.id === id)) this.pointerStates[side] = null;
      }, this);
      return;
    }
    this.pointerState = null;
  };

  window.SYN.BattleScene = BattleScene;
  window.SYN.BATTLE_KEYS = { lane: KEY_TO_LANE, lanes: LANE_KEYS };
})();
