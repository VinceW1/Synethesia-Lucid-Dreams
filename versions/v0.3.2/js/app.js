/* ══════════════════════════════════════════════════════════════════════════
   APP — the sleeping mind that holds the scenes together.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var U = window.SYN.U;
  var UI = window.SYN.UI;
  var audio = window.SYN.audio;

  function App() {
    this.canvas = U.$id('stage');
    this.ctx = this.canvas ? this.canvas.getContext('2d') : null;
    this.view = { w: 0, h: 0, dpr: 1 };
    this.scene = null;
    this.sceneName = '';
    this.last = 0;
    this.running = false;
    this.transitioning = false;
    this.audioReady = false;
    this.autoDrops = 0;
    audio.pendingScene = 'menu';
    this.selector = null;
    this.battle = null;
    this.breath = null;
    this.battleDream = null;
    this.battleEncounter = null;
    this._leaving = false;
    this._breathReturning = false;

    this.resize();
    UI.init(this);
    this.bind();
    this.toMenu(true);

    this.last = performance.now() / 1000;
    this.running = true;
    this._loop = this.loop.bind(this);
    requestAnimationFrame(this._loop);

    var self = this;
    setTimeout(function () {
      if (self.sceneName === 'menu' && U.isTouch && !UI.settings.calibrated) {
        UI.toast('Touch detected · your first descent tunes the rhythm to your hands.', 4200);
      }
    }, 1800);
  }

  /* ── view ────────────────────────────────────────────────────────────── */
  /* Issue #5: the scene draws at an aspect that fits the window, even when
     the window is a sliver (a browser dragged narrow, a phone in landscape
     with the address bar open). Below this the play area would be a postage
     stamp, so the canvas holds its smallest readable shape and the frame
     scrolls rather than cropping a control. */
  var MIN_VIEW_W = 280, MIN_VIEW_H = 260;

  App.prototype.resize = function () {
    var w = Math.max(1, window.innerWidth || document.documentElement.clientWidth || 1);
    var h = Math.max(1, window.innerHeight || document.documentElement.clientHeight || 1);
    var stage = U.$id('stage') || this.canvas;
    /* `visualViewport` is the area actually on screen on mobile (it excludes
       the keyboard and the collapsing address bar); the inner size can claim
       more room than the player has. */
    if (window.visualViewport) {
      w = Math.min(w, Math.round(window.visualViewport.width) || w);
      h = Math.min(h, Math.round(window.visualViewport.height) || h);
    }
    var q = U.QUALITY_LEVELS[U.quality] || U.QUALITY_LEVELS.high;
    var dpr = Math.max(1, Math.min(q.dprCap, window.devicePixelRatio || 1));
    this.view = { w: w, h: h, dpr: dpr };
    if (this.canvas) {
      var cw = Math.round(w * dpr), ch = Math.round(h * dpr);
      if (this.canvas.width !== cw) this.canvas.width = cw;
      if (this.canvas.height !== ch) this.canvas.height = ch;
    }
    if (stage && stage.style) {
      /* Below the minimum the canvas keeps its last readable size and the
         page frame scrolls, so a button is never half off the screen. */
      var cw2 = Math.max(MIN_VIEW_W, w), ch2 = Math.max(MIN_VIEW_H, h);
      stage.style.width = cw2 + 'px';
      stage.style.height = ch2 + 'px';
    }
    if (this.scene && this.scene.resize) this.scene.resize();
  };

  /* ── scene plumbing ──────────────────────────────────────────────────── */
  App.prototype.setScene = function (scene, name) {
    this.slowFrames = 0;
    this.recoverSince = 0;
    if (UI.hideBattleRecover) UI.hideBattleRecover();
    if (this.scene && this.scene.exit) this.scene.exit();
    this.scene = scene;
    this.sceneName = name;
    if (scene && scene.enter) scene.enter();
    if (this.canvas) this.canvas.style.cursor = name === 'select' ? 'grab' : 'default';
    var a = document.activeElement;
    if (a && a.blur && a !== document.body) { try { a.blur(); } catch (e) {} }
  };

  App.prototype.toMenu = function (initial) {
    if (!initial && this.transitioning) return;
    var self = this;
    if (!initial) {
      this.transitioning = true;
      /* A dream that is paused or waiting on results still owns the screen;
         leaving for the menu has to let it go first. */
      if (this.scene && this.scene.exit) { try { this.scene.exit(); } catch (e) {} }
      UI.closeAllOverlays();
      UI.fade(true, 220).then(function () {
        self.showMenu();
        UI.fade(false, 650);
        setTimeout(function () { self.transitioning = false; }, 700);
      });
      return;
    }
    this.showMenu();
  };

  App.prototype.showMenu = function () {
    UI.closeAllOverlays();
    UI.warning(null);
    var edge = U.$id('warning-edge');
    if (edge) edge.classList.remove('is-on');
    document.body.classList.remove('is-breathing');
    this.battle = null;
    this.breath = null;
    this.battleEncounter = null;
    this.audioReady = this.audioReady || audio.isRunning();
    audio.setFilter(16000, .4);
    audio.setMusicScale(1, .4);

    var menu = new window.SYN.MenuScene(this);
    this.setScene(menu, 'menu');
    UI.showScreen('menu');
    this.canvas.classList.add('is-sleep');
    this.canvas.classList.remove('is-dim');
    var tint = U.$id('sleep-tint');
    if (tint) tint.classList.add('is-on');
    /* Audio can only start on a gesture; until then remember what to play. */
    if (this.audioReady && audio.isRunning()) audio.playScene('menu');
    else audio.pendingScene = 'menu';
    this.transitioning = false;
  };

  App.prototype.beginFromMenu = function () {
    /* The same gate guards the way out of the menu. */
    var CoopGate = window.SYN.Coop;
    if (CoopGate && CoopGate.enabled() && !CoopGate.isChecked()) {
      var selfMenu = this;
      CoopGate.startCheck({ onDone: function () { selfMenu.beginFromMenu(); } });
      UI.syncLatency();
      return;
    }
    if (this.sceneName !== 'menu' || this.transitioning) return;
    this.ensureAudio();

    /* A touch screen owes us one calibration before the first descent. */
    if (U.isTouch && !UI.settings.calibrated) {
      var calSelf = this;
      audio.stopScene(.35);
      audio.setMusicScale(.35, .4);
      UI.startCalibration(function () {
        audio.pendingScene = null;
        audio.setMusicScale(1, .35);
        calSelf.beginFromMenu();
      });
      return;
    }

    this.transitioning = true;
    audio.pendingScene = null;
    audio.sfx('uiOn');
    var from = this.scene && this.scene.getTransitionOrbs ? this.scene.getTransitionOrbs() : [];
    var self = this;
    UI.fade(true, 320).then(function () {
      var sel = new window.SYN.SelectorScene(self, { fromOrbs: from });
      self.selector = sel;
      self.setScene(sel, 'select');
      UI.showScreen('select');
      self.canvas.classList.remove('is-sleep', 'is-dim');
      var tint = U.$id('sleep-tint');
      if (tint) tint.classList.remove('is-on');
      UI.fade(false, 750);
      setTimeout(function () { self.transitioning = false; }, 800);
    });
  };

  App.prototype.enterDream = function () {
    if (this.sceneName !== 'select' || this.transitioning || UI.anyOverlayOpen()) return;
    /* Issue #8: two hands may not synthesize lucid energy until both have
       passed the latency check on this surface. */
    var Coop = window.SYN.Coop;
    if (Coop && Coop.enabled() && !Coop.isChecked()) {
      var selfDream = this;
      Coop.startCheck({ onDone: function () { selfDream.enterDream(); } });
      UI.syncLatency();
      return;
    }
    var sel = this.scene;
    if (!sel || !sel.current) return;
    var dream = sel.current();
    var enc = sel.currentEncounter ? sel.currentEncounter() : null;
    if (!dream || dream.locked || !enc || enc.locked) {
      if (sel.beginEnter) sel.beginEnter(function () {});
      return;
    }
    var self = this;
    sel.beginEnter(function () { self.startBattle(dream, enc); });
  };

  /* Two dreams, two scenes, one shelf. The calm dream is its own class
     (`harvest.js` + `calm_render.js`) because a garden has no enemy, no
     failure and no chord — but it still runs inside the battle screen's HUD
     and the same input path, so Settings, pause and touch all just work. */
  App.prototype.makeBattle = function (dream, encounter) {
    if (dream && dream.id === 'harvest' && window.SYN.CalmDream) {
      return new window.SYN.CalmDream(this, encounter);
    }
    return new window.SYN.BattleScene(this, dream, encounter);
  };

  App.prototype.startBattle = function (dream, encounter) {
    if (this.transitioning) return;
    this.transitioning = true;
    this.battleDream = dream;
    if (dream && dream.id === 'harvest' && window.SYN.Farm) {
      this.battleEncounter = encounter || window.SYN.Farm.byId('field');
    } else {
      this.battleEncounter = encounter ||
        (window.SYN.Enemies && window.SYN.Enemies.forDream(dream.id)) || null;
    }
    this.battle = null;
    var self = this;
    UI.fade(true, 130).then(function () {
      var battle = self.makeBattle(dream, self.battleEncounter);
      self.battle = battle;
      self.setScene(battle, 'battle');
      UI.fade(false, 700);
      setTimeout(function () { self.transitioning = false; }, 750);
    });
  };

  /* ── pause / restart / quit ──────────────────────────────────────────── */
  App.prototype.pauseBattle = function () {
    if (this.sceneName !== 'battle' || this.transitioning || UI.anyOverlayOpen()) return;
    if (!this.scene || !this.scene.pause) return;
    if (this.scene.pause()) {
      UI.openPause();
      audio.sfx('back');
    }
  };

  App.prototype.resumeBattle = function () {
    if (this.sceneName !== 'battle' || !this.scene || !this.scene.resume) return;
    UI.closeOverlay('pause');
    this.scene.resume();
    audio.sfx('ui');
  };

  App.prototype.restartBattle = function () {
    if (this.transitioning) return;
    var dream = this.battleDream;
    if (!dream) return;
    this.transitioning = true;
    audio.resume();
    var self = this;
    UI.fade(true, 220).then(function () {
      var battle = self.makeBattle(dream, self.battleEncounter);
      self.battle = battle;
      self.breath = null;
      self.setScene(battle, 'battle');
      UI.fade(false, 700);
      setTimeout(function () { self.transitioning = false; }, 750);
    });
  };

  App.prototype.quitBattle = function () {
    if (this.transitioning) return;
    this.transitioning = true;
    audio.resume();
    var self = this;
    UI.fade(true, 220).then(function () {
      self.battle = null;
      self.breath = null;
      var sel = self.selector;
      if (!sel) {
        sel = new window.SYN.SelectorScene(self, { fromOrbs: [] });
        self.selector = sel;
      }
      if (sel.refreshRoute) sel.refreshRoute();
      self.setScene(sel, 'select');
      UI.closeAllOverlays();
      UI.showScreen('select');
      self.canvas.classList.remove('is-sleep', 'is-dim');
      var tint = U.$id('sleep-tint');
      if (tint) tint.classList.remove('is-on');
      UI.fade(false, 650);
      setTimeout(function () { self.transitioning = false; }, 700);
    });
  };

  /* ── failure → breathing → back ──────────────────────────────────────── */
  App.prototype.beginBreathing = function (battle) {
    if (!battle || this.sceneName !== 'battle') return;
    this.transitioning = true;
    var self = this;
    UI.fade(true, 280).then(function () {
      var breath = new window.SYN.BreathScene(self, {
        onSuccess: function () { self.afterBreathing(battle); },
        onAbandon: function () { self.abandonBreathing(); }
      });
      self.breath = breath;
      /* No battle.exit() here: the muffled battle score is the dream we are
         breathing through. BreathScene takes over the view and HUD. */
      self.scene = breath;
      self.sceneName = 'breathe';
      breath.enter();
      UI.fade(false, 650);
      self.transitioning = false;
      var a = document.activeElement;
      if (a && a.blur) { try { a.blur(); } catch (e) {} }
    });
  };

  App.prototype.afterBreathing = function (battle) {
    if (this.sceneName !== 'breathe' || this._breathReturning || this._leaving) return;
    this._breathReturning = true;
    this.transitioning = true;
    var self = this;
    UI.fade(true, 180).then(function () {
      if (self.breath) {
        self.breath.exit();
        self.breath = null;
      }
      self.scene = battle;
      self.sceneName = 'battle';
      battle.resumeAfterBreath();
      UI.showScreen('battle');
      UI.fade(false, 700);
      setTimeout(function () {
        self._breathReturning = false;
        self.transitioning = false;
      }, 720);
    });
  };

  App.prototype.abandonBreathing = function () {
    if (this.sceneName !== 'breathe' || this._leaving || this._breathReturning) return;
    this._leaving = true;
    this.transitioning = true;
    var self = this;
    UI.fade(true, 240).then(function () {
      if (self.breath) {
        self.breath.exit();
        self.breath = null;
      }
      if (self.battle) {
        self.battle.exit();
        self.battle = null;
      }
      var sel = self.selector;
      if (!sel) {
        sel = new window.SYN.SelectorScene(self, { fromOrbs: [] });
        self.selector = sel;
      }
      if (sel.refreshRoute) sel.refreshRoute();
      self.scene = null;
      self.setScene(sel, 'select');
      UI.closeAllOverlays();
      UI.showScreen('select');
      self.canvas.classList.remove('is-sleep', 'is-dim');
      var tint = U.$id('sleep-tint');
      if (tint) tint.classList.remove('is-on');
      UI.fade(false, 650);
      var keeper = self.battleEncounter && (self.battleEncounter.bossName || self.battleEncounter.name);
      UI.toast('You left the dream. ' + (keeper || 'Sir Gloop') + ' keeps the way.', 3600);
      setTimeout(function () {
        self._leaving = false;
        self.transitioning = false;
      }, 700);
    });
  };

  /* ── audio ───────────────────────────────────────────────────────────── */
  App.prototype.ensureAudio = function () {
    if (this.sceneName === 'menu') audio.pendingScene = 'menu';
    if (this.audioReady) {
      /* Safari can interrupt a live context; every new gesture gets one chance
         to resume it without restarting the scene. */
      audio.unlock();
      return;
    }
    audio.unlock();
    this.audioReady = !!audio.ctx;
    if (this.audioReady) audio.ensureScene();
  };

  /* ── input ───────────────────────────────────────────────────────────── */
  App.prototype.bind = function () {
    var self = this;
    window.addEventListener('resize', function () { self.resize(); });
    /* A browser bar collapsing, a phone rotating, a split-screen drag: each
       changes the visible area without always firing `resize`. */
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', function () { self.resize(); });
      window.visualViewport.addEventListener('scroll', function () { self.resize(); });
    }
    window.addEventListener('orientationchange', function () {
      self.resize();
      setTimeout(function () { self.resize(); }, 250);
    });

    /* The first gesture is the only chance to start Web Audio. */
    window.addEventListener('pointerdown', function () { self.ensureAudio(); }, true);
    window.addEventListener('keydown', function () { self.ensureAudio(); }, true);

    window.addEventListener('keydown', function (e) { self.onKeyDown(e); });
    window.addEventListener('keyup', function (e) { self.onKeyUp(e); });

    this.canvas.addEventListener('pointerdown', function (e) { self.onPointerDown(e); });
    this.canvas.addEventListener('pointermove', function (e) { self.onPointerMove(e); });
    this.canvas.addEventListener('pointerup', function (e) { self.onPointerUp(e); });
    this.canvas.addEventListener('pointercancel', function (e) { self.onPointerUp(e); });
    this.canvas.addEventListener('pointerleave', function (e) {
      if (!self.scene || self.sceneName !== 'menu') return;
      if (!e.buttons) self.canvas.style.cursor = 'default';
    });

    var lockBtn = U.$id('btn-touch-lock');
    if (lockBtn) {
      lockBtn.addEventListener('pointerdown', function (e) {
        if (self.sceneName !== 'battle' || !self.scene || !self.scene.lockDown) return;
        e.preventDefault();
        e.stopPropagation();
        try { lockBtn.setPointerCapture(e.pointerId); } catch (err) {}
        self.scene.lockDown();
      });
      var releaseLock = function (e) {
        if (e) { e.preventDefault(); }
        if (self.sceneName === 'battle' && self.scene && self.scene.lockUp) self.scene.lockUp();
      };
      lockBtn.addEventListener('pointerup', releaseLock);
      lockBtn.addEventListener('pointercancel', releaseLock);
      lockBtn.addEventListener('lostpointercapture', function () { releaseLock(null); });
      /* Keyboard activation (Enter/Space on the focused button) has no
         pointer events. Guard against the click that follows a real pointer
         release, and against Space's own lock cycle, by ignoring any click
         that lands within 250 ms of a target change. */
      lockBtn.addEventListener('click', function (e) {
        if (e.detail !== 0) return;
        if (self.sceneName !== 'battle' || !self.scene || !self.scene.cycleTarget) return;
        var last = self.scene.lastTargetCycleAt;
        if (last != null && self.scene.now() - last < .25) return;
        self.scene.cycleTarget();
      });
    }

    var abandon = U.$id('btn-abandon');
    if (abandon) abandon.addEventListener('click', function () { self.abandonBreathing(); });

    var chips = U.$id('sort-chips');
    if (chips) {
      chips.addEventListener('click', function (e) {
        var btn = e.target.closest('button[data-sort]');
        if (!btn) return;
        if (self.sceneName === 'select' && self.scene && self.scene.setSort) {
          self.scene.setSort(btn.getAttribute('data-sort'));
        }
      });
    }

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        self._lastVisible = performance.now() / 1000;
        self.last = performance.now() / 1000;
        return;
      }
      self.catchUp();
    });
  };

  App.prototype.canvasXY = function (e) {
    var r = this.canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  App.prototype.onPointerDown = function (e) {
    this.ensureAudio();
    if (e.button != null && e.button !== 0) return;
    if (!this.scene || !this.scene.pointerDown) return;
    var p = this.canvasXY(e);
    try { this.canvas.setPointerCapture(e.pointerId); } catch (err) {}
    this.scene.pointerDown(p.x, p.y, e.pointerId, e.pointerType);
    e.preventDefault();
  };

  App.prototype.onPointerMove = function (e) {
    if (!this.scene || !this.scene.pointerMove) return;
    var p = this.canvasXY(e);
    this.scene.pointerMove(p.x, p.y, e.pointerId, e);
  };

  App.prototype.onPointerUp = function (e) {
    if (this.scene && this.scene.pointerUp) {
      var p = this.canvasXY(e);
      this.scene.pointerUp(p.x, p.y, e.pointerId);
    }
    try { this.canvas.releasePointerCapture(e.pointerId); } catch (err) {}
  };

  App.prototype.overlayOpen = function (which) {
    var el = U.$id('overlay-' + which);
    return !!(el && el.classList.contains('is-open'));
  };

  App.prototype.onKeyDown = function (e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    var key = (e.key || '').toLowerCase();
    var target = e.target;
    var typing = target && /^(input|textarea|select)$/i.test(target.tagName || '');
    if (typing) return;

    if (key === 'm') {
      UI.toggleSound();
      e.preventDefault();
      return;
    }

    /* Battle rhythm input is read as a physical code, so WASD, IJKL and the
       arrow keys all work regardless of keyboard layout. */
    var code = e.code || '';
    var battleKey = code ? code.toLowerCase() : key;

    if (key === 'escape') {
      if (this.overlayOpen('calibrate') || this.overlayOpen('results')) return;
      if (UI.anyOverlayOpen()) {
        var top = UI.topOverlay();
        /* Escape is a modal-stack operation: when Settings sits over Pause,
           close only Settings and keep the battle paused. Resuming here would
           run the fight underneath an open dialog. */
        if (top === 'pause') this.resumeBattle();
        else UI.closeOverlay(top);
        audio.sfx('back');
        e.preventDefault();
        return;
      }
      if (this.sceneName === 'battle') {
        this.pauseBattle();
        e.preventDefault();
        return;
      }
      if (this.sceneName === 'breathe') {
        this.abandonBreathing();
        e.preventDefault();
        return;
      }
      if (this.sceneName === 'select') {
        this.toMenu();
        e.preventDefault();
        return;
      }
      return;
    }

    /* Issue #8: before two hands synthesize together, the latency check
       reads the same physical keys the dream will. It sits above the
       "dialog has the keyboard" rule because the check itself is a dialog
       whose buttons are the keys. */
    if (this.overlayOpen('latency')) {
      var Coop = window.SYN.Coop;
      if (Coop) {
        /* A held key cannot answer the next prompt. */
        if (e.repeat) {
          e.preventDefault();
          return;
        }
        if (Coop.check && Coop.check.done) {
          if (key === 'enter' && UI.confirmLatency) UI.confirmLatency();
          e.preventDefault();
          return;
        }
        var side = Coop.owner(battleKey);
        /* A press only counts when it is that prompt's own key on the hand
           the prompt waits for; a wrong key is not silently swallowed. */
        var want = Coop.currentPrompt();
        if (side && want && want.side === side && UI.hitLatency && UI.hitLatency(side, battleKey) === 'ok') {
          e.preventDefault();
          return;
        }
      }
    }

    /* While a dialog is open, leave the keyboard to its buttons. */
    if (UI.anyOverlayOpen()) return;

    if (this.sceneName === 'menu') {
      if (key === 'enter' || key === ' ') {
        this.beginFromMenu();
        e.preventDefault();
        return;
      }
      if (key === 't') { UI.openOverlay('tutorial'); audio.sfx('ui'); e.preventDefault(); return; }
      if (key === 's') { UI.openOverlay('settings'); audio.sfx('ui'); e.preventDefault(); return; }
      if (key === 'c') { UI.openOverlay('credits'); audio.sfx('ui'); e.preventDefault(); return; }
      return;
    }

    var scene = this.scene;
    if (!scene || !scene.keyDown) return;
    var handled = false;
    if (this.sceneName === 'battle') {
      handled = scene.keyDown(battleKey, e.repeat);
      /* Issue #5: if a dialog holds the battle's keyboard (it should be
         closed by now), Escape still reaches the pause stack instead of
         being swallowed by a scene that is not listening. */
      if (!handled && key === 'escape') {
        this.pauseBattle();
        e.preventDefault();
        return;
      }
    } else if (this.sceneName === 'select') {
      handled = scene.keyDown(key, e.repeat);
    } else if (this.sceneName === 'breathe') {
      handled = scene.keyDown(key, e.repeat);
    }
    if (handled) e.preventDefault();
  };

  App.prototype.onKeyUp = function (e) {
    var key = (e.key || '').toLowerCase();
    var code = (e.code || '').toLowerCase();
    if (this.sceneName === 'battle' && this.scene && this.scene.keyUp) this.scene.keyUp(code || key);
    else if (this.overlayOpen('latency')) return;
    else if (this.sceneName === 'breathe' && this.scene && this.scene.keyUp) this.scene.keyUp(key);
  };

  /* ── loop ────────────────────────────────────────────────────────────── */
  /* A merged frame: the loop and the visibility catch-up share the work. */
  App.prototype.advance = function (t, dt) {
    audio.update();
    if (this.sceneName === 'battle' && !this.battle) {
      /* The battle screen is up but its scene is gone (a failed restart, a
         scene replaced mid-fade). Nothing can be played, so nothing is drawn
         and the player is given a way out rather than an inert screen. */
      this.showBattleRecover();
      return;
    }
    if (this.scene && this.scene.update) this.scene.update(dt);
    if (this.scene && this.scene.draw && this.ctx) {
      var g = this.ctx;
      g.setTransform(this.view.dpr, 0, 0, this.view.dpr, 0, 0);
      g.clearRect(0, 0, this.view.w, this.view.h);
      this.scene.draw(g, this.view);
    }
  };

  /* The battle screen with no scene at all: the one unrecoverable state.
     Wait a beat before deciding so, so a fade or a scene swap in flight is
     never mistaken for one. */
  App.prototype.showBattleRecover = function () {
    this.recoverSince = this.recoverSince || performance.now();
    if (performance.now() - this.recoverSince < 1200) return;
    if (UI.showBattleRecover) UI.showBattleRecover();
  };

  App.prototype.loop = function (ts) {
    if (!this.running) return;
    var t = ts / 1000;
    var dt = t - this.last;
    if (!isFinite(dt) || dt < 0) dt = 0;
    dt = Math.min(.05, dt);
    this.last = t;
    this.trackFrame(dt);

    this.advance(t, dt);
    requestAnimationFrame(this._loop);
  };

  /* ── honest frame pacing ──────────────────────────────────────────────
     A browser throttles rAF hard while the tab is hidden, so the scene clock
     would skip minutes of music in one frame. Instead the scene plays forward
     in real time on the audio clock, without drawing, when the tab returns. */
  App.prototype.trackFrame = function (dt) {
    if (document.hidden || this.sceneName !== 'battle' || this.transitioning) {
      this.slowFrames = 0;
      return;
    }
    this.slowFrames = dt > 1 / 28 ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 1);
    /* Only ever step down, and only while the player has not chosen a level
       themselves: a manual High must not be quietly undone. */
    if (U.qualityChoice !== 'auto' || this.autoDrops >= 2) { this.slowFrames = 0; return; }
    if (this.slowFrames > 50 && U.quality === 'high') this.dropQuality('medium', 'Framerate is low — dream detail reduced. Settings → Quality to change.');
    else if (this.slowFrames > 60 && U.quality === 'medium') this.dropQuality('low', 'Dream detail reduced further for a steady framerate.');
  };

  App.prototype.dropQuality = function (level, message) {
    U.setQuality(level);
    this.resize();
    this.autoDrops = (this.autoDrops || 0) + 1;
    this.slowFrames = 0;
    var modes = U.$id('quality-modes');
    if (modes) U.$qa('button', modes).forEach(function (b) {
      b.setAttribute('aria-checked', String(b.getAttribute('data-quality') === 'auto'));
    });
    UI.toast(message, 4600);
  };

  /* The tab was hidden: rAF froze, the audio clock kept running. Do not let
     the returning frame feed half a minute into one tick of note logic. */
  App.prototype.catchUp = function () {
    if (!this.scene || this.sceneName !== 'battle') return;
    var b = this.scene;
    if (b.paused || b.failing || b.won || b.finished) return;
    var away = this._lastVisible ? Math.max(0, performance.now() / 1000 - this._lastVisible) : 0;
    if (away < .4) return;
    if (b.pause) b.pause();
    UI.openPause('The dream waited for you.');
  };

  function boot() {
    if (window.SYN.app) return;
    window.SYN.app = new App();
    window.SYN.App = window.SYN.app;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
