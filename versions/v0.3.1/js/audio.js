/* ══════════════════════════════════════════════════════════════════════════
   AUDIO — music generated live from oscillators, noise and a little reverb.
   The battle groove is scheduled against the same clock as the chart.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var U = window.SYN.U;
  var clamp = U.clamp;

  var SCENE_DEFS = {
    menu: { bpm: 72, gain: 1.1 },
    select: { bpm: 88, gain: 1.05 },
    battle: { bpm: 112, gain: 1.7 },
    results: { bpm: 68, gain: 1.05 }
  };
  /* Arrangements are mixed for a quiet listening headroom; lift the whole bus so
     the score reads at normal speaker levels. */
  var MUSIC_BUS_GAIN = 1.7;

  /* The later ranks share one scheduler and differ by palette, pulse and
     lead. `chords` are scale degrees; `pulse` is the eighth-note grid the
     heart lands on; `bell` adds a struck-metal voice; `drone` holds the
     floor. One function, seven fingerprints. */
  var FOE_SCORES = {
    widow: {
      chords: [[50, 53, 57, 62], [46, 50, 53, 58], [43, 46, 50, 55], [45, 49, 52, 57]],
      root: [38, 34, 31, 33], lead: [74, 77, 76, 70, 74, 79, 77, 72],
      leadType: 'triangle', pulse: [0, 3, 4, 7], bell: false, drone: 'sine'
    },
    verger: {
      chords: [[50, 57, 62, 65], [46, 53, 58, 62], [43, 50, 55, 58], [45, 52, 57, 60]],
      root: [38, 34, 31, 33], lead: [62, 65, 69, 65, 62, 58, 57, 62],
      leadType: 'sine', pulse: [0, 2, 4, 6], bell: true, drone: 'triangle'
    },
    mirror: {
      chords: [[50, 54, 57, 62], [46, 50, 54, 58], [43, 47, 50, 55], [45, 49, 52, 57]],
      root: [38, 34, 31, 33], lead: [74, 78, 74, 81, 78, 74, 73, 69],
      leadType: 'square', pulse: [0, 2, 3, 4, 6, 7], bell: false, drone: 'sawtooth'
    },
    stag: {
      chords: [[50, 55, 59, 64], [46, 51, 55, 60], [43, 48, 52, 57], [45, 50, 53, 58]],
      root: [38, 34, 31, 33], lead: [66, 69, 73, 66, 69, 71, 73, 76],
      leadType: 'triangle', pulse: [0, 2, 3, 5, 6], bell: false, drone: 'square'
    },
    wraith: {
      chords: [[50, 53, 60, 64], [46, 49, 56, 60], [43, 46, 53, 57], [45, 48, 55, 59]],
      root: [38, 34, 31, 33], lead: [81, 84, 79, 76, 81, 74, 77, 72],
      leadType: 'sine', pulse: [1, 4, 6], bell: false, drone: 'sine'
    },
    duchess: {
      chords: [[50, 57, 62, 66], [46, 53, 58, 62], [43, 50, 55, 59], [45, 52, 57, 61]],
      root: [38, 34, 31, 33], lead: [74, 77, 81, 79, 77, 74, 72, 69],
      leadType: 'triangle', pulse: [0, 2, 4, 6, 7], bell: true, drone: 'sine'
    },
    oath: {
      chords: [[50, 57, 62, 65], [46, 53, 58, 62], [43, 50, 55, 58], [45, 52, 57, 60]],
      root: [38, 34, 31, 33], lead: [62, 69, 74, 77, 79, 77, 74, 69],
      leadType: 'sawtooth', pulse: [0, 2, 3, 4, 6, 7], bell: true, drone: 'triangle'
    }
  };

  /* ── Dream 02 · Harvest & Hearth ────────────────────────────────────────
     The same scheduler as the battles, at half the tempo: a soft felt piano
     in F major, a breath of music-box celesta and almost no drum. The field
     hums in two; the hearth quarters gently and adds a spoon-on-crockery
     tick instead of a bass drum. Nothing here needs headroom for a blade. */
  var HARVEST_SCORES = {
    garden: {
      chords: [[53, 57, 60, 65], [48, 52, 55, 60], [50, 53, 57, 62], [46, 50, 53, 58]],
      root: [41, 36, 38, 34],
      lead: [77, 81, 84, 81, 79, 76, 72, 76],
      leadType: 'sine', box: [84, 88, 91, 89, 86, 84, 88, 93],
      keys: [1, 3, 5, 6], bassEvery: 1
    },
    hearth: {
      chords: [[53, 57, 60, 67], [46, 50, 53, 62], [46, 48, 53, 60], [48, 52, 55, 60]],
      root: [41, 34, 34, 36],
      lead: [72, 74, 77, 79, 77, 74, 76, 72],
      leadType: 'triangle', box: [89, 91, 93, 96, 93, 91, 89, 86],
      keys: [0, 2, 4, 6], bassEvery: 2
    }
  };

  var NOTE = {
    D2: 38, E2: 40, F2: 41, G2: 43, A2: 45, Bb2: 46, C3: 48, Cs3: 49,
    D3: 50, E3: 52, F3: 53, G3: 55, A3: 57, Bb3: 58, C4: 60, Cs4: 61,
    D4: 62, E4: 64, F4: 65, G4: 67, A4: 69, Bb4: 70, C5: 72, Cs5: 73,
    D5: 74, E5: 76, F5: 77, G5: 79, A5: 81, C6: 84, D6: 86, E6: 88
  };

  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  function AudioEngine() {
    this.ctx = null;
    this.ready = false;
    this.muted = false;
    this.musicVol = .62;
    this.sfxVol = .85;
    this.musicScale = 1;
    this.filterFreq = 16000;
    this.scene = null;
    this.intensity = 0;
    this.lastHeart = 0;
    this.paused = false;
    this._unlockAttempted = false;
  }

  AudioEngine.prototype.unlock = function () {
    var self = this;
    if (this.ctx) {
      /* A deliberate pause holds even if a UI sound or the mute key asks for
         the audio context again. Safari may report 'interrupted' rather than
         'suspended'; both are resumable once the gesture is present. */
      if (this.ctx.state !== 'running' && this.ctx.state !== 'closed' && !this.paused) {
        this.ctx.resume().catch(function () {});
      }
      return this.ctx;
    }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { this.ctx = new AC({ latencyHint: 'interactive' }); }
    catch (e) {
      try { this.ctx = new AC(); } catch (err) { return null; }
    }
    this.buildGraph();
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().then(function () { self.ready = true; }).catch(function () {});
    } else {
      this.ready = true;
    }
    this._unlockAttempted = true;
    return this.ctx;
  };

  AudioEngine.prototype.isRunning = function () {
    return !!(this.ctx && this.ctx.state === 'running');
  };

  AudioEngine.prototype.now = function () {
    /* Once a context exists, its clock stays authoritative even while it is
       suspended. Mixing in performance.now() across a resume puts scheduled
       clicks and the first chart beats minutes into the future. */
    if (this.ctx && this.ctx.state !== 'closed') return this.ctx.currentTime;
    return performance.now() / 1000;
  };

  AudioEngine.prototype.buildGraph = function () {
    var c = this.ctx;
    this.master = c.createGain();
    this.master.gain.value = this.muted ? 0 : .9;
    this.limiter = c.createDynamicsCompressor();
    this.limiter.threshold.value = -12;
    this.limiter.knee.value = 18;
    this.limiter.ratio.value = 4;
    this.limiter.attack.value = .003;
    this.limiter.release.value = .24;
    this.master.connect(this.limiter);
    this.limiter.connect(c.destination);

    this.musicBus = c.createGain();
    this.musicBus.gain.value = this.musicVol * this.musicScale * MUSIC_BUS_GAIN;
    this.musicFilter = c.createBiquadFilter();
    this.musicFilter.type = 'lowpass';
    this.musicFilter.frequency.value = this.filterFreq;
    this.musicFilter.Q.value = .35;
    this.musicBus.connect(this.musicFilter);
    this.musicFilter.connect(this.master);

    this.sfxBus = c.createGain();
    this.sfxBus.gain.value = this.sfxVol;
    this.sfxBus.connect(this.master);

    this.reverb = c.createConvolver();
    this.reverb.buffer = this.makeIR(3.1, 2.2);
    this.revGain = c.createGain();
    this.revGain.gain.value = .42;
    this.reverb.connect(this.revGain);
    this.revGain.connect(this.master);

    this.noiseBuffer = this.makeNoise(2.2);
  };

  AudioEngine.prototype.makeNoise = function (seconds) {
    var c = this.ctx;
    var len = Math.max(1, Math.floor(c.sampleRate * seconds));
    var buf = c.createBuffer(2, len, c.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var data = buf.getChannelData(ch);
      var last = 0;
      for (var i = 0; i < len; i++) {
        var white = Math.random() * 2 - 1;
        last = last * .72 + white * .28;
        data[i] = last * .8 + white * .2;
      }
    }
    return buf;
  };

  AudioEngine.prototype.makeIR = function (seconds, decay) {
    var c = this.ctx;
    var len = Math.max(1, Math.floor(c.sampleRate * seconds));
    var pre = Math.floor(c.sampleRate * .015);
    var buf = c.createBuffer(2, len, c.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch);
      var smooth = 0;
      for (var i = pre; i < len; i++) {
        var t = (i - pre) / (len - pre);
        var env = Math.pow(1 - t, decay) * (i < pre + 40 ? (i - pre) / 40 : 1);
        smooth = smooth * .55 + (Math.random() * 2 - 1) * .45;
        d[i] = smooth * env * .55;
      }
    }
    return buf;
  };

  AudioEngine.prototype.setMusicVolume = function (v) {
    this.musicVol = clamp(v, 0, 1);
    if (this.musicBus) this.musicBus.gain.setTargetAtTime(this.musicVol * this.musicScale * MUSIC_BUS_GAIN, this.ctx.currentTime, .06);
  };
  AudioEngine.prototype.setSfxVolume = function (v) {
    this.sfxVol = clamp(v, 0, 1);
    if (this.sfxBus) this.sfxBus.gain.setTargetAtTime(this.sfxVol, this.ctx.currentTime, .06);
  };
  AudioEngine.prototype.setMuted = function (m) {
    this.muted = !!m;
    if (this.master) this.master.gain.setTargetAtTime(this.muted ? 0 : .9, this.ctx.currentTime, .05);
  };
  AudioEngine.prototype.setMusicScale = function (scale, time) {
    this.musicScale = clamp(scale, 0, 1.5);
    if (this.musicBus) this.musicBus.gain.setTargetAtTime(this.musicVol * this.musicScale * MUSIC_BUS_GAIN, this.ctx.currentTime, time == null ? .3 : time);
  };
  AudioEngine.prototype.setFilter = function (freq, time) {
    this.filterFreq = freq;
    if (!this.musicFilter) return;
    var t = this.ctx.currentTime;
    this.musicFilter.frequency.cancelScheduledValues(t);
    this.musicFilter.frequency.setTargetAtTime(Math.max(80, freq), t, time == null ? .4 : time);
  };

  AudioEngine.prototype.suspend = function () {
    this.paused = true;
    if (this.ctx && this.ctx.state === 'running') { try { this.ctx.suspend(); } catch (e) {} }
  };
  AudioEngine.prototype.resume = function () {
    this.paused = false;
    if (this.ctx && this.ctx.state !== 'running' && this.ctx.state !== 'closed') {
      this.ctx.resume().catch(function () {});
    }
  };

  /* ── scene scheduling ─────────────────────────────────────────────────── */
  AudioEngine.prototype.playScene = function (kind, opts) {
    opts = opts || {};
    this.unlock();
    var def = SCENE_DEFS[kind] || SCENE_DEFS.menu;
    var bpm = opts.bpm || def.bpm;
    var startAt = opts.startAt == null ? this.now() + .08 : opts.startAt;
    if (!this.ctx) return startAt;
    startAt = Math.max(startAt, this.ctx.currentTime + .03);
    this.pendingScene = null;
    this.stopScene(.5);
    var gain = this.ctx.createGain();
    var base = def.gain;
    gain.gain.setValueAtTime(.0001, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(base, Math.max(this.ctx.currentTime + .05, startAt + .3));
    gain.connect(this.musicBus);
    this.scene = {
      kind: kind, bpm: bpm, stepDur: 60 / bpm / 2, variant: opts.variant || null,
      startAt: startAt, next: startAt, step: 0, gain: gain, base: base, dead: false
    };
    /* A calm scene remembers how to come back after a pause or a results
       screen without being asked to restart its own score. */
    if (opts.variant) this.pendingScene = { kind: kind, opts: opts };
    return startAt;
  };

  /* Restart the saved calm score at the current moment, so the next chart's
     beats fall on its bars again. Same scheduler, so nothing is duplicated. */
  AudioEngine.prototype.replayScene = function (fade) {
    var p = this.pendingScene;
    if (!p) return this.now();
    var opts = {};
    for (var k in p.opts) opts[k] = p.opts[k];
    opts.startAt = this.now() + (fade || .4) * .5;
    this.playScene(p.kind, opts);
    return opts.startAt;
  };

  /* Called on the first real gesture once the context exists. A scene that was
     requested before the browser allowed audio still gets to start. */
  AudioEngine.prototype.ensureScene = function () {
    if (!this.ctx || this.scene) return;
    var kind = this.pendingScene;
    if (!kind) return;
    this.pendingScene = null;
    this.playScene(kind);
  };

  AudioEngine.prototype.stopScene = function (fade) {
    var s = this.scene;
    if (!s) return;
    this.scene = null;
    s.dead = true;
    if (!this.ctx) return;
    var t = this.ctx.currentTime;
    try {
      s.gain.gain.cancelScheduledValues(t);
      s.gain.gain.setTargetAtTime(.0001, t, Math.max(.03, (fade == null ? .5 : fade) / 3));
      var node = s.gain;
      setTimeout(function () {
        try { node.disconnect(); } catch (e) {}
      }, Math.max(500, (fade || .5) * 1000 + 220));
    } catch (e) {}
  };

  AudioEngine.prototype.update = function () {
    this.schedule();
  };

  AudioEngine.prototype.schedule = function () {
    var s = this.scene;
    if (!s || !this.ctx || this.ctx.state !== 'running') return;
    var now = this.ctx.currentTime;
    if (!s.next) s.next = now + .05;
    if (s.next < now - .25) {
      var skip = Math.ceil((now - .25 - s.next) / s.stepDur);
      s.step += skip;
      s.next += skip * s.stepDur;
    }
    /* Schedule inside the 32ms lookahead; a large guard only matters after a
       stall, where the skip above already realigned the clock. */
    var guard = 0;
    while (s.next < now + .32 && guard++ < 12) {
      this.step(s, s.step, s.next);
      s.step++;
      s.next += s.stepDur;
    }
  };

  AudioEngine.prototype.step = function (s, step, at) {
    var bar = Math.floor(step / 8);
    var s8 = step % 8;
    if (s.kind === 'menu') this.menuStep(s, bar, s8, at);
    else if (s.kind === 'select') this.selectStep(s, bar, s8, at);
    else if (s.kind === 'battle') {
      if (s.variant === 'goblins') this.goblinBattleStep(s, bar, s8, at);
      else if (s.variant === 'bone') this.boneBattleStep(s, bar, s8, at);
      else if (s.variant === 'garden' || s.variant === 'hearth') this.calmBattleStep(s, bar, s8, at);
      else if (FOE_SCORES[s.variant]) this.foeBattleStep(s, bar, s8, at);
      else this.battleStep(s, bar, s8, at);
    } else if (s.kind === 'results') this.resultsStep(s, bar, s8, at);
  };

  /* menu: a room breathing slowly, a music box three doors away */
  AudioEngine.prototype.menuStep = function (s, bar, s8, at) {
    var d = s.gain;
    var CH = [
      [45, 52, 57, 60, 64],
      [41, 48, 53, 57, 60],
      [48, 55, 60, 64, 67],
      [43, 50, 55, 59, 62]
    ];
    var ci = bar % 4;
    var chord = CH[ci];
    if (s8 === 0) {
      for (var i = 0; i < chord.length; i++) {
        this.tone({
          t: at + i * .035, freq: mtof(chord[i]), type: 'sine', dur: 3.2, gain: .024,
          attack: .85, release: 1, rev: .6, pan: (i - 2) * .2, dest: d
        });
      }
      this.tone({ t: at, freq: mtof(chord[0] - 12), type: 'sine', dur: 2.7, gain: .05, attack: .06, rev: .2, dest: d });
      this.tone({ t: at, freq: 92, to: 48, glide: .18, type: 'sine', dur: .4, gain: .05, attack: .004, dest: d });
    }
    if (s8 === 4) {
      this.noise({ t: at, dur: .07, gain: .011, filter: { type: 'bandpass', freq: 1900, q: .7 }, rev: .35, dest: d });
    }
    if (s8 === 2 || s8 === 6) {
      var mel = [74, 77, 81, 84, 81, 79, 76, 79];
      var note = mel[(bar * 2 + (s8 === 6 ? 1 : 0)) % mel.length];
      if (bar % 2 === 0 || s8 === 2) {
        this.tone({ t: at, freq: mtof(note), type: 'sine', dur: 1.6, gain: .021, attack: .012, release: .8, rev: .7, pan: .15, dest: d });
        this.tone({ t: at + .01, freq: mtof(note + 12), type: 'sine', dur: .9, gain: .008, attack: .014, rev: .8, dest: d });
      }
    }
    if (bar % 4 === 3 && s8 === 7) {
      this.noise({ t: at, dur: 2.4, gain: .008, filter: { type: 'lowpass', freq: 620, q: .4 }, rev: .5, dest: d });
    }
    if (bar % 8 === 4 && s8 === 0) {
      this.tone({ t: at, freq: mtof(57), type: 'sine', dur: 4.2, gain: .012, attack: 1.6, release: 1.5, rev: .8, dest: d });
    }
  };

  /* selector: the orbs are turning; glass and strings */
  AudioEngine.prototype.selectStep = function (s, bar, s8, at) {
    var d = s.gain;
    var CH = [
      [45, 52, 57, 60],   // Am
      [41, 48, 55, 60],   // F
      [48, 55, 60, 64],   // C
      [43, 50, 55, 59]    // G
    ];
    var ARP = [0, 2, 1, 3, 2, 3, 1, 2];
    var ci = bar % 4;
    var chord = CH[ci];
    if (s8 === 0) {
      for (var i = 0; i < chord.length; i++) {
        this.tone({ t: at, freq: mtof(chord[i] + 12), type: 'sine', dur: 2.4, gain: .016, attack: .45, release: .9, rev: .62, pan: (i - 1.5) * .26, dest: d });
      }
      this.tone({ t: at, freq: mtof(chord[0] - 12), type: 'triangle', dur: 1.5, gain: .05, attack: .03, release: .5, filter: { type: 'lowpass', freq: 500 }, rev: .12, dest: d });
    }
    if (s8 % 2 === 0) {
      var n = chord[ARP[(s8 / 2 + bar) % 8 % 4]] + 12;
      this.tone({
        t: at, freq: mtof(n), type: 'triangle', dur: .7, gain: .024, attack: .005,
        filter: { type: 'lowpass', freq: 3200 }, rev: .45, pan: Math.sin(bar + s8) * .4, dest: d
      });
    }
    if (s8 === 3 || s8 === 7) {
      this.noise({ t: at, dur: .04, gain: .008, filter: { type: 'highpass', freq: 7200 }, rev: .2, dest: d });
    }
    if (s8 === 4) {
      this.tone({ t: at, freq: 96, to: 56, glide: .12, type: 'sine', dur: .3, gain: .032, attack: .004, dest: d });
    }
    if (bar % 4 === 3 && s8 === 6) {
      this.tone({ t: at, freq: mtof(84), type: 'sine', dur: 2.6, gain: .016, attack: .01, release: 1.4, rev: .85, dest: d });
      this.tone({ t: at + .12, freq: mtof(88), type: 'sine', dur: 2.1, gain: .01, attack: .01, release: 1.2, rev: .85, dest: d });
    }
  };

  /* battle: a war drum under a dead moon */
  AudioEngine.prototype.battleStep = function (s, bar, s8, at) {
    var d = s.gain;
    var CH = [
      [50, 53, 57, 62],   // Dm
      [46, 50, 53, 58],   // Bb
      [43, 46, 50, 55],   // Gm
      [45, 49, 52, 57]    // A
    ];
    var ROOT = [38, 34, 31, 33];
    var ci = bar % 4;
    var chord = CH[ci];
    var intense = this.intensity > 0;

    if (s8 === 0) {
      this.tone({ t: at, freq: 148, to: 46, glide: .16, type: 'sine', dur: .5, gain: .17, attack: .002, rev: .28, dest: d });
      this.noise({ t: at, dur: .06, gain: .035, filter: { type: 'lowpass', freq: 520 }, rev: .2, dest: d });
      this.tone({
        t: at, freq: mtof(ROOT[ci] - 12), type: 'sawtooth', dur: 1.75, gain: .045,
        attack: .05, release: .6, filter: { type: 'lowpass', freq: 190, q: 1.2 }, rev: .18, dest: d
      });
      for (var i = 0; i < 3; i++) {
        this.tone({
          t: at + i * .03, freq: mtof(chord[i] + (i === 2 ? 12 : 0)), type: 'sine', dur: 2.2, gain: .017,
          attack: .5, release: .9, rev: .65, pan: (i - 1) * .34, dest: d
        });
      }
    }
    if (s8 === 0 || s8 === 4) {
      this.tone({ t: at, freq: 118, to: 43, glide: .13, type: 'sine', dur: .36, gain: s8 === 0 ? .13 : .085, attack: .002, dest: d });
    }
    if (s8 === 2 || s8 === 6) {
      this.noise({
        t: at, dur: .13, gain: intense ? .035 : .026,
        filter: { type: 'bandpass', freq: 2100, q: .65 }, rev: .3, dest: d
      });
      this.tone({ t: at, freq: 184, to: 112, glide: .07, type: 'triangle', dur: .1, gain: .02, dest: d });
    }
    if (s8 === 0 || s8 === 3 || s8 === 6) {
      this.tone({
        t: at, freq: mtof(ROOT[ci]), type: 'triangle', dur: .38, gain: .09, attack: .006,
        filter: { type: 'lowpass', freq: 520 }, rev: .12, dest: d
      });
    }
    if (s8 % 2 === 1) {
      this.noise({ t: at, dur: .035, gain: intense ? .012 : .007, filter: { type: 'highpass', freq: 6800 }, pan: -.2, rev: .15, dest: d });
    }
    if (intense && (s8 === 1 || s8 === 3 || s8 === 5 || s8 === 7)) {
      var ai = [0, 1, 2, 3][(s8 - 1) / 2 % 4];
      this.tone({
        t: at, freq: mtof(chord[ai] + 12), type: 'triangle', dur: .46, gain: .019,
        attack: .004, filter: { type: 'lowpass', freq: 2800 }, rev: .4, pan: .18, dest: d
      });
    }
    if (!intense && bar % 2 === 1 && s8 === 6) {
      this.tone({ t: at, freq: mtof(69), type: 'sine', dur: 1.8, gain: .012, attack: .02, release: 1.1, rev: .7, dest: d });
    }
    if (bar % 4 === 3 && s8 === 7) {
      this.tone({ t: at, freq: 292, to: 146, glide: .3, type: 'sine', dur: .6, gain: .02, rev: .5, dest: d });
    }
    if (bar % 8 === 7 && s8 === 0) {
      this.tone({ t: at, freq: mtof(38), type: 'sawtooth', dur: 2.4, gain: .022, attack: 1.1, release: .8, filter: { type: 'lowpass', freq: 160 }, rev: .4, dest: d });
      for (var j = 0; j < 3; j++) {
        this.tone({ t: at + j * .12, freq: mtof(74 + j * 3), type: 'sine', dur: 2.2, gain: .009, attack: .4, release: 1, rev: .9, dest: d });
      }
    }
  };

  /* goblin battle: the same dead moon, but the bridge is full of feet.
     A nasal reed, a woodblock clave and a double heartbeat carry the faster
     tempo without lifting the bus level; the pack is busy, not louder. */
  AudioEngine.prototype.goblinBattleStep = function (s, bar, s8, at) {
    var d = s.gain;
    var CH = [
      [50, 53, 57, 62],   // Dm
      [46, 50, 53, 58],   // Bb
      [43, 46, 50, 55],   // Gm
      [45, 49, 52, 57]    // A
    ];
    var ROOT = [38, 34, 31, 33];
    var REED = [74, 77, 76, 72, 74, 70, 69, 72];
    var ci = bar % 4;
    var chord = CH[ci];
    var intense = this.intensity > 0;

    if (s8 === 0) {
      this.tone({ t: at, freq: 138, to: 44, glide: .12, type: 'sine', dur: .38, gain: .13, attack: .002, rev: .22, dest: d });
      this.tone({
        t: at, freq: mtof(ROOT[ci] - 12), type: 'sawtooth', dur: 1.15, gain: .032,
        attack: .04, release: .4, filter: { type: 'lowpass', freq: 170, q: 1.1 }, rev: .14, dest: d
      });
      for (var i = 0; i < 3; i++) {
        this.tone({
          t: at + i * .025, freq: mtof(chord[i] + 12), type: 'sine', dur: 1.25, gain: .012,
          attack: .35, release: .6, rev: .55, pan: (i - 1) * .34, dest: d
        });
      }
    }
    /* double heartbeat */
    if (s8 === 0 || s8 === 1 || s8 === 4 || s8 === 5) {
      this.tone({ t: at, freq: 112, to: 40, glide: .1, type: 'sine', dur: .22, gain: s8 % 4 === 0 ? .09 : .055, attack: .002, dest: d });
    }
    /* woodblock clave */
    if (s8 === 0 || s8 === 3 || s8 === 4 || s8 === 7) {
      this.noise({ t: at, dur: .05, gain: .022, filter: { type: 'bandpass', freq: 1850, q: 2.2 }, rev: .18, pan: .12, dest: d });
      this.tone({ t: at, freq: 430, to: 300, glide: .05, type: 'triangle', dur: .07, gain: .012, filter: { type: 'bandpass', freq: 1200, q: 1.4 }, dest: d });
    }
    /* skittering shaker */
    if (s8 % 2 === 1) {
      this.noise({ t: at, dur: .03, gain: intense ? .011 : .007, filter: { type: 'highpass', freq: 7400 }, pan: -.28, rev: .12, dest: d });
    }
    /* reed phrase */
    if (s8 === 2 || s8 === 6 || (intense && s8 === 3)) {
      var rn = REED[(bar * 2 + (s8 === 6 ? 1 : 0)) % REED.length];
      this.tone({
        t: at, freq: mtof(rn), type: 'square', dur: .24, gain: .013,
        attack: .006, filter: { type: 'bandpass', freq: 1350, q: 1.8 }, rev: .35, pan: .2, dest: d
      });
      this.tone({
        t: at + .002, freq: mtof(rn + 12), type: 'triangle', dur: .18, gain: .006,
        attack: .004, rev: .4, dest: d
      });
    }
    /* low pulse on the syncopation */
    if (s8 === 3 || s8 === 6) {
      this.tone({
        t: at, freq: mtof(ROOT[ci]), type: 'triangle', dur: .26, gain: .065, attack: .005,
        filter: { type: 'lowpass', freq: 430 }, rev: .1, dest: d
      });
    }
    if (bar % 4 === 3 && s8 === 5) {
      this.tone({ t: at, freq: 322, to: 148, glide: .24, type: 'sine', dur: .5, gain: .016, rev: .45, dest: d });
      this.tone({ t: at + .08, freq: 284, to: 132, glide: .3, type: 'triangle', dur: .55, gain: .01, filter: { type: 'lowpass', freq: 700 }, rev: .4, dest: d });
    }
    if (bar % 8 === 7 && s8 === 0) {
      this.tone({ t: at, freq: mtof(33), type: 'sawtooth', dur: 1.8, gain: .018, attack: .7, release: .6, filter: { type: 'lowpass', freq: 150 }, rev: .35, dest: d });
      for (var j = 0; j < 3; j++) {
        this.tone({ t: at + j * .1, freq: mtof(69 + j * 4), type: 'square', dur: 1.3, gain: .006, attack: .3, filter: { type: 'bandpass', freq: 1200, q: 2 }, rev: .8, dest: d });
      }
    }
  };

  /* bone battle: a cold nave, an organ pedal and a choir that will not
     resolve. Two detuned voices per chord are the two skulls answering;
     the bone clack keeps the beat dry and legible under the wash. */
  /* The later ranks: a low drone, a four-note wash, a configurable pulse and
     one lead voice. The arrangement stays under the SFX bus so the ring is
     always the loudest thing in the room. */
  AudioEngine.prototype.foeBattleStep = function (s, bar, s8, at) {
    var d = s.gain;
    var cfg = FOE_SCORES[s.variant] || FOE_SCORES.widow;
    var CH = cfg.chords;
    var ROOT = cfg.root;
    var ci = bar % 4;
    var chord = CH[ci];
    var intense = this.intensity > 0;
    var lead = cfg.lead;

    if (s8 === 0) {
      this.tone({ t: at, freq: 142, to: 44, glide: .14, type: 'sine', dur: .42, gain: .14, attack: .002, rev: .24, dest: d });
      this.tone({
        t: at, freq: mtof(ROOT[ci] - 12), type: cfg.drone === 'square' ? 'square' : cfg.drone,
        dur: 2.4, gain: cfg.drone === 'sawtooth' ? .022 : .032,
        attack: .08, release: .8, filter: { type: 'lowpass', freq: cfg.drone === 'sawtooth' ? 210 : 300, q: 1 }, rev: .2, dest: d
      });
      for (var i = 0; i < 3; i++) {
        this.tone({
          t: at + i * .03, freq: mtof(chord[i] + 12), type: 'sine', dur: 2.6, gain: .014,
          attack: .55, release: 1, rev: .7, pan: (i - 1) * .3, dest: d
        });
      }
    }
    if (cfg.pulse.indexOf(s8) >= 0) {
      this.tone({ t: at, freq: 118, to: 42, glide: .1, type: 'sine', dur: .3, gain: s8 === 0 ? .1 : .06, attack: .002, dest: d });
    }
    if (cfg.bell && (s8 === 0 || (intense && s8 === 4))) {
      this.tone({ t: at, freq: mtof(ROOT[ci] + 36), type: 'triangle', dur: 1.9, gain: .014, attack: .004, release: .9, rev: .65, dest: d });
      this.tone({ t: at + .006, freq: mtof(ROOT[ci] + 43), type: 'sine', dur: 1.5, gain: .006, release: .8, rev: .7, dest: d });
    }
    if (s8 === 2 || s8 === 6 || (intense && s8 === 3)) {
      var n = lead[(bar * 2 + (s8 === 6 ? 1 : 0)) % lead.length];
      this.tone({
        t: at, freq: mtof(n), type: cfg.leadType, dur: cfg.leadType === 'sawtooth' ? .2 : .3,
        gain: .012, attack: .006,
        filter: { type: 'bandpass', freq: cfg.leadType === 'square' ? 1500 : 1250, q: 1.4 },
        rev: .4, pan: .16, dest: d
      });
      if (cfg.leadType === 'sawtooth') {
        this.tone({ t: at + .004, freq: mtof(n - 12), type: 'triangle', dur: .26, gain: .006, rev: .35, dest: d });
      }
    }
    if (s8 % 2 === 1) {
      this.noise({ t: at, dur: .03, gain: intense ? .011 : .006, filter: { type: 'highpass', freq: 7200 }, pan: -.24, rev: .12, dest: d });
    }
    if (bar % 4 === 3 && s8 === 7) {
      this.tone({ t: at, freq: 286, to: 142, glide: .28, type: 'sine', dur: .55, gain: .018, rev: .45, dest: d });
    }
    if (bar % 8 === 7 && s8 === 0) {
      this.tone({ t: at, freq: mtof(ROOT[ci] - 12), type: 'sine', dur: 2.6, gain: .02, attack: 1.1, release: .9, rev: .5, dest: d });
    }
  };

  AudioEngine.prototype.boneBattleStep = function (s, bar, s8, at) {
    var d = s.gain;
    var CH = [
      [50, 57, 62, 65],   // Dm add9
      [46, 53, 58, 62],   // Bb
      [43, 50, 55, 58],   // Gm
      [45, 52, 57, 60]    // A
    ];
    var ROOT = [38, 34, 31, 33];
    var ci = bar % 4;
    var chord = CH[ci];
    var intense = this.intensity > 0;

    if (s8 === 0) {
      /* organ pedal holds the floor */
      this.tone({
        t: at, freq: mtof(ROOT[ci] - 12), type: 'triangle', dur: 3.4, gain: .04,
        attack: .55, release: 1.3, filter: { type: 'lowpass', freq: 250, q: .9 }, rev: .35, dest: d
      });
      /* the choir swells in, two voices per note */
      for (var i = 0; i < chord.length; i++) {
        this.tone({
          t: at + i * .05, freq: mtof(chord[i] + 12), type: 'sine', dur: 3.2, gain: .012,
          attack: 1.15, release: 1.5, rev: .82, pan: (i - 1.5) * .28, dest: d
        });
        this.tone({
          t: at + .03 + i * .05, freq: mtof(chord[i] + 12) + 4, type: 'sine', dur: 2.9, gain: .005,
          attack: 1.3, release: 1.4, rev: .82, pan: (i - 1.5) * .34, dest: d
        });
      }
    }
    /* bone clack, the dry pulse under the wash */
    if (s8 === 2 || s8 === 6) {
      this.noise({ t: at, dur: .045, gain: .022, filter: { type: 'bandpass', freq: 2400, q: 2.6 }, rev: .18, pan: .12, dest: d });
      this.tone({ t: at, freq: 520, to: 340, glide: .04, type: 'triangle', dur: .06, gain: .012, filter: { type: 'bandpass', freq: 1600, q: 1.4 }, dest: d });
    }
    if (s8 === 3 || s8 === 7) {
      this.noise({ t: at, dur: .03, gain: .008, filter: { type: 'highpass', freq: 7600 }, pan: -.3, rev: .12, dest: d });
    }
    /* a funeral bell every other bar */
    if (s8 === 0 && bar % 2 === 0) {
      this.tone({ t: at, freq: mtof(69), type: 'sine', dur: 2.5, gain: .013, attack: .006, release: 1.6, rev: .85, dest: d });
      this.tone({ t: at + .01, freq: mtof(69) * 2.01, type: 'sine', dur: 1.2, gain: .005, attack: .004, rev: .9, dest: d });
    }
    if (intense && (s8 === 1 || s8 === 5)) {
      this.tone({ t: at, freq: mtof(chord[3] + 12), type: 'sine', dur: .8, gain: .011, attack: .18, release: .5, rev: .7, pan: .25, dest: d });
    }
    if (intense && s8 === 7) {
      /* the choir draws breath before the answer */
      this.noise({ t: at, dur: .5, gain: .012, filter: { type: 'bandpass', freq: 1800, q: .7 }, attack: .2, rev: .6, dest: d });
    }
    if (bar % 8 === 7 && s8 === 4) {
      this.tone({ t: at, freq: mtof(38), type: 'sawtooth', dur: 3, gain: .015, attack: 1.4, release: 1.2, filter: { type: 'lowpass', freq: 180 }, rev: .5, dest: d });
    }
  };

  AudioEngine.prototype.calmBattleStep = function (s, bar, s8, at) {
    var d = s.gain;
    var cfg = HARVEST_SCORES[s.variant] || HARVEST_SCORES.garden;
    var chord = cfg.chords[bar % 4];
    var root = cfg.root[bar % 4];
    var i;
    if (s8 === 0) {
      /* felt piano: a damped second partial over a soft sine */
      for (i = 0; i < 3; i++) {
        this.tone({
          t: at + i * .04, freq: mtof(chord[i] + 12), type: 'sine', dur: 2.6, gain: .02,
          attack: .22, release: 1.2, rev: .55, pan: (i - 1) * .26, dest: d
        });
        this.tone({
          t: at + .01 + i * .04, freq: mtof(chord[i] + 24), type: 'sine', dur: 1.3, gain: .005,
          attack: .18, release: .8, rev: .6, pan: (i - 1) * .3, dest: d
        });
      }
      if (bar % cfg.bassEvery === 0) {
        this.noise({ t: at, dur: .9, gain: .012, filter: { type: 'bandpass', freq: 340, q: .5 }, attack: .2, rev: .4, dest: d });
        this.tone({ t: at, freq: mtof(root - 12), type: 'sine', dur: 2.2, gain: .05, attack: .16, release: .9, rev: .2, dest: d });
      }
    }
    if (cfg.keys.indexOf(s8) >= 0) {
      var ln = cfg.lead[((bar * 4) + s8) % cfg.lead.length];
      this.tone({ t: at, freq: mtof(ln), type: cfg.leadType, dur: .9, gain: .015, attack: .02, release: .5, rev: .55, pan: .18, dest: d });
    }
    if (s8 === 2 || s8 === 6) {
      var bn = cfg.box[(bar * 2 + (s8 === 6 ? 1 : 0)) % cfg.box.length];
      this.tone({ t: at, freq: mtof(bn), type: 'sine', dur: 1.9, gain: .008, attack: .004, release: 1.1, rev: .8, pan: -.24, dest: d });
    }
    /* a warm body under the beat: a brush, not a drum */
    if (s8 === 0) this.noise({ t: at, dur: .12, gain: .007, filter: { type: 'lowpass', freq: 260 }, rev: .2, dest: d });
    if (s.variant === 'hearth' && (s8 === 3 || s8 === 7)) {
      this.tone({ t: at, freq: mtof(root + 36), type: 'sine', dur: .5, gain: .005, attack: .003, rev: .45, pan: .32, dest: d });
    }
    if (bar % 4 === 3 && s8 === 5) {
      this.tone({ t: at, freq: mtof(root + 24), type: 'sine', dur: 2.4, gain: .007, attack: .04, release: 1.3, rev: .8, dest: d });
    }
  };

  AudioEngine.prototype.resultsStep = function (s, bar, s8, at) {
    var d = s.gain;
    var CH = [
      [50, 57, 62, 65],
      [46, 53, 58, 62],
      [48, 55, 60, 64],
      [45, 52, 57, 60]
    ];
    var ci = bar % 4;
    var chord = CH[ci];
    if (s8 === 0) {
      for (var i = 0; i < chord.length; i++) {
        this.tone({ t: at, freq: mtof(chord[i] + 12), type: 'sine', dur: 2.8, gain: .015, attack: .6, release: 1.4, rev: .7, pan: (i - 1.5) * .3, dest: d });
      }
    }
    if (s8 === 2 && bar % 2 === 0) {
      this.tone({ t: at, freq: mtof(81), type: 'sine', dur: 1.8, gain: .012, attack: .02, release: .9, rev: .8, dest: d });
    }
    if (s8 === 4) {
      this.noise({ t: at, dur: .07, gain: .007, filter: { type: 'bandpass', freq: 1600 }, rev: .3, dest: d });
    }
  };

  /* ── instruments ─────────────────────────────────────────────────────── */
  AudioEngine.prototype.mkFilter = function (filter) {
    var c = this.ctx;
    var f = c.createBiquadFilter();
    f.type = filter.type || 'lowpass';
    f.frequency.setValueAtTime(filter.freq || 1000, this.ctx.currentTime);
    if (filter.to) f.frequency.exponentialRampToValueAtTime(Math.max(40, filter.to), this.ctx.currentTime + (filter.glide || .4));
    f.Q.value = filter.q == null ? .7 : filter.q;
    return f;
  };

  AudioEngine.prototype.tone = function (o) {
    var c = this.ctx;
    if (!c) return;
    var t = Math.max(c.currentTime, o.t == null ? c.currentTime : o.t);
    if (t > c.currentTime + 4) return;
    var osc = c.createOscillator();
    osc.type = o.type || 'sine';
    var base = o.freq || 440;
    osc.frequency.setValueAtTime(base, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(18, o.to), t + (o.glide || o.dur || .3));
    if (o.detune) osc.detune.setValueAtTime(o.detune, t);
    var g = c.createGain();
    var gain = o.gain == null ? .05 : o.gain;
    var attack = o.attack == null ? .005 : o.attack;
    var dur = Math.max(.02, o.dur == null ? .3 : o.dur);
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(.0002, gain), t + Math.min(attack, dur * .8));
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    var node = osc;
    if (o.filter) {
      var f = c.createBiquadFilter();
      f.type = o.filter.type || 'lowpass';
      f.frequency.setValueAtTime(o.filter.freq || 2000, t);
      if (o.filter.to) f.frequency.exponentialRampToValueAtTime(Math.max(40, o.filter.to), t + dur);
      f.Q.value = o.filter.q == null ? .7 : o.filter.q;
      node.connect(f);
      node = f;
    }
    node.connect(g);
    var out = g;
    if (o.pan != null && c.createStereoPanner) {
      var p = c.createStereoPanner();
      p.pan.value = clamp(o.pan, -1, 1);
      out.connect(p);
      out = p;
    }
    out.connect(o.dest || this.sfxBus);
    if (o.rev) {
      var rg = c.createGain();
      rg.gain.value = o.rev;
      out.connect(rg);
      rg.connect(this.reverb);
    }
    osc.start(t);
    osc.stop(t + dur + .06);
  };

  AudioEngine.prototype.noise = function (o) {
    var c = this.ctx;
    if (!c || !this.noiseBuffer) return;
    var t = Math.max(c.currentTime, o.t == null ? c.currentTime : o.t);
    var src = c.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    var dur = Math.max(.02, o.dur == null ? .2 : o.dur);
    var g = c.createGain();
    var gain = o.gain == null ? .04 : o.gain;
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + (o.attack == null ? .006 : o.attack));
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    var node = src;
    if (o.filter) {
      var f = c.createBiquadFilter();
      f.type = o.filter.type || 'lowpass';
      f.frequency.setValueAtTime(o.filter.freq || 2000, t);
      if (o.filter.to) f.frequency.exponentialRampToValueAtTime(Math.max(40, o.filter.to), t + dur);
      f.Q.value = o.filter.q == null ? .7 : o.filter.q;
      node.connect(f);
      node = f;
    }
    node.connect(g);
    var out = g;
    if (o.pan != null && c.createStereoPanner) {
      var p = c.createStereoPanner();
      p.pan.value = clamp(o.pan, -1, 1);
      out.connect(p);
      out = p;
    }
    out.connect(o.dest || this.sfxBus);
    if (o.rev) {
      var rg = c.createGain();
      rg.gain.value = o.rev;
      out.connect(rg);
      rg.connect(this.reverb);
    }
    src.start(t, Math.random() * 1.2);
    src.stop(t + dur + .05);
  };

  /* ── sound effects ────────────────────────────────────────────────────── */
  AudioEngine.prototype.sfx = function (name, opts) {
    opts = opts || {};
    this.unlock();
    if (!this.ctx || this.paused) return;
    var t = Math.max(this.ctx.currentTime + .002, opts.at == null ? this.ctx.currentTime : opts.at);
    var pitch = opts.pitch == null ? 1 : opts.pitch;
    var vol = opts.gain == null ? 1 : opts.gain;
    var d = this.sfxBus;
    switch (name) {
      case 'ui':
        this.tone({ t: t, freq: 660 * pitch, type: 'sine', dur: .09, gain: .025 * vol, attack: .002, rev: .1, dest: d });
        break;
      case 'uiOn':
        this.tone({ t: t, freq: 880 * pitch, type: 'triangle', dur: .18, gain: .035 * vol, attack: .003, rev: .2, dest: d });
        this.tone({ t: t + .05, freq: 1320 * pitch, type: 'sine', dur: .2, gain: .018 * vol, attack: .003, rev: .25, dest: d });
        break;
      case 'select':
        this.tone({ t: t, freq: 520 * pitch, type: 'sine', dur: .2, gain: .03 * vol, attack: .003, rev: .25, dest: d });
        this.tone({ t: t + .035, freq: 1040 * pitch, type: 'sine', dur: .28, gain: .018 * vol, attack: .003, rev: .35, dest: d });
        break;
      case 'back':
        this.tone({ t: t, freq: 420 * pitch, to: 260 * pitch, glide: .15, type: 'sine', dur: .24, gain: .03 * vol, rev: .2, dest: d });
        break;
      case 'lock':
        this.tone({ t: t, freq: 1480 * pitch, type: 'square', dur: .04, gain: .012 * vol, attack: .001, dest: d });
        this.tone({ t: t + .04, freq: 1960 * pitch, type: 'sine', dur: .1, gain: .02 * vol, attack: .002, rev: .2, dest: d });
        break;
      case 'lockBoss':
        this.tone({ t: t, freq: 380 * pitch, to: 620 * pitch, glide: .16, type: 'triangle', dur: .26, gain: .035 * vol, attack: .005, rev: .3, dest: d });
        this.noise({ t: t, dur: .14, gain: .012 * vol, filter: { type: 'bandpass', freq: 1100 }, rev: .2, dest: d });
        break;
      case 'block':
        this.noise({ t: t, dur: .14, gain: .06 * vol, filter: { type: 'bandpass', freq: 1300, q: 1.1 }, rev: .25, dest: d });
        this.tone({ t: t, freq: 244 * pitch, to: 122 * pitch, glide: .1, type: 'triangle', dur: .16, gain: .045 * vol, attack: .002, dest: d });
        this.tone({ t: t + .008, freq: 980 * pitch, type: 'sine', dur: .18, gain: .014 * vol, attack: .002, rev: .35, dest: d });
        break;
      case 'blockWeak':
        this.noise({ t: t, dur: .1, gain: .035 * vol, filter: { type: 'bandpass', freq: 780 }, dest: d });
        this.tone({ t: t, freq: 170 * pitch, to: 95, glide: .1, type: 'sine', dur: .13, gain: .032 * vol, dest: d });
        break;
      case 'slash':
        this.noise({ t: t, dur: .19, gain: .05 * vol, filter: { type: 'bandpass', freq: 2600, to: 620, q: .8 }, rev: .3, dest: d });
        this.tone({ t: t, freq: 740 * pitch, to: 210 * pitch, glide: .16, type: 'sawtooth', dur: .17, gain: .022 * vol, filter: { type: 'lowpass', freq: 2600 }, rev: .2, dest: d });
        break;
      /* One weapon voice per lane so every direction sounds like its own blade. */
      case 'bladeUp':
        this.noise({ t: t, dur: .24, gain: .07 * vol, filter: { type: 'bandpass', freq: 900, to: 5600, q: 1.2 }, rev: .28, dest: d });
        this.tone({ t: t, freq: 520 * pitch, to: 1560 * pitch, glide: .14, type: 'triangle', dur: .2, gain: .026 * vol, filter: { type: 'lowpass', freq: 4200 }, rev: .3, dest: d });
        this.tone({ t: t + .02, freq: 1040 * pitch, type: 'sine', dur: .3, gain: .012 * vol, attack: .003, rev: .45, dest: d });
        break;
      case 'bladeDown':
        this.tone({ t: t, freq: 180, to: 54, glide: .2, type: 'sine', dur: .26, gain: .095 * vol, attack: .002, dest: d });
        this.noise({ t: t, dur: .16, gain: .055 * vol, filter: { type: 'lowpass', freq: 1400, to: 320 }, rev: .2, dest: d });
        this.tone({ t: t + .01, freq: 300 * pitch, to: 120, glide: .1, type: 'square', dur: .1, gain: .016 * vol, filter: { type: 'lowpass', freq: 900 }, dest: d });
        break;
      case 'bladeLeft':
        this.noise({ t: t, dur: .2, gain: .065 * vol, filter: { type: 'bandpass', freq: 3400, to: 1100, q: .9 }, rev: .25, dest: d });
        this.tone({ t: t, freq: 1320 * pitch, to: 620 * pitch, glide: .12, type: 'sawtooth', dur: .14, gain: .022 * vol, filter: { type: 'lowpass', freq: 3000 }, pan: -.35, rev: .2, dest: d });
        break;
      case 'bladeRight':
        this.noise({ t: t, dur: .2, gain: .065 * vol, filter: { type: 'bandpass', freq: 4200, to: 1500, q: .9 }, rev: .25, dest: d });
        this.tone({ t: t, freq: 1580 * pitch, to: 720 * pitch, glide: .12, type: 'sawtooth', dur: .14, gain: .022 * vol, filter: { type: 'lowpass', freq: 3400 }, pan: .35, rev: .2, dest: d });
        break;
      case 'impact':
        this.tone({ t: t, freq: 110, to: 42, glide: .13, type: 'sine', dur: .2, gain: .1 * vol, attack: .001, dest: d });
        this.noise({ t: t, dur: .12, gain: .07 * vol, filter: { type: 'lowpass', freq: 900, to: 260 }, rev: .22, dest: d });
        break;
      case 'perfect':
        this.tone({ t: t, freq: 1320 * pitch, type: 'sine', dur: .4, gain: .03 * vol, attack: .003, rev: .5, dest: d });
        this.tone({ t: t + .015, freq: 1980 * pitch, type: 'sine', dur: .3, gain: .014 * vol, attack: .003, rev: .5, dest: d });
        break;
      case 'good':
        this.tone({ t: t, freq: 990 * pitch, type: 'sine', dur: .22, gain: .02 * vol, rev: .35, dest: d });
        break;
      case 'nice':
        this.tone({ t: t, freq: 740 * pitch, type: 'sine', dur: .16, gain: .016 * vol, rev: .25, dest: d });
        break;
      case 'miss':
        this.tone({ t: t, freq: 130, to: 64, glide: .16, type: 'sine', dur: .24, gain: .065 * vol, attack: .003, dest: d });
        this.noise({ t: t, dur: .18, gain: .03 * vol, filter: { type: 'lowpass', freq: 480 }, dest: d });
        break;
      case 'squish':
        this.tone({ t: t, freq: 288 * pitch, to: 74, glide: .16, type: 'sine', dur: .22, gain: .055 * vol, attack: .003, dest: d });
        this.noise({ t: t, dur: .15, gain: .025 * vol, filter: { type: 'lowpass', freq: 950 }, rev: .1, dest: d });
        break;
      case 'split':
        this.noise({ t: t, dur: .5, gain: .075 * vol, filter: { type: 'bandpass', freq: 900, to: 240, q: 1.5 }, rev: .4, dest: d });
        for (var i = 0; i < 4; i++) {
          this.tone({ t: t + i * .065, freq: 320 * Math.pow(.8, i) * pitch, to: 520 * Math.pow(.9, i), glide: .12, type: 'sine', dur: .3, gain: .032 * vol, rev: .3, pan: (i - 1.5) * .3, dest: d });
        }
        break;
      case 'potion':
        [0, 4, 7, 12].forEach(function (semi, idx) {
          this.tone({ t: t + idx * .07, freq: mtof(76 + semi), type: 'sine', dur: .4, gain: .025 * vol, attack: .004, rev: .5, dest: d });
        }, this);
        break;
      case 'wave':
        /* the fireball: a whoosh, a rising airy body, then the burst */
        this.noise({ t: t, dur: .55, gain: .05 * vol, filter: { type: 'bandpass', freq: 500, to: 2400, q: .7 }, rev: .5, dest: d });
        this.noise({ t: t, dur: .35, gain: .09 * vol, filter: { type: 'lowpass', freq: 2600, to: 300 }, rev: .4, dest: d });
        this.tone({ t: t, freq: 140, to: 46, glide: .32, type: 'sawtooth', dur: .4, gain: .05 * vol, attack: .004, filter: { type: 'lowpass', freq: 1100, to: 220 }, dest: d });
        this.noise({ t: t, dur: 1.1, gain: .055 * vol, filter: { type: 'bandpass', freq: 400, to: 4200, q: .5 }, rev: .7, dest: d });
        [50, 57, 62, 65, 69, 74].forEach(function (m, idx) {
          this.tone({ t: t + idx * .03, freq: mtof(m + 12), type: 'sine', dur: 1.2, gain: .025 * vol, attack: .02, release: .7, rev: .7, pan: (idx - 2.5) * .18, dest: d });
        }, this);
        break;
      case 'warning':
        this.tone({ t: t, freq: 98, to: 62, glide: .28, type: 'sine', dur: .4, gain: .05 * vol, dest: d });
        this.tone({ t: t + .22, freq: 98, to: 62, glide: .3, type: 'sine', dur: .4, gain: .034 * vol, dest: d });
        break;
      case 'heart':
        this.tone({ t: t, freq: 74, to: 42, glide: .13, type: 'sine', dur: .28, gain: .06 * vol, attack: .002, dest: d });
        this.tone({ t: t + .16, freq: 66, to: 38, glide: .12, type: 'sine', dur: .2, gain: .035 * vol, dest: d });
        break;
      case 'goblinLine':
        /* three nasal chirps, a snare, then the chief's low answer */
        [0, 1, 2].forEach(function (idx) {
          this.tone({ t: t + idx * .085, freq: 620 * pitch - idx * 70, to: 430 - idx * 40, glide: .06, type: 'square', dur: .1, gain: .022 * vol, filter: { type: 'bandpass', freq: 1250, q: 1.6 }, pan: (idx - 1) * .3, rev: .2, dest: d });
        }, this);
        this.noise({ t: t + .1, dur: .12, gain: .028 * vol, filter: { type: 'bandpass', freq: 1700, q: 1 }, rev: .2, dest: d });
        this.tone({ t: t + .26, freq: 168, to: 96, glide: .3, type: 'triangle', dur: .5, gain: .028 * vol, attack: .02, filter: { type: 'lowpass', freq: 620 }, rev: .4, dest: d });
        break;
      case 'chordCall':
        /* two voices arrive together: a fifth, short and bright */
        this.tone({ t: t, freq: 880 * pitch, type: 'sine', dur: .22, gain: .028 * vol, attack: .003, rev: .35, dest: d });
        this.tone({ t: t, freq: 1320 * pitch, type: 'sine', dur: .22, gain: .018 * vol, attack: .003, rev: .35, dest: d });
        this.noise({ t: t, dur: .05, gain: .012 * vol, filter: { type: 'highpass', freq: 5600 }, dest: d });
        break;
      case 'underling':
        /* the cold little hands: two ticks, panned apart */
        this.tone({ t: t, freq: 1720 * pitch, type: 'square', dur: .045, gain: .008 * vol, attack: .001, pan: -.3, dest: d });
        this.tone({ t: t + .045, freq: 2060 * pitch, type: 'sine', dur: .06, gain: .012 * vol, attack: .001, pan: .3, rev: .15, dest: d });
        break;
      case 'ambush':
        this.tone({ t: t, freq: 1660, to: 2380, glide: .05, type: 'square', dur: .08, gain: .016 * vol, filter: { type: 'bandpass', freq: 2000, q: 2 }, dest: d });
        this.noise({ t: t, dur: .1, gain: .032 * vol, filter: { type: 'highpass', freq: 3200 }, rev: .2, dest: d });
        this.tone({ t: t + .06, freq: 1480, to: 1120, glide: .08, type: 'triangle', dur: .12, gain: .014 * vol, dest: d });
        break;
      case 'beat':
        /* the guide click: dry, high and short so it cuts the mix without
           becoming a second instrument */
        this.tone({ t: t, freq: 1720 * pitch, type: 'sine', dur: .045, gain: .04 * vol, attack: .001, rev: .04, dest: d });
        this.noise({ t: t, dur: .016, gain: .009 * vol, filter: { type: 'highpass', freq: 5200 }, dest: d });
        break;
      /* ── Dream 02 voices: whisk, spoon, lid. Softer than any blade. ── */
      case 'softBeat':
        this.tone({ t: t, freq: 660 * pitch, type: 'sine', dur: .1, gain: .016 * vol, attack: .006, rev: .2, dest: d });
        break;
      case 'harvestGood':
        [0, 4, 7].forEach(function (semi, idx) {
          this.tone({ t: t + idx * .04, freq: mtof(72 + semi) * pitch, type: 'sine', dur: .9, gain: .018 * vol, attack: .01, release: .5, rev: .6, pan: (idx - 1) * .25, dest: d });
        }, this);
        this.noise({ t: t, dur: .14, gain: .012 * vol, filter: { type: 'bandpass', freq: 2600, q: .9 }, rev: .3, dest: d });
        break;
      case 'harvestPerfect':
        [0, 7, 12, 16, 19].forEach(function (semi, idx) {
          this.tone({ t: t + idx * .05, freq: mtof(69 + semi) * pitch, type: 'sine', dur: 1.7, gain: .019 * vol, attack: .008, release: .9, rev: .75, pan: (idx - 2) * .16, dest: d });
        }, this);
        this.noise({ t: t, dur: .5, gain: .01 * vol, filter: { type: 'highpass', freq: 3200 }, attack: .05, rev: .6, dest: d });
        break;
      case 'harvestOff':
        this.tone({ t: t, freq: 392, to: 330, glide: .18, type: 'sine', dur: .28, gain: .014 * vol, attack: .01, rev: .3, dest: d });
        this.noise({ t: t, dur: .12, gain: .008, filter: { type: 'lowpass', freq: 700 }, dest: d });
        break;
      case 'plate':
        /* the finished dish set down: a small china ring and a chime */
        this.noise({ t: t, dur: .06, gain: .018 * vol, filter: { type: 'bandpass', freq: 3800, q: 3 }, rev: .2, dest: d });
        [0, 5, 9, 12].forEach(function (semi, idx) {
          this.tone({ t: t + .05 + idx * .09, freq: mtof(74 + semi), type: 'sine', dur: 1.6, gain: .02 * vol, attack: .01, release: .9, rev: .75, pan: (idx - 1.5) * .2, dest: d });
        }, this);
        break;
      case 'sprout':
        this.noise({ t: t, dur: .3, gain: .012 * vol, filter: { type: 'bandpass', freq: 900, to: 2400, q: .7 }, attack: .06, rev: .4, dest: d });
        this.tone({ t: t, freq: mtof(79), type: 'sine', dur: .5, gain: .012 * vol, attack: .02, rev: .5, dest: d });
        this.tone({ t: t + .07, freq: mtof(84), type: 'sine', dur: .5, gain: .009 * vol, attack: .02, rev: .5, dest: d });
        break;
      case 'sigh':
        this.noise({ t: t, dur: .7, gain: .014 * vol, filter: { type: 'bandpass', freq: 900, to: 420, q: .5 }, attack: .12, rev: .4, dest: d });
        this.tone({ t: t, freq: mtof(62), to: mtof(57), glide: .6, type: 'sine', dur: .8, gain: .012 * vol, attack: .1, rev: .5, dest: d });
        break;
      case 'boneLine':
        /* the choir's introduction: a minor cluster, a breath, a bone clack */
        [50, 57, 62, 65].forEach(function (m, idx) {
          this.tone({ t: t + idx * .06, freq: mtof(m + 12), type: 'sine', dur: 1.8, gain: .018 * vol, attack: .12, release: .9, rev: .85, pan: (idx - 1.5) * .25, dest: d });
        }, this);
        this.noise({ t: t, dur: .8, gain: .012 * vol, filter: { type: 'bandpass', freq: 1200, q: .6 }, attack: .15, rev: .7, dest: d });
        this.tone({ t: t + .1, freq: 420, to: 280, glide: .06, type: 'triangle', dur: .09, gain: .012 * vol, filter: { type: 'bandpass', freq: 1200, q: 1.4 }, dest: d });
        break;
      case 'gear':
        [0, 5, 9, 12].forEach(function (semi, idx) {
          this.tone({ t: t + idx * .075, freq: mtof(69 + semi), type: 'sine', dur: .85, gain: .026 * vol, attack: .006, release: .5, rev: .65, pan: (idx - 1.5) * .2, dest: d });
        }, this);
        this.noise({ t: t, dur: .5, gain: .014 * vol, filter: { type: 'highpass', freq: 4200 }, attack: .05, rev: .5, dest: d });
        break;
      case 'equip':
        this.noise({ t: t, dur: .07, gain: .035 * vol, filter: { type: 'bandpass', freq: 2600, q: 1.4 }, rev: .2, dest: d });
        this.tone({ t: t, freq: 920, type: 'square', dur: .05, gain: .009 * vol, filter: { type: 'bandpass', freq: 1800, q: 2 }, dest: d });
        this.tone({ t: t + .06, freq: 1380, type: 'sine', dur: .18, gain: .014 * vol, rev: .3, dest: d });
        break;
      case 'guardAbsorb':
        [62, 69, 74, 78].forEach(function (m, idx) {
          this.tone({ t: t + idx * .03, freq: mtof(m + 12), type: 'sine', dur: 1.2, gain: .022 * vol, attack: .015, release: .7, rev: .7, pan: (idx - 1.5) * .18, dest: d });
        }, this);
        this.noise({ t: t, dur: .4, gain: .018 * vol, filter: { type: 'highpass', freq: 2800 }, rev: .5, dest: d });
        break;
      case 'bossLine':
        this.tone({ t: t, freq: 170, to: 96, glide: .55, type: 'triangle', dur: 1.1, gain: .03 * vol, attack: .08, filter: { type: 'lowpass', freq: 700 }, rev: .5, dest: d });
        this.tone({ t: t + .05, freq: 286, to: 124, glide: .5, type: 'sine', dur: .9, gain: .016 * vol, attack: .06, rev: .5, dest: d });
        break;
      case 'fail':
        this.tone({ t: t, freq: 196, to: 84, glide: .9, type: 'sine', dur: 1.6, gain: .045 * vol, attack: .03, rev: .6, dest: d });
        this.tone({ t: t + .12, freq: 147, to: 62, glide: 1, type: 'triangle', dur: 1.8, gain: .03 * vol, attack: .04, filter: { type: 'lowpass', freq: 520 }, rev: .7, dest: d });
        break;
      case 'breathIn':
        this.noise({ t: t, dur: 1.4, gain: .028 * vol, filter: { type: 'bandpass', freq: 520, to: 1500, q: .55 }, attack: .25, rev: .35, dest: d });
        this.tone({ t: t, freq: 174, to: 262, glide: 1.5, type: 'sine', dur: 2.8, gain: .012 * vol, attack: .4, release: 1, rev: .6, dest: d });
        break;
      case 'breathHold':
        this.tone({ t: t, freq: 392, type: 'sine', dur: 1.3, gain: .008 * vol, attack: .15, release: .6, rev: .6, dest: d });
        break;
      case 'breathOut':
        this.noise({ t: t, dur: 1.6, gain: .022 * vol, filter: { type: 'bandpass', freq: 1450, to: 380, q: .5 }, attack: .18, rev: .3, dest: d });
        this.tone({ t: t, freq: 262, to: 174, glide: 2.4, type: 'sine', dur: 3, gain: .01 * vol, attack: .2, release: 1, rev: .6, dest: d });
        break;
      case 'breathGood':
        this.tone({ t: t, freq: 523, type: 'sine', dur: 1.1, gain: .025 * vol, attack: .01, rev: .7, dest: d });
        this.tone({ t: t + .08, freq: 784, type: 'sine', dur: .9, gain: .017 * vol, attack: .01, rev: .7, dest: d });
        this.tone({ t: t + .18, freq: 1046, type: 'sine', dur: 1.4, gain: .012 * vol, attack: .02, rev: .8, dest: d });
        break;
      case 'breathBad':
        this.tone({ t: t, freq: 220, to: 160, glide: .3, type: 'sine', dur: .5, gain: .022 * vol, rev: .3, dest: d });
        break;
      case 'breathComplete':
        [0, 5, 9, 12, 16].forEach(function (semi, idx) {
          this.tone({ t: t + idx * .09, freq: mtof(62 + semi), type: 'sine', dur: 2, gain: .028 * vol, attack: .02, rev: .8, dest: d });
        }, this);
        this.noise({ t: t, dur: 2, gain: .02 * vol, filter: { type: 'highpass', freq: 2600 }, attack: .3, rev: .8, dest: d });
        break;
      case 'victory':
        [0, 7, 12, 16, 19, 24].forEach(function (semi, idx) {
          this.tone({ t: t + idx * .11, freq: mtof(50 + semi), type: 'triangle', dur: 2.4, gain: .024 * vol, attack: .01, release: 1.2, rev: .75, pan: (idx - 2.5) * .16, dest: d });
        }, this);
        this.noise({ t: t, dur: 2.4, gain: .02 * vol, filter: { type: 'highpass', freq: 1800 }, rev: .7, dest: d });
        break;
      case 'bossDie':
        this.noise({ t: t, dur: 1.2, gain: .06 * vol, filter: { type: 'lowpass', freq: 1400, to: 180 }, rev: .7, dest: d });
        this.tone({ t: t, freq: 220, to: 40, glide: 1.1, type: 'sine', dur: 1.4, gain: .05 * vol, attack: .01, dest: d });
        break;
      case 'ignite':
        this.noise({ t: t, dur: .35, gain: .028 * vol, filter: { type: 'highpass', freq: 2400, to: 6800 }, attack: .02, rev: .3, dest: d });
        this.tone({ t: t, freq: 330, to: 495, glide: .3, type: 'triangle', dur: .45, gain: .018 * vol, attack: .01, rev: .4, dest: d });
        break;
      case 'level':
        this.tone({ t: t, freq: 620, type: 'triangle', dur: .1, gain: .02 * vol, rev: .3, dest: d });
        this.tone({ t: t + .09, freq: 930, type: 'sine', dur: .18, gain: .018 * vol, rev: .5, dest: d });
        break;
      case 'calibClick':
        this.tone({ t: t, freq: 2200, type: 'square', dur: .018, gain: .012 * vol, attack: .001, dest: d });
        this.tone({ t: t + .005, freq: 1100, type: 'sine', dur: .05, gain: .02 * vol, attack: .001, dest: d });
        break;
      case 'calibTap':
        this.tone({ t: t, freq: 640, type: 'sine', dur: .07, gain: .035 * vol, attack: .001, rev: .15, dest: d });
        break;
      case 'unlock':
        this.tone({ t: t, freq: 330, to: 520, glide: .2, type: 'sine', dur: .3, gain: .03 * vol, rev: .3, dest: d });
        break;
      default:
        break;
    }
  };

  window.SYN.Audio = AudioEngine;
  window.SYN.audio = new AudioEngine();
})();
