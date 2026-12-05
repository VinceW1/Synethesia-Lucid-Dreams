/* ══════════════════════════════════════════════════════════════════════════
   GEAR — earned by rank, never bought. Every piece is a real stat change:
   the weapon changes the trail your slashes leave, the armour changes how a
   broken ward is paid for, the charm changes what a kill gives back.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var U = window.SYN.U;

  var KEY = 'syn.lucid.gear.v1';
  var SLOTS = ['weapon', 'armour', 'charm'];
  var SLOT_NAMES = { weapon: 'Weapon', armour: 'Armour', charm: 'Charm' };

  /* The starting kit is deliberately neutral: it must not change the balance
     of Enemy I that was tuned in Step 1. */
  var STARTER = { weapon: 'ironblade', armour: 'moatplate', charm: 'tallow' };

  var ITEMS = {
    ironblade: {
      id: 'ironblade', name: 'Dented Longsword', slot: 'weapon', rank: 'F-',
      dmg: 1, trail: '#cfc7b4', trailName: 'dull iron', sparks: 0,
      desc: 'Notched, faithful, and older than the bridge.'
    },
    gloopsteel: {
      id: 'gloopsteel', name: 'Gloopsteel Edge', slot: 'weapon', rank: 'F',
      dmg: 1.08, trail: '#7de3c3', trailName: 'moat-glass', sparks: 1,
      desc: 'Quenched in moat-water. Still faintly sticky.'
    },
    fangblade: {
      id: 'fangblade', name: 'Goblin-Fang Sabre', slot: 'weapon', rank: 'F+',
      dmg: 1.16, trail: '#dff27a', trailName: 'fang-fire', sparks: 2,
      desc: 'A goblin fang lashed to a knight’s broken guard.'
    },
    moatplate: {
      id: 'moatplate', name: 'Moat-Rust Plate', slot: 'armour', rank: 'F-',
      guard: 0, cut: 0,
      desc: 'Rust holds it together. Mostly.'
    },
    moatgreave: {
      id: 'moatgreave', name: 'Moat-Knight’s Greave', slot: 'armour', rank: 'F',
      guard: 2, cut: 1,
      desc: 'A greave from the drowned knight. It remembers being stepped on.'
    },
    ambushleathers: {
      id: 'ambushleathers', name: 'Ambush Leathers', slot: 'armour', rank: 'F+',
      guard: 1, cut: 2,
      desc: 'Scavenged straps. Light enough to flinch first.'
    },
    tallow: {
      id: 'tallow', name: 'Tallow Charm', slot: 'charm', rank: 'F-',
      energy: 0, mana: 0, mult: 0,
      desc: 'A candle stub that smells of the waking room.'
    },
    splinterglass: {
      id: 'splinterglass', name: 'Splinterglass Charm', slot: 'charm', rank: 'F',
      energy: 4, mana: 2, mult: 0,
      desc: 'A bead of crystal from a slime’s heart. It hums when a splinter dies.'
    },
    skarntooth: {
      id: 'skarntooth', name: 'Skarn’s Tooth', slot: 'charm', rank: 'F+',
      energy: 2, mana: 1, mult: .08,
      desc: 'Knotted on a gut string. It clacks when a pack is near.'
    }
  };

  function blank() {
    return {
      owned: { ironblade: 1, moatplate: 1, tallow: 1 },
      equipped: { weapon: STARTER.weapon, armour: STARTER.armour, charm: STARTER.charm },
      clears: {},
      best: {}
    };
  }

  function merge(stored) {
    var state = blank();
    if (!stored || typeof stored !== 'object') return state;
    if (stored.owned && typeof stored.owned === 'object') {
      for (var id in stored.owned) if (stored.owned[id] && ITEMS[id]) state.owned[id] = 1;
    }
    if (stored.equipped && typeof stored.equipped === 'object') {
      for (var s = 0; s < SLOTS.length; s++) {
        var slot = SLOTS[s];
        var id2 = stored.equipped[slot];
        if (ITEMS[id2] && ITEMS[id2].slot === slot && state.owned[id2]) state.equipped[slot] = id2;
      }
    }
    if (stored.clears && typeof stored.clears === 'object') {
      for (var e in stored.clears) {
        var n = Number(stored.clears[e]);
        if (isFinite(n) && n > 0) state.clears[e] = Math.floor(n);
      }
    }
    if (stored.best && typeof stored.best === 'object') {
      for (var b in stored.best) {
        var rec = stored.best[b];
        if (rec && typeof rec === 'object') {
          state.best[b] = {
            score: Number(rec.score) || 0,
            accuracy: Number(rec.accuracy) || 0,
            grade: typeof rec.grade === 'string' ? rec.grade : 'E'
          };
        }
      }
    }
    return state;
  }

  var state = merge(U.storage.get(KEY, null));

  function save() { U.storage.set(KEY, state); }
  function item(id) { return ITEMS[id] || null; }
  function owns(id) { return !!state.owned[id]; }

  function loadout() {
    var out = {};
    for (var i = 0; i < SLOTS.length; i++) {
      var slot = SLOTS[i];
      out[slot] = ITEMS[state.equipped[slot]] || ITEMS[STARTER[slot]];
    }
    return out;
  }

  function stats() {
    var l = loadout();
    return {
      dmg: l.weapon.dmg || 1,
      trail: l.weapon.trail,
      trailName: l.weapon.trailName,
      sparks: l.weapon.sparks || 0,
      guard: l.armour.guard || 0,
      cut: l.armour.cut || 0,
      energy: l.charm.energy || 0,
      mana: l.charm.mana || 0,
      mult: l.charm.mult || 0
    };
  }

  function equip(id) {
    var it = ITEMS[id];
    if (!it || !owns(id)) return null;
    state.equipped[it.slot] = id;
    save();
    return it;
  }

  function award(encounter) {
    if (!encounter || !encounter.drops) return null;
    for (var i = 0; i < encounter.drops.length; i++) {
      var id = encounter.drops[i];
      if (ITEMS[id] && !owns(id)) {
        state.owned[id] = 1;
        save();
        return ITEMS[id];
      }
    }
    return null;
  }

  function markCleared(encounterId, score, accuracy, grade) {
    if (!encounterId) return;
    /* A returning Step 1 save may only exist as a legacy dream-id best. Seed
       the clear count and comparison from that record before writing, so a
       lower first clear cannot erase a better old score. */
    var current = progress(encounterId);
    state.clears[encounterId] = Math.max(state.clears[encounterId] || 0, current.clears || 0) + 1;
    var prev = current.best || state.best[encounterId];
    if (!prev || score > prev.score) {
      state.best[encounterId] = {
        score: Math.round(score || 0),
        accuracy: Number(accuracy) || 0,
        grade: grade || 'E'
      };
    }
    save();
  }

  function progress(encounterId) {
    var clears = state.clears[encounterId] || 0;
    var best = state.best[encounterId] || null;
    /* Step 1 stored the moat best under the dream id, before encounter ids
       existed. Merge it even when a newer local record exists: a lower first
       clear must never hide a higher returning-player best. */
    if (encounterId === 'gloop') {
      var legacy = U.storage.get('syn.lucid.best.v1', null);
      var rec = legacy && legacy.darkknight;
      if (rec && typeof rec === 'object') {
        var old = {
          score: Number(rec.score) || 0,
          accuracy: Number(rec.accuracy) || 0,
          grade: typeof rec.grade === 'string' ? rec.grade : 'E'
        };
        if (!best || old.score > best.score ||
            (old.score === best.score && old.accuracy > best.accuracy)) {
          best = old;
        }
        clears = Math.max(clears, 1);
      }
    }
    return { clears: clears, best: best };
  }

  function ownedItems() {
    var out = [];
    for (var i = 0; i < SLOTS.length; i++) {
      var slot = SLOTS[i];
      for (var id in ITEMS) {
        if (ITEMS[id].slot === slot && owns(id)) out.push(ITEMS[id]);
      }
    }
    return out;
  }

  function itemsFor(slot) {
    var out = [];
    for (var id in ITEMS) if (ITEMS[id].slot === slot && owns(id)) out.push(ITEMS[id]);
    out.sort(function (a, b) {
      var ai = (window.SYN.Enemies ? window.SYN.Enemies.rankIndex(a.rank) : 0);
      var bi = (window.SYN.Enemies ? window.SYN.Enemies.rankIndex(b.rank) : 0);
      return ai - bi;
    });
    return out;
  }

  function rankClass(rank) {
    return 'rank-' + String(rank || 'F').replace('+', 'plus').replace('-', 'minus').toLowerCase();
  }

  function effectText(it) {
    if (!it) return '';
    if (it.slot === 'weapon') {
      var pct = Math.round(((it.dmg || 1) - 1) * 100);
      return (pct > 0 ? '+' + pct + '% slash damage · ' : '') + (it.trailName || 'dull') + ' trail';
    }
    if (it.slot === 'armour') {
      var bits = [];
      if (it.guard) bits.push('+' + it.guard + ' ward per block');
      if (it.cut) bits.push('−' + it.cut + ' energy on unguarded hits');
      return bits.length ? bits.join(' · ') : 'No ward bonus';
    }
    var parts = [];
    if (it.energy) parts.push('+' + it.energy + ' energy on a kill');
    if (it.mana) parts.push('+' + it.mana + ' mana per block');
    if (it.mult) parts.push('+' + Math.round(it.mult * 100) + '% loot growth');
    return parts.length ? parts.join(' · ') : 'No charm bonus';
  }

  window.SYN.Gear = {
    SLOTS: SLOTS,
    SLOT_NAMES: SLOT_NAMES,
    STARTER: STARTER,
    ITEMS: ITEMS,
    item: item,
    owns: owns,
    loadout: loadout,
    stats: stats,
    equip: equip,
    award: award,
    markCleared: markCleared,
    progress: progress,
    ownedItems: ownedItems,
    itemsFor: itemsFor,
    rankClass: rankClass,
    effectText: effectText
  };
})();
