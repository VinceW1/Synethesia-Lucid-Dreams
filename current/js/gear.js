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
    choirbone: {
      id: 'choirbone', name: 'Choirbone Longblade', slot: 'weapon', rank: 'F+',
      dmg: 1.22, trail: '#bcd8ff', trailName: 'choir-light', sparks: 3,
      desc: 'A femur of the nave, ground thin enough to ring when it cuts.'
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
    requiemmail: {
      id: 'requiemmail', name: 'Requiem Mail', slot: 'armour', rank: 'F+',
      guard: 2, cut: 2,
      desc: 'Choir-iron, cold to the touch. It hums the note it died on.'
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
    },
    hymntooth: {
      id: 'hymntooth', name: 'Hymn Tooth', slot: 'charm', rank: 'F+',
      energy: 3, mana: 3, mult: .1,
      desc: 'A molar that still holds a note. Two voices answer when you strike.'
    },
    widowfang: {
      id: 'widowfang', name: 'Widowfang Needle', slot: 'weapon', rank: 'E-',
      dmg: 1.28, trail: '#d99bff', trailName: 'silk-glow', sparks: 3,
      desc: 'A spinneret ground to a point. It leaves a thread in the air.'
    },
    silkvest: {
      id: 'silkvest', name: 'Silk-Weave Vest', slot: 'armour', rank: 'E-',
      guard: 2, cut: 3,
      desc: 'Woven from the bell bridge itself. Lighter than it has any right to be.'
    },
    webcharm: {
      id: 'webcharm', name: 'Bell-Web Charm', slot: 'charm', rank: 'E-',
      energy: 6, mana: 3, mult: .12,
      desc: 'A bead of web that rings when two beats arrive together.'
    },
    bellhammer: {
      id: 'bellhammer', name: 'Verger’s Bell-Hammer', slot: 'weapon', rank: 'E',
      dmg: 1.34, trail: '#e8c07a', trailName: 'bell-iron', sparks: 4,
      desc: 'The clapper, still warm. Every swing rings twice.'
    },
    vergerplate: {
      id: 'vergerplate', name: 'Verger Plate', slot: 'armour', rank: 'E',
      guard: 4, cut: 3,
      desc: 'A bell’s mouth cut open and strapped across the chest.'
    },
    tollbell: {
      id: 'tollbell', name: 'Toll Bell', slot: 'charm', rank: 'E',
      energy: 4, mana: 6, mult: .14,
      desc: 'It tolls once for every guard that falls. You are the only one who hears it.'
    },
    mirroredge: {
      id: 'mirroredge', name: 'Mirrorglass Edge', slot: 'weapon', rank: 'E+',
      dmg: 1.4, trail: '#bfeaff', trailName: 'mirrorlight', sparks: 4,
      desc: 'A blade of glass that shows the blow before it lands.'
    },
    glassguard: {
      id: 'glassguard', name: 'Glasshall Guard', slot: 'armour', rank: 'E+',
      guard: 3, cut: 4,
      desc: 'A pauldron of mirror-steel. It reflects the wearer, never the enemy.'
    },
    reflectcharm: {
      id: 'reflectcharm', name: 'Reflection Charm', slot: 'charm', rank: 'E+',
      energy: 5, mana: 5, mult: .16,
      desc: 'A shard that answers every strike with a smaller, brighter copy.'
    },
    thornlance: {
      id: 'thornlance', name: 'Briar Lance', slot: 'weapon', rank: 'D-',
      dmg: 1.46, trail: '#c7e08a', trailName: 'thorn-green', sparks: 5,
      desc: 'A stag’s antler, cut at the root and still growing.'
    },
    barkmail: {
      id: 'barkmail', name: 'Thistle-Bark Mail', slot: 'armour', rank: 'D-',
      guard: 2, cut: 5,
      desc: 'Living bark. It flinches before you do.'
    },
    antlercharm: {
      id: 'antlercharm', name: 'Antler Charm', slot: 'charm', rank: 'D-',
      energy: 8, mana: 4, mult: .18,
      desc: 'Three points for three steps. The fourth point is a breath.'
    },
    wispblade: {
      id: 'wispblade', name: 'Wispblade', slot: 'weapon', rank: 'D',
      dmg: 1.52, trail: '#9ff2e2', trailName: 'fen-light', sparks: 5,
      desc: 'A blade of cold lantern-light. It hums between the beats.'
    },
    fogwrap: {
      id: 'fogwrap', name: 'Fen Fog Wrap', slot: 'armour', rank: 'D',
      guard: 5, cut: 4,
      desc: 'A cloak of drowned mist. Blows arrive late and leave early.'
    },
    lanterncharm: {
      id: 'lanterncharm', name: 'Wraith Lantern', slot: 'charm', rank: 'D',
      energy: 5, mana: 7, mult: .2,
      desc: 'A little light that keeps half-time. Do not look at it too long.'
    },
    tideblade: {
      id: 'tideblade', name: 'Undertow Sabre', slot: 'weapon', rank: 'D+',
      dmg: 1.58, trail: '#bde8ff', trailName: 'deepwater', sparks: 6,
      desc: 'Forged in a flooded court. It cuts in two directions at once.'
    },
    courtmail: {
      id: 'courtmail', name: 'Drowned Court Mail', slot: 'armour', rank: 'D+',
      guard: 4, cut: 6,
      desc: 'Mother-of-pearl plate. It rings like a distant ballroom.'
    },
    pearlcharm: {
      id: 'pearlcharm', name: 'Court Pearl', slot: 'charm', rank: 'D+',
      energy: 7, mana: 6, mult: .22,
      desc: 'The Duchess’s last pearl. It remembers every bow.'
    },
    oathblade: {
      id: 'oathblade', name: 'Oathgate Greatblade', slot: 'weapon', rank: 'C-',
      dmg: 1.66, trail: '#ffd9a0', trailName: 'oathfire', sparks: 7,
      desc: 'The warden’s sword. It is heavier than the promise that made it.'
    },
    oathplate: {
      id: 'oathplate', name: 'Oathbound Plate', slot: 'armour', rank: 'C-',
      guard: 6, cut: 6,
      desc: 'The gate’s own iron. It has never once been set down.'
    },
    oathseal: {
      id: 'oathseal', name: 'Last Oath Seal', slot: 'charm', rank: 'C-',
      energy: 9, mana: 8, mult: .28,
      desc: 'A seal with no name on it. It answers to whoever is still standing.'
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
