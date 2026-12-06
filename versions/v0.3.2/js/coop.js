/* ══════════════════════════════════════════════════════════════════════════
   CO-OP — issue #8. A second Lucid Synthesizer on the bench.

   Two hands, two halves of the screen. The left player takes W/A/S/D and F,
   the right player I/J/K/L and H. Each hand has its own ring and its own
   authored beat stream in its own half, so neither can steal the other's
   input or the other's notes; both blades land on the same boss. Since
   v0.3.2 each hand also carries its own lucid energy, so one hand can fall
   out of the fight while the other keeps striking the shared core. Before
   either hand may synthesize lucid energy it has to pass a latency check: a
   short run of prompts on that hand's own keys, measuring how long the
   finger took, and grading the two hands against each other.

   Everything here is local (same keyboard, same screen). Nothing is sent
   over a network; the latency check measures this device's own input.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var U = window.SYN.U;
  var UI = window.SYN.UI;

  var STORE_KEY = 'syn.lucid.coop.v1';

  /* Left hand W/A/S/D + F, right hand I/J/K/L + H. The ownership is fixed:
     a split fight needs two disjoint key sets, so a solo layout preference
     can never hand the same letter to both hands. */
  /* `e.code` is preferred but may be missing on an exotic keyboard; accept
     the visible letter too, so co-op never goes dead because a browser sent
     `key` instead of `code`. */
  function keyMatches(code, wanted) {
    var c = String(code || '').toLowerCase();
    var w = String(wanted || '').toLowerCase();
    return !!c && (c === w || c.slice(-1) === w.slice(-1));
  }

  var HANDS = {
    p1: {
      id: 'p1', name: 'Left hand', side: 'left',
      lanes: { U: 'KeyW', D: 'KeyS', L: 'KeyA', R: 'KeyD' },
      lock: 'KeyF', short: 'F'
    },
    p2: {
      id: 'p2', name: 'Right hand', side: 'right',
      lanes: { U: 'KeyI', D: 'KeyK', L: 'KeyJ', R: 'KeyL' },
      lock: 'KeyH', short: 'H'
    }
  };

  var Coop = {
    /* Whether the dreamer has recruited a second hand at the menu. */
    active: false,
    /* Kept for saves written by v0.3.0. Co-op seats are fixed now: WASD and
       IJKL are two hands, not two layouts of one hand. */
    leftSet: 'wasd',
    /* Input mode the latency check was passed on. A new surface asks again. */
    checkedMode: null,
    check: null,
    hands: HANDS,

    enabled: function () { return !!Coop.active; },
    isChecked: function (mode) {
      var m = U.resolveInputMode(mode || U.inputMode);
      return Coop.checkedMode === m && !!(Coop.results && Coop.results.p1 && Coop.results.p2);
    },
    sides: function () { return Coop.active ? ['p1', 'p2'] : ['p1']; },
    other: function (side) { return side === 'p2' ? 'p1' : 'p2'; },

    /* The physical codes this hand owns. The issue's own words: left hand
       WASD + F, right hand IJKL + H. Fixed, so the two halves of one
       keyboard never fight over the same key. */
    lanesFor: function (id) { return HANDS[id].lanes; },
    lockCodeFor: function (id) { return HANDS[id].lock; },
    keyMatches: keyMatches,
    laneFor: function (id, code) {
      var map = Coop.lanesFor(id);
      for (var lane in map) {
        if (keyMatches(code, map[lane])) return lane;
      }
      return null;
    },
    owner: function (code) {
      /* Ownership is a property of the two disjoint key sets, not of whether
         the menu switch happens to be on. A battle built for two rings must
         keep resolving its keys even if the setting is changed underneath it. */
      for (var s = 0; s < 2; s++) {
        var id = s ? 'p2' : 'p1';
        if (Coop.laneFor(id, code) || keyMatches(code, Coop.lockCodeFor(id))) return id;
      }
      return null;
    },
    isLockFor: function (id, code) {
      return !!id && keyMatches(code, Coop.lockCodeFor(id));
    },
    /* The lane a direction lands in, moved onto the hand's half of the ring. */
    laneOnSide: function (lane, id) {
      if (!Coop.active || !lane) return lane;
      var leftLanes = { U: true, L: true };
      var isLeftLane = !!leftLanes[lane];
      var wantsLeft = HANDS[id].side === 'left';
      if (isLeftLane === wantsLeft) return lane;
      return lane === 'U' ? 'D' : lane === 'D' ? 'U' : lane === 'L' ? 'R' : 'L';
    },

    /* Everyone's grade is usually only the left hand's; a second hand wins
       the evening only if both hands shared the work. */
    effectiveGrade: function (grade, sides) {
      if (!sides || sides.length < 2 || !Coop.active) return grade;
      var ranks = ['E', 'D', 'C', 'B', 'A', 'S'];
      var g = ranks.indexOf(grade) < 0 ? 2 : ranks.indexOf(grade);
      var per = Coop.check && Coop.results;
      var other = Coop.results ? Coop.results.p2 : null;
      /* A hand that never passed the latency check is still carried, one
         rank down: the evening is shared, not spoiled. */
      var cap = other && other.grade ? ranks.indexOf(other.grade) : g - 1;
      return ranks[Math.max(0, Math.min(g, cap))];
    },

    save: function () {
      U.storage.set(STORE_KEY, {
        leftSet: Coop.leftSet, checkedMode: Coop.checkedMode, results: Coop.results || null
      });
    },
    load: function () {
      var v = U.storage.get(STORE_KEY, {}) || {};
      if (v.leftSet === 'ijkl') Coop.leftSet = 'ijkl';
      Coop.checkedMode = v.checkedMode || null;
      Coop.results = v.results || null;
    },
    forget: function () {
      Coop.checkedMode = null;
      Coop.results = null;
      U.storage.set(STORE_KEY, { leftSet: Coop.leftSet });
    }
  };
  Coop.load();
  window.SYN.Coop = Coop;

  /* ── the latency check ───────────────────────────────────────────────────
     Ten prompts, five per hand, in a fixed alternating order so both hands
     face the same shape. A press is scored on how late it came after the
     prompt lit (0 ms is perfect, more than 420 ms is a miss). The average of
     the ten is the pair's latency; the hand that arrived later is named. */
  var WINDOW_MS = 420;
  var PROMPTS = [
    { side: 'p1', role: 'lane', lane: 'U' }, { side: 'p2', role: 'lane', lane: 'U' },
    { side: 'p1', role: 'lane', lane: 'L' }, { side: 'p2', role: 'lane', lane: 'R' },
    { side: 'p1', role: 'lock' },            { side: 'p2', role: 'lock' },
    { side: 'p1', role: 'lane', lane: 'D' }, { side: 'p2', role: 'lane', lane: 'D' },
    { side: 'p1', role: 'lane', lane: 'R' }, { side: 'p2', role: 'lane', lane: 'L' }
  ];

  function promptCode(p) {
    if (p.role === 'lock') return Coop.lockCodeFor(p.side);
    return Coop.lanesFor(p.side)[p.lane];
  }
  function prettyCode(code) {
    var m = /^Key(.)$/.exec(code || '');
    if (m) return m[1];
    return String(code || '').replace('Arrow', '').toUpperCase();
  }
  Coop.promptCode = promptCode;
  Coop.prettyCode = prettyCode;

  function startCheck(opts) {
    opts = opts || {};
    Coop.check = {
      i: 0,
      litAt: 0,
      shownAt: 0,
      results: { p1: [], p2: [] },
      onDone: opts.onDone || null,
      onFail: opts.onFail || null,
      done: false,
      last: null
    };
    UI.openOverlay('latency');
    scheduleNext(700);
  }
  Coop.startCheck = startCheck;

  /* The prompt currently lit, or null between prompts. */
  Coop.currentPrompt = function () {
    var c = Coop.check;
    if (!c || c.done || c.i >= PROMPTS.length) return null;
    if (!c.litAt) return null;
    return PROMPTS[c.i];
  };

  /* Called from the overlay's buttons and from the keyboard path. Returns
     'ok', 'wrong', 'late' or 'idle'. `code` is the physical key pressed. */
  Coop.strike = function (side, code) {
    var c = Coop.check;
    if (!c || c.done) return 'idle';
    var p = PROMPTS[c.i];
    if (!p) return 'idle';
    if (side !== p.side) {
      /* The other hand's prompt is not a failure — the wrong hand simply
         does not reach the other's half. Say which hand this prompt waits
         for and keep the clock running. */
      if (UI.toast) UI.toast('This one waits for the ' + HANDS[p.side].name.toLowerCase() + '.');
      return 'wrong';
    }
    if (code && !keyMatches(code, promptCode(p))) {
      if (UI.toast) UI.toast('That is not this prompt’s key — press ' + prettyCode(promptCode(p)) + '.');
      return 'wrong';
    }
    var now = performance.now();
    if (!c.litAt) return 'idle';
    var dt = now - c.litAt;
    if (dt > WINDOW_MS) {
      c.results[p.side].push({ ms: WINDOW_MS, missed: true, code: promptCode(p) });
      c.last = { side: side, ms: WINDOW_MS, missed: true };
    } else {
      c.results[p.side].push({ ms: Math.round(dt), code: promptCode(p) });
      c.last = { side: side, ms: Math.round(dt) };
    }
    c.i++;
    c.litAt = 0;
    if (c.i >= PROMPTS.length) finishCheck();
    else scheduleNext(650);
    UI.syncLatency && UI.syncLatency();
    return 'ok';
  };

  function scheduleNext(delay) {
    var c = Coop.check;
    if (!c || c.done) return;
    if (c.timer) clearTimeout(c.timer);
    c.timer = setTimeout(function () {
      if (!Coop.check || Coop.check !== c || c.done) return;
      c.litAt = performance.now();
      c.shownAt = c.litAt;
      UI.syncLatency && UI.syncLatency();
      /* The window itself closes in 420 ms; after that, the prompt counts as
         a miss and the next one lights. */
      c.timer = setTimeout(function () {
        var cur = Coop.check;
        if (!cur || cur !== c || cur.done || !c.litAt) return;
        var p = PROMPTS[c.i];
        c.results[p.side].push({ ms: WINDOW_MS, missed: true, code: promptCode(p) });
        c.last = { side: p.side, ms: WINDOW_MS, missed: true };
        c.i++;
        c.litAt = 0;
        if (c.i >= PROMPTS.length) finishCheck();
        else scheduleNext(650);
        UI.syncLatency && UI.syncLatency();
      }, WINDOW_MS);
    }, delay);
  }

  function summarise(list) {
    if (!list || !list.length) return { avg: null, best: null, misses: 0, grade: null };
    var sum = 0, best = Infinity, misses = 0;
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (r.missed) misses++;
      else if (r.ms < best) best = r.ms;
      sum += r.ms;
    }
    var avg = Math.round(sum / list.length);
    var grade = avg <= 140 ? 'S' : avg <= 210 ? 'A' : avg <= 290 ? 'B' : avg <= 360 ? 'C' : 'D';
    return { avg: avg, best: best === Infinity ? null : best, misses: misses, grade: grade };
  }

  function finishCheck() {
    var c = Coop.check;
    if (!c || c.done) return;
    c.done = true;
    c.litAt = 0;
    if (c.timer) clearTimeout(c.timer);
    var p1 = summarise(c.results.p1);
    var p2 = summarise(c.results.p2);
    Coop.results = { p1: p1, p2: p2, at: Date.now() };
    var avg = Math.round((p1.avg + p2.avg) / 2);
    Coop.results.pair = {
      avg: avg,
      spread: Math.abs(p1.avg - p2.avg),
      misses: p1.misses + p2.misses,
      grade: avg <= 150 ? 'S' : avg <= 230 ? 'A' : avg <= 320 ? 'B' : 'C'
    };
    Coop.checkedMode = U.resolveInputMode(U.inputMode);
    Coop.save();
    UI.syncLatency && UI.syncLatency();
    /* The numbers stay on screen; the follow-up waits for Continue, which
       closes the dialog before asking the menu or selector to move. */
  }

  /* The check stays open until the pair presses Continue, so both hands can
     read their numbers; the callback fires once, from Continue or the key
     that stands in for it. */
  Coop.confirm = function () {
    var c = Coop.check;
    if (!c || !c.done) return false;
    return true;
  };

  Coop.close = function () {
    var c = Coop.check;
    if (c && c.timer) clearTimeout(c.timer);
    /* A follow-up belongs to exactly this check. Continue captures it
       before close; anything closed another way drops it, so a later,
       unrelated check can never restart an old fight. */
    Coop._afterCheck = null;
    Coop.check = null;
    if (UI.closeOverlay) UI.closeOverlay('latency');
  };

  /* Arm the check and, from the result screen, descend into the dream. */
  Coop.ensureCheck = function (after) {
    if (Coop.isChecked()) {
      if (after) after();
      return;
    }
    startCheck({
      onDone: function () {},
      onFail: null
    });
    Coop._afterCheck = after || null;
  };
  Coop.runCheckCallback = function () {
    var cb = Coop._afterCheck;
    Coop._afterCheck = null;
    if (cb) cb();
  };

  Coop.summarise = summarise;
  Coop.PROMPTS = PROMPTS;
})();
