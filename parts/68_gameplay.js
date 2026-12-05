/* ==========================================================================
   GAMEPLAY SYSTEMS — chapters, maps, duels, touch controls
   ========================================================================== */

  var combatCallTimer = 0;

  function touchEnabled() { return !!(save.settings && save.settings.touch); }

  function showOnlyScreen(name) {
    ['menu', 'select', 'map'].forEach(function (id) {
      var node = $('screen-' + id);
      if (node) node.classList.toggle('hidden', id !== name);
    });
  }

  function refreshTouchUI() {
    try { document.body.classList.toggle('touch-mode', touchEnabled()); } catch (e) {}
    var t = $('touch');
    if (t) t.classList.toggle('hidden', !(state.mode === 'play' && touchEnabled()));
    var st = $('btn-strike-touch');
    if (st) st.classList.toggle('hidden', !(state.mode === 'play' && touchEnabled() && run && run.combat && !run.finished));
    _layoutKey = '';
  }

  /* ---------------------------------------------------------------- */
  /*  Combat HUD                                                       */
  /* ---------------------------------------------------------------- */
  function combatCall(text, kind) {
    var node = $('combat-call');
    if (!node) return;
    node.textContent = text;
    node.className = 'combat-call show' + (kind ? ' ' + kind : '');
    clearTimeout(combatCallTimer);
    combatCallTimer = window.setTimeout(function () {
      node.classList.remove('show');
    }, 1900);
  }

  function buildHearts() {
    var row = $('combat-hearts');
    if (!row || row.children.length === 5) return;
    row.textContent = '';
    for (var i = 0; i < 5; i++) row.appendChild(el('span', 'heart', '\u2665'));
  }

  function updateCombatHUD() {
    var box = $('combat');
    if (!box) return;
    if (!run || !run.combat || state.mode !== 'play') { box.classList.add('hidden'); return; }
    var c = run.combat;
    box.classList.remove('hidden');
    buildHearts();
    $('combat-enemy').textContent = c.enemy;
    $('combat-enemy-fill').style.width = clamp(c.hp / Math.max(1, c.maxHp) * 100, 0, 100).toFixed(1) + '%';
    var guard = $('combat-guard');
    if (guard) {
      guard.textContent = c.victory ? 'BROKEN' : (run.combo >= c.blockCombo ? 'SHIELDED' : 'EXPOSED');
      guard.style.color = c.victory ? '#a86f1e' : (run.combo >= c.blockCombo ? '#1f7a70' : '#a53e3e');
    }
    var hearts = $('combat-hearts');
    if (hearts) {
      for (var i = 0; i < hearts.children.length; i++) {
        hearts.children[i].classList.toggle('off', c.playerHp <= i * 20);
      }
    }
    var fill = $('strike-fill');
    if (fill) fill.style.width = clamp(c.meter, 0, 1) * 100 + '%';
    var ready = c.meter >= 1 && !c.defeated && !run.finished && !state.paused;
    ['btn-strike', 'btn-strike-touch'].forEach(function (id) {
      var b = $(id);
      if (!b) return;
      b.disabled = !ready;
      b.classList.toggle('ready', ready);
    });
    var tc = $('btn-strike-touch');
    if (tc) tc.classList.toggle('hidden', !(touchEnabled() && !run.finished));
    var hudStrike = $('btn-strike');
    if (hudStrike) hudStrike.classList.toggle('hidden', touchEnabled());
  }

  function startCombat(level, built) {
    if (!level || !level.combat) return null;
    var src = level.combat;
    var hpScale = [0.7, 1, 1.18][clamp(state.intensity | 0, 0, 2)];
    var scaledHp = Math.round(src.hp * hpScale);
    return {
      active: true,
      kind: src.kind,
      enemy: src.enemy,
      color: src.color || '#b3a3d9',
      hp: scaledHp,
      maxHp: scaledHp,
      playerHp: 100,
      maxPlayerHp: 100,
      meter: 0,
      strikes: 0,
      nextAttack: built.leadIn + Math.max(10, src.attackEvery * 0.7),
      attackEvery: src.attackEvery,
      attackDamage: src.attackDamage,
      blockCombo: src.blockCombo,
      defeated: false,
      victory: false,
      flinch: 0,
      hitFlash: 0,
      slashT: 0,
      taken: 0,
      blocked: 0,
      dealt: 0,
      warned: false
    };
  }

  function damageEnemy(amount) {
    if (!run || !run.combat || run.combat.defeated) return;
    var c = run.combat;
    amount = Math.max(1, Math.round(amount));
    c.hp = Math.max(0, c.hp - amount);
    c.dealt += amount;
    c.flinch = Math.min(1, 0.28 + amount / Math.max(40, c.maxHp) * 0.5);
    c.hitFlash = Math.min(1, c.hitFlash + 0.32);
    c.slashT = 0.38;
    if (c.hp <= 0 && !c.defeated) {
      c.hp = 0;
      c.defeated = true;
      c.victory = true;
      c.nextAttack = Infinity;
      combatCall('THE FOE FALLS \u2014 VICTORY', 'good');
      audio.ui('finish');
    }
    updateCombatHUD();
  }

  function hurtPlayer(amount) {
    if (!run || !run.combat) return;
    var c = run.combat;
    if (c.playerHp <= 0) return;
    c.playerHp = Math.max(0, c.playerHp - amount);
    c.taken += amount;
    c.meter = Math.max(0, c.meter - 0.1);
    var hearts = $('combat-hearts');
    if (hearts) {
      for (var i = 0; i < hearts.children.length; i++) {
        var h = hearts.children[i];
        h.classList.remove('hurt');
        void h.offsetWidth;
        if (c.playerHp <= (i + 1) * 20 && c.playerHp > 0) h.classList.add('hurt');
      }
    }
    if (c.playerHp <= 0) {
      c.defeated = true;
      c.victory = false;
      c.nextAttack = Infinity;
      combatCall('THE DREAM HOLDS YOU', 'bad');
    } else {
      combatCall('-' + amount + ' HP \u00b7 SHIELD OPEN', 'bad');
    }
    audio.ui('deny');
    updateCombatHUD();
  }

  function updateCombat(dt) {
    if (!run || !run.combat || !chart) return;
    var c = run.combat;
    c.flinch = Math.max(0, c.flinch - dt * 2.6);
    c.hitFlash = Math.max(0, c.hitFlash - dt * 3.8);
    c.slashT = Math.max(0, c.slashT - dt);
    if (c.defeated || c.playerHp <= 0) return;
    if (run.time < chart.leadIn - 0.4) return;

    var remain = c.nextAttack - run.time;
    if (!c.warned && remain <= 1.8 && remain > 0) {
      c.warned = true;
      if (run.combo >= c.blockCombo) combatCall('SHIELDED \u2014 HOLD THE LINE', 'good');
      else combatCall('INCOMING \u2014 BUILD A COMBO', 'bad');
    }
    if (run.time >= c.nextAttack) {
      if (run.combo >= c.blockCombo) {
        c.blocked++;
        combatCall('SHIELDED', 'good');
        audio.ui('click');
        c.meter = clamp(c.meter + 0.05, 0, 1);
      } else {
        hurtPlayer(c.attackDamage);
      }
      c.nextAttack += c.attackEvery;
      c.warned = false;
      updateCombatHUD();
    }
  }

  function tryStrike() {
    if (state.mode !== 'play' || state.paused || !run || run.finished) return;
    var c = run.combat;
    if (!c || c.defeated) return;
    if (c.meter < 1) {
      audio.ui('deny');
      combatCall('THE METER IS NOT FULL', 'bad');
      return;
    }
    c.meter = 0;
    c.strikes++;
    var damage = Math.round(c.maxHp * COMBAT_TUNING.strikeFraction);
    damageEnemy(damage);
    combatCall('STRIKE \u2212' + damage, 'good');
    audio.hit('perfect');
    updateCombatHUD();
  }

  /* ---------------------------------------------------------------- */
  /*  Map                                                              */
  /* ---------------------------------------------------------------- */
  function defaultLevelFor(worldId) {
    var last = 0;
    for (var i = 0; i < 3; i++) {
      if (!isLevelUnlocked(worldId, i)) continue;
      var res = getLevelResult(worldId, i);
      if (!res || !res.cleared) return i;
      last = i;
    }
    return last;
  }

  function mapNodePositions() {
    if (VW < 900) {
      return [{ x: 50, y: 74 }, { x: 50, y: 48 }, { x: 50, y: 22 }];
    }
    return [{ x: 17, y: 68 }, { x: 50, y: 41 }, { x: 83, y: 15 }];
  }

  function populateMapTabs() {
    var tabs = $('map-tabs');
    if (!tabs) return;
    tabs.textContent = '';
    WORLDS.forEach(function (w, idx) {
      var b = el('button', 'map-tab');
      b.setAttribute('data-world', String(idx));
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(idx === state.mapWorld));
      if (idx === state.mapWorld) b.classList.add('on');
      var dot = el('i');
      dot.style.setProperty('--c', w.orb.mid);
      b.appendChild(dot);
      b.appendChild(document.createTextNode(w.name.replace('The ', '')));
      tabs.appendChild(b);
    });
  }

  function populateMapNodes() {
    var wrap = $('map-nodes');
    if (!wrap) return;
    wrap.textContent = '';
    var world = WORLDS[state.mapWorld];
    var pos = mapNodePositions();
    for (var i = 0; i < 3; i++) {
      var lvl = getLevel(world.id, i);
      if (!lvl) continue;
      var res = getLevelResult(world.id, i);
      var unlocked = isLevelUnlocked(world.id, i);
      var b = el('button', 'map-node');
      b.setAttribute('data-level', String(i));
      b.setAttribute('aria-label', 'Chapter ' + (i + 1) + ': ' + lvl.name);
      b.style.left = pos[i].x + '%';
      b.style.top = pos[i].y + '%';
      if (i === state.mapLevel) b.classList.add('selected');
      if (res && res.cleared) b.classList.add('cleared');
      if (!unlocked) b.classList.add('locked');

      var disc = el('div', 'node-disc');
      if (!unlocked) {
        disc.appendChild(el('span', 'node-lock', 'LOCK'));
      } else {
        disc.appendChild(el('span', 'node-num', String(i + 1)));
      }
      if (lvl.combat) disc.appendChild(el('span', 'node-badge', '\u2694 Fight'));
      b.appendChild(disc);

      var stars = el('div', 'node-stars');
      for (var s = 0; s < 3; s++) {
        var sp = el('b', (res && s < res.stars) ? 'on' : null, '\u2605');
        stars.appendChild(sp);
      }
      b.appendChild(stars);
      b.appendChild(el('span', 'node-name', lvl.name));
      wrap.appendChild(b);
    }

    var trail = $('map-trail');
    if (trail) {
      trail.textContent = '';
      var ns = 'http://www.w3.org/2000/svg';
      var svg = document.createElementNS(ns, 'svg');
      svg.setAttribute('viewBox', '0 0 100 100');
      svg.setAttribute('preserveAspectRatio', 'none');
      svg.setAttribute('aria-hidden', 'true');
      var path = document.createElementNS(ns, 'path');
      var d = 'M ' + pos[0].x + ' ' + pos[0].y;
      for (var p = 1; p < pos.length; p++) {
        var midX = (pos[p - 1].x + pos[p].x) / 2;
        var midY = (pos[p - 1].y + pos[p].y) / 2;
        d += ' Q ' + midX + ' ' + midY + ' ' + pos[p].x + ' ' + pos[p].y;
      }
      path.setAttribute('d', d);
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke', '#2f2938');
      path.setAttribute('stroke-width', '1.4');
      path.setAttribute('stroke-dasharray', '2.2 2.6');
      path.setAttribute('stroke-linecap', 'round');
      path.setAttribute('vector-effect', 'non-scaling-stroke');
      path.setAttribute('opacity', '0.34');
      svg.appendChild(path);
      for (var c = 0; c < pos.length; c++) {
        var dot = document.createElementNS(ns, 'circle');
        dot.setAttribute('cx', pos[c].x);
        dot.setAttribute('cy', pos[c].y);
        dot.setAttribute('r', '1.1');
        dot.setAttribute('fill', '#2f2938');
        dot.setAttribute('opacity', '0.26');
        svg.appendChild(dot);
      }
      trail.appendChild(svg);
    }
  }

  function populateLevelCard() {
    var world = WORLDS[state.mapWorld];
    var lvl = getLevel(world.id, state.mapLevel);
    if (!world || !lvl) return;
    var res = getLevelResult(world.id, state.mapLevel);
    var unlocked = isLevelUnlocked(world.id, state.mapLevel);
    var card = $('level-card');

    $('lc-chapter').textContent = 'Chapter ' + ('0' + (state.mapLevel + 1)).slice(-2) + ' \u00b7 ' + world.name;
    var starWrap = $('lc-stars');
    if (starWrap) {
      starWrap.textContent = '';
      for (var s = 0; s < 3; s++) {
        var sp = el('span', (res && s < res.stars) ? 'on' : null, '\u2605');
        starWrap.appendChild(sp);
      }
    }
    $('lc-name').textContent = lvl.name;
    $('lc-sub').textContent = lvl.subtitle;
    $('lc-desc').textContent = lvl.desc;
    $('lc-diff').textContent = ['Easy', 'Steady', 'Hard'][clamp(lvl.difficulty - 1, 0, 2)];
    var fight = $('lc-fight');
    if (fight) fight.classList.toggle('hidden', !lvl.combat);
    $('lc-best').textContent = !unlocked
      ? 'Clear chapter ' + ('0' + state.mapLevel).slice(-1) + ' first'
      : res
        ? 'Best ' + fmt(res.score) + ' \u00b7 ' + res.grade + ' \u00b7 ' + res.stars + ' / 3 stars'
        : 'Not yet dreamed';
    if (card) card.classList.toggle('locked-card', !unlocked);

    var start = $('btn-start-level');
    if (start) {
      start.disabled = !unlocked;
      var sp = start.querySelector('span');
      if (sp) sp.textContent = unlocked ? 'Begin chapter' : 'Locked';
    }

    var picker = $('map-intensity');
    if (picker) {
      var btns = picker.querySelectorAll('button');
      for (var i = 0; i < btns.length; i++) {
        var active = Number(btns[i].getAttribute('data-intensity')) === state.intensity;
        btns[i].classList.toggle('on', active);
        btns[i].disabled = !unlocked;
      }
    }
  }

  function populateMap() {
    var tabs = $('map-tabs');
    if (!tabs) return;
    state.mapWorld = clamp(state.mapWorld == null ? state.selected : state.mapWorld, 0, WORLDS.length - 1);
    state.mapLevel = clamp(state.mapLevel == null ? 0 : state.mapLevel, 0, 2);
    var world = WORLDS[state.mapWorld];
    populateMapTabs();
    populateMapNodes();
    populateLevelCard();
    var region = $('map-region');
    if (region) region.textContent = world.name;
    var prog = overallProgress();
    var pm = $('map-progress');
    if (pm) pm.textContent = prog.cleared + ' / ' + prog.total + ' chapters \u00b7 ' + prog.stars + ' / ' + prog.maxStars + ' \u2605';
    refreshEnergy();
  }

  function goMap(worldIndex, levelIndex) {
    var wi = clamp(worldIndex == null ? state.selected : worldIndex, 0, WORLDS.length - 1);
    var w = WORLDS[wi];
    audio.unlock();
    audio.ui('click');
    state.mode = 'map';
    state.paused = false;
    state.mapWorld = wi;
    state.selected = wi;
    state.mapLevel = levelIndex == null ? defaultLevelFor(w.id) : clamp(levelIndex | 0, 0, 2);
    state.hoverOrb = -1;
    run = null;
    chart = null;
    hideOverlays();
    hideGameOverlays();
    hideGameUI();
    audio.duckMusic(false);
    showOnlyScreen('map');
    populateMap();
    refreshEnergy();
    audio.stopSong(0.4);
    if (audio.ok) audio.setAmbience(w);
    state.appT = Math.max(state.appT, 0.0001);
  }

  function setMapWorld(index) {
    var wi = clamp(index, 0, WORLDS.length - 1);
    if (wi === state.mapWorld) return;
    state.mapWorld = wi;
    state.selected = wi;
    state.mapLevel = defaultLevelFor(WORLDS[wi].id);
    populateMap();
    audio.ui('click');
    if (audio.ok) audio.setAmbience(WORLDS[wi]);
  }

  function setMapLevel(index) {
    var li = clamp(index, 0, 2);
    if (li === state.mapLevel) return;
    state.mapLevel = li;
    populateMap();
    audio.ui('click');
  }

  function startCurrentLevel() {
    var world = WORLDS[state.mapWorld];
    if (!isLevelUnlocked(world.id, state.mapLevel)) {
      audio.ui('deny');
      toast('Clear the previous chapter to open this one');
      return;
    }
    startRun(state.mapWorld, state.intensity, state.mapLevel);
  }
