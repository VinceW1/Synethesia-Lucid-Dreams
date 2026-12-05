/* ══════════════════════════════════════════════════════════════════════════
   SELECTOR — orbs find their places in a revolving ring, ordered by the
   shape of the dream.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var U = window.SYN.U;
  var Art = window.SYN.Art;
  var UI = window.SYN.UI;
  var Enemies = window.SYN.Enemies;
  var Gear = window.SYN.Gear;
  var TAU = U.TAU, PI = U.PI;

  var DREAMS = [
    {
      id: 'carousel', name: 'Candy Carousel', epithet: 'The horses remember your name',
      genre: 'Chiptune pop', bpm: 128, difficulty: 1, calm: 4, pal: 'carousel',
      desc: 'A fairground that only exists after the last calliope song. Sugar-glass horses circle a moon you can lick, and the night is made of eighth notes.',
      locked: true, note: 'This dream is dormant in the first slice.'
    },
    {
      id: 'umbral', name: 'Umbral Tide', epithet: 'A sea with no surface, only depth',
      genre: 'Ambient drift', bpm: 66, difficulty: 2, calm: 5, pal: 'umbral',
      desc: 'You sink without panic. Lanterns of jellyfish drift past, each one a slow chord. Somewhere below, something enormous is turning over in its sleep.',
      locked: true, note: 'This dream is dormant in the first slice.'
    },
    {
      id: 'darkknight', name: 'Dark Knight Fantasy', epithet: 'Where the last oath is kept',
      genre: 'Dark fantasy RPG', bpm: 112, difficulty: 4, calm: 1, pal: 'darkknight',
      desc: 'Moonlit ruins, an obsidian bridge, and ten enemies between you and the oathgate. Every one owns a rhythm: mirrored webs, double tolls, reflections, pounces, drifts, undertows and the last oath itself. Learn the pattern, answer it, and take the next rank.',
      locked: false, note: 'Playable now · Ten ranks · Enemies I–X',
      boss: 'Sir Gloop to the Last Oath'
    },
    {
      id: 'clockwork', name: 'Clockwork Colossus', epithet: 'The machine remembers being a god',
      genre: 'Industrial waltz', bpm: 152, difficulty: 5, calm: 2, pal: 'clockwork',
      desc: 'A cathedral of brass and teeth. The saint in the transept counts three, then four, then three again. If it finishes counting, the world winds down.',
      locked: true, note: 'This dream is dormant in the first slice.'
    }
  ];

  var SORTS = {
    difficulty: function (a, b) { return a.difficulty - b.difficulty || a.name.localeCompare(b.name); },
    genre: function (a, b) { return a.genre.localeCompare(b.genre); },
    calm: function (a, b) { return b.calm - a.calm || a.difficulty - b.difficulty; }
  };

  function SelectorScene(app, opts) {
    opts = opts || {};
    this.app = app;
    this.fromOrbs = opts.fromOrbs || [];
    this.sort = 'difficulty';
    this.order = DREAMS.slice().sort(SORTS[this.sort]);
    this.selectedId = 'darkknight';
    this.selected = this.indexOfId('darkknight');
    this.encounterId = this.defaultEncounterId();
    this.step = TAU / this.order.length;
    this.spin = -this.selected * this.step;
    this.spinTarget = this.spin;
    this.vel = 0;
    this.t = 0;
    this.intro = 0;
    this.entering = false;
    this.zoom = 0;
    this.dragging = false;
    this.dragMoved = 0;
    this.lastX = 0;
    this.pointerId = null;
    this.clickedSlot = -1;
    this.orbAnim = {};
    this.hoverSlot = -1;
    this.rejectShake = 0;
    this.layout = null;
    this._layoutKey = null;
    this._bound = false;
  }

  SelectorScene.prototype.indexOfId = function (id) {
    for (var i = 0; i < this.order.length; i++) if (this.order[i].id === id) return i;
    return 0;
  };

  SelectorScene.prototype.defaultEncounterId = function () {
    if (!Enemies) return null;
    var route = Enemies.routeFor('darkknight');
    var playable = route.filter(function (e) { return !e.locked; });
    if (!playable.length) return null;
    for (var i = 0; i < playable.length; i++) {
      var p = Gear ? Gear.progress(playable[i].id) : { clears: 0 };
      if (!p.clears) return playable[i].id;
    }
    return playable[playable.length - 1].id;
  };

  SelectorScene.prototype.currentEncounter = function () {
    var d = this.current ? this.current() : null;
    if (!d || d.id !== 'darkknight') return null;
    return (Enemies && Enemies.byId(this.encounterId)) || null;
  };

  SelectorScene.prototype.selectEnemy = function (id) {
    if (!Enemies || this.entering) return;
    var enc = Enemies.byId(id);
    if (!enc) return;
    if (enc.locked) {
      this.rejectShake = 1;
      UI.toast(enc.lockNote || 'That road is still fog.');
      window.SYN.audio.sfx('back');
      return;
    }
    /* Choosing a foe always turns the ring back to the Dream that owns it. */
    var slot = this.indexOfId(enc.dreamId || 'darkknight');
    if (this.selected !== slot) {
      this.selected = slot;
      var target = -slot * this.step;
      while (target - this.spin > PI) target -= TAU;
      while (target - this.spin < -PI) target += TAU;
      this.spinTarget = target;
    }
    if (id === this.encounterId) {
      this.renderCard();
      this.syncMap();
      window.SYN.audio.sfx('select', { gain: .5 });
      return;
    }
    this.encounterId = id;
    this.renderCard();
    this.syncMap();
    window.SYN.audio.sfx('select');
  };

  SelectorScene.prototype.current = function () { return this.order[this.selected]; };

  SelectorScene.prototype.enter = function () {
    this.t = 0;
    this.intro = 0;
    this.entering = false;
    this.zoom = 0;
    this._started = false;
    this.enterCallback = null;
    if (this._enterTimer) { clearTimeout(this._enterTimer); this._enterTimer = null; }
    this.dragging = false;
    this.dragMoved = 0;
    this.vel = 0;
    this.clickedSlot = -1;
    this.pointerId = null;
    this.hoverSlot = -1;
    UI.showScreen('select');
    /* Re-measure after the screen is visible: the card has zero width while
       it is still display:none. */
    this._layoutKey = null;
    this.layoutRing();
    var screen = document.getElementById('screen-select');
    if (screen) screen.classList.add('is-booting');
    var self = this;
    setTimeout(function () {
      if (screen && self.app.scene === self) screen.classList.remove('is-booting');
    }, 850);
    this.renderCard();
    this.orbAnim = {};
    for (var i = 0; i < this.fromOrbs.length; i++) {
      var o = this.fromOrbs[i];
      this.orbAnim[o.dreamId || o.id] = { x: o.x, y: o.y, r: o.r };
    }
    this.syncSortChips();
    this.bindMap();
    this.syncMap();
    if (!window.SYN.audio.isRunning()) window.SYN.audio.unlock();
    window.SYN.audio.playScene('select');
  };

  SelectorScene.prototype.exit = function () {
    if (this._enterTimer) { clearTimeout(this._enterTimer); this._enterTimer = null; }
    var screen = document.getElementById('screen-select');
    if (screen) screen.classList.remove('is-booting');
  };

  /* The lucid map doubles as navigation: a node turns the ring to its dream. */
  SelectorScene.prototype.bindMap = function () {
    var self = this;
    var map = document.getElementById('dream-map');
    if (map && !this._mapHandler) {
      this._mapHandler = function (e) {
        var foe = e.target.closest('.dm-foe');
        if (foe && foe.getAttribute('data-enemy')) {
          self.selectEnemy(foe.getAttribute('data-enemy'));
          return;
        }
        var node = e.target.closest('.dm-node');
        if (!node) return;
        self.selectById(node.getAttribute('data-node'));
      };
      this._mapKeyHandler = function (e) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        var foe = e.target.closest('.dm-foe');
        if (foe && foe.getAttribute('data-enemy')) {
          e.preventDefault();
          self.selectEnemy(foe.getAttribute('data-enemy'));
          return;
        }
        var node = e.target.closest('.dm-node');
        if (!node) return;
        e.preventDefault();
        self.selectById(node.getAttribute('data-node'));
      };
      map.addEventListener('click', this._mapHandler);
      map.addEventListener('keydown', this._mapKeyHandler);
    }
    var chips = document.getElementById('route-chips');
    if (chips && !this._routeHandler) {
      this._routeHandler = function (e) {
        var btn = e.target.closest('[data-enemy]');
        if (!btn) return;
        self.selectEnemy(btn.getAttribute('data-enemy'));
      };
      chips.addEventListener('click', this._routeHandler);
    }
  };

  SelectorScene.prototype.selectById = function (id) {
    if (this.entering) return;
    var slot = this.indexOfId(id);
    if (slot === this.selected) return;
    this.selectSlot(slot);
  };

  SelectorScene.prototype.syncMap = function () {
    var map = document.getElementById('dream-map');
    if (!map) return;
    var cur = this.current();
    var self = this;
    U.$qa('.dm-node', map).forEach(function (node) {
      node.classList.toggle('is-current', node.getAttribute('data-node') === cur.id);
    });
    /* The two route markers are real controls: the moat and the goblin toll. */
    U.$qa('.dm-foe', map).forEach(function (node) {
      var id = node.getAttribute('data-enemy');
      var enc = Enemies ? Enemies.byId(id) : null;
      var p = Gear ? Gear.progress(id) : { clears: 0 };
      node.classList.toggle('is-current', id === self.encounterId);
      node.classList.toggle('is-cleared', !!(p && p.clears));
      node.classList.toggle('is-locked', !enc || !!enc.locked);
    });
    var stage = map.querySelector('.dm-stage');
    if (stage) {
      var here = Enemies ? Enemies.byId(self.encounterId) : null;
      stage.textContent = here ? 'The ' + (here.clearName || 'road') : 'The road';
    }
    var note = map.querySelector('.dm-note');
    if (note) {
      if (cur.locked) {
        note.textContent = cur.name + ' is still asleep. The Dark Knight road is open.';
      } else {
        var enc = self.currentEncounter();
        var p = enc && Gear ? Gear.progress(enc.id) : { clears: 0 };
        if (!enc) note.textContent = 'The road has not chosen a rank yet.';
        else if (enc.locked) note.textContent = enc.lockNote || 'The fog ahead has no face yet.';
        else if (p.clears) {
          var route = Enemies.routeFor('darkknight');
          var beyond = route[enc.index];
          note.textContent = 'The ' + (enc.clearName || 'road') +
            ' is clear. ' + (beyond && !beyond.locked
              ? 'The next rank waits up the road.'
              : 'The Dark Knight road ends here. Nine more dreams are still asleep.');
        }
        else note.textContent = enc.routeBlurb;
      }
    }
  };

  /* The actual route control lives in the card so it survives the mobile
     layout, where the map panel is hidden. */
  SelectorScene.prototype.renderRoute = function () {
    var wrap = document.getElementById('route-chips');
    if (!wrap || !Enemies) return;
    var dream = this.current();
    var box = wrap.closest('.dc-route');
    if (box) box.classList.toggle('is-hidden', !dream || dream.id !== 'darkknight');
    if (!dream || dream.id !== 'darkknight') { wrap.innerHTML = ''; return; }
    var route = Enemies.routeFor('darkknight');
    var html = '';
    for (var i = 0; i < route.length; i++) {
      var enc = route[i];
      var p = Gear ? Gear.progress(enc.id) : { clears: 0 };
      var current = enc.id === this.encounterId;
      var cls = 'route-chip' + (current ? ' is-current' : '') + (enc.locked ? ' is-locked' : '') + (p.clears ? ' is-cleared' : '');
      var rankCls = Gear ? Gear.rankClass(enc.rank) : 'rank-f';
      var chipName = enc.locked ? 'The fog' : (enc.routeName || enc.name);
      var chipTitle = enc.locked ? (enc.lockNote || 'Still fog') : (enc.encounterName + ' · ' + enc.rank);
      html += '<button type="button" class="' + cls + '" data-enemy="' + enc.id + '" role="radio" aria-checked="' + current + '"' +
        ' title="' + chipTitle + '" aria-label="' + chipTitle + '"' +
        (enc.locked ? ' aria-disabled="true"' : '') + '>' +
        '<b class="route-rank ' + rankCls + '">' + enc.rank + '</b>' +
        '<span class="route-name">' + chipName + '</span>' +
        '<i class="route-mark" aria-hidden="true">' + (p.clears ? '✓' : '') + '</i>' +
        '</button>';
    }
    wrap.innerHTML = html;
  };

  SelectorScene.prototype.refreshRoute = function () {
    this.renderCard();
    this.syncMap();
  };

  SelectorScene.prototype.layoutRing = function () {
    /* The scene reads app.view, which is updated on resize before this runs. */
    var v = this.app.view;
    if (!v.w) return;
    var key = v.w + 'x' + v.h;
    /* Card/map widths only move when the viewport does, so do not force a
       layout read on every animation frame. */
    if (this.layout && this._layoutKey === key) return;
    var mobile = v.w < 900;
    var cardEl = document.getElementById('dream-card');
    var cardW = cardEl ? cardEl.getBoundingClientRect().width : 380;
    var cx, cy, rx, ry;
    if (mobile) {
      cx = v.w * .5;
      /* Short phones have the dream card below the ring; lift the ring so the
         card does not sit on the front orb's label. */
      cy = Math.max(v.h * .34, v.h < 620 ? 200 : 230);
      rx = Math.min(v.w * .35, 180);
      ry = Math.min(v.h * .075, 62);
    } else {
      var leftSafe = U.clamp(cardW + 110, 420, v.w * .45);
      /* leave room for the lucid map panel on the right when it is shown */
      var mapEl = document.getElementById('dream-map');
      var mapW = mapEl && getComputedStyle(mapEl).display !== 'none' ? mapEl.getBoundingClientRect().width + 40 : 0;
      var rightSafe = v.w - mapW;
      cx = leftSafe + (rightSafe - leftSafe) * .5;
      cy = v.h * .48;
      rx = Math.min((rightSafe - leftSafe) * .31, 330);
      ry = Math.min(v.h * .105, 94);
    }
    this.layout = { cx: cx, cy: cy, rx: rx, ry: ry, mobile: mobile };
    this._layoutKey = key;
  };

  SelectorScene.prototype.resize = function () {
    this._layoutKey = null;
    this.layoutRing();
  };

  SelectorScene.prototype.syncSortChips = function () {
    var chips = document.getElementById('sort-chips');
    if (!chips) return;
    U.$qa('button', chips).forEach(function (b) {
      var on = b.getAttribute('data-sort') === this.sort;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', String(on));
    }, this);
  };

  SelectorScene.prototype.setSort = function (sort) {
    if (!SORTS[sort] || sort === this.sort) return;
    var currentId = this.current().id;
    this.sort = sort;
    this.order = DREAMS.slice().sort(SORTS[sort]);
    this.step = TAU / this.order.length;
    this.selected = this.indexOfId(currentId);
    this.spinTarget = -this.selected * this.step;
    this.syncSortChips();
    this.syncMap();
    this.renderCard();
    window.SYN.audio.sfx('select');
  };

  SelectorScene.prototype.selectSlot = function (slot, opts) {
    opts = opts || {};
    var n = this.order.length;
    slot = ((slot % n) + n) % n;
    if (slot === this.selected && !opts.keep) {
      this.audioTick();
      return;
    }
    this.selected = slot;
    /* choose the equivalent nearest target angle */
    var target = -slot * this.step;
    var twoPi = TAU;
    while (target - this.spin > PI) target -= twoPi;
    while (target - this.spin < -PI) target += twoPi;
    this.spinTarget = target;
    this.renderCard();
    this.syncMap();
    this.audioTick();
  };

  SelectorScene.prototype.audioTick = function () {
    window.SYN.audio.sfx('select');
  };

  SelectorScene.prototype.cycle = function (dir) {
    if (this.entering) return;
    this.selectSlot(this.selected + dir);
  };

  SelectorScene.prototype.setCardLock = function (locked) {
    var card = document.getElementById('dream-card');
    if (card) card.classList.toggle('is-locked', !!locked);
  };

  SelectorScene.prototype.renderCard = function () {
    var d = this.current();
    if (!d) return;
    var set = U.setText;
    var enc = this.currentEncounter();
    var progress = enc && Gear ? Gear.progress(enc.id) : { clears: 0, best: null };
    set(document.getElementById('dc-index'), 'Dream ' + U.pad(this.selected + 1, 2) + ' / ' + U.pad(this.order.length, 2));
    var stars = document.getElementById('dc-stars');
    if (stars) {
      var html = '';
      for (var i = 0; i < 5; i++) html += '<i class="' + (i < d.difficulty ? 'on' : '') + '">✦</i>';
      stars.innerHTML = html;
    }
    set(document.getElementById('dc-title'), d.name);
    set(document.getElementById('dc-epithet'), d.epithet);
    var pills = document.getElementById('dc-pills');
    if (pills) {
      pills.innerHTML = '';
      var third = enc && d.id === 'darkknight' ? 'Route ' + enc.index + ' · ' + enc.rank : 'Later chapter';
      [d.genre, d.locked ? 'Dormant' : 'Playable', third].forEach(function (txt) {
        var s = document.createElement('span');
        s.textContent = txt;
        pills.appendChild(s);
      });
    }
    this.renderRoute();
    var routeStatus = document.getElementById('dc-route-status');
    if (routeStatus) {
      if (!enc) routeStatus.textContent = '—';
      else if (enc.locked) routeStatus.textContent = 'Unwritten';
      else if (progress.clears) routeStatus.textContent = 'Cleared ' + progress.clears + '×' +
        (progress.best ? ' · best ' + progress.best.grade : '');
      else routeStatus.textContent = 'Unbeaten · ' + enc.rank;
    }
    var routeBlurb = document.getElementById('dc-route-blurb');
    if (routeBlurb) routeBlurb.textContent = enc ? enc.routeBlurb : '';
    set(document.getElementById('dc-desc'), d.desc);
    set(document.getElementById('dc-bpm'), (enc && enc.bpm ? enc.bpm : d.bpm) + ' BPM');
    set(document.getElementById('dc-genre'), d.genre);
    var calm = document.getElementById('dc-calm');
    if (calm) {
      var ch = '';
      for (var c = 0; c < 5; c++) ch += '<i class="' + (c < d.calm ? 'on' : '') + '"></i>';
      calm.innerHTML = ch;
      calm.title = 'Calmness ' + d.calm + ' of 5';
    }
    var btn = document.getElementById('btn-enter');
    if (btn) {
      var locked = !!d.locked || !!(enc && enc.locked);
      btn.classList.toggle('is-locked', locked);
      btn.innerHTML = d.locked
        ? '<span>Dormant in this slice</span><kbd>✦</kbd>'
        : enc && enc.locked
          ? '<span>The road is fog</span><kbd>✦</kbd>'
          : '<span>Enter ' + (enc && enc.gate ? enc.gate : 'the dream') + '</span><kbd>⏎</kbd>';
    }
    var noteText;
    if (d.locked) noteText = d.note || '';
    else if (!enc) noteText = 'The road has not chosen a rank yet.';
    else if (enc.locked) noteText = enc.lockNote || 'The fog ahead has no face yet.';
    else if (progress.clears) {
      var route = Enemies ? Enemies.routeFor('darkknight') : [];
      var beyond = route[enc.index];
      noteText = 'Cleared ' + progress.clears + '× · ' + enc.rank +
        (progress.best ? ' · best ' + progress.best.grade + ' ' + U.fmt(progress.best.score) : '') +
        (beyond && !beyond.locked ? '. The next rank waits up the road.' : '. The Dark Knight road is finished — nine more dreams are still asleep.');
    }
    else noteText = 'Unbeaten · ' + enc.rank + ' rank · ' + (enc.patternName || 'a new pattern') + '. ' + enc.routeBlurb;
    set(document.getElementById('dc-note'), noteText);
    this.setCardLock(d.locked || !!(enc && enc.locked));
    var card = document.getElementById('dream-card');
    if (card) card.style.setProperty('--dream-b', d.id === 'carousel' ? '#f3a9c3' : d.id === 'umbral' ? '#9bcde2' : d.id === 'clockwork' ? '#edc98b' : '#b493ff');
  };

  SelectorScene.prototype.beginEnter = function (callback) {
    var d = this.current();
    var enc = this.currentEncounter();
    if (this.entering) return;
    if (d.locked) {
      this.rejectShake = 1;
      UI.toast('That dream is still asleep. The Dark Knight Fantasy is open.');
      window.SYN.audio.sfx('back');
      return;
    }
    if (!enc || enc.locked) {
      this.rejectShake = 1;
      UI.toast(enc && enc.lockNote ? enc.lockNote : 'That road is still fog.');
      window.SYN.audio.sfx('back');
      return;
    }
    this.entering = true;
    this.enterCallback = callback;
    window.SYN.audio.sfx('uiOn');
    this.enterAt = performance.now() / 1000;
    /* rAF drives the zoom, but a throttled tab must not swallow the door.
       The timeout is a fallback; the normal path fires first when visible. */
    var self = this;
    if (this._enterTimer) clearTimeout(this._enterTimer);
    this._enterTimer = setTimeout(function () {
      if (self._started || !self.entering || self.app.scene !== self) return;
      self._started = true;
      var cb = self.enterCallback;
      self.enterCallback = null;
      if (cb) cb();
    }, 820);
  };

  SelectorScene.prototype.update = function (dt) {
    this.t += dt;
    if (this.intro < 1) this.intro = Math.min(1, this.intro + dt / 1.25);
    this.layoutRing();
    if (this.rejectShake > 0) this.rejectShake = Math.max(0, this.rejectShake - dt * 2.6);

    if (!this.dragging) {
      var drift = Math.sin(this.t * .33) * .028;
      this.spin += (this.spinTarget + drift - this.spin) * Math.min(1, dt * 6.5);
    } else {
      this.spin += this.vel;
      this.vel *= Math.pow(.05, dt);
    }

    if (this.entering) {
      this.zoom = Math.min(1, this.zoom + dt * 1.4);
      if (this.zoom > .82) {
        var elapsed = performance.now() / 1000 - this.enterAt;
        if (elapsed > .72 && !this._started) {
          this._started = true;
          var cb = this.enterCallback;
          this.enterCallback = null;
          if (cb) cb();
        }
      }
    }
  };

  SelectorScene.prototype.orbPositions = function () {
    var L = this.layout;
    if (!L) return [];
    var n = this.order.length;
    var out = [];
    for (var i = 0; i < n; i++) {
      var a = this.spin + i * this.step;
      var depth = Math.cos(a);
      var x = L.cx + Math.sin(a) * L.rx;
      var y = L.cy + depth * L.ry;
      var scale = .62 + (depth + 1) * .19;
      var r = (this.order[i].difficulty >= 5 ? 35 : this.order[i].difficulty >= 4 ? 32 : 27) * scale;
      out.push({
        dream: this.order[i], slot: i, angle: a, x: x, y: y, r: r,
        depth: depth, scale: scale,
        alpha: .32 + (depth + 1) * .34,
        front: i === this.selected
      });
    }
    out.sort(function (a, b) { return a.depth - b.depth; });
    return out;
  };

  SelectorScene.prototype.pointerDown = function (x, y) {
    if (this.entering) return;
    this.dragging = true;
    this.startX = x;
    this.lastX = x;
    this.dragMoved = 0;
    this.pointerId = 1;
    this.vel = 0;
    this.clickedSlot = this.pickOrb(x, y);
  };

  SelectorScene.prototype.pickOrb = function (x, y) {
    var orbs = this.orbPositions();
    for (var i = orbs.length - 1; i >= 0; i--) {
      var o = orbs[i];
      if (Math.hypot(x - o.x, y - o.y) < o.r + 22) return o.slot;
    }
    return -1;
  };

  SelectorScene.prototype.pointerMove = function (x, y) {
    this.hoverSlot = this.pickOrb(x, y);
    if (this.app.canvas) this.app.canvas.style.cursor = this.hoverSlot >= 0 ? 'pointer' : 'grab';
    if (!this.dragging) return;
    var dx = x - this.lastX;
    this.lastX = x;
    this.dragMoved += Math.abs(dx);
    this.spin += dx * .006;
    this.vel = dx * .0009;
    var n = this.order.length;
    var nearest = ((Math.round(-this.spin / this.step) % n) + n) % n;
    if (nearest !== this.selected) {
      this.selected = nearest;
      this.renderCard();
    }
  };

  SelectorScene.prototype.pointerUp = function (x, y) {
    if (!this.dragging) return;
    this.dragging = false;
    this.clickedSlot = -1;
    if (this.dragMoved < 10) {
      var slot = this.pickOrb(x, y);
      if (slot >= 0) {
        /* The selector is a direct door: one click chooses that dream and
           descends. Dragging still previews cards without entering. */
        this.selectSlot(slot, { keep: true });
        this.app.enterDream();
        return;
      }
    }
    this.snap();
  };

  SelectorScene.prototype.snap = function () {
    var n = this.order.length;
    var nearest = ((Math.round(-this.spin / this.step) % n) + n) % n;
    this.selectSlot(nearest, { keep: true });
  };

  SelectorScene.prototype.wheel = function (dy) {
    if (this.entering) return;
    this.cycle(dy > 0 ? 1 : -1);
  };

  SelectorScene.prototype.keyDown = function (key) {
    if (this.entering) return false;
    if (key === 'arrowleft' || key === 'a') { this.cycle(-1); return true; }
    if (key === 'arrowright' || key === 'd') { this.cycle(1); return true; }
    if (key === 'arrowup' || key === 'w') { this.cycle(-1); return true; }
    if (key === 'arrowdown' || key === 's') { this.cycle(1); return true; }
    if (key === 'enter' || key === ' ') { this.app.enterDream(); return true; }
    if (key === 'i') {
      if (window.SYN.Armoury) window.SYN.Armoury.open();
      return true;
    }
    if (key === 'escape' || key === 'backspace') { this.app.toMenu(); return true; }
    return false;
  };

  SelectorScene.prototype.drawSky = function (g, w, h) {
    var t = this.t;
    var sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#080b19');
    sky.addColorStop(.4, '#111a34');
    sky.addColorStop(.76, '#242241');
    sky.addColorStop(1, '#0a0c16');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);

    g.save();
    g.globalCompositeOperation = 'lighter';
    U.softCircle(g, w * .7, h * .3, Math.min(w, h) * .5, '#3e4d7a', .12);
    U.softCircle(g, w * .24, h * .55, Math.min(w, h) * .42, '#5b3a62', .09);
    g.restore();

    var rng = U.mulberry32(771);
    g.save();
    for (var i = 0; i < 100; i++) {
      var x = rng() * w;
      var y = rng() * h * .8;
      var a = .12 + rng() * .42;
      var tw = .6 + .4 * Math.sin(t * .6 + i);
      g.fillStyle = 'rgba(230,235,248,' + a * tw + ')';
      g.beginPath(); g.arc(x, y, .5 + rng() * 1.1, 0, TAU); g.fill();
    }
    g.restore();

    /* distant moon */
    Art.drawMoon(g, w * .79, h * .19, Math.min(w, h) * .058, .55);

    /* soft cloud bands */
    g.save();
    g.globalCompositeOperation = 'screen';
    for (var c = 0; c < 4; c++) {
      var cy = h * (.18 + c * .115);
      var cxx = w * (.3 + c * .16) + Math.sin(t * .03 + c) * 40;
      var grad = g.createLinearGradient(0, cy, w, cy + 80);
      grad.addColorStop(0, 'rgba(120,138,180,0)');
      grad.addColorStop(.45, 'rgba(120,138,180,.045)');
      grad.addColorStop(.72, 'rgba(145,125,175,.03)');
      grad.addColorStop(1, 'rgba(120,138,180,0)');
      g.fillStyle = grad;
      g.beginPath();
      g.ellipse(cxx, cy, w * (.28 + c * .08), 20 + c * 10, -.04, 0, TAU);
      g.fill();
    }
    g.restore();

    /* far observatory floor */
    var floorY = h * .66;
    var floor = g.createLinearGradient(0, floorY, 0, h);
    floor.addColorStop(0, 'rgba(22,26,44,0)');
    floor.addColorStop(.55, 'rgba(16,19,33,.55)');
    floor.addColorStop(1, 'rgba(5,7,13,.9)');
    g.fillStyle = floor;
    g.fillRect(0, floorY, w, h - floorY);
    g.strokeStyle = 'rgba(180,170,215,.055)';
    g.lineWidth = 1;
    for (var line = 0; line < 6; line++) {
      var ly = floorY + (h - floorY) * Math.pow(line / 6, 1.7);
      g.beginPath(); g.moveTo(0, ly); g.lineTo(w, ly); g.stroke();
    }
    /* distant pillars of light */
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (var p = 0; p < 3; p++) {
      var px = w * (.2 + p * .3) + Math.sin(t * .05 + p) * 18;
      var lg = g.createLinearGradient(px, h * .12, px, h * .78);
      lg.addColorStop(0, 'rgba(150,170,220,0)');
      lg.addColorStop(.5, 'rgba(150,170,220,.035)');
      lg.addColorStop(1, 'rgba(150,170,220,0)');
      g.fillStyle = lg;
      g.beginPath();
      g.moveTo(px - 30, h * .1);
      g.lineTo(px + 30, h * .1);
      g.lineTo(px + 110, h * .8);
      g.lineTo(px - 90, h * .8);
      g.closePath();
      g.fill();
    }
    g.restore();
  };

  SelectorScene.prototype.draw = function (g, view) {
    var w = view.w, h = view.h;
    var intro = U.easeOut(this.intro);
    this.drawSky(g, w, h);

    /* bedroom dissolves away */
    if (intro < 1) {
      Art.drawSleepScene(g, w, h, 0.4 + this.t * .2, { alpha: 1 - intro });
    }

    /* intro orbs spawn from remembered positions */
    var orbs = this.orbPositions();
    var self = this;
    orbs.forEach(function (o) {
      var start = self.orbAnim[o.dream.id];
      if (start && intro < 1) {
        var e = U.easeOut(clamp01((self.intro - o.slot * .06) / .9));
        o.x = U.lerp(start.x, o.x, e);
        o.y = U.lerp(start.y, o.y, e);
        o.r = U.lerp(Math.max(6, start.r), o.r, e);
        o.alpha *= .35 + e * .65;
      }
    });

    /* ring path */
    var L = this.layout;
    if (L) {
      g.save();
      var ringAlpha = .12 * intro;
      g.strokeStyle = 'rgba(200,192,225,' + ringAlpha + ')';
      g.lineWidth = 1;
      g.setLineDash([2, 9]);
      g.beginPath();
      g.ellipse(L.cx, L.cy, L.rx, L.ry, 0, 0, TAU);
      g.stroke();
      g.setLineDash([]);
      /* inner ticks */
      for (var i = 0; i < this.order.length; i++) {
        var a = this.spin + i * this.step;
        var x1 = L.cx + Math.sin(a) * L.rx * .92;
        var y1 = L.cy + Math.cos(a) * L.ry * .92;
        var x2 = L.cx + Math.sin(a) * L.rx * 1.04;
        var y2 = L.cy + Math.cos(a) * L.ry * 1.04;
        g.strokeStyle = i === this.selected ? 'rgba(243,195,127,.35)' : 'rgba(200,192,225,.1)';
        g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      }
      /* orbiting dust */
      g.globalCompositeOperation = 'lighter';
      for (var d = 0; d < 14; d++) {
        var aa = this.spin * .5 + d / 14 * TAU + this.t * .02;
        var dx = L.cx + Math.sin(aa) * L.rx * (1.05 + (d % 3) * .06);
        var dy = L.cy + Math.cos(aa) * L.ry * (1.05 + (d % 3) * .06);
        g.fillStyle = 'rgba(225,220,245,' + (.05 + (d % 3) * .02) + ')';
        g.beginPath(); g.arc(dx, dy, .9, 0, TAU); g.fill();
      }
      g.restore();
    }

    /* labels + orbs back to front */
    orbs.forEach(function (o) {
      var sel = o.slot === self.selected;
      var hover = o.slot === self.hoverSlot;
      var drawR = o.r * (hover ? 1.06 : 1);
      var pal = Art.PALETTES[o.dream.pal];
      var bob = Math.sin(self.t * 1.1 + o.slot * 1.6) * (o.front ? 5 : 3);
      if (sel) {
        g.save();
        g.globalCompositeOperation = 'lighter';
        U.softCircle(g, o.x, o.y + bob, o.r * 3.2, pal.glow, .09);
        g.restore();
        g.strokeStyle = 'rgba(243,195,127,.26)';
        g.lineWidth = 1;
        g.beginPath();
        g.arc(o.x, o.y + bob, o.r + 13 + Math.sin(self.t * 1.6) * 1.5, 0, TAU);
        g.stroke();
        g.setLineDash([2, 7]);
        g.strokeStyle = 'rgba(243,195,127,.16)';
        g.beginPath(); g.arc(o.x, o.y + bob, o.r + 19, self.t * .2, self.t * .2 + TAU); g.stroke();
        g.setLineDash([]);
      }
      Art.drawOrb(g, o.x, o.y + bob, drawR, pal, self.t, {
        alpha: o.alpha,
        glow: o.front || hover ? 1.35 : .8,
        rot: self.t * .2 + o.slot,
        seed: o.slot + 2,
        ring: o.front
      });
      if (o.dream.locked) {
        g.save();
        g.globalAlpha = .5 + (o.front ? .3 : 0);
        g.strokeStyle = 'rgba(200,192,215,.6)';
        g.lineWidth = 1;
        g.strokeRect(o.x - 5, o.y + bob - 4, 10, 8);
        g.beginPath(); g.arc(o.x, o.y + bob - 5, 3, PI, 0); g.stroke();
        g.restore();
      }
      var labelAlpha = (o.front ? .9 : .34) * (intro);
      g.save();
      g.globalAlpha = labelAlpha;
      g.textAlign = 'center';
      g.font = (o.front ? '600 12px ' : '500 10px ') + '"Avenir Next","Segoe UI",sans-serif';
      g.fillStyle = o.front ? '#f7efdf' : 'rgba(222,216,205,.7)';
      g.fillText(o.dream.name.toUpperCase(), o.x, o.y + bob + o.r + (o.front ? 28 : 22));
      g.font = '8px "Avenir Next","Segoe UI",sans-serif';
      g.fillStyle = 'rgba(243,195,127,' + (o.front ? .62 : .25) + ')';
      var starTxt = '';
      for (var s = 0; s < 5; s++) starTxt += s < o.dream.difficulty ? '✦' : '·';
      g.fillText(starTxt, o.x, o.y + bob + o.r + (o.front ? 42 : 34));
      g.restore();
    });

    /* intro fade from dark */
    if (intro < .35) {
      g.fillStyle = 'rgba(4,5,11,' + (1 - intro / .35) * .18 + ')';
      g.fillRect(0, 0, w, h);
    }

    /* a rejected locked dream shudders */
    if (this.rejectShake > 0) {
      g.save();
      g.translate(Math.sin(this.t * 90) * this.rejectShake * 5, 0);
      g.strokeStyle = 'rgba(255,90,112,' + this.rejectShake * .25 + ')';
      g.lineWidth = 2;
      g.beginPath(); g.arc(L.cx, L.cy, Math.min(L.rx, L.ry) * 1.2, 0, TAU); g.stroke();
      g.restore();
    }

    /* entering iris / zoom */
    if (this.entering) {
      var z = U.easeInOut(this.zoom);
      var selOrb = null;
      for (var oi = 0; oi < orbs.length; oi++) if (orbs[oi].slot === this.selected) selOrb = orbs[oi];
      if (selOrb) {
        var pal = Art.PALETTES[selOrb.dream.pal];
        g.save();
        g.globalCompositeOperation = 'lighter';
        U.softCircle(g, selOrb.x, selOrb.y, selOrb.r * (4 + z * 18), pal.glow, .1 + z * .25);
        g.restore();
      }
      g.save();
      g.fillStyle = 'rgba(3,4,9,' + Math.pow(z, 2.1) * .96 + ')';
      g.beginPath();
      var maxR = Math.hypot(w, h);
      g.arc(selOrb ? selOrb.x : w / 2, selOrb ? selOrb.y : h / 2, Math.max(1, maxR * (1 - z * .92)), 0, TAU);
      g.fill();
      /* iris edge */
      g.strokeStyle = 'rgba(243,195,127,' + (1 - z) * .35 + ')';
      g.lineWidth = 1.4;
      g.beginPath();
      g.arc(selOrb ? selOrb.x : w / 2, selOrb ? selOrb.y : h / 2, Math.max(1, maxR * (1 - z * .92)), 0, TAU);
      g.stroke();
      g.restore();
    }
  };

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  window.SYN.DREAMS = DREAMS;
  window.SYN.SelectorScene = SelectorScene;
})();
