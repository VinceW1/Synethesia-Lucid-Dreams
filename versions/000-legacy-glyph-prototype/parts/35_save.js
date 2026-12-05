/* ==========================================================================
   SAVE STATE
   ========================================================================== */
  var SAVE_KEY = 'synesthesia.lucid.save.v1';

  function defaultSave() {
    return {
      energy: 0,
      best: {},
      levels: {},
      owned: ['wisp', 'comet', 'aurora'],
      equipped: { companion: 'wisp', effect: 'comet', theme: 'aurora' },
      upgrades: { grace: 0, affinity: 0, current: 0 },
      settings: { music: 0.62, sfx: 0.8, muted: false, gentle: false, touch: !!IS_TOUCH },
      runs: 0,
      createdAt: Date.now()
    };
  }

  function findWorld(worldId) {
    for (var i = 0; i < WORLDS.length; i++) if (WORLDS[i].id === worldId) return { world: WORLDS[i], index: i };
    return null;
  }

  function readSave() {
    var base = defaultSave();
    var raw = null;
    try { raw = window.localStorage.getItem(SAVE_KEY); } catch (e) { raw = null; }
    if (!raw) return base;
    var p = null;
    try { p = JSON.parse(raw); } catch (e) { return base; }
    if (!p || typeof p !== 'object') return base;

    var e = Number(p.energy);
    base.energy = isFinite(e) && e > 0 ? Math.min(99999999, Math.floor(e)) : 0;

    if (Array.isArray(p.owned)) {
      for (var i = 0; i < p.owned.length; i++) {
        if (typeof p.owned[i] === 'string' && !base.owned.includes(p.owned[i])) base.owned.push(p.owned[i]);
      }
    }
    base.owned = base.owned.filter(function (id) {
      for (var j = 0; j < SHOP_ITEMS.length; j++) if (SHOP_ITEMS[j].id === id) return true;
      return false;
    });
    var freebies = ['wisp', 'comet', 'aurora'];
    for (var k = 0; k < freebies.length; k++) {
      if (!base.owned.includes(freebies[k])) base.owned.push(freebies[k]);
    }

    var eq = p.equipped && typeof p.equipped === 'object' ? p.equipped : {};
    ['companion', 'effect', 'theme'].forEach(function (slot) {
      var id = eq[slot];
      if (typeof id === 'string' && base.owned.includes(id)) {
        for (var j = 0; j < SHOP_ITEMS.length; j++) {
          if (SHOP_ITEMS[j].id === id && SHOP_ITEMS[j].cat === slot) base.equipped[slot] = id;
        }
      }
    });

    var up = p.upgrades && typeof p.upgrades === 'object' ? p.upgrades : {};
    base.upgrades.grace = clamp(Math.floor(Number(up.grace) || 0), 0, 3);
    base.upgrades.affinity = clamp(Math.floor(Number(up.affinity) || 0), 0, 2);
    base.upgrades.current = clamp(Math.floor(Number(up.current) || 0), 0, 1);

    var st = p.settings && typeof p.settings === 'object' ? p.settings : {};
    base.settings.music = clamp(Number(st.music), 0, 1);
    if (!isFinite(base.settings.music)) base.settings.music = 0.62;
    base.settings.sfx = clamp(Number(st.sfx), 0, 1);
    if (!isFinite(base.settings.sfx)) base.settings.sfx = 0.8;
    base.settings.muted = !!st.muted;
    base.settings.gentle = !!st.gentle;
    base.settings.touch = typeof st.touch === 'boolean' ? st.touch : !!IS_TOUCH;

    if (p.best && typeof p.best === 'object') {
      Object.keys(p.best).forEach(function (key) {
        var b = p.best[key];
        var worldId = key.split('|')[0];
        if (!findWorld(worldId)) return;
        if (b && typeof b === 'object' && isFinite(Number(b.score))) {
          base.best[key] = {
            score: Math.max(0, Math.floor(Number(b.score))),
            accuracy: clamp(Number(b.accuracy) || 0, 0, 100),
            maxCombo: Math.max(0, Math.floor(Number(b.maxCombo) || 0)),
            grade: typeof b.grade === 'string' ? b.grade.slice(0, 1) : 'C'
          };
        }
      });
    }

    if (p.levels && typeof p.levels === 'object') {
      Object.keys(p.levels).forEach(function (key) {
        var parts = key.split('|');
        var found = findWorld(parts[0]);
        var li = Number(parts[1]);
        if (!found || !LEVELS[found.world.id] || !isFinite(li) || li < 0 || li > 2) return;
        var r = p.levels[key];
        if (!r || typeof r !== 'object') return;
        var stars = clamp(Math.floor(Number(r.stars) || 0), 0, 3);
        var cleared = !!r.cleared;
        if (!cleared) stars = 0;
        base.levels[key] = {
          cleared: cleared,
          victory: !!r.victory,
          score: Math.max(0, Math.floor(Number(r.score) || 0)),
          accuracy: clamp(Number(r.accuracy) || 0, 0, 100),
          maxCombo: Math.max(0, Math.floor(Number(r.maxCombo) || 0)),
          grade: typeof r.grade === 'string' ? r.grade.slice(0, 1) : 'C',
          stars: stars,
          intensity: clamp(Math.floor(Number(r.intensity) || 0), 0, 2)
        };
      });
    }

    /* Older saves had a per-world best. Promote those to chapter one. */
    if (!p.levels && !Object.keys(base.levels).length) {
      WORLDS.forEach(function (w) {
        var b = base.best[w.id + '|lucid'];
        if (b) {
          base.levels[w.id + '|0'] = {
            cleared: true, victory: false, score: b.score, accuracy: b.accuracy,
            maxCombo: b.maxCombo, grade: b.grade, stars: levelStarsFor(true, false, b.accuracy),
            intensity: 1
          };
        }
      });
    }

    base.runs = Math.max(0, Math.floor(Number(p.runs) || 0));
    return base;
  }

  var save = readSave();

  function persist() {
    try { window.localStorage.setItem(SAVE_KEY, JSON.stringify(save)); }
    catch (e) { /* private mode / storage full: the game still works in memory */ }
  }

  function bestKey(worldId, intensityIndex) {
    return worldId + '|' + INTENSITIES[intensityIndex].id;
  }
  function getBest(worldId, intensityIndex) {
    return save.best[bestKey(worldId, intensityIndex)] || null;
  }

  function levelKey(worldId, levelIndex) { return worldId + '|' + levelIndex; }

  function getLevel(worldId, levelIndex) {
    var list = LEVELS[worldId];
    if (!list) return null;
    return list[clamp(levelIndex | 0, 0, list.length - 1)] || null;
  }

  function getLevelResult(worldId, levelIndex) {
    return save.levels[levelKey(worldId, levelIndex)] || null;
  }

  function isLevelUnlocked(worldId, levelIndex) {
    if (levelIndex <= 0) return true;
    var prev = getLevelResult(worldId, levelIndex - 1);
    return !!(prev && prev.cleared);
  }

  function levelStarsFor(cleared, victory, accuracy) {
    if (!cleared) return 0;
    var stars = 1;
    if (accuracy >= 85) stars++;
    if (victory || accuracy >= 95) stars++;
    return Math.min(3, stars);
  }

  function worldProgress(worldId) {
    var list = LEVELS[worldId] || [];
    var cleared = 0, stars = 0, victory = false;
    for (var i = 0; i < list.length; i++) {
      var r = getLevelResult(worldId, i);
      if (r && r.cleared) cleared++;
      if (r && r.stars) stars += r.stars;
      if (r && r.victory) victory = true;
    }
    return { cleared: cleared, total: list.length, stars: stars, maxStars: list.length * 3, victory: victory };
  }

  function overallProgress() {
    var out = { cleared: 0, total: 0, stars: 0, maxStars: 0, victory: false };
    WORLDS.forEach(function (w) {
      var p = worldProgress(w.id);
      out.cleared += p.cleared;
      out.total += p.total;
      out.stars += p.stars;
      out.maxStars += p.maxStars;
      if (p.victory) out.victory = true;
    });
    return out;
  }

  function recordLevelResult(worldId, levelIndex, rec) {
    var key = levelKey(worldId, levelIndex);
    var prev = save.levels[key] || null;
    var next = {
      cleared: !!(rec.cleared || (prev && prev.cleared)),
      victory: !!(rec.victory || (prev && prev.victory)),
      score: Math.max(rec.score || 0, prev ? prev.score : 0),
      accuracy: Math.max(rec.accuracy || 0, prev ? prev.accuracy : 0),
      maxCombo: Math.max(rec.maxCombo || 0, prev ? prev.maxCombo : 0),
      grade: rec.grade || (prev ? prev.grade : 'C'),
      stars: Math.max(rec.stars || 0, prev ? prev.stars : 0),
      intensity: prev && prev.score > (rec.score || 0) ? prev.intensity : rec.intensity
    };
    save.levels[key] = next;
    return { record: next, previous: prev };
  }

  function owns(id) { return save.owned.indexOf(id) >= 0; }

  function applyTheme() {
    var theme = THEMES[save.equipped.theme] || THEMES.aurora;
    var root = document.documentElement;
    root.style.setProperty('--accent', theme.accent);
    root.style.setProperty('--accent-2', theme.accent2);
    root.style.setProperty('--accent-3', theme.spark);
  }

  function graceMs() { return save.upgrades.grace * 8; }

  /* audio settings are applied by the audio engine after boot */
