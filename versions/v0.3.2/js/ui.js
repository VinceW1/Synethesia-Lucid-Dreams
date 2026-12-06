/* ══════════════════════════════════════════════════════════════════════════
   UI — DOM overlays, persistence, and the touch latency calibration.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var U = window.SYN.U;
  var audio = window.SYN.audio;
  var Gear = window.SYN.Gear;
  var id = U.$id;
  var SETTINGS_KEY = 'syn.lucid.settings.v1';

  var settings = Object.assign({
    music: 62,
    sfx: 85,
    offset: 0,
    motion: false,
    beatGuide: true,
    muted: false,
    calibrated: false,
    input: 'auto',
    quality: 'auto'
  }, U.storage.get(SETTINGS_KEY, {}));

  /* The stored choice is applied before the first frame, so a returning player
     gets their controls and their framerate from the menu onward. */
  /* A stored explicit mode must beat the ?input= hint in the URL. */
  var forcedInput = null;
  try { forcedInput = new URLSearchParams(window.location.search).get('input'); } catch (e) {}
  if (forcedInput && !(settings.input && settings.input !== 'auto')) U.setInputMode(forcedInput);
  else U.setInputMode(settings.input);
  settings.input = U.inputMode;
  var forcedQuality = null;
  try { forcedQuality = new URLSearchParams(window.location.search).get('quality'); } catch (e) {}
  U.setQuality(forcedQuality && settings.quality === 'auto' ? forcedQuality : settings.quality);
  settings.quality = U.qualityChoice;
  if (U.isTouch) {
    document.body.classList.add('is-touch');
    document.documentElement.classList.add('is-touch');
  }

  var els = {};
  var app = null;
  var currentScreen = 'menu';
  var openStack = [];
  var calib = null;

  function cache() {
    [
      'screen-menu', 'screen-select', 'screen-battle', 'sleep-tint', 'stage',
      'btn-sound', 'btn-select-sound', 'btn-select-settings', 'btn-start', 'btn-tutorial', 'btn-settings', 'btn-credits',
      'btn-back-menu', 'sort-chips', 'btn-enter', 'toast', 'fade', 'flash', 'warning-edge',
      'overlay-pause', 'overlay-results', 'overlay-settings', 'overlay-tutorial',
      'overlay-credits', 'overlay-calibrate', 'overlay-latency', 'breathe-hud',
      'btn-resume', 'btn-restart', 'btn-pause-settings', 'btn-quit', 'pause-copy',
      'res-grade', 'res-title', 'res-note', 'res-stars', 'res-score', 'res-acc', 'res-combo',
      'res-perfect', 'res-good', 'res-nice', 'res-miss', 'res-energy', 'res-splits', 'res-waves',
      'res-record', 'btn-res-retry', 'btn-res-select', 'res-enemy', 'res-loot-list',
      'res-splits-label', 'res-coop-line', 'btn-res-menu', 'btn-pause-menu', 'btn-settings-menu', 'btn-fullscreen',
      'battle-recover', 'btn-battle-recover', 'btn-battle-reopen',
      'vol-music', 'out-music', 'vol-sfx', 'out-sfx', 'offset-range', 'out-offset',
      'toggle-motion', 'toggle-beat', 'toggle-mute', 'btn-settings-close', 'btn-settings-done',
      'btn-calibrate', 'settings-input-mode',
      'overlay-latency', 'btn-latency-close', 'btn-latency-retry', 'btn-latency-done',
      'btn-lat-p1', 'btn-lat-p2', 'lat-p1-result', 'lat-p2-result', 'latency-pair', 'latency-copy',
      'btn-coop', 'btn-coop-toggle', 'btn-res-coop', 'coop-status', 'coop-seam', 'coop-keys',
      'judge-p1', 'judge-p2',
      'btn-tutorial-close', 'btn-tutorial-ok', 'btn-credits-close', 'btn-credits-ok',
      'btn-calib-skip', 'calib-pad', 'calib-count', 'calib-result', 'calib-window',
      'btn-calib-accept', 'btn-calib-retry', 'calib-status',
      'foot-keys', 'menu-hint', 'tutorial-lock-copy', 'tutorial-ring', 'tutorial-keys',
      'breathe-stage', 'breathe-prompt', 'breathe-sub', 'breathe-pips', 'btn-abandon', 'breathe-live',
      'judge', 'center-callout', 'warning', 'potion-feed', 'combo-value', 'combo-wrap',
      'energy-value', 'energy-fill', 'energy-state', 'defense-value',
      'boss-name', 'boss-title', 'boss-kicker', 'boss-fill', 'boss-hp', 'boss-shield',
      'boss-splits', 'boss-splits-label', 'minion-rail', 'phase-name', 'phase-beat', 'phase-pips',
      'lock-name', 'lock-panel', 'btn-touch-lock', 'btn-pause', 'screen-battle', 'swipe-hint'
    ].forEach(function (k) { els[k] = id(k); });
  }

  function saveSettings() {
    U.storage.set(SETTINGS_KEY, settings);
  }

  function applySettings() {
    syncInputUI();
    /* Issue #5: a one-press way into full screen, which is where every panel
       has the room it was designed for. The button only appears where the
       browser allows it; nothing depends on it. */
    var fsBtn = U.$id('btn-fullscreen');
    if (fsBtn) {
      var canFs = !!(document.documentElement.requestFullscreen && document.fullscreenEnabled !== false);
      fsBtn.classList.toggle('hidden', !canFs);
      var markFs = function () {
        fsBtn.setAttribute('aria-pressed', String(!!document.fullscreenElement));
        fsBtn.textContent = document.fullscreenElement ? 'Leave full screen' : 'Play full screen';
      };
      markFs();
      if (!fsBtn._fsBound) {
        fsBtn._fsBound = true;
        U.on(fsBtn, 'click', function () {
          try {
            if (document.fullscreenElement) document.exitFullscreen();
            else document.documentElement.requestFullscreen().catch(function () {});
          } catch (e) {}
          setTimeout(function () { if (app && app.resize) app.resize(); markFs(); }, 120);
        });
        document.addEventListener('fullscreenchange', function () {
          markFs();
          if (app && app.resize) setTimeout(function () { app.resize(); }, 120);
        });
      }
    }
    if (els['vol-music']) els['vol-music'].value = String(settings.music);
    if (els['out-music']) els['out-music'].textContent = String(settings.music);
    if (els['vol-sfx']) els['vol-sfx'].value = String(settings.sfx);
    if (els['out-sfx']) els['out-sfx'].textContent = String(settings.sfx);
    if (els['offset-range']) els['offset-range'].value = String(settings.offset);
    if (els['out-offset']) els['out-offset'].textContent = settings.offset + ' ms';
    if (els['toggle-motion']) els['toggle-motion'].setAttribute('aria-pressed', String(!!settings.motion));
    if (els['toggle-beat']) els['toggle-beat'].setAttribute('aria-pressed', String(settings.beatGuide !== false));
    if (els['toggle-mute']) els['toggle-mute'].setAttribute('aria-pressed', String(!!settings.muted));
    audio.setMusicVolume(settings.music / 100);
    audio.setSfxVolume(settings.sfx / 100);
    audio.setMuted(settings.muted);
    syncSoundIcons();
  }

  function syncInputUI() {
    var wrap = U.$id('input-modes');
    var known = settings.input !== 'auto';
    syncTouchChrome();
    if (wrap) {
      U.$qa('button', wrap).forEach(function (b) {
        b.setAttribute('aria-checked', String(b.getAttribute('data-input') === settings.input));
        b.classList.toggle('is-on', b.getAttribute('data-input') === settings.input);
      });
    }
    var qw = U.$id('quality-modes');
    if (qw) {
      U.$qa('button', qw).forEach(function (b) {
        b.setAttribute('aria-checked', String(b.getAttribute('data-quality') === settings.quality));
      });
    }
    if (els['settings-input-mode']) {
      els['settings-input-mode'].textContent = known
        ? (U.isTouch ? 'Touch input · WASD + F also live' : U.input.name + ' keys')
        : (U.isTouch ? 'Touch controls (automatic)' : 'WASD + F (automatic)');
    }
    if (els['btn-calibrate']) els['btn-calibrate'].classList.toggle('hidden', !U.isTouch);
    syncControlCopy();
  }

  /* Static copy in the menu and tutorial must follow the chosen controls,
     just as the battle keycaps and lock hint do. `auto` resolves the same way
     the battle bindings do. */
  /* Issue #6: the same four fingers mean different things in different
     dreams. The menu footer names what they do in the dream the sleeper is
     about to enter, not what the knight's sword does. */
  var DREAM_VERBS = {
    darkknight: { lane: 'strike', lanePlural: 'strike', lock: 'lock', hedge: '<em>Strike</em> the beat · <em>F</em> locks a target · <em>Enter</em> to breathe' },
    harvest: { lane: 'tend', lanePlural: 'tend', lock: 'plant', hedge: '<em>Tend</em> the beat · <em>F</em> plants or serves · <em>Enter</em> to begin' },
    carousel: { lane: 'answer', lanePlural: 'answer', lock: 'ring', hedge: '<em>Answer</em> the beat' },
    umbral: { lane: 'listen', lanePlural: 'listen', lock: 'still', hedge: '<em>Listen</em> for the low chords' },
    clockwork: { lane: 'count', lanePlural: 'count', lock: 'wind', hedge: '<em>Count</em> with the saint' }
  };
  function dreamVerbs() {
    var id = 'darkknight';
    try {
      if (app && app.sceneName === 'select' && app.scene && app.scene.current) {
        var d = app.scene.current();
        if (d && DREAM_VERBS[d.id]) id = d.id;
      }
    } catch (e) {}
    return DREAM_VERBS[id] || DREAM_VERBS.darkknight;
  }
  window.SYN.dreamVerbs = dreamVerbs;

  function syncControlCopy() {
    var mode = U.resolveInputMode(U.inputMode);
    var coop = !!(window.SYN.Coop && window.SYN.Coop.enabled());
    var foot = els['foot-keys'];
    if (foot && coop) {
      foot.innerHTML = '<b>W</b><b>A</b><b>S</b><b>D</b> <em>left</em><span class="sep">·</span><b>I</b><b>J</b><b>K</b><b>L</b> <em>right</em>';
      foot.setAttribute('title', 'Left hand W/A/S/D + F · right hand I/J/K/L + H');
    }
    var layouts = {
      wasd: { keys: ['W', 'A', 'S', 'D'], lock: 'F' },
      ijkl: { keys: ['I', 'J', 'K', 'L'], lock: 'H' },
      arrows: { keys: ['↑', '←', '↓', '→'], lock: 'F' }
    };
    var set = layouts[mode];
    var verbs = dreamVerbs();
    if (foot && !coop) {
      if (!set) {
        foot.innerHTML = '<em>Swipe / tap</em><span class="sep">·</span><em>LOCK target</em><span class="sep">·</span><em>Hold to breathe</em>';
      } else {
        var keys = set.keys.map(function (k) { return '<b>' + k + '</b>'; }).join('');
        foot.innerHTML = keys + ' <em>' + verbs.lane + '</em><span class="sep">·</span><b>' + set.lock +
          '</b> <em>' + verbs.lock + '</em><span class="sep">·</span><b>Enter</b> <em>breathe</em>';
      }
    }
    if (els['menu-hint']) {
      els['menu-hint'].textContent = set
        ? 'The dreamer is listening. Press Enter to descend.'
        : 'The dreamer is listening. Tap Synthesize Lucid Energy to descend.';
    }
    var lockHint = document.getElementById('lock-hint');
    if (lockHint && set) {
      lockHint.innerHTML = coop
        ? 'Tap <kbd>LOCK</kbd> · <kbd>F</kbd> left hand · <kbd>H</kbd> right hand'
        : 'Tap <kbd>' + set.lock + '</kbd> to cycle · hold to return';
    }
    var lockCopy = els['tutorial-lock-copy'];
    if (lockCopy) {
      lockCopy.innerHTML = set
        ? 'Tap <kbd>' + set.lock + '</kbd> to cycle your lock; hold <kbd>' + set.lock + '</kbd> to snap back.'
        : 'Tap the <kbd>LOCK</kbd> button to cycle your lock; hold it to snap back.';
    }
    var ring = els['tutorial-ring'];
    if (ring) {
      ring.style.display = set ? '' : 'none';
      if (set) {
        var caps = ring.querySelectorAll('b, span');
        for (var i = 0; i < caps.length && i < 4; i++) caps[i].textContent = set.keys[i];
      }
    }
    var kd = els['tutorial-keys'];
    if (kd) {
      kd.style.display = set ? '' : 'none';
      if (set) {
        var all = kd.querySelectorAll('span');
        for (var j = 0; j < all.length; j++) all[j].textContent = j < 4 ? set.keys[j] : set.lock;
      }
    }
  }

  /* Everything that was shown or hidden by "is this a touch device" follows
     the chosen controls now, so switching in Settings takes effect at once. */
  function syncTouchChrome() {
    /* These are legibility choices, not layout: keep them inline so they win
       over the stylesheet rules whatever the cascade order. */
    var keyRow = document.querySelector('.key-row');
    var swipe = document.querySelector('.swipe-hint');
    var lock = document.querySelector('.touch-lock');
    /* A split fight has two key sets; one layout's key row would lie. The
       co-op legend (`#coop-keys`) takes its place. */
    var coopBattle = !!(window.SYN.Coop && window.SYN.Coop.enabled()) && currentScreen === 'battle';
    if (keyRow) keyRow.style.display = (U.isTouch || coopBattle) ? 'none' : '';
    /* The stylesheet intentionally hides the swipe hint by default (including
       under body.is-touch), so show it explicitly rather than clearing the
       inline value and losing the cascade. */
    if (swipe) swipe.style.display = U.isTouch ? 'block' : 'none';
    /* The target button is never hidden: it is the only pointer-friendly lock
       control, and a hybrid laptop needs it with or without touch mode. */
    if (lock) lock.style.display = '';
  }

  function chooseInput(mode) {
    U.setInputMode(mode);
    /* Auto follows the hardware; an explicit choice is remembered. */
    settings.input = U.normalizeInput(mode);
    document.body.classList.toggle('is-touch', U.isTouch);
    document.documentElement.classList.toggle('is-touch', U.isTouch);
    saveSettings();
    syncInputUI();
    if (app && app.scene && app.scene.applyInputMode && app.sceneName === 'battle') {
      app.scene.applyInputMode();
      if (app.scene.applyKeyLabels) app.scene.applyKeyLabels();
    }
    audio.sfx('uiOn', { gain: .7 });
    toast(U.input.name === 'Touch' ? 'Touch controls on · WASD + F still work' : U.input.name + ' controls on');
  }

  function chooseQuality(name) {
    settings.quality = U.setQuality(name);
    /* Resizing re-reads the quality level, and a manual pick disables auto-drop. */
    if (app) { app.slowFrames = 0; app.resize(); }
    saveSettings();
    if (app) app.resize();
    syncInputUI();
    audio.sfx('ui');
  }

  function syncSoundIcons() {
    ['btn-sound', 'btn-select-sound'].forEach(function (k) {
      var b = els[k];
      if (!b) return;
      b.classList.toggle('is-muted', !!settings.muted);
      b.setAttribute('aria-pressed', String(!!settings.muted));
      b.title = settings.muted ? 'Sound off (M)' : 'Sound on (M)';
    });
  }

  function toggleSound() {
    audio.unlock();
    settings.muted = !settings.muted;
    saveSettings();
    applySettings();
    audio.sfx(settings.muted ? 'back' : 'uiOn', { gain: .8 });
  }

  /* ── issue #8: the latency check is drawn by coop.js (it owns the clock)
     and painted here, because every dialog on this page is a panel in the
     overlay stack. ─────────────────────────────────────────────────────── */
  function latencySideText(side) {
    var C = window.SYN.Coop;
    if (!C || !C.check) return '';
    var prompts = C.PROMPTS || [];
    var r = C.check.results && C.check.results[side] ? C.check.results[side] : [];
    var waiting = 0;
    for (var i = 0; i < prompts.length; i++) if (prompts[i].side === side) waiting++;
    if (!r.length) return 'waiting · ' + waiting + ' prompts';
    var last = r[r.length - 1];
    var missed = 0, sum = 0;
    for (var j = 0; j < r.length; j++) {
      if (r[j].missed) missed++; else sum += r[j].ms;
    }
    var shown = last.missed ? 'missed' : (last.code ? 'on ' + C.prettyCode(last.code) + ' · ' : '') + last.ms + ' ms';
    var left = waiting - r.length;
    return shown + (left > 0 ? ' · ' + left + ' left' : ' · done') + (missed ? ' · ' + missed + ' missed' : '');
  }
  function syncLatency() {
    var C = window.SYN.Coop;
    var p1 = els['btn-lat-p1'], p2 = els['btn-lat-p2'];
    if (!C) return;
    var prompt = C.currentPrompt();
    [p1, p2].forEach(function (el, k) {
      if (!el) return;
      var side = k ? 'p2' : 'p1';
      var isUp = !!(prompt && prompt.side === side);
      el.classList.toggle('is-lit', isUp);
      el.classList.toggle('is-waiting', !isUp && !!(C.check && !C.check.done));
      var res = els[k ? 'lat-p2-result' : 'lat-p1-result'];
      if (res) res.textContent = latencySideText(side);
      var key = el.querySelector('.lat-key');
      if (key) key.textContent = isUp && prompt ? C.prettyCode(C.promptCode(prompt)) : (side === 'p1' ? 'W' : 'I');
    });
    var pair = els['latency-pair'];
    var done = C.check && C.check.done;
    if (pair) {
      if (done && C.results) {
        pair.textContent = 'Pair latency ' + C.results.pair.avg + ' ms · ' + C.results.pair.grade + ' · the hands are ' + C.results.pair.spread + ' ms apart.' +
          (C.results.pair.spread > 90 ? ' The later hand may need a moment to settle.' : ' They are well matched.');
      } else if (prompt) {
        pair.textContent = 'Prompt ' + (C.check.i + 1) + ' of ' + (C.PROMPTS ? C.PROMPTS.length : 10) + ' — ' + (prompt.side === 'p1' ? 'left' : 'right') + ' hand.';
      } else {
        pair.textContent = 'Both hands are waiting for the next prompt.';
      }
    }
    if (els['btn-latency-done']) els['btn-latency-done'].disabled = !done;
  }
  function hitLatency(side, code, how) {
    var C = window.SYN.Coop;
    if (!C) return false;
    var r = C.strike(side, code);
    if (r === 'ok') audio.sfx('ui', { gain: .4 });
    else if (r === 'wrong') audio.sfx('back', { gain: .3 });
    if (how !== 'pointer') syncLatency();
    return r !== 'idle';
  }
  function finishLatency() {
    var C = window.SYN.Coop;
    if (!C) return;
    var c = C.check;
    if (!C.confirm()) return;
    audio.sfx('ui');
    /* Close the check before asking the menu or the selector to move. Those
       screens refuse to start while a dialog is open, so calling back first
       left a checked pair stuck in front of the closed check. */
    var onDone = c && c.onDone;
    var after = C._afterCheck;
    C.close();
    if (onDone) onDone(C.results);
    if (after) after();
  }
  function toggleCoop() {
    var C = window.SYN.Coop;
    if (!C) return;
    /* A battle is built for one bench or two. Changing the bench from
       Settings mid-fight would leave the rings and the key handling out of
       step, so the switch waits for the next dream. */
    if (app && app.sceneName === 'battle' && app.battle && !app.battle.finished) {
      toast('Co-op is set between dreams — this fight keeps the bench it started with.', 3600);
      syncCoopCopy();
      return;
    }
    C.active = !C.active;
    audio.sfx(C.active ? 'ui' : 'back');
    if (C.active && !C.isChecked()) { C.startCheck({ onDone: function () {} }); syncLatency(); }
    syncCoopCopy();
    syncLatency();
  }
  /* "Play again split screen" from the results screen: turn co-op on, run
     the check if needed, then actually restart the fight as a pair. */
  function recruitAndCheck() {
    var C = window.SYN.Coop;
    if (!C) return;
    C.active = true;
    if (C.isChecked()) {
      syncCoopCopy();
      if (app && app.restartBattle) app.restartBattle();
      return;
    }
    C.startCheck({ onDone: function () {} });
    C._afterCheck = function () {
      if (app && app.restartBattle) app.restartBattle();
    };
    syncCoopCopy();
    syncLatency();
  }
  function syncCoopCopy() {
    var C = window.SYN.Coop;
    if (!C) return;
    if (els['btn-coop']) els['btn-coop'].setAttribute('aria-pressed', String(!!C.active));
    if (els['btn-coop-toggle']) {
      els['btn-coop-toggle'].setAttribute('aria-pressed', String(!!C.active));
      els['btn-coop-toggle'].textContent = C.active ? 'Co-op: on' : 'Co-op: off';
    }
    if (els['btn-coop']) {
      els['btn-coop'].textContent = C.active ? 'Second synthesizer on · split screen · latency check' : 'Recruit a second synthesizer';
    }
    var status = els['coop-status'];
    if (status) {
      if (!C.active) status.textContent = 'One dreamer on the bench.';
      else if (C.isChecked()) {
        status.textContent = 'Split screen: left W/A/S/D + F owns the left ring, right I/J/K/L + H the right ring. Each hand has its own lucid energy; if one falls, the other fights the same boss. Latency ' +
          Math.round((C.results.p1.avg + C.results.p2.avg) / 2) + ' ms.';
      } else status.textContent = 'Two hands, two rings, one boss — and each hand has its own lucid energy. The latency check still has to be passed before synthesizing.';
    }
    var seam = els['coop-seam'];
    var battle = els['screen-battle'];
    if (seam) seam.classList.toggle('is-on', !!C.active);
    if (battle) battle.classList.toggle('is-coop', !!C.active);
    syncTouchChrome();
    if (typeof syncControlCopy === 'function') syncControlCopy();
  }

  function openOverlay(which) {
    var el = id('overlay-' + which);
    if (!el) return;
    /* Only the top dialog is exposed to assistive technology. A Settings
       dialog opened over Pause hides and disables Pause until it closes. */
    var lower = topOverlay();
    if (lower && lower !== which) {
      var le = id('overlay-' + lower);
      if (le) { le.setAttribute('aria-hidden', 'true'); le.inert = true; }
    }
    if (!el._returnFocus) el._returnFocus = document.activeElement;
    el.inert = false;
    if (which === 'latency') syncLatency();
    /* A dialog always opens with its first button in view, even if it was
       scrolled on a previous visit. */
    el.scrollTop = 0;
    el.classList.add('is-open');
    el.setAttribute('aria-hidden', 'false');
    if (openStack.indexOf(which) < 0) openStack.push(which);
    var focusable = el.querySelector('button:not(:disabled), input');
    if (focusable) setTimeout(function () { try { focusable.focus({ preventScroll: true }); } catch (e) {} }, 60);
  }

  function closeOverlay(which) {
    var el = id('overlay-' + which);
    if (!el) return;
    /* Hiding a dialog while focus is still inside it makes the browser warn
       that focus is trapped in an aria-hidden subtree. Release every control
       first (the document can report body while the renderer still holds the
       button), then make the closed subtree inert. */
    var focusables = el.querySelectorAll('button, input, select, textarea, a[href], [tabindex]');
    for (var f = 0; f < focusables.length; f++) {
      try { focusables[f].blur(); } catch (e) {}
    }
    el.classList.remove('is-open');
    el.setAttribute('aria-hidden', 'true');
    el.inert = true;
    var i = openStack.indexOf(which);
    if (i >= 0) openStack.splice(i, 1);
    /* Reveal the dialog underneath, then return focus to the control that
       opened this one rather than dropping it to the document body. */
    var lower = topOverlay();
    var lowerEl = lower ? id('overlay-' + lower) : null;
    if (lowerEl) {
      lowerEl.inert = false;
      lowerEl.setAttribute('aria-hidden', 'false');
    }
    var ret = el._returnFocus;
    el._returnFocus = null;
    var canReturn = ret && ret !== document.body && ret !== document.documentElement &&
      ret.focus && document.contains(ret) && !ret.inert;
    if (which !== 'pause' && canReturn) {
      setTimeout(function () { try { ret.focus({ preventScroll: true }); } catch (e) {} }, 0);
    } else if (lowerEl) {
      var nextFocus = lowerEl.querySelector('button:not(:disabled), input');
      if (nextFocus) setTimeout(function () { try { nextFocus.focus({ preventScroll: true }); } catch (e) {} }, 0);
    }
  }

  function anyOverlayOpen() { return openStack.length > 0; }
  function topOverlay() { return openStack.length ? openStack[openStack.length - 1] : null; }

  function closeAllOverlays() {
    /* Closing the dialog must also stop its scheduled clicks. */
    if (openStack.indexOf('calibrate') >= 0) closeCalibration();
    openStack.slice().forEach(closeOverlay);
  }

  /* The battle screen with no scene behind it: no clock, no pause target, no
     results. Reveal a plain exit instead of an inert screen. */
  function showBattleRecover() {
    if (els['battle-recover']) els['battle-recover'].classList.add('is-on');
  }
  function hideBattleRecover() {
    if (els['battle-recover']) els['battle-recover'].classList.remove('is-on');
  }

  function showScreen(name) {
    currentScreen = name;
    if (name !== 'battle') hideBattleRecover();
    ['menu', 'select', 'battle'].forEach(function (s) {
      var el = id('screen-' + s);
      if (el) el.classList.toggle('is-hidden', s !== name);
    });
    if (name === 'battle') {
      closeAllOverlays();
    }
    if (els['breathe-hud']) els['breathe-hud'].classList.remove('is-on');
  }

  function toast(msg, ms) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.classList.add('is-on');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { els.toast.classList.remove('is-on'); }, ms || 2400);
  }

  function fade(on, ms) {
    return new Promise(function (resolve) {
      if (!els.fade) return resolve();
      els.fade.style.transitionDuration = (ms || 500) + 'ms';
      els.fade.classList.toggle('is-on', on);
      setTimeout(resolve, ms || 500);
    });
  }

  function flash() {
    if (!els.flash) return;
    els.flash.classList.remove('fire');
    void els.flash.offsetWidth;
    els.flash.classList.add('fire');
  }

  function callout(title, sub, cls, time) {
    var el = els['center-callout'];
    if (!el) return;
    el.innerHTML = '';
    var b = document.createElement('b');
    b.textContent = title;
    el.appendChild(b);
    if (sub) {
      var span = document.createElement('span');
      span.textContent = sub;
      el.appendChild(span);
    }
    el.className = 'center-callout ' + (cls || '');
    void el.offsetWidth;
    el.classList.add('show');
    el.style.animationDuration = (time || 2200) + 'ms';
  }

  function judge(text, cls, side) {
    /* A split fight judges each hand over its own ring; the single centre
       judge is for one-hand runs (and the calm dream). */
    var el = side === 'p1' ? els['judge-p1'] : side === 'p2' ? els['judge-p2'] : els.judge;
    if (!el) return;
    el.textContent = text;
    el.className = 'judge' + (side ? ' judge-side judge-' + side : '') + ' ' + (cls || '');
    void el.offsetWidth;
    el.classList.add('show');
  }

  function warning(text, critical) {
    var el = els.warning;
    if (!el) return;
    if (!text) { el.classList.remove('is-on', 'is-critical'); return; }
    el.textContent = text;
    el.classList.add('is-on');
    el.classList.toggle('is-critical', !!critical);
  }

  function potionMessage(text) {
    var feed = els['potion-feed'];
    if (!feed) return;
    var n = document.createElement('span');
    n.className = 'potion-msg';
    n.textContent = text;
    feed.appendChild(n);
    setTimeout(function () { n.remove(); }, 1900);
  }

  function gentle() {
    return !!settings.motion || U.reducedMotion;
  }

  function openPause(copy) {
    if (els['pause-copy']) els['pause-copy'].textContent = copy || 'Take a breath. The current will wait.';
    openOverlay('pause');
  }

  function openResults(data) {
    var grade = data.grade || 'C';
    els['res-grade'].textContent = grade;
    els['res-title'].textContent = data.title || 'Dark Knight Fantasy';
    els['res-note'].textContent = data.note || 'The moat goes still.';
    if (els['res-enemy']) els['res-enemy'].textContent = data.enemyLine || '';
    if (els['res-splits-label']) els['res-splits-label'].textContent = data.extraLabel || 'Splinters survived';
    var stars = data.stars || 0;
    if (els['res-stars']) {
      U.$qa('span', els['res-stars']).forEach(function (s, i) {
        s.classList.toggle('on', i < stars);
      });
    }
    els['res-score'].textContent = U.fmt(data.score || 0);
    els['res-acc'].textContent = (data.accuracy || 0).toFixed(1) + '%';
    els['res-combo'].textContent = String(data.maxCombo || 0);
    els['res-perfect'].textContent = String(data.counts.perfect || 0);
    els['res-good'].textContent = String(data.counts.good || 0);
    els['res-nice'].textContent = String(data.counts.nice || 0);
    els['res-miss'].textContent = String(data.counts.miss || 0);
    els['res-energy'].textContent = String(Math.round(data.energy || 0));
    els['res-splits'].textContent = String(data.extraValue == null ? (data.splits || 0) : data.extraValue);
    els['res-waves'].textContent = String(data.waves || 0);
    var coopLine = els['res-coop-line'];
    if (coopLine) {
      coopLine.hidden = !data.coop;
      coopLine.textContent = data.coopLine || '';
    }
    renderLoot(data.loot, data.spoilsDone);
    els['res-record'].textContent = data.newBest ? 'A new record for this dream.' : 'The dream remembers your timing.';
    els['res-record'].classList.toggle('is-record', !!data.newBest);
    openOverlay('results');
  }

  /* The results panel is where a rank clear pays out. It names the piece, the
     slot it fills and the exact number it changes; nothing is a mystery box. */
  function renderLoot(loot, spoilsDone) {
    var box = els['res-loot-list'];
    if (!box) return;
    box.innerHTML = '';
    if (!loot) {
      var empty = document.createElement('span');
      empty.className = 'rl-empty';
      empty.textContent = spoilsDone
        ? 'No new spoils — every relic of this rank is yours.'
        : 'The dream offered no gear this time.';
      box.appendChild(empty);
      return;
    }
    var item = document.createElement('div');
    item.className = 'rl-item';
    var rank = document.createElement('span');
    rank.className = 'rank ' + (Gear ? Gear.rankClass(loot.rank) : 'rank-f');
    rank.textContent = loot.rank;
    var body = document.createElement('div');
    var tag = document.createElement('em');
    tag.className = 'rl-tag';
    tag.textContent = 'New ' + (loot.slot || 'gear').toLowerCase();
    var name = document.createElement('b');
    name.textContent = loot.name;
    var effect = document.createElement('span');
    effect.textContent = loot.effect;
    body.appendChild(tag);
    body.appendChild(name);
    body.appendChild(effect);
    item.appendChild(rank);
    item.appendChild(body);
    box.appendChild(item);
  }

  function startCalibration(onDone) {
    audio.unlock();
    /* A retry must not leave the previous pulse loop or flash timer alive. */
    if (calib) {
      calib.running = false;
      if (calib.timer) clearInterval(calib.timer);
      if (calib.pulseTimer) clearTimeout(calib.pulseTimer);
      if (calib.finishTimer) clearTimeout(calib.finishTimer);
    }
    calib = {
      /* One second of lead-in, then six pulses at 84 BPM. The first pulse is
         live now instead of being skipped, which is what made the old test
         feel like it had no beats at all.

         Issue #4/#3: on a machine where the audio context has not been
         unlocked by a gesture, audio.now() sits at 0 and never advances, so
         the metronome never reached its first beat and the test was a blank
         circle. The test now has its own wall clock that it starts fresh on
         every open, and does not depend on the audio clock at all. */
      clock: performance.now() / 1000,
      start: performance.now() / 1000 + .9,
      period: 60 / 84,
      taps: [],
      offsets: [],
      count: 0,
      running: true,
      lastBeat: -1,
      onDone: onDone,
      spread: 0,
      finishTimer: null,
      timer: null,
      pulseTimer: null
    };
    var pad = els['calib-pad'];
    if (pad) pad.classList.remove('beat');
    els['calib-count'].textContent = '0';
    els['calib-result'].textContent = 'Waiting for the pulse…';
    els['calib-result'].parentElement.classList.remove('is-good', 'is-bad');
    els['calib-window'].textContent = '±0.30 s';
    els['calib-status'].textContent = 'Tap the glowing circle on each beat. Six clean taps will tune the dream to your hand.';
    els['btn-calib-accept'].disabled = true;
    els['btn-calib-retry'].classList.remove('hidden');
    openOverlay('calibrate');
    calibrationLoop();
    /* Timers keep the test alive when a tab throttles rAF; a background tab
       still gets a slower metronome rather than a silent, frozen dialog. */
    calib.timer = setInterval(calibrationLoop, 40);
  }

  function calibrationClock() {
    return performance.now() / 1000;
  }

  function calibrationLoop() {
    if (!calib || !calib.running) return;
    var now = calibrationClock();
    var idx = Math.floor((now - calib.start) / calib.period);
    if (now < calib.start - .2) idx = -1;
    if (idx !== calib.lastBeat && idx >= 0) {
      calib.lastBeat = idx;
      var at = calib.start + idx * calib.period;
      if (at > now - .12 && at < now + .5) audio.sfx('calibClick', { at: at, gain: .8 });
      var pad = els['calib-pad'];
      if (pad) {
        if (calib.pulseTimer) clearTimeout(calib.pulseTimer);
        pad.classList.remove('beat');
        void pad.offsetWidth;
        pad.classList.add('beat');
        /* Hold the glow long enough to see on a phone, then clear it so the
           next pulse visibly re-triggers instead of inheriting an old class. */
        calib.pulseTimer = setTimeout(function () {
          if (pad) pad.classList.remove('beat');
        }, 320);
      }
    }
    if (calib.count < 6) els['calib-window'].textContent = idx < 0 ? 'listen…' : '±0.30 s';
    if (calib.count >= 6 && calib.running) finishCalibration();
  }

  function finishCalibration() {
    if (!calib) return;
    calib.running = false;
    if (calib.timer) { clearInterval(calib.timer); calib.timer = null; }
    if (calib.pulseTimer) { clearTimeout(calib.pulseTimer); calib.pulseTimer = null; }
    if (calib.finishTimer) { clearTimeout(calib.finishTimer); calib.finishTimer = null; }
    var pad = els['calib-pad'];
    if (pad) pad.classList.remove('beat');
    var offsets = calib.offsets.slice();
    if (!offsets.length) {
      els['calib-result'].textContent = 'No clear taps. Try again with the pulse.';
      els['btn-calib-accept'].disabled = true;
      return;
    }
    offsets.sort(function (a, b) { return a - b; });
    var mid = offsets.length % 2 ? offsets[(offsets.length - 1) / 2] : (offsets[offsets.length / 2 - 1] + offsets[offsets.length / 2]) / 2;
    calib.median = Math.round(mid * 1000 / 5) * 5;
    var min = offsets[0], max = offsets[offsets.length - 1];
    calib.spread = Math.round((max - min) * 1000);
    var dir = calib.median > 6 ? 'late' : calib.median < -6 ? 'early' : 'right on the pulse';
    els['calib-count'].textContent = String(offsets.length);
    els['calib-result'].textContent = 'Your taps land ' + (calib.median === 0 ? 'on' : Math.abs(calib.median) + ' ms ' + dir) + '.';
    els['calib-result'].parentElement.classList.add('is-good');
    els['calib-window'].textContent = 'spread ' + calib.spread + ' ms';
    els['btn-calib-accept'].disabled = false;
    if (calib.spread > 130) {
      els['calib-result'].parentElement.classList.replace('is-good', 'is-bad');
      els['calib-result'].textContent = 'A little noisy — accept, or try again.';
    }
    audio.sfx('select');
  }

  function calibrationTap(e) {
    if (!calib || !calib.running) return;
    if (calib.offsets.length >= 6) return;
    if (e) e.preventDefault();
    var now = calibrationClock();
    var raw = (now - calib.start) / calib.period;
    var idx = Math.round(raw);
    if (idx < 0) return;
    /* One clean tap per beat: mashing the pad must not fake a calibration. */
    if (calib.taps.indexOf(idx) !== -1) return;
    var at = calib.start + idx * calib.period;
    var off = now - at;
    if (Math.abs(off) > .3) {
      els['calib-result'].textContent = 'Closer to the pulse — tap when the ring blooms.';
      return;
    }
    calib.offsets.push(off);
    calib.taps.push(idx);
    calib.count = calib.offsets.length;
    els['calib-count'].textContent = String(calib.count);
    els['calib-window'].textContent = '±0.30 s';
    els['calib-result'].textContent = Math.abs(off) < .055 ? 'Clean.' : (off > 0 ? 'A little late.' : 'A little early.');
    audio.sfx('calibTap', { gain: .9 });
    if (calib.count >= 6) {
      els['calib-result'].textContent = 'Reading your hands…';
      if (calib.finishTimer) clearTimeout(calib.finishTimer);
      calib.finishTimer = setTimeout(finishCalibration, 420);
    }
  }

  function acceptCalibration() {
    if (!calib) return;
    if (calib.median != null && isFinite(calib.median)) {
      settings.offset = U.clamp(calib.median, -150, 150);
      settings.calibrated = true;
      saveSettings();
      applySettings();
      toast('Touch timing tuned to ' + (settings.offset === 0 ? 'the beat' : (settings.offset > 0 ? '+' + settings.offset : settings.offset) + ' ms'));
    }
    var done = calib.onDone;
    closeCalibration();
    if (done) done(true);
  }

  function skipCalibration() {
    settings.calibrated = true;
    saveSettings();
    var done = calib ? calib.onDone : null;
    closeCalibration();
    if (done) done(false);
  }

  function closeCalibration() {
    if (calib && calib.timer) clearInterval(calib.timer);
    if (calib && calib.pulseTimer) clearTimeout(calib.pulseTimer);
    if (calib && calib.finishTimer) clearTimeout(calib.finishTimer);
    if (calib) calib.running = false;
    var pad = els['calib-pad'];
    if (pad) pad.classList.remove('beat');
    calib = null;
    closeOverlay('calibrate');
  }

  function init(application) {
    app = application;
    cache();
    applySettings();

    if (U.isTouch) document.body.classList.add('is-touch');

    U.on(els['btn-start'], 'click', function () { app.beginFromMenu(); });
    U.on(els['btn-tutorial'], 'click', function () { openOverlay('tutorial'); audio.sfx('ui'); });
    U.on(els['btn-settings'], 'click', function () { openOverlay('settings'); audio.sfx('ui'); });
    U.on(els['btn-select-settings'], 'click', function () { openOverlay('settings'); audio.sfx('ui'); });
    U.on(els['btn-pause-settings'], 'click', function () { openOverlay('settings'); audio.sfx('ui'); });
    U.on(els['btn-credits'], 'click', function () { openOverlay('credits'); audio.sfx('ui'); });

    /* ── issue #8: a second Lucid Synthesizer on the bench ──────────────────
       Recruiting is a menu decision; the latency check is the gate that
       opens synthesizing together. Both hands pass it before descending. */
    if (els['btn-coop']) U.on(els['btn-coop'], 'click', function () { toggleCoop(); });
    if (els['btn-coop-toggle']) U.on(els['btn-coop-toggle'], 'click', function () { toggleCoop(); });
    if (els['btn-res-coop']) U.on(els['btn-res-coop'], 'click', function () {
      closeOverlay('results');
      recruitAndCheck();
    });
    if (els['btn-latency-close']) U.on(els['btn-latency-close'], 'click', function () {
      if (window.SYN.Coop) window.SYN.Coop.close();
    });
    if (els['btn-latency-retry']) U.on(els['btn-latency-retry'], 'click', function () {
      var C = window.SYN.Coop;
      if (!C) return;
      /* Retrying keeps the reason the check was opened: a missed menu gate
         must still land on the selector or the dream after the retry. */
      var oldDone = C.check && C.check.onDone;
      C.startCheck({ onDone: oldDone || function () {} });
    });
    if (els['btn-latency-done']) U.on(els['btn-latency-done'], 'click', function () {
      finishLatency();
    });
    if (els['btn-lat-p1']) U.on(els['btn-lat-p1'], 'click', function () { hitLatency('p1', null, 'pointer'); });
    if (els['btn-lat-p2']) U.on(els['btn-lat-p2'], 'click', function () { hitLatency('p2', null, 'pointer'); });
    syncCoopCopy();
    U.on(els['btn-sound'], 'click', toggleSound);
    U.on(els['btn-select-sound'], 'click', toggleSound);
    U.on(els['btn-back-menu'], 'click', function () { app.toMenu(); });
    U.on(els['btn-enter'], 'click', function () { app.enterDream(); });

    U.on(els['btn-pause'], 'click', function () { app.pauseBattle(); });
    U.on(els['btn-resume'], 'click', function () { app.resumeBattle(); });
    U.on(els['btn-restart'], 'click', function () { app.restartBattle(); });
    U.on(els['btn-quit'], 'click', function () { app.quitBattle(); });
    /* Issue #5: every overlay that can be opened from inside a dream now has
       a direct way to the sleeper, so a stuck or cropped screen is never a
       dead end. */
    U.on(els['btn-pause-menu'], 'click', function () { closeAllOverlays(); app.toMenu(); });
    U.on(els['btn-settings-menu'], 'click', function () { closeOverlay('settings'); app.toMenu(); });
    U.on(els['btn-res-menu'], 'click', function () { closeAllOverlays(); app.toMenu(); });

    U.on(els['btn-res-retry'], 'click', function () { app.restartBattle(); });
    U.on(els['btn-res-select'], 'click', function () { app.quitBattle(); });

    /* The recovery panel only exists if a battle lost its scene; it is the
       last resort that is always on screen. */
    U.on(els['btn-battle-recover'], 'click', function () {
      hideBattleRecover();
      closeAllOverlays();
      app.toMenu();
    });
    U.on(els['btn-battle-reopen'], 'click', function () {
      hideBattleRecover();
      closeAllOverlays();
      app.quitBattle();
    });

    U.on(els['btn-settings-close'], 'click', function () { closeOverlay('settings'); });
    U.on(els['btn-settings-done'], 'click', function () { closeOverlay('settings'); });
    U.on(els['btn-tutorial-close'], 'click', function () { closeOverlay('tutorial'); });
    U.on(els['btn-tutorial-ok'], 'click', function () { closeOverlay('tutorial'); });
    U.on(els['btn-credits-close'], 'click', function () { closeOverlay('credits'); });
    U.on(els['btn-credits-ok'], 'click', function () { closeOverlay('credits'); });

    U.on(els['vol-music'], 'input', function (e) {
      settings.music = Number(e.target.value);
      els['out-music'].textContent = String(settings.music);
      audio.setMusicVolume(settings.music / 100);
      saveSettings();
    });
    U.on(els['vol-sfx'], 'input', function (e) {
      settings.sfx = Number(e.target.value);
      els['out-sfx'].textContent = String(settings.sfx);
      audio.setSfxVolume(settings.sfx / 100);
      saveSettings();
    });
    U.on(els['vol-sfx'], 'change', function () { audio.sfx('block', { gain: .7 }); });
    U.on(els['offset-range'], 'input', function (e) {
      settings.offset = Number(e.target.value);
      els['out-offset'].textContent = settings.offset + ' ms';
      saveSettings();
    });
    U.on(els['toggle-motion'], 'click', function () {
      settings.motion = !settings.motion;
      els['toggle-motion'].setAttribute('aria-pressed', String(settings.motion));
      saveSettings();
      audio.sfx('ui');
    });
    U.on(els['toggle-beat'], 'click', function () {
      settings.beatGuide = settings.beatGuide === false;
      els['toggle-beat'].setAttribute('aria-pressed', String(settings.beatGuide));
      saveSettings();
      audio.sfx(settings.beatGuide ? 'beat' : 'ui', { gain: .6 });
    });
    U.on(els['toggle-mute'], 'click', toggleSound);
    U.on(els['btn-calibrate'], 'click', function () { startCalibration(null); });
    U.on(U.$id('input-modes'), 'click', function (e) {
      var b = e.target.closest('button[data-input]');
      if (b) chooseInput(b.getAttribute('data-input'));
    });
    U.on(U.$id('quality-modes'), 'click', function (e) {
      var b = e.target.closest('button[data-quality]');
      if (b) chooseQuality(b.getAttribute('data-quality'));
    });
    /* A readout of the real frame rate, so a lag report names a number. */
    var fpsEl = U.$id('settings-fps');
    var frames = 0, fpsAt = performance.now();
    (function tick(t) {
      frames++;
      if (t - fpsAt >= 500) {
        var fps = Math.round(frames * 1000 / (t - fpsAt));
        if (fpsEl) fpsEl.textContent = fps + ' fps · ' + (U.QUALITY_LEVELS[U.quality] ? U.quality : 'high');
        frames = 0;
        fpsAt = t;
      }
      requestAnimationFrame(tick);
    })(performance.now());

    /* A tap on a pad must count once. Pointer events are the modern path;
       touchstart and mousedown are the fallback for surfaces whose browser
       has no pointer events (the tablet case in issue #3). The one-shot flag
       makes the three paths mutually exclusive within one gesture. */
    var tapArmed = true;
    function onceTap(e) {
      if (!tapArmed) return;
      tapArmed = false;
      setTimeout(function () { tapArmed = true; }, 60);
      calibrationTap(e);
    }
    U.on(els['calib-pad'], 'pointerdown', onceTap);
    if (!window.PointerEvent) {
      U.on(els['calib-pad'], 'touchstart', onceTap, { passive: false });
      U.on(els['calib-pad'], 'mousedown', onceTap);
    }
    U.on(els['btn-calib-accept'], 'click', acceptCalibration);
    U.on(els['btn-calib-retry'], 'click', function () { startCalibration(calib ? calib.onDone : null); });
    U.on(els['btn-calib-skip'], 'click', skipCalibration);

    U.on(document, 'contextmenu', function (e) { e.preventDefault(); return false; });

    return { settings: settings };
  }

  window.SYN.UI = {
    settings: settings,
    init: init,
    cache: cache,
    saveSettings: saveSettings,
    applySettings: applySettings,
    openOverlay: openOverlay,
    closeOverlay: closeOverlay,
    closeAllOverlays: closeAllOverlays,
    anyOverlayOpen: anyOverlayOpen,
    topOverlay: topOverlay,
    showScreen: showScreen,
    toast: toast,
    fade: fade,
    flash: flash,
    callout: callout,
    judge: judge,
    warning: warning,
    potionMessage: potionMessage,
    gentle: gentle,
    openPause: openPause,
    openResults: openResults,
    showBattleRecover: showBattleRecover,
    hideBattleRecover: hideBattleRecover,
    chooseInput: chooseInput,
    chooseQuality: chooseQuality,
    syncInputUI: syncInputUI,
    syncControlCopy: syncControlCopy,
    dreamVerbs: dreamVerbs,
    syncLatency: syncLatency,
    hitLatency: hitLatency,
    confirmLatency: finishLatency,
    syncCoopCopy: syncCoopCopy,
    startCalibration: startCalibration,
    toggleSound: toggleSound,
    syncSoundIcons: syncSoundIcons,
    getScreen: function () { return currentScreen; },
    els: function () { return els; }
  };
})();
