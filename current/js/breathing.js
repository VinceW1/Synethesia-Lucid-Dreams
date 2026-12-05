/* ══════════════════════════════════════════════════════════════════════════
   BREATHING — hold 3s, hold 1.5s, release. ±0.3s. Three cycles.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var U = window.SYN.U;
  var Art = window.SYN.Art;
  var UI = window.SYN.UI;
  var TAU = U.TAU, PI = U.PI;

  var INHALE = 3.0;
  var HOLD = 1.5;
  var EXHALE = 3.0;
  var WINDOW = 0.3;

  function BreathScene(app, opts) {
    opts = opts || {};
    this.app = app;
    this.onSuccess = opts.onSuccess || function () {};
    this.onAbandon = opts.onAbandon || function () {};
    this.t = 0;
    this.cycle = 0;
    this.phase = 'idle';
    this.phaseStart = 0;
    this.held = false;
    this.failT = 0;
    this.failMessage = '';
    this.cyclesDone = 0;
    this.completing = false;
    this._done = false;
    this.lastPrompt = '';
    this.startedAt = 0;
  }

  BreathScene.prototype.now = function () { return performance.now() / 1000; };

  BreathScene.prototype.enter = function () {
    var els = UI.els();
    this.t = 0;
    this.phase = 'idle';
    this.held = false;
    this.cycle = 0;
    this.cyclesDone = 0;
    this._done = false;
    this.completing = false;
    this.failT = 0;
    this.enterAt = this.now();
    document.body.classList.add('is-breathing');
    var battle = U.$id('screen-battle');
    if (battle) battle.classList.add('is-breathe');
    if (els['breathe-hud']) {
      els['breathe-hud'].classList.add('is-on');
      els['breathe-hud'].setAttribute('aria-hidden', 'false');
    }
    this.updatePips();
    this.setCopy('Inhale', this.holdPrompt(), 'Three breaths. The dream is listening.', '');
    window.SYN.audio.setFilter(360, 1.1);
    window.SYN.audio.setMusicScale(.46, 1.1);
    this.setState('idle');
    this.live('Breathe with the dream. Press and hold to inhale.');
  };

  BreathScene.prototype.holdPrompt = function () {
    return U.isTouch ? 'Touch and hold anywhere' : 'Press and hold <kbd>Enter</kbd>';
  };

  BreathScene.prototype.exit = function () {
    var els = UI.els();
    document.body.classList.remove('is-breathing');
    var battle = U.$id('screen-battle');
    if (battle) battle.classList.remove('is-breathe');
    if (els['breathe-hud']) {
      els['breathe-hud'].classList.remove('is-on');
      els['breathe-hud'].setAttribute('aria-hidden', 'true');
    }
  };

  BreathScene.prototype.setState = function (phase) {
    this.phase = phase;
    if (phase !== 'failing') this.lastPrompt = phase;
  };

  BreathScene.prototype.updatePips = function () {
    var pips = UI.els()['breathe-pips'];
    if (!pips) return;
    U.$qa('i', pips).forEach(function (p, i) {
      p.classList.toggle('on', i < this.cyclesDone);
    }, this);
    pips.setAttribute('aria-label', this.cyclesDone + ' of 3 breaths completed');
  };

  BreathScene.prototype.setCopy = function (stage, prompt, sub) {
    var els = UI.els();
    if (els['breathe-stage']) els['breathe-stage'].textContent = stage;
    if (els['breathe-prompt']) els['breathe-prompt'].innerHTML = prompt;
    if (els['breathe-sub']) els['breathe-sub'].textContent = sub || '';
    var copy = document.querySelector('.breath-copy');
    if (copy) copy.classList.remove('is-good', 'is-bad');
  };

  BreathScene.prototype.live = function (msg) {
    var el = UI.els()['breathe-live'];
    if (el) el.textContent = msg;
  };

  BreathScene.prototype.press = function () {
    if (this.completing || this._done) return;
    if (this.phase === 'idle') {
      this.held = true;
      this.setState('inhale');
      this.phaseStart = this.now();
      this.failT = 0;
      window.SYN.audio.sfx('breathIn');
      this.setCopy('Inhale', 'Keep holding…', 'Let the inner circle climb to the outer ring.');
      this.live('Inhale. Keep holding.');
    }
  };

  BreathScene.prototype.release = function () {
    if (!this.held) return;
    this.held = false;
    if (this.completing || this._done) return;
    var now = this.now();
    if (this.phase === 'exhale') {
      this.judgeRelease(now);
    } else if (this.phase === 'inhale') {
      this.fail('You let the breath go early.');
    } else if (this.phase === 'hold') {
      var boundary = this.phaseStart + HOLD;
      if (now >= boundary - WINDOW) {
        /* released a touch early, but inside the exhale window */
        this.judgeRelease(Math.max(now, boundary));
      } else {
        this.fail('You released before the top of the breath.');
      }
    }
  };

  BreathScene.prototype.judgeRelease = function (now) {
    var boundary = this.exhaleBoundary || (this.phaseStart + HOLD);
    var delta = now - boundary;
    if (Math.abs(delta) <= WINDOW + .001) {
      this.successCycle();
    } else {
      this.fail(delta > 0 ? 'A breath too long. The window closed.' : 'A breath too short.');
    }
  };

  BreathScene.prototype.successCycle = function () {
    this.cyclesDone = Math.min(3, this.cyclesDone + 1);
    this.updatePips();
    this.setState('exhaleOut');
    this.phaseStart = this.now();
    window.SYN.audio.sfx('breathOut');
    window.SYN.audio.sfx('breathGood');
    var filts = [1200, 4400, 16000];
    var scales = [.56, .68, .84];
    window.SYN.audio.setFilter(filts[this.cyclesDone - 1], .9);
    window.SYN.audio.setMusicScale(scales[this.cyclesDone - 1], .8);
    this.setCopy('Exhale', 'Let it fall…', this.cyclesDone >= 3 ? 'The last of the grey is leaving the room.' : 'One breath closer. Let the circle sink.');
    var copy = document.querySelector('.breath-copy');
    if (copy) {
      copy.classList.remove('is-bad');
      copy.classList.add('is-good');
    }
    this.live('Good breath. ' + this.cyclesDone + ' of 3.');
    if (this.cyclesDone >= 3) {
      this.completing = true;
    }
  };

  BreathScene.prototype.fail = function (message) {
    if (this.phase === 'failing' || this.completing || this._done) return;
    this.setState('failing');
    this.failStarted = this.now();
    this.failMessage = message;
    this.held = false;
    window.SYN.audio.sfx('breathBad');
    this.setCopy('Again', message, 'Only this breath. The others are still yours.');
    var copy = document.querySelector('.breath-copy');
    if (copy) {
      copy.classList.remove('is-good');
      copy.classList.add('is-bad');
    }
    this.live('That breath slipped. Try again.');
  };

  BreathScene.prototype.complete = function () {
    if (this._done) return;
    this._done = true;
    this.phase = 'complete';
    window.SYN.audio.sfx('breathComplete');
    window.SYN.audio.setFilter(16000, .8);
    window.SYN.audio.setMusicScale(.9, .6);
    this.setCopy('Breathe', 'Stay with me.', 'The dream is taking you back.');
    var copy = document.querySelector('.breath-copy');
    if (copy) copy.classList.add('is-good');
    this.live('Three breaths. The dream returns.');
    var self = this;
    setTimeout(function () {
      if (self._done) self.onSuccess();
    }, 1500);
  };

  BreathScene.prototype.keyDown = function (key, repeat) {
    if (key === 'enter' || key === ' ') {
      if (!repeat) this.press();
      return true;
    }
    return false;
  };

  BreathScene.prototype.keyUp = function (key) {
    if (key === 'enter' || key === ' ') {
      this.release();
      return true;
    }
    return false;
  };

  BreathScene.prototype.pointerDown = function () {
    this.press();
    return true;
  };

  BreathScene.prototype.pointerUp = function () {
    this.release();
    return true;
  };

  BreathScene.prototype.update = function (dt) {
    this.t += dt;
    var now = this.now();
    var phase = this.phase;
    if (phase === 'idle') {
      this.failT = Math.max(0, this.failT - dt);
      return;
    }
    if (phase === 'inhale') {
      var p = (now - this.phaseStart) / INHALE;
      if (!this.held) { this.fail('You let the breath go early.'); return; }
      if (p >= 1) {
        this.setState('hold');
        this.phaseStart = this.phaseStart + INHALE;
        this.exhaleBoundary = this.phaseStart + HOLD;
        window.SYN.audio.sfx('breathHold');
        this.setCopy('Hold', 'Hold at the top.', 'Release when the gold ring blooms — within ±0.3 s.');
        this.live('Hold at the top.');
      }
    } else if (phase === 'hold') {
      if (!this.held) { this.fail('You released before the top of the breath.'); return; }
      if (now >= this.exhaleBoundary) {
        this.setState('exhale');
        /* keep phaseStart pointing at the boundary for the release window */
        window.SYN.audio.sfx('breathOut');
        this.setCopy('Exhale', 'Release now.', 'The ring turns gold for a third of a second.');
        this.live('Release now.');
      }
    } else if (phase === 'exhale') {
      if (now > this.exhaleBoundary + WINDOW) {
        this.fail('A breath too long. The window closed.');
      }
    } else if (phase === 'exhaleOut') {
      var ep = (now - this.phaseStart) / EXHALE;
      if (ep >= 1) {
        if (this.completing) {
          this.complete();
        } else {
          this.setState('idle');
          this.setCopy('Inhale', this.holdPrompt(), this.cyclesDone + ' of 3 breaths. Begin again whenever you are ready.', '');
          this.live('Next breath, when you are ready.');
        }
      }
    } else if (phase === 'failing') {
      if (now - this.failStarted > 1.15) {
        this.setState('idle');
        this.failT = 0;
        this.setCopy('Inhale', this.holdPrompt(), 'Only that breath was lost. Begin again.', '');
        this.live('Try the breath again.');
      }
    }
  };

  BreathScene.prototype.ringProgress = function (now) {
    var phase = this.phase;
    if (phase === 'idle') return .16 + Math.sin(this.t * .9) * .02;
    if (phase === 'inhale') {
      var p = U.clamp01((now - this.phaseStart) / INHALE);
      return U.lerp(.16, 1, U.easeInOut(p));
    }
    if (phase === 'hold') return 1;
    if (phase === 'exhale') return 1;
    if (phase === 'exhaleOut') {
      var ep = U.clamp01((now - this.phaseStart) / EXHALE);
      return U.lerp(1, .16, U.easeInOut(ep));
    }
    if (phase === 'failing') {
      var fp = U.clamp01((now - this.failStarted) / .6);
      return U.lerp(.7, .16, U.easeOut(fp));
    }
    if (phase === 'complete') return .16;
    return .16;
  };

  BreathScene.prototype.draw = function (g, view) {
    var w = view.w, h = view.h;
    var now = this.now();
    var pct = this.ringProgress(now);
    var breathPx = (pct - .4) * 4;

    /* the bedroom, remembered */
    g.save();
    Art.drawSleepScene(g, w, h, this.t + 2, { alpha: .72, dim: .34, breath: breathPx });
    g.restore();
    /* cool wash */
    g.save();
    var wash = g.createLinearGradient(0, 0, 0, h);
    wash.addColorStop(0, 'rgba(6,11,20,.32)');
    wash.addColorStop(.55, 'rgba(6,11,20,.16)');
    wash.addColorStop(1, 'rgba(4,7,13,.52)');
    g.fillStyle = wash;
    g.fillRect(0, 0, w, h);
    g.restore();

    var cx = w * .5;
    var cy = h * .405;
    var R = U.clamp(Math.min(w * .32, h * .225), 92, 182);
    var innerR = R * pct;
    var successful = this.cyclesDone;
    var colA = U.mixHex('#6c7f99', '#f3c37f', successful / 3);
    var colB = U.mixHex('#8b98ad', '#8ff0e7', successful / 3);

    /* ambient halo */
    g.save();
    g.globalCompositeOperation = 'lighter';
    U.softCircle(g, cx, cy, R * 2.4, successful ? '#8ff0e7' : '#8ea3be', .045 + pct * .03);
    U.softCircle(g, cx, cy, R * 1.4, colB, .045);
    g.restore();

    /* outer guide */
    g.save();
    g.translate(cx, cy);
    g.strokeStyle = 'rgba(210,220,235,.14)';
    g.lineWidth = 1;
    g.beginPath(); g.arc(0, 0, R, 0, TAU); g.stroke();
    /* guide ticks */
    for (var i = 0; i < 12; i++) {
      var a = i / 12 * TAU - Math.PI / 2;
      var long = i % 3 === 0;
      g.strokeStyle = long ? 'rgba(230,225,205,.25)' : 'rgba(200,210,225,.08)';
      g.beginPath();
      g.moveTo(Math.cos(a) * (R + 5), Math.sin(a) * (R + 5));
      g.lineTo(Math.cos(a) * (R + (long ? 15 : 10)), Math.sin(a) * (R + (long ? 15 : 10)));
      g.stroke();
    }

    /* success arcs behind */
    for (var c = 0; c < 3; c++) {
      if (c >= successful) continue;
      g.strokeStyle = c === 2 ? 'rgba(243,195,127,.3)' : 'rgba(143,240,231,.22)';
      g.lineWidth = 1.4;
      g.beginPath();
      g.arc(0, 0, R + 10 + c * 5, -PI * .5 + c * .2, PI * .5 + c * .2);
      g.stroke();
    }

    /* breath fill */
    if (innerR > 1) {
      var fill = g.createRadialGradient(0, -innerR * .25, 0, 0, 0, innerR);
      fill.addColorStop(0, U.rgba(colA, .26));
      fill.addColorStop(.65, U.rgba(colB, .10));
      fill.addColorStop(1, U.rgba(colB, .01));
      g.fillStyle = fill;
      g.beginPath(); g.arc(0, 0, innerR, 0, TAU); g.fill();
      g.strokeStyle = U.rgba(colA, .5);
      g.lineWidth = 1.2;
      g.beginPath(); g.arc(0, 0, innerR, 0, TAU); g.stroke();
      /* soft rim */
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.strokeStyle = U.rgba(colB, .2 + pct * .12);
      g.lineWidth = 3;
      g.beginPath(); g.arc(0, 0, innerR, 0, TAU); g.stroke();
      g.restore();
      /* tiny orbiting motes */
      for (var m = 0; m < 3; m++) {
        var ma = this.t * (.15 + m * .05) + m * 2.1;
        var mr = innerR * (.55 + m * .12);
        g.fillStyle = U.rgba(colA, .35);
        g.beginPath(); g.arc(Math.cos(ma) * mr, Math.sin(ma) * mr, 1.3, 0, TAU); g.fill();
      }
    }

    /* exhale window marker */
    if (this.phase === 'hold' || this.phase === 'exhale') {
      var rel = this.phase === 'hold'
        ? U.clamp01(1 - (this.exhaleBoundary - now) / HOLD)
        : 1;
      g.strokeStyle = 'rgba(243,195,127,' + (.25 + rel * .6) + ')';
      g.lineWidth = 2.5;
      g.beginPath();
      g.arc(0, 0, R + 4, -PI / 2 - .06, -PI / 2 + .06);
      g.stroke();
      if (this.phase === 'exhale') {
        g.save();
        g.globalCompositeOperation = 'lighter';
        var left = Math.max(0, 1 - (now - this.exhaleBoundary) / WINDOW);
        g.strokeStyle = 'rgba(255,221,159,' + (.2 + left * .4) + ')';
        g.lineWidth = 8;
        g.beginPath();
        g.arc(0, 0, R + 3, 0, TAU);
        g.stroke();
        g.restore();
      }
    }

    /* phase progress arc */
    var arcPct = 0;
    if (this.phase === 'inhale') arcPct = U.clamp01((now - this.phaseStart) / INHALE);
    else if (this.phase === 'hold') arcPct = U.clamp01((now - this.phaseStart) / HOLD);
    else if (this.phase === 'exhaleOut') arcPct = U.clamp01((now - this.phaseStart) / EXHALE);
    if (arcPct > 0) {
      g.strokeStyle = U.rgba(colA, .55);
      g.lineWidth = 2;
      g.beginPath();
      g.arc(0, 0, R + 22, -PI / 2, -PI / 2 + TAU * arcPct);
      g.stroke();
    }

    /* centre instruction */
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    var label = 'Breathe';
    var seconds = '';
    if (this.phase === 'inhale') { label = 'Inhale'; seconds = Math.max(0, INHALE - (now - this.phaseStart)).toFixed(1); }
    else if (this.phase === 'hold') { label = 'Hold'; seconds = Math.max(0, this.exhaleBoundary - now).toFixed(1); }
    else if (this.phase === 'exhale') { label = 'Exhale'; seconds = '—'; }
    else if (this.phase === 'exhaleOut') { label = 'Exhale'; seconds = Math.max(0, EXHALE - (now - this.phaseStart)).toFixed(1); }
    else if (this.phase === 'failing') label = 'Again';
    else if (this.phase === 'complete') label = 'Breathe';
    g.fillStyle = 'rgba(242,238,228,.86)';
    g.font = '400 ' + Math.round(U.clamp(R * .18, 20, 30)) + 'px "Palatino Linotype", "Iowan Old Style", Georgia, serif';
    g.fillText(label.toUpperCase(), 0, -R * .08);
    if (seconds) {
      g.fillStyle = U.rgba(colA, .8);
      g.font = '400 ' + Math.round(U.clamp(R * .28, 30, 52)) + 'px "Palatino Linotype", Georgia, serif';
      g.fillText(seconds, 0, R * .24);
    } else {
      g.fillStyle = 'rgba(220,224,230,.35)';
      g.font = '9px "Avenir Next", "Segoe UI", sans-serif';
      g.fillText('BREATHS ' + this.cyclesDone + ' / 3', 0, R * .25);
    }
    if (this.phase === 'idle') {
      g.fillStyle = 'rgba(220,216,205,.32)';
      g.font = 'italic 12px "Palatino Linotype", Georgia, serif';
      g.fillText('hold to begin', 0, R * .52);
    }
    g.restore();

    /* dream breath motes around the sleeper */
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (var d = 0; d < 8; d++) {
      var aa = this.t * .3 + d * TAU / 8;
      var rr = R * (1.25 + Math.sin(this.t + d) * .08);
      var x = cx + Math.cos(aa) * rr;
      var y = cy + Math.sin(aa) * rr * .55;
      g.fillStyle = 'rgba(200,230,235,' + (.07 + .05 * Math.sin(this.t * 1.3 + d)) + ')';
      g.beginPath(); g.arc(x, y, 1.2 + (d % 3) * .5, 0, TAU); g.fill();
    }
    g.restore();

    /* intermittent chamber light */
    g.save();
    g.globalCompositeOperation = 'screen';
    var pulse = .02 + .02 * Math.sin(this.t * .55);
    U.softCircle(g, w * .5, h * .32, Math.min(w, h) * .3, '#a7c0d8', pulse);
    g.restore();

    Art.drawVignette(g, w, h, .52);
  };

  window.SYN.BreathScene = BreathScene;
})();
