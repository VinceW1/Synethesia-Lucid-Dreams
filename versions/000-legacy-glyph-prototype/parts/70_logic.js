/* ==========================================================================
   LOGIC — state machine, scoring, input, interface
   ========================================================================== */

  var JUDGE_TABLE = {
    perfect: { label: 'PERFECT', points: 520, acc: 1, color: '#8fe0d6' },
    good: { label: 'GOOD', points: 330, acc: 0.72, color: '#f0c874' },
    nice: { label: 'NICE', points: 170, acc: 0.42, color: '#ef9b86' },
    miss: { label: 'MISS', points: 0, acc: 0, color: '#e07070' }
  };

  var ui = { overlay: null };
  var drag = { active: false, x: 0, y: 0, startX: 0, startY: 0, moved: false, t: 0 };
  var toastTimer = 0, persistTimer = 0, ambTimer = 0, resetArmed = 0;
  var lastStart = 0;
  var loopStarted = false;
  var audioAwake = false;

  var KEY_LANE = {
    KeyA: 0, ArrowLeft: 0,
    KeyS: 1, ArrowDown: 1,
    KeyW: 2, ArrowUp: 2,
    KeyD: 3, ArrowRight: 3
  };

  /* ---------------------------------------------------------------- */
  /*  Small interface helpers                                          */
  /* ---------------------------------------------------------------- */
  function toast(msg) {
    var t = $('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { t.classList.remove('show'); }, 2400);
  }

  function persistSoon() {
    clearTimeout(persistTimer);
    persistTimer = window.setTimeout(persist, 240);
  }

  function flashScreen() {
    var f = $('flash');
    if (!f) return;
    f.classList.add('on');
    window.setTimeout(function () { f.classList.remove('on'); }, 80);
  }

  function refreshEnergy() {
    var v = fmt(save.energy);
    ['energy-menu', 'energy-select', 'energy-map', 'shop-energy'].forEach(function (id) {
      var node = $(id);
      if (node) node.textContent = v;
    });
  }

  function updateSoundUI() {
    var mb = $('btn-mute-menu');
    if (mb) {
      mb.textContent = save.settings.muted ? '\u2715' : '\u266a';
      mb.classList.toggle('muted', !!save.settings.muted);
      mb.setAttribute('aria-label', save.settings.muted ? 'Unmute sound' : 'Mute sound');
      mb.title = save.settings.muted ? 'Sound off (M)' : 'Sound on (M)';
    }
    var tm = $('toggle-mute');
    if (tm) {
      tm.classList.toggle('on', !save.settings.muted);
      tm.setAttribute('aria-pressed', String(!save.settings.muted));
    }
    var tmo = $('toggle-motion');
    if (tmo) {
      tmo.classList.toggle('on', !!save.settings.gentle);
      tmo.setAttribute('aria-pressed', String(!!save.settings.gentle));
    }
    var tt = $('toggle-touch');
    if (tt) {
      tt.classList.toggle('on', !!save.settings.touch);
      tt.setAttribute('aria-pressed', String(!!save.settings.touch));
    }
    var vm = $('vol-music'), vs = $('vol-sfx');
    if (vm) { vm.value = Math.round(save.settings.music * 100); $('out-music').textContent = String(Math.round(save.settings.music * 100)); }
    if (vs) { vs.value = Math.round(save.settings.sfx * 100); $('out-sfx').textContent = String(Math.round(save.settings.sfx * 100)); }
  }

  function populateDreamCard() {
    var w = WORLDS[state.selected] || WORLDS[0];
    var inten = INTENSITIES[state.intensity] || INTENSITIES[1];
    var prog = worldProgress(w.id);
    var pad = function (s) { return ('0' + s).slice(-2); };

    $('dc-num').textContent = 'Dream ' + pad(state.selected + 1) + ' \u00b7 ' + prog.total + ' chapters';
    $('dc-stars').textContent = '\u2605'.repeat(w.stars) + '\u2606'.repeat(4 - w.stars);
    $('dc-name').textContent = w.name;
    $('dc-epithet').textContent = w.epithet;
    $('dc-genre').textContent = w.genre;
    $('dc-bpm').textContent = w.bpm + ' BPM';
    $('dc-key').textContent = w.keyName;
    $('dc-desc').textContent = w.desc;
    $('dc-intensity-note').textContent = inten.note + ' \u00b7 ' + w.intensityBlurb;
    $('dc-best').textContent = prog.cleared + ' / ' + prog.total + ' chapters cleared \u00b7 ' + prog.stars + ' \u2605' +
      (prog.cleared === prog.total ? ' \u00b7 dream complete' : '');
    var fill = $('dc-chapter-fill');
    if (fill) fill.style.width = (prog.cleared / Math.max(1, prog.total) * 100).toFixed(1) + '%';

    var wrap = $('intensity-picker');
    if (wrap) {
      var btns = wrap.querySelectorAll('button');
      for (var i = 0; i < btns.length; i++) {
        btns[i].classList.toggle('on', Number(btns[i].getAttribute('data-intensity')) === state.intensity);
      }
    }
  }

  /* ---------------------------------------------------------------- */
  /*  Audio wake / mute                                                */
  /* ---------------------------------------------------------------- */
  function wakeAudio() {
    if (!audio.ok || (audio.ctx && audio.ctx.state !== 'running')) {
      var ok = audio.unlock();
      if (!ok) {
        var note = $('audio-note');
        if (note && !audioAwake) {
          note.textContent = 'This browser has no sound to give';
          note.classList.remove('gone');
        }
        return;
      }
    }
    audioAwake = true;
    var n = $('audio-note');
    if (n) n.classList.add('gone');
    if (state.mode !== 'play' && !state.paused) audio.setAmbience(WORLDS[state.selected]);
  }

  function toggleMute() {
    audio.unlock();
    save.settings.muted = !save.settings.muted;
    audio.setMuted(save.settings.muted);
    updateSoundUI();
    persist();
    if (!save.settings.muted) {
      audio.ui('click');
      if (state.mode !== 'play' && !state.paused) audio.setAmbience(WORLDS[state.selected]);
      toast('Sound on');
    } else {
      toast('Sound muted');
    }
  }

  /* ---------------------------------------------------------------- */
  /*  Mode transitions                                                 */
  /* ---------------------------------------------------------------- */
  function hideGameUI() {
    var h = $('hud'), t = $('touch');
    if (h) h.classList.add('hidden');
    if (t) t.classList.add('hidden');
    var st = $('btn-strike-touch');
    if (st) st.classList.add('hidden');
  }
  function showGameUI() {
    var h = $('hud');
    if (h) h.classList.remove('hidden');
    var c = $('combat');
    if (c) c.classList.toggle('hidden', !(run && run.combat));
    refreshTouchUI();
    updateCombatHUD();
    layoutTouchPads();
  }
  function hideOverlays() {
    ['shop', 'settings', 'how'].forEach(function (name) {
      var node = $('overlay-' + name);
      if (node) node.classList.add('hidden');
    });
    ui.overlay = null;
  }
  function hideGameOverlays() {
    var p = $('overlay-pause'), r = $('overlay-results');
    if (p) p.classList.add('hidden');
    if (r) r.classList.add('hidden');
  }
  function showOverlay(name) {
    hideOverlays();
    hideGameOverlays();
    var node = $('overlay-' + name);
    if (node) node.classList.remove('hidden');
    ui.overlay = name;
    state.hoverOrb = -1;
  }
  function closeOverlay() {
    audio.ui('back');
    hideOverlays();
  }

  function goMenu() {
    state.mode = 'menu';
    state.paused = false;
    state.hoverOrb = -1;
    state.selectEase = 1;
    run = null;
    chart = null;
    hideOverlays();
    hideGameOverlays();
    hideGameUI();
    showOnlyScreen('menu');
    refreshTouchUI();
    audio.stopSong(0.5);
    audio.duckMusic(false);
    if (audio.ok) audio.setAmbience(WORLDS[state.selected]);
    refreshEnergy();
    populateDreamCard();
  }

  function goSelect(index) {
    state.mode = 'select';
    state.paused = false;
    state.selected = clamp(index == null ? state.selected : index, 0, WORLDS.length - 1);
    state.selectEase = 0;
    state.hoverOrb = -1;
    state.mapWorld = state.selected;
    run = null;
    chart = null;
    hideOverlays();
    hideGameOverlays();
    hideGameUI();
    showOnlyScreen('select');
    refreshTouchUI();
    populateDreamCard();
    refreshEnergy();
    audio.stopSong(0.4);
    audio.duckMusic(false);
    if (audio.ok) audio.setAmbience(WORLDS[state.selected]);
    state.appT = Math.max(state.appT, 0.0001);
  }

  function selectDream(index, enterNow) {
    index = clamp(index, 0, WORLDS.length - 1);
    if (index === state.selected && enterNow) {
      goMap(state.selected, defaultLevelFor(WORLDS[state.selected].id));
      return;
    }
    state.selected = index;
    populateDreamCard();
    audio.ui('click');
    clearTimeout(ambTimer);
    ambTimer = window.setTimeout(function () {
      if (audio.ok && (state.mode === 'menu' || state.mode === 'select')) audio.setAmbience(WORLDS[state.selected]);
    }, 220);
  }

  function cycleDream(dir) {
    selectDream((state.selected + dir + WORLDS.length) % WORLDS.length, false);
  }

  function setIntensity(value) {
    var next = clamp(value, 0, INTENSITIES.length - 1);
    if (next === state.intensity) return;
    state.intensity = next;
    populateDreamCard();
    audio.ui('click');
  }

  /* ---------------------------------------------------------------- */
  /*  Run lifecycle                                                    */
  /* ---------------------------------------------------------------- */
  function runTimeNow() {
    if (!run) return 0;
    var mark = run.pausedAt != null ? run.pausedAt : performance.now();
    return Math.max(0, (mark - run.startedAt - run.pausedTotal) / 1000);
  }

  function startRun(worldIndex, intensityIndex, levelIndex) {
    if (orientationNeedsPortrait()) {
      toast('Rotate to portrait to begin');
      return;
    }
    var stamp = performance.now();
    if (stamp - lastStart < 240) return;
    lastStart = stamp;

    audio.unlock();
    var wi = clamp(worldIndex | 0, 0, WORLDS.length - 1);
    var li = isFinite(levelIndex) ? clamp(levelIndex | 0, 0, 2) : clamp(state.mapLevel | 0, 0, 2);
    state.selected = wi;
    state.mapWorld = wi;
    state.mapLevel = li;
    state.intensity = clamp(intensityIndex | 0, 0, INTENSITIES.length - 1);
    var world = WORLDS[wi];
    if (!isLevelUnlocked(world.id, li)) {
      toast('Clear the previous chapter to open this one');
      goMap(wi, li);
      return;
    }
    var level = getLevel(world.id, li);
    var built = null;
    try {
      built = buildChart(world, state.intensity, level, li);
    } catch (err) {
      console.error('Chart build failed', err);
      toast('The dream slipped away. Try again.');
      return;
    }
    if (!built || !built.notes || built.notes.length < 10) {
      toast('The dream slipped away. Try again.');
      return;
    }
    chart = built;
    run = {
      world: world,
      level: level,
      levelIndex: li,
      intensity: state.intensity,
      combat: startCombat(level, built),
      previousLevelResult: getLevelResult(world.id, li),
      time: 0,
      score: 0,
      combo: 0,
      maxCombo: 0,
      perfect: 0,
      good: 0,
      nice: 0,
      miss: 0,
      judged: 0,
      accSum: 0,
      lucid: 0,
      fx: [],
      lanePress: [0, 0, 0, 0],
      laneFlash: [0, 0, 0, 0],
      noteIndex: 0,
      lastJudge: 0,
      finished: false,
      startedAt: stamp,
      pausedAt: null,
      pausedTotal: 0,
      lastMissUi: 0
    };

    state.mode = 'play';
    state.paused = false;
    state.hoverOrb = -1;
    state.results = null;
    hideOverlays();
    hideGameOverlays();
    hideGameUI();
    showOnlyScreen('none');
    showGameUI();

    $('hud-world').textContent = level.name;
    $('hud-world').setAttribute('title', world.name + ' \u00b7 ' + level.name);
    $('hud-intensity').textContent = INTENSITIES[state.intensity].name;
    $('hud-score').textContent = '0';
    $('hud-acc').innerHTML = '100.0<span>%</span>';
    $('hud-progress').style.width = '0%';
    $('hud-lucid').style.width = '0%';
    $('hud-lucid-wrap').classList.remove('full');
    $('hud-mult').textContent = '\u00d71.00';
    var combo = $('combo');
    combo.classList.remove('on');
    combo.querySelector('b').textContent = '0';
    var judge = $('judge');
    judge.classList.remove('pop');
    judge.textContent = '';
    $('pause-sub').textContent = level.name + ' \u00b7 take a breath. The current will wait.';

    var call = $('combat-call');
    if (call) { call.className = 'combat-call'; call.textContent = ''; }
    if (run.combat) {
      buildHearts();
      updateCombatHUD();
      combatCall(level.combat.intro || (run.combat.enemy + ' stirs.'), 'bad');
    }
    refreshTouchUI();
    updateCombatHUD();

    audio.stopAmbience(0.35);
    audio.startSong(world, 0);
    audio.ui('start');
    flashScreen();
  }

  function pauseGame() {
    if (state.mode !== 'play' || state.paused || !run || run.finished) return;
    state.paused = true;
    run.pausedAt = performance.now();
    audio.duckMusic(true);
    audio.ui('back');
    var p = $('overlay-pause');
    if (p) p.classList.remove('hidden');
    $('pause-sub').textContent = (run.level ? run.level.name + '  \u00b7  ' : '') +
      'Score ' + fmt(run.score) + '  \u00b7  Combo ' + run.combo + '  \u00b7  ' +
      fmt1(run.judged ? run.accSum / run.judged * 100 : 100) + '%';
    updateCombatHUD();
  }

  function resumeGame() {
    if (!state.paused || !run) return;
    var now = performance.now();
    if (run.pausedAt != null) {
      run.pausedTotal += now - run.pausedAt;
      run.pausedAt = null;
    }
    state.paused = false;
    var p = $('overlay-pause');
    if (p) p.classList.add('hidden');
    audio.duckMusic(false);
    audio.resyncSong(run.time);
    audio.ui('click');
    updateCombatHUD();
    refreshTouchUI();
  }

  function finishRun() {
    if (!run || run.finished) return;
    run.finished = true;
    run.pausedAt = performance.now();
    state.mode = 'results';
    state.paused = false;
    hideGameOverlays();

    var world = run.world;
    var level = run.level;
    var combat = run.combat;
    var acc = run.judged ? (run.accSum / run.judged) * 100 : 0;
    var cleared = !combat || !!combat.victory;
    var stars = levelStarsFor(cleared, combat ? !!combat.victory : false, acc);
    var grade = cleared
      ? (acc >= 95 ? 'S' : acc >= 88 ? 'A' : acc >= 78 ? 'B' : acc >= 65 ? 'C' : 'D')
      : 'F';
    var prev = getLevelResult(world.id, run.levelIndex);
    var record = !prev || run.score > prev.score;
    var gradeOrder = 'FDCBAS';
    var savedGrade = cleared
      ? ((prev && prev.cleared && gradeOrder.indexOf(prev.grade) > gradeOrder.indexOf(grade)) ? prev.grade : grade)
      : (prev ? prev.grade : grade);

    recordLevelResult(world.id, run.levelIndex, {
      cleared: cleared,
      victory: combat ? !!combat.victory : false,
      score: run.score,
      accuracy: acc,
      maxCombo: run.maxCombo,
      grade: savedGrade,
      stars: stars,
      intensity: run.intensity
    });

    var base = 24 + acc * 1.25 + run.maxCombo * 0.45 + run.perfect * 0.25 + run.score / 1400;
    if (cleared) base += 30;
    else base *= 0.55;
    if (combat) base += (combat.victory ? 70 : 0) + combat.strikes * 4;
    var energy = Math.round(
      base *
      (1 + 0.12 * save.upgrades.affinity) *
      (1 + run.intensity * 0.07)
    );
    if (!cleared) energy = Math.max(12, energy);
    save.energy = Math.min(99999999, save.energy + energy);
    save.runs++;
    persist();

    hideGameUI();
    var res = $('overlay-results');
    if (res) res.classList.remove('hidden');

    var gradeCols = {
      S: ['#efc06a', '#e88474'],
      A: ['#79c9c1', '#a9c99a'],
      B: ['#b3a3d9', '#79c9c1'],
      C: ['#efc06a', '#b3a3d9'],
      D: ['#e88474', '#efc06a'],
      F: ['#e88474', '#c05050']
    };
    var cols = gradeCols[grade] || gradeCols.C;
    var gradeEl = $('res-grade');
    if (gradeEl) gradeEl.style.background = 'conic-gradient(from 210deg,' + cols[0] + ',' + cols[1] + ',' + cols[0] + ')';
    $('res-grade-letter').textContent = grade;
    $('res-eyebrow').textContent = (cleared ? 'Chapter complete' : 'The dream pushes back') +
      ' \u00b7 ' + INTENSITIES[run.intensity].name;
    $('res-title').textContent = level ? level.name : world.name;
    $('res-note').textContent = cleared
      ? GRADE_NOTES[grade]
      : (combat && combat.playerHp <= 0
        ? 'The dream held you under. Rest, then answer the guard with cleaner notes.'
        : 'The foe still stands. Keep a combo to shield yourself, then strike when the meter is full.');
    $('res-score').textContent = fmt(run.score);
    $('res-acc').textContent = fmt1(acc) + '%';
    $('res-combo').textContent = fmt(run.maxCombo);
    $('res-perfect').textContent = fmt(run.perfect);
    $('res-good').textContent = fmt(run.good);
    $('res-nice').textContent = fmt(run.nice);
    $('res-miss').textContent = fmt(run.miss);
    $('res-energy').textContent = '+' + fmt(energy);
    $('res-record').classList.toggle('hidden', !(cleared && record));

    var starWrap = $('res-stars');
    if (starWrap) {
      var spans = starWrap.children;
      for (var s = 0; s < spans.length; s++) spans[s].classList.toggle('on', s < stars);
    }

    var combatStrip = $('res-combat');
    if (combatStrip) {
      combatStrip.classList.toggle('hidden', !combat);
      combatStrip.classList.toggle('defeat', !!combat && !cleared);
      if (combat) {
        $('res-combat-label').textContent = cleared
          ? 'The ' + combat.enemy + ' is quiet'
          : (combat.playerHp <= 0 ? 'You fell in the dream' : 'The foe still stands');
        $('res-combat-value').textContent = cleared ? 'VICTORY' : 'DEFEAT';
      }
    }

    var nextIndex = run.levelIndex + 1;
    var canNext = cleared && nextIndex < 3;
    var nextBtn = $('btn-res-next');
    if (nextBtn) {
      nextBtn.textContent = canNext ? 'Next chapter' : (cleared ? 'Dream again' : 'Try again');
      nextBtn.classList.toggle('hidden', !canNext);
      nextBtn.dataset.action = canNext ? 'next' : 'retry';
    }
    var retryBtn = $('btn-res-retry');
    if (retryBtn) {
      retryBtn.textContent = canNext ? 'Retry' : (cleared ? 'Play again' : 'Try again');
      retryBtn.classList.toggle('btn-primary', !canNext);
      retryBtn.classList.toggle('btn-soft', canNext);
    }

    refreshEnergy();
    audio.stopSong(0.9);
    if (audio.ok) audio.setAmbience(world);
    audio.ui(cleared ? 'finish' : 'back');

    state.results = {
      worldIndex: state.selected,
      levelIndex: run.levelIndex,
      intensity: run.intensity,
      grade: grade,
      score: run.score,
      energy: energy,
      stars: stars,
      cleared: cleared,
      canNext: canNext,
      nextIndex: nextIndex
    };
  }

  /* ---------------------------------------------------------------- */
  /*  Scoring                                                          */
  /* ---------------------------------------------------------------- */
  function showJudge(kind) {
    var meta = JUDGE_TABLE[kind];
    var j = $('judge');
    if (!j) return;
    j.textContent = meta.label;
    j.style.color = meta.color;
    j.style.textShadow = '0 0 30px ' + meta.color + '99, 0 2px 24px rgba(0,0,0,.7)';
    j.classList.remove('pop');
    void j.offsetWidth;
    j.classList.add('pop');
  }

  function refreshScoreHud() {
    if (!run) return;
    $('hud-score').textContent = fmt(run.score);
    var acc = run.judged ? (run.accSum / run.judged) * 100 : 100;
    $('hud-acc').innerHTML = fmt1(acc) + '<span>%</span>';
    var combo = $('combo');
    combo.classList.toggle('on', run.combo >= 3);
    combo.querySelector('b').textContent = String(run.combo);
    var mult = 1 + Math.min(run.combo, 80) * 0.0125;
    $('hud-mult').textContent = '\u00d7' + mult.toFixed(2);
  }

  function spawnBurst(lane, kind) {
    if (!run) return;
    var L = playLayout();
    var x = laneX(lane);
    var y = L.hitY;
    var col = LANE_COLORS[lane];
    var style = save.equipped.effect;
    var count = kind === 'perfect' ? (gentleMotion() ? 8 : 16) : kind === 'good' ? 9 : 5;

    run.fx.push({ kind: 'ring', x: x, y: y, age: 0, life: 0.58, color: col, r: 8 });
    for (var i = 0; i < count; i++) {
      var ang = -Math.PI * 0.9 + Math.random() * Math.PI * 0.8;
      var sp = 55 + Math.random() * (kind === 'perfect' ? 150 : 90);
      var kind2 = style === 'bloom' ? 'petal' : style === 'ripple' ? 'ripple' : 'comet';
      run.fx.push({
        kind: kind2,
        x: x + (Math.random() - 0.5) * 12,
        y: y + (Math.random() - 0.5) * 8,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp - 20,
        age: 0,
        life: 0.5 + Math.random() * 0.42,
        color: i % 5 === 0 ? '#ffffff' : col,
        size: 1.2 + Math.random() * 2.4,
        r: 10 + Math.random() * 20,
        rot: Math.random() * TAU,
        spin: (Math.random() - 0.5) * 8
      });
    }
    if (run.fx.length > 220) run.fx.splice(0, run.fx.length - 220);
  }

  function judge(note, kind) {
    if (!run || !note || note.judged) return;
    note.judged = true;
    note.result = kind;
    var meta = JUDGE_TABLE[kind];
    run.judged++;
    run.accSum += meta.acc;
    run.lastJudge = run.time;

    if (kind === 'miss') {
      run.miss++;
      run.combo = 0;
      run.lucid = Math.max(0, run.lucid - 0.08);
      run.laneFlash[note.lane] = Math.max(run.laneFlash[note.lane], 0.25);
      var L = playLayout();
      run.fx.push({ kind: 'ring', x: laneX(note.lane), y: L.hitY, age: 0, life: 0.4, color: '#e07070', r: 18 });
      var nowMs = performance.now();
      if (nowMs - run.lastMissUi > 150) {
        run.lastMissUi = nowMs;
        showJudge('miss');
        audio.hit('miss');
      }
    } else {
      if (kind === 'perfect') run.perfect++;
      else if (kind === 'good') run.good++;
      else run.nice++;
      run.combo++;
      if (run.combo > run.maxCombo) run.maxCombo = run.combo;
      run.lucid = clamp(run.lucid + (kind === 'perfect' ? 0.034 : kind === 'good' ? 0.022 : 0.011), 0, 1);
      run.laneFlash[note.lane] = 1;
      spawnBurst(note.lane, kind);
      showJudge(kind);
      audio.hit(kind);
    }

    var lucidMult = run.lucid > 0.985 ? 1.35 : 1;
    var comboMult = 1 + Math.min(run.combo, 80) * 0.0125;
    run.score += Math.round(meta.points * comboMult * lucidMult);

    if (run.combat && !run.combat.defeated) {
      if (kind === 'miss') {
        run.combat.meter = Math.max(0, run.combat.meter - COMBAT_TUNING.meterMiss);
        hurtPlayer(COMBAT_TUNING.missDamage);
      } else {
        var gain = kind === 'perfect' ? COMBAT_TUNING.meterPerfect : kind === 'good' ? COMBAT_TUNING.meterGood : COMBAT_TUNING.meterNice;
        run.combat.meter = clamp(run.combat.meter + gain, 0, 1);
        var dmg = kind === 'perfect' ? COMBAT_TUNING.perfectDamage : kind === 'good' ? COMBAT_TUNING.goodDamage : COMBAT_TUNING.niceDamage;
        damageEnemy(dmg * comboMult * lucidMult);
      }
      updateCombatHUD();
    }
    refreshScoreHud();
  }

  function pressLane(lane) {
    if (state.mode !== 'play' || state.paused || !run || run.finished || !chart) return;
    if (lane < 0 || lane > 3) return;
    run.lanePress[lane] = 1;

    var w = chart.windows;
    var best = null, bestDist = Infinity;
    for (var i = 0; i < chart.notes.length; i++) {
      var n = chart.notes[i];
      if (n.judged || n.lane !== lane) continue;
      var d = n.time - run.time;
      if (d > w.nice) break;
      if (d < -w.nice) continue;
      var ad = Math.abs(d);
      if (ad < bestDist) {
        bestDist = ad;
        best = n;
      }
    }

    if (!best) {
      /* An empty tap is only a visual ripple. It can never score a note. */
      run.laneFlash[lane] = Math.max(run.laneFlash[lane], 0.16);
      return;
    }
    if (bestDist <= w.perfect) judge(best, 'perfect');
    else if (bestDist <= w.good) judge(best, 'good');
    else judge(best, 'nice');
  }

  /* ---------------------------------------------------------------- */
  /*  Update loop                                                      */
  /* ---------------------------------------------------------------- */
  function updatePlay(dt) {
    if (!run || !chart || run.finished) return;
    run.time = runTimeNow();

    if (run.combat) {
      updateCombat(dt);
      if (run.combat.playerHp <= 0) { finishRun(); return; }
    }

    var w = chart.windows;
    while (run.noteIndex < chart.notes.length) {
      var n = chart.notes[run.noteIndex];
      if (n.time >= run.time - w.nice) break;
      run.noteIndex++;
      if (!n.judged) judge(n, 'miss');
    }

    run.lanePress[0] = Math.max(0, run.lanePress[0] - dt * 9);
    run.lanePress[1] = Math.max(0, run.lanePress[1] - dt * 9);
    run.lanePress[2] = Math.max(0, run.lanePress[2] - dt * 9);
    run.lanePress[3] = Math.max(0, run.lanePress[3] - dt * 9);
    run.laneFlash[0] = Math.max(0, run.laneFlash[0] - dt * 4.5);
    run.laneFlash[1] = Math.max(0, run.laneFlash[1] - dt * 4.5);
    run.laneFlash[2] = Math.max(0, run.laneFlash[2] - dt * 4.5);
    run.laneFlash[3] = Math.max(0, run.laneFlash[3] - dt * 4.5);
    run.lucid = clamp(run.lucid - dt * 0.0025, 0, 1);

    for (var i = run.fx.length - 1; i >= 0; i--) {
      var p = run.fx[i];
      p.age += dt;
      if (p.age >= p.life) run.fx.splice(i, 1);
    }

    var pct = clamp(run.time / Math.max(1, chart.duration - 2.8), 0, 1);
    $('hud-progress').style.width = (pct * 100).toFixed(1) + '%';
    $('hud-lucid').style.width = (run.lucid * 100).toFixed(1) + '%';
    $('hud-lucid-wrap').classList.toggle('full', run.lucid > 0.985);

    if (run.noteIndex >= chart.notes.length && run.time > run.lastJudge + 1.8) {
      finishRun();
      return;
    }
    if (run.time >= chart.duration) {
      finishRun();
    }
  }

  function tick(dt) {
    state.appT += dt * (state.paused ? 0.22 : 1);
    var targetX = pointer.inside ? clamp((pointer.x / Math.max(1, VW)) * 2 - 1, -1, 1) : 0;
    var targetY = pointer.inside ? clamp((pointer.y / Math.max(1, VH)) * 2 - 1, -1, 1) : 0;
    mousePar.x += (targetX - mousePar.x) * Math.min(1, dt * 3.2);
    mousePar.y += (targetY - mousePar.y) * Math.min(1, dt * 3.2);

    if (state.mode === 'select' && state.selectEase < 1) {
      state.selectEase = Math.min(1, state.selectEase + dt / 0.9);
    }

    if (state.mode === 'play' && !state.paused) {
      updatePlay(dt);
      if (audio.song && run && !run.finished) audio.scheduleSong(audio.song, run.time);
    } else if (state.mode !== 'play') {
      audio.updateAmbience();
    }

    render();
  }

  function render() {
    sc.setTransform(DPR, 0, 0, DPR, 0, 0);
    var t = state.appT;
    if (state.mode === 'play') drawPlayScene(t);
    else if (state.mode === 'select') drawSelectScene(t);
    else if (state.mode === 'map') drawMapScene(t);
    else if (state.mode === 'results') drawResultsBackdrop(t);
    else drawMenuScene(t);
  }

  var lastFrame = 0, frameErrors = 0;
  function frame(now) {
    window.requestAnimationFrame(frame);
    if (!lastFrame) lastFrame = now;
    var dt = clamp((now - lastFrame) / 1000, 0, 0.06);
    lastFrame = now;
    try {
      tick(dt);
    } catch (err) {
      if (frameErrors < 3) console.error('Synesthesia frame error', err);
      frameErrors++;
    }
  }

  function startLoop() {
    if (loopStarted) return;
    loopStarted = true;
    window.requestAnimationFrame(frame);
  }

  /* ---------------------------------------------------------------- */
  /*  Touch layout                                                     */
  /* ---------------------------------------------------------------- */
  function layoutTouchPads() {
    _layoutKey = '';
    var st = $('btn-strike-touch');
    if (st) st.classList.toggle('hidden', !(state.mode === 'play' && touchEnabled() && run && run.combat && !run.finished));
    playLayout();
  }

  /* ---------------------------------------------------------------- */
  /*  Shop                                                             */
  /* ---------------------------------------------------------------- */
  function renderShop() {
    var grid = $('shop-grid');
    if (!grid) return;
    grid.textContent = '';
    var items = SHOP_ITEMS.filter(function (it) { return it.cat === state.shopCat; });

    items.forEach(function (item) {
      var isUpgrade = item.cat === 'upgrade';
      var level = isUpgrade ? save.upgrades[item.tier] || 0 : 0;
      var owned = owns(item.id);
      var equipped = !isUpgrade && save.equipped[item.cat] === item.id;
      var card = el('div', 'item');
      if (owned || equipped) card.classList.add('owned');

      var top = el('div', 'item-top');
      var glyph = el('div', 'item-glyph', item.glyph);
      glyph.style.color = item.color;
      glyph.style.textShadow = '0 0 18px ' + item.color;
      var meta = el('div');
      meta.appendChild(el('h3', null, item.name));
      meta.appendChild(el('div', 'cat', CAT_LABELS[item.cat] + (isUpgrade ? ' \u00b7 Tier ' + item.level : '')));
      top.appendChild(glyph);
      top.appendChild(meta);
      card.appendChild(top);
      card.appendChild(el('p', null, item.desc));

      var foot = el('div', 'item-foot');
      var priceLabel;
      if (isUpgrade) priceLabel = level >= item.level ? 'Learned' : '\u2726 ' + fmt(item.cost);
      else priceLabel = owned ? (equipped ? 'In use' : 'Owned') : '\u2726 ' + fmt(item.cost);
      var price = el('span', 'price', priceLabel);
      if ((!isUpgrade && !owned && save.energy < item.cost) || (isUpgrade && level < item.level && save.energy < item.cost)) {
        price.classList.add('locked');
      }
      foot.appendChild(price);

      var btn = el('button', 'buy');
      btn.setAttribute('data-buy', item.id);
      if (isUpgrade) {
        if (level >= item.level) {
          btn.textContent = 'Learned';
          btn.disabled = true;
          btn.classList.add('equipped');
        } else if (item.req && (save.upgrades[item.tier] || 0) < item.level - 1) {
          btn.textContent = 'Locked';
          btn.disabled = true;
        } else {
          btn.textContent = 'Learn';
          btn.classList.add('primary');
        }
      } else if (equipped) {
        btn.textContent = 'Equipped';
        btn.disabled = true;
        btn.classList.add('equipped');
      } else if (owned) {
        btn.textContent = 'Equip';
        btn.classList.add('primary');
      } else {
        btn.textContent = 'Unlock';
      }
      foot.appendChild(btn);
      card.appendChild(foot);
      grid.appendChild(card);
    });

    var tabs = $('shop-tabs');
    if (tabs) {
      var btns = tabs.querySelectorAll('button');
      for (var i = 0; i < btns.length; i++) btns[i].classList.toggle('on', btns[i].getAttribute('data-cat') === state.shopCat);
    }
    var se = $('shop-energy');
    if (se) se.textContent = fmt(save.energy);
  }

  function equipItem(item) {
    if (!item || item.cat === 'upgrade') return;
    save.equipped[item.cat] = item.id;
    if (item.cat === 'theme') applyTheme();
    persist();
    renderShop();
    audio.ui('buy');
    toast(item.name + ' equipped');
  }

  function buyItem(id) {
    var item = itemById(id);
    if (!item) return;
    if (item.cat === 'upgrade') {
      var level = save.upgrades[item.tier] || 0;
      if (level >= item.level) { toast('Already learned'); return; }
      if (item.req && level < item.level - 1) {
        audio.ui('deny');
        toast('Learn the earlier tier first');
        return;
      }
    } else if (owns(id)) {
      equipItem(item);
      return;
    }
    if (save.energy < item.cost) {
      audio.ui('deny');
      toast('Not enough dream energy \u2014 finish a dream first');
      return;
    }
    save.energy -= item.cost;
    if (!owns(id)) save.owned.push(id);
    if (item.cat === 'upgrade') {
      save.upgrades[item.tier] = item.level;
    } else {
      save.equipped[item.cat] = item.id;
      if (item.cat === 'theme') applyTheme();
    }
    persist();
    refreshEnergy();
    renderShop();
    populateDreamCard();
    audio.ui('buy');
    toast(item.cat === 'upgrade' ? item.name + ' learned' : item.name + ' equipped');
  }

  function openForge() {
    if (state.mode === 'play') return;
    audio.unlock();
    audio.ui('click');
    if (!state.shopCat) state.shopCat = 'companion';
    refreshEnergy();
    renderShop();
    showOverlay('shop');
  }

  function openSettings() {
    audio.unlock();
    audio.ui('click');
    updateSoundUI();
    showOverlay('settings');
  }

  function openHow() {
    audio.unlock();
    audio.ui('click');
    showOverlay('how');
  }

  function resetProgress() {
    var btn = $('btn-reset');
    var now = Date.now();
    if (now - resetArmed < 6000) {
      resetArmed = 0;
      save = defaultSave();
      persist();
      state.selected = 0;
      state.mapWorld = 0;
      state.mapLevel = 0;
      state.intensity = 1;
      applyTheme();
      audio.setMusicVol(save.settings.music);
      audio.setSfxVol(save.settings.sfx);
      audio.setMuted(save.settings.muted);
      updateSoundUI();
      refreshTouchUI();
      refreshEnergy();
      populateDreamCard();
      renderShop();
      if (state.mode === 'map') populateMap();
      if (btn) { btn.textContent = 'Erase'; btn.classList.remove('armed'); }
      toast('Dream record erased. A clean slate.');
      audio.ui('back');
    } else {
      resetArmed = now;
      if (btn) { btn.textContent = 'Erase everything?'; btn.classList.add('armed'); }
      window.setTimeout(function () {
        if (resetArmed && Date.now() - resetArmed >= 5800) {
          resetArmed = 0;
          var b = $('btn-reset');
          if (b) { b.textContent = 'Erase'; b.classList.remove('armed'); }
        }
      }, 6200);
    }
  }

  /* ---------------------------------------------------------------- */
  /*  Pointer / orb interaction                                        */
  /* ---------------------------------------------------------------- */
  function menuHitTest(x, y) {
    var L = menuOrbLayout();
    var best = -1, bestD = Infinity;
    for (var i = 0; i < L.orbs.length; i++) {
      var o = L.orbs[i];
      var d = Math.sqrt((x - o.x) * (x - o.x) + (y - o.y) * (y - o.y));
      if (d < o.r * 1.7 && d < bestD) { bestD = d; best = i; }
    }
    return best;
  }

  function selectScreenOrbs() {
    var L = selectOrbLayout();
    var M = menuOrbLayout();
    var e = easeInOutCubic(state.selectEase);
    var out = [];
    for (var i = 0; i < 4; i++) {
      out.push({
        x: lerp(M.orbs[i].x, L.orbs[i].x, e),
        y: lerp(M.orbs[i].y, L.orbs[i].y, e),
        r: lerp(M.orbs[i].r, L.orbs[i].r * (i === state.selected ? 1.12 : 0.86), e)
      });
    }
    return out;
  }

  function selectHitTest(x, y) {
    var orbs = selectScreenOrbs();
    var best = -1, bestD = Infinity;
    for (var i = 0; i < orbs.length; i++) {
      var o = orbs[i];
      var d = Math.sqrt((x - o.x) * (x - o.x) + (y - o.y) * (y - o.y));
      if (d < o.r * 1.65 && d < bestD) { bestD = d; best = i; }
    }
    return best;
  }

  function updateHover() {
    if (ui.overlay || (state.mode !== 'menu' && state.mode !== 'select')) {
      state.hoverOrb = -1;
      canvas.style.cursor = 'default';
      return;
    }
    var hit = state.mode === 'select' ? selectHitTest(pointer.x, pointer.y) : menuHitTest(pointer.x, pointer.y);
    if (hit !== state.hoverOrb) {
      state.hoverOrb = hit;
      canvas.style.cursor = hit >= 0 ? 'pointer' : 'default';
    }
  }

  function handleTap(x, y) {
    if (ui.overlay) return;
    if (state.mode === 'menu') {
      var mi = menuHitTest(x, y);
      if (mi >= 0) {
        state.selected = mi;
        audio.unlock();
        audio.ui('start');
        flashScreen();
        goSelect(mi);
      }
    } else if (state.mode === 'select') {
      var si = selectHitTest(x, y);
      if (si >= 0) selectDream(si, true);
    }
  }

  /* ---------------------------------------------------------------- */
  /*  Keyboard                                                         */
  /* ---------------------------------------------------------------- */
  function orientationNeedsPortrait() {
    return IS_TOUCH && innerHeight < 560 && innerWidth > innerHeight;
  }

  function guardOrientation() {
    if (orientationNeedsPortrait() && state.mode === 'play' && !state.paused) pauseGame();
  }

  function resultsAdvance() {
    var r = state.results;
    if (!r) return;
    if (r.canNext) startRun(r.worldIndex, r.intensity, r.nextIndex);
    else if (r.cleared) goMap(r.worldIndex, r.levelIndex);
    else startRun(r.worldIndex, r.intensity, r.levelIndex);
  }

  function handleEscape() {
    if (ui.overlay) { closeOverlay(); return; }
    if (state.paused) { resumeGame(); return; }
    if (state.mode === 'play') { pauseGame(); return; }
    if (state.mode === 'map') { goSelect(state.selected); return; }
    if (state.mode === 'select') { goMenu(); return; }
    if (state.mode === 'results') {
      var r = state.results;
      if (r) goMap(r.worldIndex, r.levelIndex);
      else goSelect(state.selected);
      return;
    }
  }

  function onKeyDown(e) {
    var tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    var k = e.code;
    if (e.repeat) {
      if (state.mode === 'play' && KEY_LANE[k] !== undefined) e.preventDefault();
      return;
    }
    if (k === 'KeyM') {
      e.preventDefault();
      toggleMute();
      return;
    }
    if (k === 'Escape') {
      e.preventDefault();
      handleEscape();
      return;
    }
    if ((k === 'Enter' || k === 'Space') && tag === 'BUTTON') return;

    if (state.mode === 'play') {
      if (k === 'KeyP') {
        e.preventDefault();
        if (state.paused) resumeGame(); else pauseGame();
        return;
      }
      if (state.paused) {
        if (k === 'Enter' || k === 'Space') { e.preventDefault(); resumeGame(); }
        return;
      }
      if (k === 'Space') {
        e.preventDefault();
        tryStrike();
        return;
      }
      var lane = KEY_LANE[k];
      if (lane !== undefined) {
        e.preventDefault();
        pressLane(lane);
      }
      return;
    }

    if (ui.overlay) return;

    if (state.mode === 'menu') {
      if (k === 'Enter' || k === 'Space') {
        e.preventDefault();
        audio.unlock();
        audio.ui('start');
        flashScreen();
        goSelect(state.selected);
      }
      return;
    }

    if (state.mode === 'select') {
      if (k === 'ArrowLeft' || k === 'KeyA') { e.preventDefault(); cycleDream(-1); }
      else if (k === 'ArrowRight' || k === 'KeyD') { e.preventDefault(); cycleDream(1); }
      else if (k === 'ArrowUp' || k === 'KeyW') { e.preventDefault(); setIntensity(state.intensity + 1); }
      else if (k === 'ArrowDown' || k === 'KeyS') { e.preventDefault(); setIntensity(state.intensity - 1); }
      else if (k === 'Enter' || k === 'Space') { e.preventDefault(); goMap(state.selected, defaultLevelFor(WORLDS[state.selected].id)); }
      else if (/^Digit[1-4]$/.test(k)) { e.preventDefault(); selectDream(parseInt(k.slice(5), 10) - 1, false); }
      return;
    }

    if (state.mode === 'map') {
      if (k === 'ArrowLeft' || k === 'KeyA') { e.preventDefault(); setMapLevel(state.mapLevel - 1); }
      else if (k === 'ArrowRight' || k === 'KeyD') { e.preventDefault(); setMapLevel(state.mapLevel + 1); }
      else if (k === 'ArrowUp' || k === 'KeyW') { e.preventDefault(); setMapWorld(state.mapWorld - 1); }
      else if (k === 'ArrowDown' || k === 'KeyS') { e.preventDefault(); setMapWorld(state.mapWorld + 1); }
      else if (k === 'Enter' || k === 'Space') { e.preventDefault(); startCurrentLevel(); }
      else if (/^Digit[1-3]$/.test(k)) { e.preventDefault(); setMapLevel(parseInt(k.slice(5), 10) - 1); }
      return;
    }

    if (state.mode === 'results') {
      if (k === 'Enter' || k === 'Space') {
        e.preventDefault();
        resultsAdvance();
      } else if (k === 'KeyR') {
        e.preventDefault();
        var rr = state.results;
        if (rr) startRun(rr.worldIndex, rr.intensity, rr.levelIndex);
      }
    }
  }

  /* ---------------------------------------------------------------- */
  /*  Wiring                                                           */
  /* ---------------------------------------------------------------- */
  function wireUI() {
    on($('btn-play'), 'click', function () {
      audio.unlock();
      audio.ui('start');
      flashScreen();
      goSelect(state.selected);
    });
    on($('btn-back-menu'), 'click', function () { audio.ui('back'); goMenu(); });
    on($('btn-enter-dream'), 'click', function () {
      audio.unlock();
      goMap(state.selected, defaultLevelFor(WORLDS[state.selected].id));
    });
    on($('btn-map-menu'), 'click', function () {
      goMap(state.selected, defaultLevelFor(WORLDS[state.selected].id));
    });
    on($('btn-map-back'), 'click', function () { audio.ui('back'); goSelect(state.selected); });
    on($('btn-forge-map'), 'click', openForge);
    on($('map-tabs'), 'click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('button[data-world]') : null;
      if (b) setMapWorld(Number(b.getAttribute('data-world')));
    });
    on($('map-nodes'), 'click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('button[data-level]') : null;
      if (b) {
        setMapLevel(Number(b.getAttribute('data-level')));
        if (b.blur) b.blur();
      }
    });
    on($('map-intensity'), 'click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('button[data-intensity]') : null;
      if (!b) return;
      state.intensity = clamp(Number(b.getAttribute('data-intensity')), 0, 2);
      audio.ui('click');
      populateLevelCard();
    });
    on($('btn-start-level'), 'click', function () { audio.ui('click'); startCurrentLevel(); });
    on($('intensity-picker'), 'click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('button[data-intensity]') : null;
      if (b) setIntensity(Number(b.getAttribute('data-intensity')));
    });
    on($('btn-forge-menu'), 'click', openForge);
    on($('btn-forge-select'), 'click', openForge);
    on($('btn-how'), 'click', openHow);
    on($('btn-settings-menu'), 'click', openSettings);
    on($('btn-mute-menu'), 'click', toggleMute);
    on($('btn-pause'), 'click', pauseGame);
    on($('btn-strike'), 'click', tryStrike);
    on($('btn-strike-touch'), 'click', tryStrike);

    on($('btn-resume'), 'click', resumeGame);
    on($('btn-restart'), 'click', function () {
      audio.ui('click');
      var li = run ? run.levelIndex : state.mapLevel;
      startRun(state.mapWorld, state.intensity, li);
    });
    on($('btn-pause-map'), 'click', function () { audio.ui('back'); goMap(state.mapWorld, run ? run.levelIndex : state.mapLevel); });
    on($('btn-pause-select'), 'click', function () { audio.ui('back'); goSelect(state.selected); });
    on($('btn-pause-menu'), 'click', function () { audio.ui('back'); goMenu(); });

    on($('btn-res-next'), 'click', function () { audio.ui('click'); resultsAdvance(); });
    on($('btn-res-retry'), 'click', function () {
      audio.ui('click');
      var r = state.results;
      if (r) startRun(r.worldIndex, r.intensity, r.levelIndex);
    });
    on($('btn-res-map'), 'click', function () {
      audio.ui('back');
      var r = state.results;
      if (r) goMap(r.worldIndex, r.levelIndex); else goMap(state.selected, 0);
    });
    on($('btn-res-menu'), 'click', function () { audio.ui('back'); goMenu(); });

    on($('btn-shop-close'), 'click', function () { audio.ui('back'); hideOverlays(); });
    on($('shop-tabs'), 'click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('button[data-cat]') : null;
      if (!b) return;
      state.shopCat = b.getAttribute('data-cat');
      audio.ui('click');
      renderShop();
    });
    on($('shop-grid'), 'click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('button[data-buy]') : null;
      if (b) buyItem(b.getAttribute('data-buy'));
    });

    on($('btn-settings-close'), 'click', function () { audio.ui('back'); hideOverlays(); });
    on($('vol-music'), 'input', function () {
      save.settings.music = clamp(Number(this.value) / 100, 0, 1);
      audio.setMusicVol(save.settings.music);
      $('out-music').textContent = String(Math.round(save.settings.music * 100));
      persistSoon();
    });
    on($('vol-sfx'), 'input', function () {
      save.settings.sfx = clamp(Number(this.value) / 100, 0, 1);
      audio.setSfxVol(save.settings.sfx);
      $('out-sfx').textContent = String(Math.round(save.settings.sfx * 100));
      persistSoon();
    });
    on($('toggle-mute'), 'click', toggleMute);
    on($('toggle-motion'), 'click', function () {
      save.settings.gentle = !save.settings.gentle;
      updateSoundUI();
      persist();
      audio.ui('click');
      toast(save.settings.gentle ? 'Gentle motion on' : 'Gentle motion off');
    });
    on($('toggle-touch'), 'click', function () {
      save.settings.touch = !save.settings.touch;
      updateSoundUI();
      refreshTouchUI();
      persist();
      audio.ui('click');
      toast(save.settings.touch ? 'On-screen pad on' : 'On-screen pad off');
    });
    on($('btn-reset'), 'click', resetProgress);

    on($('btn-how-close'), 'click', function () { audio.ui('back'); hideOverlays(); });
    on($('btn-how-ok'), 'click', function () { audio.ui('back'); hideOverlays(); });

    /* right-click is deliberately quiet: no browser menu, no accidental taps */
    on(document, 'contextmenu', function (e) { e.preventDefault(); });
    on(document, 'auxclick', function (e) { if (e.button === 2) e.preventDefault(); });
    on(document, 'mousedown', function (e) { if (e.button === 2) e.preventDefault(); });

    /* canvas pointer */
    on(canvas, 'pointerdown', function (e) {
      if (e.button !== 0) return;
      audio.unlock();
      drag.active = true;
      drag.x = e.clientX;
      drag.y = e.clientY;
      drag.startX = e.clientX;
      drag.startY = e.clientY;
      drag.moved = false;
      drag.t = performance.now();
      if (e.pointerType !== 'mouse') e.preventDefault();
    });
    on(canvas, 'pointermove', function (e) {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.inside = true;
      if (drag.active && state.mode === 'select' && !ui.overlay) {
        var dx = e.clientX - drag.x;
        if (Math.abs(dx) > 52) {
          cycleDream(dx < 0 ? 1 : -1);
          drag.x = e.clientX;
          drag.moved = true;
        }
      }
      updateHover();
    });
    on(canvas, 'pointerup', function (e) {
      if (!drag.active) return;
      var dist = Math.sqrt((e.clientX - drag.startX) * (e.clientX - drag.startX) + (e.clientY - drag.startY) * (e.clientY - drag.startY));
      var quick = performance.now() - drag.t < 800;
      drag.active = false;
      if (!drag.moved && dist < 22 && quick) handleTap(e.clientX, e.clientY);
    });
    on(canvas, 'pointerleave', function () {
      pointer.inside = false;
      drag.active = false;
      state.hoverOrb = -1;
      canvas.style.cursor = 'default';
    });
    on(canvas, 'pointercancel', function () { drag.active = false; });
    on(canvas, 'wheel', function (e) {
      if (state.mode === 'select' && !ui.overlay) {
        e.preventDefault();
        cycleDream(e.deltaY > 0 ? 1 : -1);
      }
    }, { passive: false });

    /* touch pads */
    var pads = document.querySelectorAll('.pad');
    for (var i = 0; i < pads.length; i++) {
      (function (pad) {
        var lane = Number(pad.getAttribute('data-lane'));
        on(pad, 'pointerdown', function (e) {
          if (e.button !== 0) return;
          e.preventDefault();
          audio.unlock();
          pad.classList.add('active');
          pressLane(lane);
        });
        on(pad, 'pointerup', function () { pad.classList.remove('active'); });
        on(pad, 'pointercancel', function () { pad.classList.remove('active'); });
        on(pad, 'pointerleave', function () { pad.classList.remove('active'); });
      })(pads[i]);
    }

    on(document, 'keydown', onKeyDown);
    on(document, 'pointerdown', wakeAudio, true);
    on(document, 'keydown', wakeAudio, true);

    var resizeTimer = 0;
    on(window, 'resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () {
        resizeCanvas();
        updateHover();
        guardOrientation();
      }, 120);
    });
    on(window, 'orientationchange', function () {
      window.setTimeout(function () { resizeCanvas(); updateHover(); guardOrientation(); }, 260);
    });

    on(document, 'visibilitychange', function () {
      if (document.hidden && state.mode === 'play' && !state.paused) pauseGame();
    });

    window.addEventListener('error', function (e) {
      console.error('Synesthesia error:', e.message || e);
    });
  }

  /* ---------------------------------------------------------------- */
  /*  Boot                                                             */
  /* ---------------------------------------------------------------- */
  function boot() {
    if (!sc) {
      document.body.innerHTML = '<div style="position:fixed;inset:0;display:grid;place-items:center;background:#05040f;color:#f3efff;font:16px system-ui;padding:24px;text-align:center">This dream needs a browser with canvas support.</div>';
      return;
    }
    try { document.body.classList.toggle('touch-mode', touchEnabled()); } catch (e) {}
    applyTheme();
    updateSoundUI();
    refreshEnergy();
    populateDreamCard();
    state.mapWorld = state.selected;
    state.mapLevel = defaultLevelFor(WORLDS[state.mapWorld].id);
    resizeCanvas();
    wireUI();
    showGameUI();
    hideGameUI();
    state.mode = 'menu';
    showOnlyScreen('menu');
    refreshTouchUI();
    startLoop();
    window.setTimeout(function () {
      if (!audioAwake) {
        var note = $('audio-note');
        if (note) note.classList.remove('gone');
      }
    }, 400);
  }

  /* A tiny read-only handle for curious players and automated smoke tests. */
  try {
    window.__syn = {
      get mode() { return state.mode; },
      get run() { return run; },
      get chart() { return chart; },
      get state() { return state; },
      get save() { return save; },
      get audio() { return audio; },
      get level() { return run ? run.level : getLevel(WORLDS[state.mapWorld].id, state.mapLevel); },
      get combat() { return run ? run.combat : null; },
      press: pressLane,
      start: startRun,
      startLevel: startCurrentLevel,
      map: goMap,
      strike: tryStrike,
      touch: touchEnabled,
      populateMap: populateMap,
      tick: function (dt) { try { tick(clamp(dt || (1 / 60), 0.001, 0.06)); } catch (e) { console.error(e); } },
      render: render,
      time: function () { return runTimeNow(); },
      resize: resizeCanvas
    };
  } catch (e) {}

  try {
    boot();
  } catch (err) {
    console.error('Synesthesia failed to start:', err);
    var shell = document.createElement('div');
    shell.setAttribute('style', 'position:fixed;inset:0;display:grid;place-items:center;background:#05040f;color:#f3efff;font:15px system-ui;padding:24px;text-align:center;z-index:999');
    shell.innerHTML = '<div><h1 style="font-family:Georgia,serif;font-weight:400;letter-spacing:.2em;font-size:28px">SYNESTHESIA</h1><p style="opacity:.6;max-width:40ch;margin:12px auto">The dream could not start in this browser. Try reloading, or open the file in a current version of Chrome, Edge, Firefox, or Safari.</p></div>';
    document.body.appendChild(shell);
  }

})();
