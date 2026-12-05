/* ==========================================================================
   AUDIO — Web Audio synthesis, generative songs, judgment effects
   ========================================================================== */

  function arrangeKeep(a, at, step, world, dest) {
    var bar = Math.floor(step / 16), s = step % 16;
    var CH = [[50, 53, 57, 62], [46, 50, 53, 58], [41, 45, 48, 53], [48, 52, 55, 60]];
    var ROOTS = [38, 34, 41, 36];
    var ci = ((bar % 4) + 4) % 4;
    var chords = CH[ci];

    /* timpani heartbeat */
    if (s === 0 || s === 8) {
      a.tone({ t: at, freq: 148, to: 46, glide: .13, type: 'sine', dur: .26, gain: s === 0 ? .3 : .2, attack: .002, rev: .2, dest: dest });
      a.noise({ t: at, dur: .04, gain: .05, filter: { type: 'lowpass', freq: 380 }, dest: dest, rev: .15 });
    }
    /* snare / field drum */
    if (s === 4 || s === 12) {
      a.noise({ t: at, dur: .09, gain: .05, filter: { type: 'bandpass', freq: 1900, q: .7 }, rev: .3, dest: dest });
      a.tone({ t: at, freq: 182, to: 120, glide: .06, type: 'triangle', dur: .07, gain: .025, dest: dest });
    }
    /* shaker / 8ths */
    if (s % 2 === 0) {
      a.noise({ t: at, dur: .035, gain: .014, filter: { type: 'highpass', freq: 6200 }, pan: .25, dest: dest });
    }
    /* low drone at phrase starts */
    if (s === 0 && bar % 2 === 0) {
      a.tone({
        t: at, freq: mtof(ROOTS[ci] - 12), type: 'sawtooth', dur: 1.3, gain: .09,
        attack: .18, release: .5, filter: { type: 'lowpass', freq: 240, q: 1.5 }, rev: .25, dest: dest
      });
    }
    /* harp / arpeggio 8ths */
    if (s % 2 === 0) {
      var seq = [0, 1, 2, 3, 2, 1, 3, 2];
      var idx = seq[(s / 2) % 8];
      var note = chords[idx] + (s % 8 === 0 ? 12 : 0);
      a.tone({
        t: at, freq: mtof(note), type: 'triangle', dur: .3, gain: .075, attack: .003,
        filter: { type: 'lowpass', freq: 2800 }, rev: .32, delay: .14, pan: -.18, dest: dest
      });
      a.tone({ t: at, freq: mtof(note + 12), type: 'sine', dur: .17, gain: .018, dest: dest });
    }
    /* brass stabs every other bar */
    if (s === 0 && bar % 2 === 1) {
      for (var i = 0; i < 3; i++) {
        a.tone({
          t: at + i * .012, freq: mtof(chords[i]), type: 'sawtooth', dur: .62, gain: .028,
          attack: .04, release: .25, filter: { type: 'lowpass', freq: 1500, to: 650 }, rev: .4,
          pan: (i - 1) * .3, dest: dest
        });
      }
    }
    /* hero melody */
    if (bar % 2 === 1 && s % 2 === 0) {
      var mel = [74, 77, 81, 77, 79, 76, 74, 72];
      var mi = (s / 2) % 8;
      if (mi !== 3 && mi !== 6) {
        a.tone({
          t: at, freq: mtof(mel[mi]), type: 'triangle', dur: .5, gain: .05, attack: .012,
          filter: { type: 'lowpass', freq: 3400 }, rev: .4, delay: .18, pan: .2, dest: dest
        });
      }
    }
    /* distant choir every fourth bar */
    if (s === 0 && bar % 4 === 2) {
      for (var k = 0; k < 3; k++) {
        a.tone({
          t: at + k * .05, freq: mtof(chords[k] + 12), type: 'sine', dur: 2.9, gain: .03,
          attack: .9, release: 1.3, rev: .6, pan: (k - 1) * .45, dest: dest
        });
      }
    }
  }

  function arrangeBistro(a, at, step, world, dest) {
    var bar = Math.floor(step / 16), s = step % 16;
    var CH = [[65, 69, 72, 76], [57, 60, 64, 67], [62, 65, 69, 72], [55, 59, 62, 65]];
    var BASS = [41, 45, 38, 43];
    var ci = ((bar % 4) + 4) % 4;
    var chords = CH[ci];
    var swing = (s % 4 === 2) ? .022 : 0;

    /* brushed snare */
    if (s === 4 || s === 12) {
      a.noise({ t: at, dur: .17, gain: .036, filter: { type: 'bandpass', freq: 2300, q: .6 }, rev: .3, pan: .1, dest: dest });
      a.noise({ t: at, dur: .55, gain: .012, filter: { type: 'highpass', freq: 5000 }, rev: .4, dest: dest });
    }
    if (s === 14) a.noise({ t: at, dur: .05, gain: .014, filter: { type: 'bandpass', freq: 3200 }, dest: dest });
    /* soft shaker */
    if (s % 2 === 0) {
      a.noise({ t: at + swing * .5, dur: .05, gain: .011, filter: { type: 'highpass', freq: 7600 }, pan: .3, dest: dest });
    }
    /* upright bass */
    if (s === 0) {
      a.tone({ t: at, freq: mtof(BASS[ci]), type: 'sine', dur: .9, gain: .15, attack: .008, release: .3, filter: { type: 'lowpass', freq: 520 }, rev: .16, dest: dest });
      a.tone({ t: at, freq: mtof(BASS[ci] + 12), type: 'triangle', dur: .4, gain: .03, dest: dest });
    }
    if (s === 6) a.tone({ t: at, freq: mtof(BASS[ci] + 7), type: 'sine', dur: .5, gain: .09, attack: .006, rev: .12, dest: dest });
    if (s === 11) a.tone({ t: at, freq: mtof(BASS[ci] + 10), type: 'sine', dur: .34, gain: .055, attack: .006, dest: dest });
    /* nylon guitar comping on the offbeats */
    if (s === 2 || s === 10) {
      for (var i = 0; i < chords.length; i++) {
        var t0 = at + i * .018;
        a.tone({
          t: t0, freq: mtof(chords[i]), type: 'triangle', dur: .7, gain: .04,
          attack: .003, release: .45, filter: { type: 'lowpass', freq: 2400 }, rev: .3,
          pan: (i - 1.5) * .2, dest: dest
        });
        a.tone({ t: t0, freq: mtof(chords[i] + 12), type: 'sine', dur: .32, gain: .012, dest: dest });
      }
    }
    /* soft electric keys on the last beat */
    if (s === 14 && bar % 2 === 0) {
      a.tone({ t: at, freq: mtof(chords[1]), type: 'sine', dur: .9, gain: .03, attack: .05, release: .5, rev: .4, dest: dest });
      a.tone({ t: at, freq: mtof(chords[2] + 12), type: 'sine', dur: .8, gain: .018, attack: .06, dest: dest });
    }
    /* flute-like melody, sparse and human */
    if (bar % 2 === 1 && (s === 2 || s === 8)) {
      var mel = s === 2 ? [77, 76, 72, 69] : [72, 74, 77, 76];
      var mi = (bar / 2) % 4;
      a.tone({
        t: at, freq: mtof(mel[Math.floor(mi)]), type: 'sine', dur: 1.15, gain: .035,
        attack: .09, release: .5, filter: { type: 'lowpass', freq: 2600 }, rev: .5, delay: .2, pan: -.1, dest: dest
      });
    }
    /* rain chime, very quiet */
    if (s === 15 && bar % 4 === 3) {
      a.tone({ t: at, freq: mtof(88), type: 'sine', dur: 1.6, gain: .014, attack: .01, release: 1.2, rev: .8, dest: dest });
    }
  }

  function arrangeNeon(a, at, step, world, dest) {
    var bar = Math.floor(step / 16), s = step % 16;
    var CH = [[57, 60, 64, 69], [53, 57, 60, 65], [48, 52, 55, 60], [55, 59, 62, 67]];
    var ROOTS = [45, 41, 36, 43];
    var ci = ((bar % 4) + 4) % 4;
    var chords = CH[ci];

    if (s % 4 === 0) {
      a.tone({ t: at, freq: 132, to: 42, glide: .17, type: 'sine', dur: .24, gain: .34, attack: .002, rev: .12, dest: dest });
      a.noise({ t: at, dur: .03, gain: .04, filter: { type: 'lowpass', freq: 280 }, dest: dest });
    }
    if (s === 4 || s === 12) {
      a.noise({ t: at, dur: .14, gain: .075, filter: { type: 'bandpass', freq: 1750, q: .7 }, rev: .22, dest: dest });
      a.tone({ t: at, freq: 210, to: 150, glide: .09, type: 'triangle', dur: .1, gain: .04, dest: dest });
    }
    if (s % 2 === 0) a.noise({ t: at, dur: .028, gain: .022, filter: { type: 'highpass', freq: 8200 }, pan: -.2, dest: dest });
    if (s === 6 || s === 14) a.noise({ t: at, dur: .2, gain: .02, filter: { type: 'highpass', freq: 6800 }, pan: .2, rev: .2, dest: dest });

    /* rolling 16th bass */
    var pat = [0, 0, 12, 0, 12, 0, 7, 12, 0, 12, 0, 7, 12, 0, 7, 12];
    a.tone({
      t: at, freq: mtof(ROOTS[ci] + pat[s]), type: 'sawtooth', dur: .13, gain: .055,
      attack: .003, release: .04, filter: { type: 'lowpass', freq: 720, q: 3.2 }, rev: .06, dest: dest
    });

    /* arpeggio lead */
    var arp = [0, 1, 2, 3, 2, 1, 0, 2];
    var note = chords[arp[s % 8]] + 12;
    if (s % 2 === 0) {
      a.tone({
        t: at, freq: mtof(note), type: 'square', dur: .17, gain: .028, attack: .004,
        filter: { type: 'lowpass', freq: 3600 }, rev: .28, delay: .3, pan: .15, dest: dest
      });
    }
    /* thin shimmer 16ths */
    if (s % 4 === 2) {
      a.tone({ t: at, freq: mtof(note + 12), type: 'triangle', dur: .1, gain: .012, rev: .4, pan: -.25, dest: dest });
    }
    /* gated pad at each bar */
    if (s === 0) {
      for (var i = 0; i < 3; i++) {
        a.tone({
          t: at + i * .01, freq: mtof(chords[i]), type: 'sawtooth', detune: (i - 1) * 8,
          dur: 1.5, gain: .021, attack: .12, release: .5,
          filter: { type: 'lowpass', freq: 900, to: 1600 }, rev: .35, pan: (i - 1) * .4, dest: dest
        });
      }
    }
    /* laser at phrase turn */
    if (s === 15 && bar % 4 === 3) {
      a.tone({ t: at, freq: 2400, to: 220, glide: .2, type: 'square', dur: .24, gain: .022, filter: { type: 'lowpass', freq: 5000 }, rev: .4, dest: dest });
    }
  }

  function arrangeMeadow(a, at, step, world, dest) {
    var bar = Math.floor(step / 16), s = step % 16;
    var CH = [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 67]];
    var BASS = [36, 45, 41, 43];
    var ci = ((bar % 4) + 4) % 4;
    var chords = CH[ci];

    if (s === 0 || s === 8) {
      a.tone({ t: at, freq: 96, to: 44, glide: .18, type: 'sine', dur: .3, gain: .12, attack: .004, dest: dest });
      a.tone({ t: at, freq: mtof(BASS[ci] - 12), type: 'sine', dur: 1.2, gain: .07, attack: .05, release: .5, rev: .25, dest: dest });
    }
    if (s === 4 || s === 12) {
      a.noise({ t: at, dur: .12, gain: .02, filter: { type: 'bandpass', freq: 2800, q: .5 }, rev: .3, dest: dest });
    }
    if (s % 4 === 2) a.noise({ t: at, dur: .06, gain: .008, filter: { type: 'highpass', freq: 6500 }, pan: .3, dest: dest });

    /* warm keys, syncopated */
    if (s === 2 || s === 10) {
      for (var i = 0; i < chords.length; i++) {
        a.tone({
          t: at + i * .03, freq: mtof(chords[i]), type: 'triangle', dur: 1.1, gain: .032,
          attack: .03, release: .7, filter: { type: 'lowpass', freq: 1500 }, rev: .4,
          pan: (i - 1.5) * .25, dest: dest
        });
      }
    }
    /* airy pad */
    if (s === 0 && bar % 2 === 0) {
      for (var k = 0; k < 3; k++) {
        a.tone({
          t: at + k * .08, freq: mtof(chords[k] + 12), type: 'sine', dur: 3.0, gain: .02,
          attack: 1.0, release: 1.4, filter: { type: 'lowpass', freq: 1800 }, rev: .6,
          pan: (k - 1) * .5, dest: dest
        });
      }
    }
    /* bells */
    if (bar % 2 === 0 && (s === 6 || s === 14)) {
      var scale = [72, 74, 76, 79, 81, 84];
      var bi = (bar / 2 + (s === 14 ? 3 : 0)) % scale.length;
      a.tone({
        t: at, freq: mtof(scale[Math.floor(bi)]), type: 'sine', dur: 1.9, gain: .038,
        attack: .008, release: 1.6, rev: .7, delay: .11, pan: .18, dest: dest
      });
    }
    /* vinyl tick */
    if (s === 1 && bar % 3 === 1) {
      a.noise({ t: at, dur: .015, gain: .012, filter: { type: 'highpass', freq: 3000 }, dest: dest });
    }
  }

  var ARRANGERS = {
    keep: arrangeKeep, bistro: arrangeBistro, neon: arrangeNeon, meadow: arrangeMeadow
  };

  function DreamAudio() {
    this.ctx = null;
    this.ok = false;
    this.musicVol = save.settings.music;
    this.sfxVol = save.settings.sfx;
    this.muted = save.settings.muted;
    this.song = null;
    this.ambience = null;
    this.songToken = 0;
    this._lastHit = -1;
  }

  DreamAudio.prototype.init = function () {
    if (this.ctx) return this.ok;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { this.ok = false; return false; }
    try {
      var ctx = new AC();
      this.ctx = ctx;

      var master = ctx.createGain();
      master.gain.value = this.muted ? 0.0001 : 0.85;
      var comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -15;
      comp.knee.value = 20;
      comp.ratio.value = 3.6;
      comp.attack.value = 0.004;
      comp.release.value = 0.24;
      master.connect(comp);
      comp.connect(ctx.destination);
      this.master = master;

      var music = ctx.createGain();
      music.gain.value = 0.62;
      music.connect(master);
      this.music = music;

      var sfx = ctx.createGain();
      sfx.gain.value = 0.8;
      sfx.connect(master);
      this.sfx = sfx;

      var conv = ctx.createConvolver();
      conv.buffer = this.makeIR(2.8, 2.6);
      var wet = ctx.createGain();
      wet.gain.value = 0.5;
      conv.connect(wet);
      wet.connect(master);
      this.reverb = conv;

      var revIn = ctx.createGain();
      revIn.gain.value = 1;
      revIn.connect(conv);
      this.revIn = revIn;

      var delay = ctx.createDelay(1.0);
      delay.delayTime.value = 0.36;
      var fb = ctx.createGain();
      fb.gain.value = 0.26;
      var dWet = ctx.createGain();
      dWet.gain.value = 0.42;
      delay.connect(fb);
      fb.connect(delay);
      delay.connect(dWet);
      dWet.connect(master);
      var dIn = ctx.createGain();
      dIn.gain.value = 1;
      dIn.connect(delay);
      this.delayIn = dIn;

      this.noiseBuf = this.makeNoise(1.6);
      this.ok = true;
      this.applyVolumes();
      return true;
    } catch (e) {
      this.ok = false;
      return false;
    }
  };

  DreamAudio.prototype.makeIR = function (seconds, decay) {
    var ctx = this.ctx;
    var rate = ctx.sampleRate;
    var len = Math.floor(rate * seconds);
    var buf = ctx.createBuffer(2, len, rate);
    for (var c = 0; c < 2; c++) {
      var data = buf.getChannelData(c);
      for (var i = 0; i < len; i++) {
        var env = Math.pow(1 - i / len, decay);
        data[i] = (Math.random() * 2 - 1) * env;
      }
    }
    return buf;
  };

  DreamAudio.prototype.makeNoise = function (seconds) {
    var ctx = this.ctx;
    var len = Math.floor(ctx.sampleRate * seconds);
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  };

  DreamAudio.prototype.unlock = function () {
    if (!this.init()) return false;
    if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') {
      try { this.ctx.resume().catch(function () {}); } catch (e) {}
    }
    this.applyVolumes();
    return true;
  };

  DreamAudio.prototype.applyVolumes = function () {
    if (!this.ok) return;
    try {
      var t = this.ctx.currentTime;
      this.master.gain.setTargetAtTime(this.muted ? 0.0001 : 0.85, t, 0.04);
      this.music.gain.setTargetAtTime(clamp(this.musicVol, 0, 1) * 0.94, t, 0.04);
      this.sfx.gain.setTargetAtTime(clamp(this.sfxVol, 0, 1) * 0.94, t, 0.04);
    } catch (e) {}
  };

  DreamAudio.prototype.setMusicVol = function (v) {
    this.musicVol = clamp(v, 0, 1);
    this.applyVolumes();
  };
  DreamAudio.prototype.setSfxVol = function (v) {
    this.sfxVol = clamp(v, 0, 1);
    this.applyVolumes();
  };
  DreamAudio.prototype.setMuted = function (m) {
    this.muted = !!m;
    this.applyVolumes();
  };

  DreamAudio.prototype.tone = function (o) {
    if (!this.ok || this.muted) return;
    var ctx = this.ctx;
    var t = Math.max(o.t || ctx.currentTime, ctx.currentTime + 0.002);
    var dur = Math.max(0.04, o.dur || 0.3);
    var atk = Math.max(0.001, typeof o.attack === 'number' ? o.attack : 0.005);
    var rel = Math.max(0.02, typeof o.release === 'number' ? o.release : Math.min(0.4, dur * 0.5));
    var peak = Math.max(0.0004, typeof o.gain === 'number' ? o.gain : 0.1);
    try {
      var osc = ctx.createOscillator();
      osc.type = o.type || 'sine';
      var f0 = Math.max(20, o.freq || 440);
      osc.frequency.setValueAtTime(f0, t);
      if (o.to) {
        var glide = Math.max(0.01, o.glide || dur * .7);
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + glide);
      }
      if (o.detune) osc.detune.setValueAtTime(o.detune, t);

      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + atk);
      g.gain.exponentialRampToValueAtTime(0.0001, t + atk + dur + rel);

      var node = osc;
      if (o.filter) {
        var f = ctx.createBiquadFilter();
        f.type = o.filter.type || 'lowpass';
        f.frequency.setValueAtTime(Math.max(40, o.filter.freq || 1200), t);
        if (o.filter.to) {
          f.frequency.exponentialRampToValueAtTime(Math.max(40, o.filter.to), t + Math.max(.05, o.filter.time || dur));
        }
        f.Q.value = typeof o.filter.q === 'number' ? o.filter.q : 0.8;
        node.connect(f);
        node = f;
      }
      node.connect(g);

      var out = g;
      if (typeof o.pan === 'number' && ctx.createStereoPanner) {
        var p = ctx.createStereoPanner();
        p.pan.value = clamp(o.pan, -1, 1);
        out.connect(p);
        out = p;
      }
      var bus = o.dest || (o.bus === 'sfx' ? this.sfx : this.music);
      if (bus) out.connect(bus);
      if (o.rev) {
        var rs = ctx.createGain();
        rs.gain.value = clamp(o.rev, 0, 1);
        out.connect(rs);
        rs.connect(this.revIn);
      }
      if (o.delay) {
        var ds = ctx.createGain();
        ds.gain.value = clamp(o.delay, 0, 1);
        out.connect(ds);
        ds.connect(this.delayIn);
      }
      osc.start(t);
      osc.stop(t + atk + dur + rel + 0.06);
      osc.onended = function () {
        try { osc.disconnect(); g.disconnect(); } catch (e) {}
        try { if (node !== osc) node.disconnect(); } catch (e) {}
        try { out.disconnect(); } catch (e) {}
      };
    } catch (e) {}
  };

  DreamAudio.prototype.noise = function (o) {
    if (!this.ok || this.muted || !this.noiseBuf) return;
    var ctx = this.ctx;
    var t = Math.max(o.t || ctx.currentTime, ctx.currentTime + 0.002);
    var dur = Math.max(0.01, o.dur || 0.08);
    var atk = Math.max(0.001, typeof o.attack === 'number' ? o.attack : 0.002);
    var rel = Math.max(0.01, typeof o.release === 'number' ? o.release : Math.min(0.3, dur * .8));
    var peak = Math.max(0.0004, typeof o.gain === 'number' ? o.gain : 0.05);
    try {
      var src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      src.loop = true;
      var node = src;
      if (o.filter) {
        var f = ctx.createBiquadFilter();
        f.type = o.filter.type || 'bandpass';
        f.frequency.setValueAtTime(Math.max(40, o.filter.freq || 1400), t);
        if (o.filter.to) f.frequency.exponentialRampToValueAtTime(Math.max(40, o.filter.to), t + dur);
        f.Q.value = typeof o.filter.q === 'number' ? o.filter.q : 0.7;
        node.connect(f);
        node = f;
      }
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + atk);
      g.gain.exponentialRampToValueAtTime(0.0001, t + atk + dur + rel);
      node.connect(g);
      var out = g;
      if (typeof o.pan === 'number' && ctx.createStereoPanner) {
        var p = ctx.createStereoPanner();
        p.pan.value = clamp(o.pan, -1, 1);
        out.connect(p);
        out = p;
      }
      var bus = o.dest || (o.bus === 'sfx' ? this.sfx : this.music);
      if (bus) out.connect(bus);
      if (o.rev) {
        var rs = ctx.createGain();
        rs.gain.value = clamp(o.rev, 0, 1);
        out.connect(rs);
        rs.connect(this.revIn);
      }
      src.start(t, Math.random() * 1.2);
      src.stop(t + atk + dur + rel + 0.06);
      src.onended = function () {
        try { src.disconnect(); g.disconnect(); } catch (e) {}
        try { if (node !== src) node.disconnect(); } catch (e) {}
        try { out.disconnect(); } catch (e) {}
      };
    } catch (e) {}
  };

  /* ---------------- judgment + interface sounds ---------------- */

  DreamAudio.prototype.hit = function (kind) {
    if (!this.ok || this.muted) return;
    var t = this.ctx.currentTime;
    if (t - this._lastHit < 0.025) return;
    this._lastHit = t;
    if (kind === 'perfect') {
      this.tone({ t: t, freq: mtof(88), type: 'sine', dur: .11, gain: .075, rev: .28, bus: 'sfx' });
      this.tone({ t: t + .018, freq: mtof(95), type: 'sine', dur: .15, gain: .038, rev: .34, bus: 'sfx' });
      this.noise({ t: t, dur: .03, gain: .018, filter: { type: 'highpass', freq: 7200 }, bus: 'sfx' });
    } else if (kind === 'good') {
      this.tone({ t: t, freq: mtof(83), type: 'triangle', dur: .12, gain: .06, rev: .22, bus: 'sfx' });
      this.tone({ t: t, freq: mtof(90), type: 'sine', dur: .09, gain: .022, bus: 'sfx' });
    } else if (kind === 'nice') {
      this.tone({ t: t, freq: mtof(76), type: 'sine', dur: .1, gain: .05, filter: { type: 'lowpass', freq: 1400 }, bus: 'sfx' });
    } else {
      this.tone({ t: t, freq: 128, to: 58, glide: .16, type: 'sawtooth', dur: .18, gain: .055, filter: { type: 'lowpass', freq: 420 }, bus: 'sfx' });
      this.noise({ t: t, dur: .06, gain: .03, filter: { type: 'lowpass', freq: 700 }, bus: 'sfx' });
    }
  };

  DreamAudio.prototype.ui = function (kind) {
    if (!this.ok || this.muted) return;
    var t = this.ctx.currentTime;
    if (t - (this._lastUi || 0) < 0.035) return;
    this._lastUi = t;
    if (kind === 'back') {
      this.tone({ t: t, freq: 520, type: 'sine', dur: .1, gain: .035, bus: 'sfx' });
      this.tone({ t: t + .05, freq: 392, type: 'sine', dur: .12, gain: .025, bus: 'sfx' });
    } else if (kind === 'buy') {
      this.tone({ t: t, freq: mtof(79), type: 'sine', dur: .14, gain: .045, bus: 'sfx' });
      this.tone({ t: t + .07, freq: mtof(84), type: 'sine', dur: .18, gain: .04, bus: 'sfx' });
      this.tone({ t: t + .14, freq: mtof(88), type: 'sine', dur: .22, gain: .035, rev: .3, bus: 'sfx' });
    } else if (kind === 'deny') {
      this.tone({ t: t, freq: 154, to: 110, glide: .14, type: 'square', dur: .16, gain: .025, filter: { type: 'lowpass', freq: 900 }, bus: 'sfx' });
    } else if (kind === 'start') {
      var notes = [72, 76, 79, 84];
      for (var i = 0; i < notes.length; i++) {
        this.tone({ t: t + i * .09, freq: mtof(notes[i]), type: 'sine', dur: .5, gain: .04, attack: .01, rev: .4, bus: 'sfx' });
      }
    } else if (kind === 'finish') {
      var ch = [72, 76, 79, 84, 88];
      for (var j = 0; j < ch.length; j++) {
        this.tone({ t: t + j * .08, freq: mtof(ch[j]), type: 'sine', dur: 1.6, gain: .05, attack: .01, release: 1.1, rev: .6, bus: 'sfx' });
      }
    } else {
      this.tone({ t: t, freq: 880, type: 'sine', dur: .07, gain: .032, bus: 'sfx' });
    }
  };

  /* ---------------- song scheduling ---------------- */

  DreamAudio.prototype.startSong = function (world, songTime) {
    if (!this.ok) return null;
    this.stopSong(0.25);
    var ctx = this.ctx;
    var t = ctx.currentTime;
    var gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.9, t + 0.7);
    gain.connect(this.music);
    var stepDur = 60 / world.bpm / 4;
    var start = Math.max(0, songTime || 0);
    var idx = Math.ceil(start / stepDur);
    var song = {
      world: world, gain: gain, stepDur: stepDur,
      index: idx, nextAt: idx * stepDur, token: ++this.songToken,
      started: start, anchorAudio: t + 0.06, anchorSong: start
    };
    this.song = song;
    this.scheduleSong(song, start);
    return song;
  };

  /* Re-align the musical grid with gameplay time (used after a pause). */
  DreamAudio.prototype.resyncSong = function (songTime) {
    var song = this.song;
    if (!song || !this.ok) return;
    var start = Math.max(0, songTime || 0);
    song.anchorAudio = this.ctx.currentTime + 0.05;
    song.anchorSong = start;
    song.index = Math.ceil(start / song.stepDur);
    song.nextAt = song.index * song.stepDur;
  };

  DreamAudio.prototype.scheduleSong = function (song, songTime) {
    if (!this.ok || this.song !== song) return;
    var stepDur = song.stepDur;
    var now = this.ctx.currentTime;

    /* If the clock has slipped behind, re-anchor once instead of piling up notes. */
    var upcoming = song.anchorAudio + (song.nextAt - song.anchorSong);
    if (upcoming < now - 0.02) {
      song.anchorAudio = now + 0.04;
      song.anchorSong = songTime;
      song.index = Math.ceil(songTime / stepDur);
      song.nextAt = song.index * stepDur;
    }

    var horizon = songTime + 0.24;
    var guard = 0;
    while (song.nextAt < horizon && guard++ < 64) {
      var at = song.anchorAudio + (song.nextAt - song.anchorSong);
      if (at < now - 0.02) at = now + 0.01;
      try {
        var fn = ARRANGERS[song.world.arranger];
        if (fn) fn(this, at, song.index, song.world, song.gain);
      } catch (e) {}
      song.index++;
      song.nextAt = song.index * stepDur;
    }
  };

  DreamAudio.prototype.stopSong = function (fade) {
    var s = this.song;
    if (!s || !this.ok) { this.song = null; return; }
    this.song = null;
    var dur = typeof fade === 'number' ? fade : 0.45;
    try {
      var t = this.ctx.currentTime;
      var g = s.gain.gain;
      g.cancelScheduledValues(t);
      g.setValueAtTime(Math.max(0.0002, g.value), t);
      g.exponentialRampToValueAtTime(0.0001, t + dur);
      window.setTimeout(function () {
        try { s.gain.disconnect(); } catch (e) {}
      }, Math.ceil((dur + 0.3) * 1000));
    } catch (e) {}
  };

  DreamAudio.prototype.duckMusic = function (on) {
    var s = this.song;
    if (!s || !this.ok) return;
    try {
      var t = this.ctx.currentTime;
      var g = s.gain.gain;
      g.cancelScheduledValues(t);
      g.setValueAtTime(Math.max(0.0002, g.value), t);
      g.linearRampToValueAtTime(on ? 0.18 : 0.9, t + 0.3);
    } catch (e) {}
  };

  /* ---------------- menu ambience ---------------- */

  DreamAudio.prototype.setAmbience = function (world) {
    if (!this.ok || !world) return;
    if (this.ambience && this.ambience.id === world.id) return;
    this.stopAmbience(1.2);
    var ctx = this.ctx, t0 = ctx.currentTime;
    try {
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(0.5, t0 + 2.4);
      g.connect(this.music);

      var nodes = [];
      var notes = world.ambience;
      for (var i = 0; i < notes.length; i++) {
        var o = ctx.createOscillator();
        o.type = i === 0 ? 'sine' : (i < 3 ? 'triangle' : 'sine');
        o.frequency.value = mtof(notes[i]);
        o.detune.value = (i - 2) * 6;
        var f = ctx.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = 780 + i * 210;
        f.Q.value = 0.7;
        var og = ctx.createGain();
        og.gain.value = 0.085 / (1 + i * 0.5);
        var lfo = ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.value = 0.045 + i * 0.019;
        var lg = ctx.createGain();
        lg.gain.value = og.gain.value * 0.45;
        lfo.connect(lg);
        lg.connect(og.gain);
        o.connect(f);
        f.connect(og);
        og.connect(g);
        o.start(t0);
        lfo.start(t0);
        nodes.push(o, lfo);
      }
      this.ambience = { id: world.id, gain: g, nodes: nodes, world: world, nextBell: t0 + 2.2 };
    } catch (e) {}
  };

  DreamAudio.prototype.stopAmbience = function (fade) {
    var a = this.ambience;
    if (!a || !this.ok) { this.ambience = null; return; }
    this.ambience = null;
    var dur = typeof fade === 'number' ? fade : 0.8;
    try {
      var t = this.ctx.currentTime;
      var g = a.gain.gain;
      g.cancelScheduledValues(t);
      g.setValueAtTime(Math.max(0.0002, g.value), t);
      g.exponentialRampToValueAtTime(0.0001, t + dur);
    } catch (e) {}
    window.setTimeout(function () {
      try { a.nodes.forEach(function (n) { try { n.stop(); } catch (e) {} }); } catch (e) {}
      try { a.gain.disconnect(); } catch (e) {}
    }, Math.ceil((dur + 0.2) * 1000));
  };

  DreamAudio.prototype.updateAmbience = function () {
    var a = this.ambience;
    if (!this.ok || !a) return;
    var t = this.ctx.currentTime;
    if (t < a.nextBell) return;
    a.nextBell = t + 2.6 + Math.random() * 3.0;
    var scale = a.world.scale;
    var note = scale[Math.floor(Math.random() * scale.length)] + 12;
    this.tone({
      t: t + .03, freq: mtof(note), type: 'sine', dur: 2.0, gain: .022,
      attack: .02, release: 1.6, rev: .85, pan: (Math.random() * 2 - 1) * .5, dest: a.gain
    });
  };

  var audio = new DreamAudio();
