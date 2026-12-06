/* ══════════════════════════════════════════════════════════════════════════
   HARVEST — Dream 02 · Harvest & Hearth.

   A calm rhythm on the same WASD + F, on the same audio clock. There is no
   enemy and no failure state.

   · The field (or the kitchen) throws ONE tender beat at a time from one of
     four directions. A golden tender band covers the beat; you answer with
     that finger while the band is over it.
   · The band centres on the beat. Answering at its centre is perfect and
     fills the dish; anywhere else in the band is still good. A press outside
     every band is a nudge: the hand sways, the dish loses a speck, nothing
     is lost. A beat nobody tends simply passes. Lucidity never drops from
     failing a beat — there is nothing to fail.
   · A sitting is eight tender beats, then a rest. Three good answers ripen
     that row. Six rows make the harvest (or the menu).
   · The spoon-beat: F, on the one beat a sitting carries it, right after a
     tender beat. In the field it sows a seed; at the hearth it lifts the
     dish to just right.

   See `calm.js` for the drop tables and face-offs. Nothing in this file
   reads the Dark Knight charts: `battle.js`, `enemies.js` and `chart.js`'s
   battle timeline are untouched by Dream 02.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var U = window.SYN.U;
  var Chart = window.SYN.Chart;
  var UI = window.SYN.UI;
  var TAU = U.TAU, PI = U.PI;

  /* Bindings are built from the same INPUT_MODES the ring reads, so WASD + F,
     IJKL + H, arrows and touch mean the same thing in both dreams. */
  var LANE_KEYS = {};

  function setBindings(mode) {
    /* U.inputMode is a mode name ('auto' | 'wasd' | ...); a layout object is
       the active layout itself. Accept both, never a key code. */
    if (mode && typeof mode === 'object') mode = mode.name ? U.normalizeInput(mode.name) : U.inputMode;
    mode = U.resolveInputMode ? U.resolveInputMode(mode) : (mode === 'auto' ? (U.isTouch ? 'touch' : 'wasd') : mode);
    if (mode === 'touch') mode = 'wasd';
    var def = (U.INPUT_MODES || {})[mode] || { lanes: {}, lock: ['KeyF'] };
    for (var oldLane in LANE_KEYS) delete LANE_KEYS[oldLane];
    var lanes = {};
    for (var code in (def.lanes || {})) {
      var lane = def.lanes[code];
      var key = code === 'ArrowUp' ? 'arrowup' : code === 'ArrowDown' ? 'arrowdown' :
        code === 'ArrowLeft' ? 'arrowleft' : code === 'ArrowRight' ? 'arrowright' : code.slice(-1).toLowerCase();
      lanes[key] = lane;
      lanes[code.toLowerCase()] = lane;
      LANE_KEYS[lane] = key;
    }
    /* The spoon is F in every layout; the arrows layout also accepts Space. */
    var tenderCodes = (def.lock && def.lock.length ? def.lock : ['KeyF']).map(function (c) { return c.toLowerCase(); });
    var tenderKey = def.lock && def.lock.length ? def.lock[0] : 'KeyF';
    var label = tenderKey === 'Space' ? '␣' : tenderKey.slice(-1).toUpperCase();
    return { lanes: lanes, labels: LANE_KEYS, tenderCodes: tenderCodes, tenderLabel: label };
  }

  function labelFor(lane) {
    var k = LANE_KEYS[lane] || '';
    if (k === 'arrowup') return '↑';
    if (k === 'arrowdown') return '↓';
    if (k === 'arrowleft') return '←';
    if (k === 'arrowright') return '→';
    return k.toUpperCase();
  }

  function CalmDream(app, encounter) {
    var enc = encounter || {};
    this.app = app;
    this.audio = window.SYN.audio;
    this.view = app.view;
    this.enc = enc;
    /* Issue #8: in co-op the left hand tends the left two lanes and the right
       hand the right two, so the ring is shared instead of fought over. */
    this.sides = (window.SYN.Coop && window.SYN.Coop.enabled()) ? ['p1', 'p2'] : [];
    this.encId = enc.id || 'hearth';
    this.kind = enc.kind || 'garden';
    this.kitchen = this.kind === 'kitchen';
    this.dream = { id: 'harvest', name: 'Harvest & Hearth', bpm: enc.bpm || (this.kitchen ? 76 : 68) };
    this.bpm = this.dream.bpm;
    /* The score is scheduled in eighth-note steps (see Audio.playScene), and a
       tender beat lands on every other step, so a beat is two steps. The ring
       therefore runs at one beat per bar of the music. */
    this.spb = 120 / this.bpm;
    this.focus = enc.focus || 1;
    this.windows = Chart.harvestWindows(this.focus);
    this.stations = (enc.stations || []).slice();
    this.dishName = enc.dish || null;
    this.rows = (enc.stations || []).length;
    /* Eight tender beats per row; three answer it, six answer it superbly.
       One row is one sitting, and the sitting alternates the field's three
       motifs by INDEX (lanesAt(r, ...)), so no two rows in a dream repeat. */
    this.perRow = 8;
    this.rowProgress = 0;
    this.maxCombo = 0;
    this.combo = 0;

    this.t = 0;
    this.startAt = 0;
    this.useAudioClock = !!(this.audio.ctx && this.audio.ctx.state !== 'closed');
    this.clockOffset = 0;
    this.pauseWall = 0;

    this.laneFlash = { U: 0, D: 0, L: 0, R: 0 };
    this.notes = [];
    this.active = [];
    this.noteNext = 0;
    this.lastBeatTick = -2;

    this.particles = [];
    this.floaters = [];
    this.rings = [];
    this.swirls = [];
    this.motes = [];

    this.tally = { hot: 0, good: 0, early: 0, late: 0, passed: 0 };
    this.seen = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.spoons = 0;
    this.spoonDone = false;
    this.spoonOpen = false;

    /* The row being tended, the row count, and what each finished row grew. */
    this.rowIndex = -1;
    this.rowMade = 0;
    this.rowHot = 0;
    this.rowOpen = false;
    this.grown = [];
    this.harvested = [];

    this.dish = 0;
    this.temper = .5;

    this.fDown = false;
    this.fDownAt = 0;
    this.pointerState = null;
    this.paused = false;
    this.won = false;
    this.finished = false;
    this.victoryAt = 0;
    this.resultsShown = false;
    this.loops = 0;
    this.geom = null;
    this._crops = null;
    this.rowsDrawn = [];

    this.hud = null;
    this.laneEls = null;
  }

  CalmDream.prototype.now = function () {
    if (this.useAudioClock && this.audio.ctx && this.audio.ctx.state !== 'closed') return this.audio.ctx.currentTime;
    return performance.now() / 1000 + this.clockOffset;
  };

  /* ── layout — the same envelope as the ring, so the HUD never collides ─ */
  CalmDream.prototype.computeGeometry = function () {
    var v = this.view;
    var w = v.w, h = v.h;
    var compact = w < 390 || h < 660;
    var cy = h * .515 + (compact ? (w < 340 ? 44 : 20) : 0);
    /* The ring is sized off the smaller side of the free middle, so a phone
       in landscape and a wide desktop keep the same proportion. */
    var R = U.clamp(Math.min(w, h) * .225, compact ? 80 : 94, 216);
    var ar = U.clamp(R * .2, 22, 40);
    var bossR = U.clamp(Math.min(w, h) * .085, 36, 70);
    var anchors = {
      U: { x: w / 2, y: cy - R, angle: -PI / 2 },
      D: { x: w / 2, y: cy + R, angle: PI / 2 },
      L: { x: w / 2 - R, y: cy, angle: PI },
      R: { x: w / 2 + R, y: cy, angle: 0 }
    };
    this.geom = { cx: w / 2, cy: cy, R: R, ar: ar, bossR: bossR, anchors: anchors, w: w, h: h, compact: compact };
    this._laneGlow = null;
    this._bandGlow = null;
  };

  CalmDream.prototype.resize = function () {
    this.view = this.app.view;
    this.computeGeometry();
  };

  CalmDream.prototype.onQualityChange = function () {
    this.seedMotes();
  };

  CalmDream.prototype.seedMotes = function () {
    var v = this.view;
    var rng = U.mulberry32(this.kitchen ? 403 : 402);
    var lv = U.QUALITY_LEVELS[U.quality] || U.QUALITY_LEVELS.high;
    var count = Math.round((v.w < 700 ? 24 : 36) * lv.embers);
    this.motes = [];
    for (var i = 0; i < count; i++) {
      this.motes.push({
        x: rng() * v.w, y: rng() * v.h,
        vy: -(3 + rng() * 9), vx: (rng() - .5) * 6,
        r: .6 + rng() * 1.7, phase: rng() * TAU, alpha: .07 + rng() * .2
      });
    }
  };

  /* ── HUD — the battle's own panels, relabelled for a garden / hearth ─── */
  CalmDream.prototype.cacheHud = function () {
    var g = U.$id.bind(null);
    this.hud = {
      harmonyFill: g('harmony-fill'), harmonyValue: g('harmony-value'), harmonyState: g('harmony-state'),
      energyFill: g('energy-fill'), energyValue: g('energy-value'), energyState: g('energy-state'),
      defenseValue: g('defense-value'), defenseFill: g('defense-fill'),
      manaFill: g('mana-fill'), manaValue: g('mana-value'), manaRow: g('mana-row'),
      dishFill: g('dish-fill'), dishValue: g('dish-value'), dishName: g('dish-name'),
      bossName: g('boss-name'), bossTitle: g('boss-title'), bossKicker: g('boss-kicker'),
      bossFill: g('boss-fill'), bossHp: g('boss-hp'), bossShield: g('boss-shield'),
      bossSplits: g('boss-splits'), bossSplitsLabel: g('boss-splits-label'), minionRail: g('minion-rail'),
      phaseName: g('phase-name'), phaseBeat: g('phase-beat'), phasePips: g('phase-pips'),
      comboValue: g('combo-value'), comboWrap: g('combo-wrap'), comboMult: g('combo-mult'),
      lockName: g('lock-name'), lockPanel: g('lock-panel'),
      judge: g('judge'), warning: g('warning'), touchLock: g('btn-touch-lock'),
      energyPanel: document.querySelector('.energy-panel'), bossPanel: document.querySelector('.boss-panel')
    };
    var screen = U.$id('screen-battle');
    if (screen) {
      screen.classList.add('is-calm');
      screen.classList.toggle('is-kitchen', this.kitchen);
    }

    var label = document.querySelector('.energy-panel .hud-label span');
    if (label) {
      label.textContent = 'Harmony';
      label.parentNode.classList.add('is-calm-touched');
    }
    var defWrap = document.querySelector('.hud-defense');
    if (defWrap) {
      defWrap.innerHTML = 'Temper <span class="defense-mini"><i id="defense-fill"></i></span> <b id="defense-value">0</b>';
      defWrap.title = 'Temper: how steadily the hand is keeping time.';
      this.hud.defenseFill = U.$id('defense-fill');
      this.hud.defenseValue = U.$id('defense-value');
    }
    var manaRow = this.hud.manaRow || document.querySelector('.hud-mana');
    if (manaRow) {
      manaRow.innerHTML = '<span>Dish · <em id="mana-state">cool</em></span><div class="meter mana-meter"><i id="mana-fill"></i></div><b id="mana-value">0</b>';
      manaRow.title = 'Dish: the plate building here. At 100 it is ready to carry home.';
      this.hud.manaFill = U.$id('mana-fill');
      this.hud.manaValue = U.$id('mana-value');
      this.hud.manaState = U.$id('mana-state');
    }
    /* Issue #6: the same controls should not read as swordplay inside a
       garden. The lock panel becomes the next-beat prompt, its kicker says
       what kind of beat, and the key cluster says what the fingers do here. */
    var bus = (window.SYN.dreamVerbs && window.SYN.dreamVerbs()) || { lane: 'tend', lock: 'plant' };
    this.verbs = bus;
    var lockKickerEl = document.querySelector('#lock-panel .lock-kicker');
    if (lockKickerEl) lockKickerEl.textContent = 'Next beat';
    var keyRow = document.getElementById('key-row');
    if (keyRow)       keyRow.classList.add('is-calm-keys');
      this.hudKeyRow = keyRow;
    var laneCopy = document.querySelector('#key-row .key-cluster .key-copy b');
    if (laneCopy) laneCopy.textContent = bus.lane[0].toUpperCase() + bus.lane.slice(1) + ' · ' + (this.kitchen ? 'Stir' : 'Grow');
    var laneSub = document.querySelector('#key-row .key-cluster .key-copy span');
    if (laneSub) laneSub.textContent = 'when the band is open';
    var spoonCopy = document.querySelector('#key-row .key-cluster.compact .key-copy b');
    if (spoonCopy) spoonCopy.textContent = this.kitchen ? 'Serve' : 'Plant';
    var spoonSub = document.querySelector('#key-row .key-cluster.compact .key-copy span');
    if (spoonSub) spoonSub.textContent = 'on the spoon-beat';
    this.hudLockKicker = lockKickerEl;

    var kicker = document.querySelector('.phase-panel .phase-kicker');
    if (kicker) kicker.textContent = this.kitchen ? 'Station' : 'Row';
    var comboLabel = document.querySelector('#combo-wrap > span');
    if (comboLabel) comboLabel.textContent = 'steady';
    var lockKicker = document.querySelector('#lock-panel .lock-kicker');
    if (lockKicker) lockKicker.textContent = 'Next beat';
    var lockHint = document.querySelector('#lock-panel .lock-hint');
    if (lockHint) lockHint.innerHTML = '<kbd>' + this.bindings.tenderLabel + '</kbd> on the spoon-beat';
    /* Only the spoon key's own label is rewritten; the cluster's copy line
       next to it belongs to the lock, and must keep its Dream 01 wording. */
    var fKey = document.querySelector('.key-cluster.compact .key-single');
    if (fKey) {
      fKey.textContent = this.bindings.tenderLabel;
      fKey.setAttribute('title', this.kitchen ? 'Serve (spoon-beat)' : 'Plant (spoon-beat)');
      fKey.classList.add('is-calm-touched');
    }
    var swipe = document.querySelector('.swipe-hint');
    if (swipe) swipe.textContent = 'Tap a ring — or swipe toward it';
    if (this.hud.touchLock) {
      this.hud.touchLock.innerHTML = '<span>' + (this.kitchen ? 'SERVE' : 'PLANT') + '</span><small>spoon-beat</small>';
      this.hud.touchLock.setAttribute('aria-label', 'Tend the spoon-beat: plant in the field, or serve at the hearth.');
    }
    this.laneEls = {};
    U.$qa('#screen-battle [data-lane]').forEach(function (el) {
      this.laneEls[el.getAttribute('data-lane')] = el;
    }, this);
    this.applyKeyLabels();
  };

  CalmDream.prototype.applyKeyLabels = function () {
    if (!this.laneEls) return;
    for (var lane in LANE_KEYS) {
      var el = this.laneEls[lane];
      if (el) el.textContent = labelFor(lane);
    }
  };

  CalmDream.prototype.applyInputMode = function () {
    this.bindings = setBindings(U.inputMode);
    this.laneLabels = {};
    if (!U.isTouch) for (var lane in LANE_KEYS) this.laneLabels[lane] = labelFor(lane);
    this.resetInputState();
  };

  CalmDream.prototype.resetInputState = function () {
    this.fDown = false;
    this.fDownAt = 0;
    this.pointerState = null;
    if (this.laneEls) for (var l in this.laneEls) this.laneEls[l].classList.remove('is-down');
    if (this.hud && this.hud.touchLock) this.hud.touchLock.classList.remove('is-held');
  };

  /* ── enter ───────────────────────────────────────────────────────────── */
  CalmDream.prototype.enter = function () {
    this.view = this.app.view;
    UI.showScreen('battle');
    if (this.kitchen) document.body.classList.add('is-hearth');
    else document.body.classList.remove('is-hearth');
    var el = U.$id('screen-battle');
    if (el) {
      el.classList.remove('is-failing', 'is-breathe', 'is-won');
      el.classList.add('is-calm');
      el.classList.toggle('is-kitchen', this.kitchen);
    }
    document.body.classList.remove('is-breathing');
    this.bindings = this.bindings || setBindings(U.inputMode);
    this.applyInputMode();
    /* The HUD is the battle's, relabelled: save its copy before touching it,
       so the next dream sees it exactly as Dream 01 left it. */
    this.saveBattleHud();
    this._hudLast = null;
    this.cacheHud();
    this.computeGeometry();
    this.seedMotes();

    this.tally = { hot: 0, good: 0, early: 0, late: 0, passed: 0 };
    this.seen = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.spoons = 0;
    this.spoonDone = false;
    this.spoonOpen = false;
    this.rowIndex = -1;
    this.rowMade = 0;
    this.rowHot = 0;
    this.rowOpen = false;
    this.grown = [];
    this.harvested = [];
    this.dish = 0;
    this.temper = .5;
    this.particles = [];
    this.floaters = [];
    this.rings = [];
    this.swirls = [];
    this.active = [];
    this.paused = false;
    this.won = false;
    this.finished = false;
    this.resultsShown = false;
    this.loops = 0;

    this.audio.intensity = 0;
    this.audio.unlock();
    this.useAudioClock = !!(this.audio.ctx && this.audio.ctx.state !== 'closed');
    this.clockOffset = 0;
    this.syncHUD(true);
    this.startTimeline();
    this.audio.setFilter(16000, .3);
    this.audio.setMusicScale(1, .5);
    /* Issue #7: say where the food came from before the cooking starts. */
    var introSub = this.enc.introSub || 'The field keeps time. Tend it.';
    if (this.kitchen && window.SYN.Farm) {
      var pantry = window.SYN.Farm.pantry();
      if (pantry && pantry.crops.length) {
        var best = pantry.crops.filter(function (c) { return c.best; }).length;
        introSub = 'On the bench: ' + pantry.crops.map(function (c) { return c.name.toLowerCase(); }).join(', ') +
          ' — ' + window.SYN.Farm.stageName(pantry.grade) + (best < pantry.crops.length ? ', some picked green.' : ', all at their best.') +
          ' A guest is at the gate.';
      } else {
        introSub = 'The bench is nearly bare — nothing was harvested in the field yet. Warm water, and a guest at the gate. This evening can only happen once.';
      }
    }
    UI.callout(this.enc.introTitle || 'HARVEST & HEARTH', introSub, 'calm', 2600);
    this.audio.sfx('sprout');
    this.audio.sfx('level', { gain: .7 });
    this.clearChrome();
    this.live('The harvest begins. Answer each tender beat with its direction.');
    var tip = this.enc.patternHint
      ? (this.enc.patternName ? this.enc.patternName + ' — ' : '') + this.enc.patternHint
      : '';
    if (this.enc.resourceTip) tip += (tip ? ' ' : '') + this.enc.resourceTip;
    if (U.isTouch) tip += (tip ? ' ' : '') + 'Tap a ring, or swipe toward it.';
    if (tip) UI.toast(tip, 6800);
  };

  CalmDream.prototype.saveBattleHud = function () {
    if (window.SYN.__battleHudCopy) return;
    var copy = {}, classes = {};
    ['energy-value', 'energy-state', 'defense-value', 'mana-value', 'mana-row',
      'boss-kicker', 'boss-name', 'boss-title', 'boss-hp', 'boss-splits',
      'boss-splits-label', 'phase-name', 'phase-beat', 'combo-value', 'combo-mult',
      'lock-name'].forEach(function (id) {
      var node = U.$id(id);
      if (node) copy[id] = node.innerHTML;
    });
    ['.energy-panel .hud-label span', '.hud-defense', '.hud-mana',
      '.phase-panel .phase-kicker', '#combo-wrap > span', '#lock-panel .lock-kicker',
      '#lock-panel .lock-hint', '.key-cluster.compact .key-single',
      '.key-cluster.compact .key-copy b', '.key-cluster.compact .key-copy span',
      '#key-row .key-cluster .key-copy b', '#key-row .key-cluster .key-copy span', '#key-row',
      '.swipe-hint'].forEach(function (q) {
      var node = document.querySelector(q);
      if (node) classes[q] = node.className;
    });
    var text = {};
          ['.energy-panel .hud-label span', '.phase-panel .phase-kicker',
        '#combo-wrap > span', '#lock-panel .lock-kicker', '.swipe-hint',
        '#key-row .key-cluster .key-copy b', '#key-row .key-cluster .key-copy span',
        '#key-row .key-cluster.compact .key-copy b', '#key-row .key-cluster.compact .key-copy span'].forEach(function (q) {
        var node = document.querySelector(q);
        if (node) text[q] = node.textContent;
      });
    /* The Ward and Mana wrappers are rewritten wholesale by this dream, so
       save their markup and title as well as the values nested inside them. */
    var chrome = {};
    ['.hud-defense', '.hud-mana'].forEach(function (q) {
      var node = document.querySelector(q);
      if (node) chrome[q] = { html: node.innerHTML, title: node.getAttribute('title') || '' };
    });
    window.SYN.__battleHudChrome = chrome;
    window.SYN.__battleHudCopy = copy;
    window.SYN.__battleHudClasses = classes;
    window.SYN.__battleHudText = text;
  };

  CalmDream.prototype.clearChrome = function () {
    if (this.hud && this.hud.warning) this.hud.warning.classList.remove('is-on', 'is-critical');
    var w = U.$id('warning-edge');
    if (w) w.classList.remove('is-on');
    UI.warning(null);
  };

  /* ── the chart ─────────────────────────────────────────────────────────
     Eleven beats per sitting: beat 0 opens the row, beats 2–9 are eight
     tender beats, beat 10 is the spoon-beat. Sittings are 14 beats apart, so
     there is a rest, and the rise across sittings is a gentle half-beat
     shift rather than a tempo change. One lane per instant, always. */
  var STEP = 14;
  var ROW_OPEN = 0;
  var TENDER_AT = 2;
  var SPOON_AT = 10;
  var ROW_CLOSE = 12;

  CalmDream.prototype.lanesAt = function (row, i) {
    var garden = [
      ['U', 'L', 'D', 'R', 'D', 'R', 'U', 'L'],
      ['U', 'R', 'D', 'L', 'U', 'D', 'L', 'R'],
      ['L', 'U', 'R', 'D', 'R', 'U', 'L', 'D']
    ];
    var hearth = [
      ['R', 'U', 'L', 'D', 'U', 'R', 'D', 'L'],
      ['L', 'D', 'R', 'U', 'D', 'L', 'U', 'R'],
      ['U', 'L', 'D', 'R', 'L', 'D', 'R', 'U']
    ];
    var set = this.kitchen ? hearth : garden;
    var pick = row + (this.enc.motifOffset || 0);
    var motif = set[((pick % set.length) + set.length) % set.length];
    /* The counter-motion row: the field's last rows answer before they are
       asked — one lane earlier than the shape would suggest. Still one at a
       time. */
    if (this.enc.counter && row % 2 === 1) motif = motif.slice().reverse();
    return motif;
  };

  CalmDream.prototype.buildChart = function () {
    var notes = [];
    var n = this.rows;
    for (var r = 0; r < n; r++) {
      /* Rows 4–6 open a eighth-beat early each: the dream wakes up slowly
         rather than speeding up. Nothing here is faster than a heart. */
      var shift = Math.min(r, 3) * .25;
      var base = 4 + r * STEP + shift;
      notes.push({ beat: base + ROW_OPEN, lane: 'D', kind: 'open', row: r });
      var lanes = this.lanesAt(r, Math.floor(r / 3));
      for (var i = 0; i < lanes.length; i++) {
        notes.push({ beat: base + TENDER_AT + i * 1 + (i > 3 ? shift * .5 : 0), lane: lanes[i], kind: 'tender', row: r });
      }
      notes.push({ beat: base + SPOON_AT, lane: 'U', kind: 'spoon', row: r });
      notes.push({ beat: base + ROW_CLOSE, lane: 'D', kind: 'close', row: r });
    }
    notes.sort(function (a, b) { return a.beat - b.beat; });
    for (var k = 0; k < notes.length; k++) notes[k].noteId = 'c' + k;
    return notes;
  };

  CalmDream.prototype.totalRows = function () { return this.rows; };

  CalmDream.prototype.lastBeat = function () {
    var n = this.notes;
    return n.length ? n[n.length - 1].beat : 0;
  };

  CalmDream.prototype.startTimeline = function () {
    var start;
    if (this.useAudioClock && this.audio.ctx) {
      start = this.audio.playScene('battle', {
        bpm: this.bpm, variant: this.enc.audioVariant || (this.kitchen ? 'hearth' : 'garden'),
        startAt: this.audio.now() + 1.7
      });
      if (!start) start = this.audio.now() + 1.7;
    } else {
      /* Keep the soft clock in the same units the scene was constructed with,
         so the intro hold and the first beat do not jump. */
      start = this.now() + 1.7;
    }
    var self = this;
    var authored = this.buildChart();
    /* A reprise replays only the rows still unwritten; rows already picked
       stay picked, so a long evening never asks the same furrow twice. */
    var fromRow = this.rowIndex < 0 ? 0 : this.rowIndex;
    authored = authored.filter(function (n) { return n.row >= fromRow; });
    this.startAt = start;
    if (!authored.length) { this.finish(); return; }
    /* A second sitting must not stack wavetable engines the way re-entering a
       scene would; the score is already playing, only the chart restarts, a
       full bar later so the slide between sittings is a breath. */
    if (this.loops > 0) {
      this.audio.replayScene(.4);
      this.startAt = this.now() + this.spb * 2;
    }
    this.notes = authored.map(function (n) {
      return {
        beat: n.beat, lane: n.lane, kind: n.kind, row: n.row, noteId: n.noteId,
        time: self.startAt + n.beat * self.spb,
        judged: false, result: null, judgedAt: 0, scored: 0, called: false
      };
    });
    this.noteNext = 0;
    this.active = [];
    this.lastBeatTick = -2;
  };

  /* ── the clock ───────────────────────────────────────────────────────── */
  CalmDream.prototype.update = function (dt) {
    this.t += dt;
    this.updateAmbient(dt);
    if (this.paused) return;
    var now = this.now();
    for (var lf in this.laneFlash) this.laneFlash[lf] = Math.max(0, this.laneFlash[lf] - dt * 4);
    if (this.won) {
      this.updateEffects(dt);
      if (!this.resultsShown && now - this.victoryAt > 1.9) this.showResults();
      return;
    }
    if (this.finished) {
      this.updateEffects(dt);
      return;
    }
    var beat = (now - this.startAt) / this.spb;
    if (beat > this.lastBeat() + 3) {
      /* The chart has walked once. The field reprises rather than going
         silent; what has grown stays grown. The rows played are the ones
         not yet finished, so the ring keeps its place. */
      this.loops++;
      this.startTimeline();
      this.syncHUD(true);
      return;
    }
    if (beat >= 0) {
      var pulse = Math.floor(beat);
      if (pulse !== this.lastBeatTick) {
        this.lastBeatTick = pulse;
        if (UI.settings.beatGuide !== false) this.audio.sfx('softBeat', { gain: .3 });
      }
    }
    this.activateNotes(now);
    this.autoPass(now);
    this.callTender(now);
    this.syncHUD();
    this.updateEffects(dt);
  };

  CalmDream.prototype.updateAmbient = function (dt) {
    var v = this.view;
    for (var i = 0; i < this.motes.length; i++) {
      var m = this.motes[i];
      m.x += m.vx * dt + Math.sin(this.t * .4 + m.phase) * dt * 3;
      m.y += m.vy * dt;
      if (m.y < -8) { m.y = v.h + 8; m.x = Math.random() * v.w; }
      if (m.x < -8) m.x = v.w + 8;
      if (m.x > v.w + 8) m.x = -8;
    }
  };

  CalmDream.prototype.activateNotes = function (now) {
    while (this.noteNext < this.notes.length && this.notes[this.noteNext].time - 3.6 <= now) {
      this.active.push(this.notes[this.noteNext]);
      this.noteNext++;
    }
    /* Every frame trims, not only under pressure: a judged note outlives its
       own ring by a second and a half, then leaves. Otherwise a long evening
       would grow an active list nobody reads, and the earliest notes in it
       would shadow the live ones in beatAt(). */
    {
      var keep = [];
      for (var i = 0; i < this.active.length; i++) {
        var n = this.active[i];
        if (!n.judged || now < n.judgedAt + 1.4) keep.push(n);
        else if (now < n.time + 2.4) keep.push(n);
      }
      this.active = keep;
    }
  };

  /* The band opening is the invitation: a soft tick and the ring starts its
     closing sweep. Only the beat itself may be answered — the row's open and
     close beats are scenery on the ring, and a press near them is a nudge. */
  CalmDream.prototype.callTender = function (now) {
    for (var i = 0; i < this.active.length; i++) {
      var n = this.active[i];
      if (n.judged || n.called || n.kind === 'open' || n.kind === 'close') continue;
      if (now < n.time - this.windows.band - this.windows.good / 1000) continue;
      n.called = true;
      this.audio.sfx('softBeat', { gain: n.kind === 'spoon' ? .85 : .5, pitch: n.kind === 'spoon' ? .75 : 1 });
    }
  };

  /* A beat nobody tends passes. No energy, no penalty: the row grows a little
     less, and the next beat is exactly as patient as this one was. */
  CalmDream.prototype.autoPass = function (now) {
    var inputNow = now - UI.settings.offset / 1000;
    var late = this.windows.band + this.windows.good / 1000 + .08;
    for (var i = 0; i < this.active.length; i++) {
      var n = this.active[i];
      if (n.judged) continue;
      if (inputNow > n.time + late) {
        n.judged = true;
        n.judgedAt = now;
        n.result = 'pass';
        if (n.kind === 'tender') {
          this.seen++;
          this.tally.passed++;
          this.combo = 0;
          this.temper = Math.max(0, this.temper - .06);
          this.rings.push({
            x: this.geom.anchors[n.lane].x, y: this.geom.anchors[n.lane].y,
            r: this.geom.ar * 1.25, to: this.geom.ar * .7, life: 1.0, max: 1.0,
            color: '#b8cbb0', width: 1
          });
        }
      } else if (n.kind === 'close' && inputNow > n.time + late) {
        n.judged = true;
        this.closeRow(n.row);
      }
    }
  };

  /* ── input ───────────────────────────────────────────────────────────── */
  CalmDream.prototype.inputTime = function () {
    return this.now() - UI.settings.offset / 1000;
  };

  /* The beat whose band the hand is under, regardless of lane. */
  CalmDream.prototype.beatAt = function (time) {
    var best = null, bestD = Infinity;
    var half = this.windows.band + this.windows.good / 1000;
    for (var i = 0; i < this.active.length; i++) {
      var n = this.active[i];
      if (n.judged || n.kind === 'open' || n.kind === 'close') continue;
      var d = time - n.time;
      if (d < -half || d > half) continue;
      var abs = Math.abs(d);
      if (abs < bestD) { best = n; bestD = abs; }
    }
    return best;
  };

  /* Harvest windows are in milliseconds on both sides of a beat (hot 150,
     good 290 above), while kind and band are seconds. This is the only place
     the two meet, so an answer the ring calls gold is always called hot. */
  CalmDream.prototype.verdict = function (note, time) {
    var d = Math.abs((time - note.time) * 1000);
    if (d <= this.windows.hot) return 'hot';
    if (d <= this.windows.good) return 'good';
    return time < note.time ? 'early' : 'late';
  };

  CalmDream.prototype.handleLane = function (lane) {
    if (this.paused || this.finished || this.won) return;
    this.laneFlash[lane] = 1;
    var now = this.now();
    var time = this.inputTime();
    var note = this.beatAt(time);
    if (note && note.kind === 'spoon') {
      /* F is the spoon; a direction under the spoon-beat's band is still
         worth something, but the spoon itself wants F. Say so, kindly. */
      this.nudge(lane, 'spoon');
      return;
    }
    if (note && note.lane !== lane) {
      this.nudge(lane, 'wrong');
      return;
    }
    if (!note) {
      this.nudge(lane, 'wait');
      return;
    }
    this.resolve(note, this.verdict(note, time), lane, now);
  };

  /* A nudge is the game's whole punishment: the temper dips, the dish loses
     a speck, the ring says why. Lucidity never moves. */
  CalmDream.prototype.nudge = function (lane, why) {
    this.combo = 0;
    this.temper = Math.max(0, this.temper - .05);
    this.dish = Math.max(0, this.dish - 3);
    var a = this.geom.anchors[lane];
    this.rings.push({
      x: a.x, y: a.y, r: this.geom.ar * 1.05, to: this.geom.ar * 1.45,
      life: .6, max: .6, color: '#f0e6cc', width: 1
    });
    var text = why === 'wrong' ? 'other hand' : why === 'spoon' ? 'the spoon-beat' : 'not yet';
    this.floaters.push({
      x: a.x, y: a.y - this.geom.ar - 8, text: text, color: '#f3ead4',
      life: 1.0, max: 1.0, size: 10, vy: -14
    });
    this.audio.sfx('harvestOff', { gain: why === 'wrong' ? .55 : .3 });
    this.syncHUD();
  };

  /* Every tender note has one owner: this function. A note is either tended
     (hot or kind) or it was pressed outside its window, which is a nudge and
     leaves the note unjudged so it can still pass on its own. */
  CalmDream.prototype.resolve = function (note, result, lane, now) {
    if (note.judged) return;
    if (result !== 'hot' && result !== 'good') {
      this.nudge(lane, 'wait');
      return;
    }
    note.judged = true;
    note.judgedAt = now;
    note.result = result;
    if (note.kind === 'tender') this.seen++;
    {
      this.tally[result]++;
      this.combo++;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      this.temper = Math.min(1, this.temper + (result === 'hot' ? .05 : .03));
      this.dish = Math.min(100, this.dish + (result === 'hot' ? 15 : 8));
      var row = note.row;
      this.tendRow(result === 'hot');
      if (this.rowMade >= this.perRow && row != null) this.rowDone(row);
      this.audio.sfx(result === 'hot' ? 'harvestPerfect' : 'harvestGood', { gain: result === 'hot' ? .8 : .65 });
      UI.judge(result === 'hot' ? 'Tender' : 'Kind', result === 'hot' ? 'perfect' : 'good');
      var a = this.geom.anchors[lane];
      this.rings.push({
        x: a.x, y: a.y, r: this.geom.ar, to: this.geom.ar * (result === 'hot' ? 3.2 : 2.5),
        life: result === 'hot' ? 1.0 : .75, max: result === 'hot' ? 1.0 : .75,
        color: result === 'hot' ? '#ffe9a6' : '#d6ecbc', width: result === 'hot' ? 2.6 : 1.6
      });
      this.swirls.push({
        x: a.x, y: a.y, life: result === 'hot' ? 1.15 : .85, max: result === 'hot' ? 1.15 : .85,
        color: result === 'hot' ? '#fff0bc' : '#e4f0cc', petals: result === 'hot' ? 9 : 5, seed: Math.random() * TAU
      });
      this.floaters.push({
        x: a.x, y: a.y - this.geom.ar * 1.6,
        text: result === 'hot' ? (this.kitchen ? 'just right' : 'in bloom') : 'good',
        color: result === 'hot' ? '#fff0bc' : '#e0eec9', life: result === 'hot' ? 1.3 : 1,
        max: result === 'hot' ? 1.3 : 1, size: result === 'hot' ? 12 : 10, vy: -18
      });
    }
    this.syncHUD();
  };

  /* ── the row ─────────────────────────────────────────────────────────── */
  CalmDream.prototype.tendRow = function (hot) {
    if (!this.rowOpen) {
      this.rowOpen = true;
      this.rowMade = 0;
      this.rowHot = 0;
    }
    if (this.rowMade >= this.perRow) return;
    this.rowMade++;
    if (hot) this.rowHot++;
  };

  /* A row is a sitting of eight tender beats. Three good answers ripen it:
     two of them hot makes it a bloom (field) or a proper dish (hearth). A
     row that was not tended is picked green — still food, just not the best. */
  CalmDream.prototype.rowDone = function (row) {
    var st = this.stations[row];
    if (!st) return;
    /* One row, one sit-down: a second rowDone (from a close beat and the
       eighth tender both landing in the same week) must not pick twice. */
    if (this.grown[row]) return;
    var made = Math.min(this.rowMade, this.perRow);
    var blooms = made >= 3 && this.rowHot >= 2;
    this.harvested.push({
      name: st.name, from: st.from || null, row: row,
      kind: blooms ? (this.kitchen ? 'dish' : 'bloom') : 'pick',
      hot: this.rowHot, made: made
    });
    this.grown[row] = { made: made, hot: this.rowHot };
    this.rowOpen = false;
    this.rowMade = 0;
    this.rowHot = 0;
    this.audio.sfx(this.kitchen ? 'plate' : 'sprout', { gain: .7 });
    this.floaters.push({
      x: this.geom.cx, y: this.geom.cy - this.geom.bossR - 34,
      text: (this.kitchen ? 'PLATED · ' : 'PICKED · ') + String(st.name).toUpperCase(),
      color: '#ffe9b4', life: 2.4, max: 2.4, size: 11, vy: -8
    });
    var next = row + 1;
    if (next >= this.rows) {
      this.finish();
      return;
    }
    this.rowIndex = next;
    this.spoonDone = false;
    this.rowMade = 0;
    this.rowHot = 0;
  };

  /* The row closes at its close beat whatever came of it. This is the only
     place a row can end besides tending its eighth beat, and it is guarded
     by the row index so a row is never picked twice. */
  CalmDream.prototype.closeRow = function (row) {
    if (row !== this.rowIndex || row < 0) return;
    this.rowDone(row);
  };

  /* ── spoon-beat (F) ──────────────────────────────────────────────────── */
  CalmDream.prototype.tenderDown = function () {
    if (this.paused || this.finished || this.won) return;
    this.fDown = true;
    this.fDownAt = this.now();
    if (this.hud && this.hud.touchLock) this.hud.touchLock.classList.add('is-held');
  };

  CalmDream.prototype.tenderUp = function () {
    if (this.hud && this.hud.touchLock) this.hud.touchLock.classList.remove('is-held');
    if (!this.fDown) return;
    this.fDown = false;
    if (this.paused || this.finished || this.won) return;
    this.spoonStrike();
  };

  /* The spoon opens the row: in the field it sows a seed, at the hearth it
     lifts the dish. Press it on the spoon-beat's own band. F is the spoon in
     every layout, so the same finger that locks a target in Dream 01 tends
     the earth here. */
  CalmDream.prototype.spoonStrike = function () {
    if (this.spoonDone) {
      this.audio.sfx('softBeat', { gain: .28, pitch: 1.35 });
      return;
    }
    var now = this.now();
    var time = this.inputTime();
    var note = this.beatAt(time);
    var v = note && note.kind === 'spoon' ? this.verdict(note, time) : null;
    if (note && v !== 'hot' && v !== 'good') {
      /* The hand was under the spoon's band but not inside the golden one:
         the spoon answers a beat early or late as a nudge, not as silence. */
      this.nudge('U', 'spoon');
      return;
    }
    if (!v || (v !== 'hot' && v !== 'good')) {
      this.nudge('U', 'spoon');
      return;
    }
    note.judged = true;
    note.judgedAt = now;
    note.result = 'spoon';
    this.spoonDone = true;
    this.spoons++;
    this.dish = Math.min(100, this.dish + (v === 'hot' ? 26 : 14));
    this.temper = Math.min(1, this.temper + .04);
    this.combo++;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    if (v === 'hot') this.tendRow(true);
    if (this.kitchen) {
      this.audio.sfx('plate', { gain: .8 });
      this.floaters.push({ x: this.geom.cx, y: this.geom.cy + this.geom.ar * 1.9, text: 'THE SPOON SINGS', color: '#ffe9b4', life: 1.8, max: 1.8, size: 11, vy: -12 });
      this.swirls.push({ x: this.geom.cx, y: this.geom.cy, life: 1.5, max: 1.5, color: '#ffdfa6', petals: 12, seed: 0 });
    } else {
      this.audio.sfx('sprout', { gain: .9 });
      this.audio.sfx('potion', { gain: .3 });
      this.floaters.push({ x: this.geom.cx, y: this.geom.cy + this.geom.ar * 1.9, text: 'A SEED SOWN', color: '#d6ecbc', life: 1.8, max: 1.8, size: 11, vy: -12 });
      this.swirls.push({ x: this.geom.cx, y: this.geom.cy + this.geom.ar * 1.2, life: 1.6, max: 1.6, color: '#e0f0c8', petals: 14, seed: .5 });
    }
    UI.callout(this.kitchen ? 'THE SPOON SINGS' : 'THE FIELD ANSWERS',
      this.kitchen ? 'A little more of the dish, just right.' : 'Something is growing between the rows.', 'calm', 1600);
    this.syncHUD();
  };

  /* ── keys ────────────────────────────────────────────────────────────── */
  CalmDream.prototype.isTenderKey = function (key) {
    if (!this.bindings) return key === 'f' || key === 'keyf';
    var label = this.bindings.tenderLabel.toLowerCase();
    return this.bindings.tenderCodes.indexOf(key) >= 0 || key === 'key' + label || key === label;
  };

  /* Issue #8: in co-op both hands act on the one ring, each from its own
     keys. A hand that presses the other half's direction is turned onto its
     own side rather than being told off — the field does not care which
     hand lands where, only that the beat is met. */
  CalmDream.prototype.keyDown = function (key, repeat) {
    if (this.paused || this.finished || this.won) return false;
    var Coop = window.SYN.Coop;
    var coop = !!(Coop && Coop.enabled());
    var side = coop ? Coop.owner(key) : null;
    if (coop && side) {
      var own = Coop.laneFor(side, key);
      if (own) {
        if (!repeat) this.handleLane(own);
        var ke = this.laneEls && this.laneEls[own];
        if (ke) ke.classList.add('is-down');
        return true;
      }
      if (Coop.lockCodeFor(side).toLowerCase() === String(key).toLowerCase()) {
        if (!repeat) this.tenderDown();
        return true;
      }
      return false;
    }
    var lane = this.bindings && this.bindings.lanes[key];
    if (lane) {
      if (!repeat) this.handleLane(lane);
      var k = this.laneEls && this.laneEls[lane];
      if (k) k.classList.add('is-down');
      return true;
    }
    if (this.isTenderKey(key)) {
      if (!repeat) this.tenderDown();
      return true;
    }
    return false;
  };

  CalmDream.prototype.keyUp = function (key) {
    var Coop = window.SYN.Coop;
    if (Coop && Coop.enabled()) {
      var side = Coop.owner(key);
      var own = side ? Coop.laneFor(side, key) : null;
      if (own) {
        var ko = this.laneEls && this.laneEls[own];
        if (ko) ko.classList.remove('is-down');
        return true;
      }
      if (side && Coop.lockCodeFor(side).toLowerCase() === String(key).toLowerCase()) {
        this.tenderUp();
        return true;
      }
      return false;
    }
    var lane = this.bindings && this.bindings.lanes[key];
    if (lane) {
      var k = this.laneEls && this.laneEls[lane];
      if (k) k.classList.remove('is-down');
      return true;
    }
    if (this.isTenderKey(key)) {
      this.tenderUp();
      return true;
    }
    return false;
  };

  /* The lock button and keys are the spoon here. app.js routes them by these
     names in every scene, so one input path serves both dreams. */
  CalmDream.prototype.lockDown = function () { this.tenderDown(); };
  CalmDream.prototype.lockUp = function () { this.tenderUp(); };
  CalmDream.prototype.cycleTarget = function () { this.tenderDown(); this.tenderUp(); };
  CalmDream.prototype.snapToBoss = function () { this.tenderDown(); this.tenderUp(); };
  CalmDream.prototype.flashLock = function () {};
  CalmDream.prototype.lastTargetCycleAt = -1;

  CalmDream.prototype.pointerDown = function (x, y, id) {
    if (this.paused || this.finished || this.won) return;
    if (!U.isTouch) return;
    var g = this.geom;
    for (var lane in g.anchors) {
      var a = g.anchors[lane];
      if (Math.hypot(x - a.x, y - a.y) <= g.ar + 30) {
        this.handleLane(lane);
        return;
      }
    }
    this.pointerState = { x0: x, y0: y, id: id, triggered: false };
  };

  CalmDream.prototype.pointerMove = function (x, y, id) {
    var p = this.pointerState;
    if (!p || p.triggered) return;
    if (this.paused || this.finished || this.won) return;
    var dx = x - p.x0, dy = y - p.y0;
    if (Math.hypot(dx, dy) > 30) {
      p.triggered = true;
      this.handleLane(Chart.laneForDirection(dx, dy));
    }
  };

  CalmDream.prototype.pointerUp = function () { this.pointerState = null; };

  /* ── finish, results, pause ──────────────────────────────────────────── */
  CalmDream.prototype.accuracy = function () {
    if (!this.seen) return 100;
    return (this.tally.hot + this.tally.good * .62) / this.seen * 100;
  };

  CalmDream.prototype.finish = function () {
    if (this.won) return;
    this.won = true;
    this.victoryAt = this.now();
    this.resultsShown = false;
    var el = U.$id('screen-battle');
    if (el) el.classList.add('is-won');
    this.audio.intensity = 0;
    this.audio.sfx(this.kitchen ? 'plate' : 'sprout');
    this.audio.sfx('victory', { gain: .5 });
    this.audio.stopScene(2.4);
    UI.callout(this.kitchen ? 'THE MEAL IS READY' : 'THE HARVEST IS IN',
      this.enc.winSub || 'The dream leans back and lets the evening happen.', 'calm', 3200);
    this.audio.setFilter(16000, .8);
    var self = this;
    setTimeout(function () {
      if (!self.audio) return;
      self.audio.pendingScene = null;
      self.audio.playScene('results');
    }, 1600);
    this.syncHUD(true);
  };

  CalmDream.prototype.showResults = function () {
    if (this.resultsShown) return;
    this.resultsShown = true;
    var acc = this.accuracy();
    var blooms = 0, first = null;
    for (var i = 0; i < this.harvested.length; i++) {
      var h = this.harvested[i];
      if (h.kind !== 'pick') { blooms++; if (!first) first = h; }
    }
    var counts = { perfect: this.tally.hot, good: this.tally.good, nice: this.tally.early + this.tally.late, miss: this.tally.passed };
    var grade = Chart.grade(acc, 0);
    if (grade === 'S' && this.tally.passed > 0) grade = 'A';
    var Farm = window.SYN.Farm;
    if (Farm && this.enc.record !== false) {
      Farm.record(this.encId, { accuracy: acc, blooms: blooms, rows: this.rows, grade: grade });
      /* Issue #7: the basket the hearth cooks from, and the dish the guest
         tastes. The chain is written here, at the moment the grade is known,
         so neither screen has to infer it later. */
      if (this.kitchen) {
        var pantry = Farm.pantry();
        var reaction = Farm.guestReaction(grade, pantry ? pantry.blooms : blooms);
        Farm.recordChain('dish', {
          grade: grade, blooms: blooms, name: this.dishName || 'Hearth Stew',
          guest: reaction.tier, reactor: 'The neighbour at the gate', line: reaction.line
        });
        this.guestReaction = reaction;
        this.lootName = this.dishName || 'Hearth Stew';
      } else {
        Farm.recordChain('field', {
          grade: grade, blooms: blooms, accuracy: acc,
          crops: this.harvested.map(function (h) {
            return { name: h.name, from: h.from, best: h.kind === 'bloom', made: h.made };
          })
        });
      }
    }
    /* The field opens the hearth. Say which door this cleared, and which
       one is waiting, in the calm dream's own words rather than a rank. */
    var next = window.SYN.Farm && !this.kitchen && window.SYN.Farm.isOpen('hearth')
      ? 'The hearth at night is open now.' : null;
    if (next) this.live(next + ' Nothing here can be lost.');
    var loot = null;
    var chainLine;
    if (this.kitchen && this.dishName) {
      var guest = this.guestReaction || (Farm && Farm.guestReaction(grade, blooms));
      loot = { name: this.dishName, rank: '—', slot: 'dish', effect: 'Something warm. It keeps.' };
      if (guest) chainLine = guest.title + ' ' + guest.line;
    } else if (first) {
      loot = { name: first.name, rank: '—', slot: 'seed', effect: 'A good crop. Plant it again.' };
      chainLine = 'The basket goes to the bench. ' + (blooms ? blooms + ' crops came in at their best for the hearth.' : 'The hearth will cook with what ripened.');
    }
    UI.openResults({
      title: this.enc.name || 'Harvest & Hearth',
      enemyLine: 'Dream 02 · ' + (this.kitchen ? 'The Hearth' : 'The Field') + ' · ' + this.rows + ' rows tended',
      grade: this.sides.length > 1 && window.SYN.Coop ? window.SYN.Coop.effectiveGrade(grade, this.sides) : grade,
      stars: acc >= 92 ? 3 : acc >= 75 ? 2 : 1,
      score: Math.round(acc * 55 + this.maxCombo * 6 + blooms * 120),
      accuracy: acc,
      maxCombo: this.maxCombo,
      counts: counts,
      energy: 100,
      splits: this.rows,
      extraLabel: this.kitchen ? 'Plated' : 'Picked',
      extraValue: this.rows,
      waves: this.spoons,
      loot: loot,
      spoilsDone: !loot,
      newBest: true,
      note: (chainLine ? chainLine + ' ' : '') + ((this.enc.gradeNotes || {})[grade] || (this.kitchen ? 'The kettle was still warm when you woke.' : 'The furrows are straight. The rest can wait.'))
        + (this.kitchen ? '' : ' Next: the hearth at night cooks this harvest for a guest.')
    });
    this.live('The harvest is kept.');
  };

  CalmDream.prototype.pause = function () {
    if (this.paused || this.won) return false;
    this.paused = true;
    this.resetInputState();
    if (!this.useAudioClock) this.pauseWall = performance.now() / 1000;
    this.audio.suspend();
    return true;
  };

  CalmDream.prototype.resume = function () {
    if (!this.paused) return;
    this.paused = false;
    this.resetInputState();
    if (!this.useAudioClock) this.clockOffset += performance.now() / 1000 - this.pauseWall;
    this.audio.resume();
  };

  /* There is no failure state to come back from. Keep the name so nothing
     that asks for it has to branch. */
  CalmDream.prototype.resumeAfterBreath = function () { this.resume(); };

  CalmDream.prototype.exit = function () {
    document.body.classList.remove('is-hearth');
    if (this.hudKeyRow) this.hudKeyRow.classList.remove('is-calm-keys');
    if (UI.restoreBattleHud) UI.restoreBattleHud();
    /* Leaving a calm dream must not leave its score queued for the next one. */
    if (this.audio.pendingScene && this.audio.pendingScene.opts && this.audio.pendingScene.opts.variant) {
      this.audio.pendingScene = null;
    }
    this.audio.intensity = 0;
    this.audio.stopScene(.6);
    this.audio.setFilter(16000, .2);
    this.audio.setMusicScale(1, .2);
    var el = U.$id('screen-battle');
    if (el) el.classList.remove('is-won', 'is-failing', 'is-breathe', 'is-calm', 'is-kitchen');
  };

  CalmDream.prototype.live = function (msg) {
    var el = U.$id('battle-live');
    if (el) el.textContent = msg;
  };

  CalmDream.prototype.fxCount = function (n) {
    var lv = U.QUALITY_LEVELS[U.quality] || U.QUALITY_LEVELS.high;
    return Math.max(1, Math.round(n * lv.fx));
  };

  CalmDream.prototype.updateEffects = function (dt) {
    var i;
    for (i = this.particles.length - 1; i >= 0; i--) {
      var p = this.particles[i];
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
      p.vy += (p.grav || 0) * dt; p.vx *= Math.pow(.6, dt);
      if (p.life <= 0) this.particles.splice(i, 1);
    }
    for (i = this.floaters.length - 1; i >= 0; i--) {
      var f = this.floaters[i];
      f.life -= dt; f.y += (f.vy || -16) * dt;
      if (f.life <= 0) this.floaters.splice(i, 1);
    }
    for (i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].life -= dt;
      if (this.rings[i].life <= 0) this.rings.splice(i, 1);
    }
    for (i = this.swirls.length - 1; i >= 0; i--) {
      this.swirls[i].life -= dt;
      if (this.swirls[i].life <= 0) this.swirls.splice(i, 1);
    }
  };

  /* The renderer extends this same prototype, so the scene has to exist on
     SYN before calm_render.js loads. */
  window.SYN.CalmDream = CalmDream;
  /* The old name stays as an alias so a stray reference cannot break a run. */
  window.SYN.HarvestScene = CalmDream;
})();
