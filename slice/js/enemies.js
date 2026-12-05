/* ══════════════════════════════════════════════════════════════════════════
   ENEMIES — the authored roster of the Dark Knight route. Each entry is
   content on top of the same rhythm engine: its own chart, tempo, model,
   behaviour language, rank, spoils and failure voice.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* The full rank ladder the route is designed around. The first slice uses
     only the bottom rungs; the rest exist so later enemies have a place to go. */
  var RANKS = [
    'F-', 'F', 'F+', 'E-', 'E', 'E+', 'D-', 'D', 'D+',
    'C-', 'C', 'C+', 'B-', 'B', 'B+', 'A-', 'A', 'A+',
    'S-', 'S', 'S+', 'SS-', 'SS', 'SS+', 'SSR-', 'SSR', 'SSR+'
  ];

  var ENEMIES = [
    {
      id: 'gloop', dreamId: 'darkknight', index: 1, rank: 'F-', tier: 0,
      name: 'Sir Gloop', bossName: 'Sir Gloop', title: 'the Moat Knight',
      encounterName: 'Sir Gloop, the Moat Knight',
      kicker: 'Moonlit ruin', model: 'slime', chart: 'slime',
      bpm: 112, bossHp: 1400, shield: .8,
      splitHp: [200, 150],
      splits: true,
      splitLabels: ['Whole', 'Split I', 'Split II'],
      shieldLabel: 'Shielded · −20%', shieldPct: 20,
      shieldHint: 'Splinters hold the core', splitHint: 'splits at 50% & 25%',
      coreHeld: 'CORE HELD BY SPLINTERS',
      minionName: 'Gloopling', minionWord: 'Gloopling',
      introTitle: 'SIR GLOOP', introSub: 'The Moat Knight rises. Read the ring.',
      introSfx: 'bossLine',
      defenseSub: 'Block the four sides. Build Defence and Mana.',
      attackSub: 'The slime is open. Answer in kind.',
      failTitle: '“Rest now, little flame.”',
      failSub: 'Sir Gloop bows. The dream will keep your place.',
      winTitle: 'DREAM CLEARED',
      winSub: 'The moat goes still. Sir Gloop salutes with a dented helm.',
      resumeSub: '60 lucid energy. The splinters still hold their ground.',
      gate: 'the moat',
      routeBlurb: 'The moat gate. A slime knight who ate the last of the water.',
      drops: ['gloopsteel', 'moatgreave', 'splinterglass'],
      gradeNotes: {
        S: 'You were lucid the whole time. The knight bows to the dreamer.',
        A: 'The moat knight kneels. Your timing never wavered.',
        B: 'A brave and mortal victory. The slime will remember it.',
        C: 'You held the bridge. Barely, but you held it.',
        D: 'The dream carried you through. Next time, lead the way.',
        E: 'You woke in the moat. The dream saved your place.'
      }
    },
    {
      id: 'goblins', dreamId: 'darkknight', index: 2, rank: 'F', tier: 1,
      name: "Skarn's Pack", bossName: 'Skarn', title: 'chief of the toll',
      encounterName: "Skarn's Pack, the Bridge Toll",
      kicker: 'The goblin toll', model: 'goblin', chart: 'goblins',
      bpm: 126, audioVariant: 'goblins', bossHp: 1600, shield: .7,
      lackeys: [
        { name: 'Nib', label: 'Nib' },
        { name: 'Krag', label: 'Krag' }
      ],
      lackeyHp: 330,
      shieldLabel: 'Pack guard · −30%', shieldPct: 30,
      shieldHint: 'The pack guards the chief', splitHint: 'Pack down · Skarn exposed',
      coreHeld: 'CHIEF HELD BY THE PACK',
      minionWord: 'Goblin',
      introTitle: "SKARN'S PACK", introSub: 'Three goblins hold the bridge. Read the fast pair.',
      introSfx: 'goblinLine',
      defenseSub: 'The pack closes. Fast pairs come from the same hand.',
      attackSub: 'The pack scatters. Answer before they regroup.',
      failTitle: '“Toll’s paid, dreamer.”',
      failSub: "Skarn's pack melts into the fog. The bridge keeps your place.",
      winTitle: 'THE TOLL IS BROKEN',
      winSub: "Skarn's blade falls. The road beyond the bridge is quiet.",
      resumeSub: '60 lucid energy. The chief is still standing, but the pack is thinner.',
      gate: 'the toll road',
      routeBlurb: 'Three goblins, one stolen bridge, and a habit of striking twice.',
      resourceTip: 'Ward charge absorbs broken blocks. Mana at 100 unleashes the Lucent Wave.',
      drops: ['fangblade', 'ambushleathers', 'skarntooth'],
      gradeNotes: {
        S: 'Three against one, and not one of them touched the beat you kept.',
        A: 'The toll is broken. The pack will tell this story badly.',
        B: 'You paid in precision, not blood. The bridge is yours.',
        C: 'You held the planks together. The goblins scattered anyway.',
        D: 'The dream dragged you across. The road remembers the crossing.',
        E: 'You woke at the toll-house. The bridge kept your place.'
      }
    },
    {
      id: 'skeleton', dreamId: 'darkknight', index: 3, rank: 'F+', tier: 2,
      name: 'The Bone Choir', title: 'a shape in the fog',
      encounterName: 'The Bone Choir',
      kicker: 'Beyond the toll', model: 'bone', chart: 'bone',
      bpm: 118, locked: true, shadow: true,
      routeBlurb: 'Two voices, two directions at once. The fog has not learned its face yet.',
      lockNote: 'The Bone Choir is still a shadow. The road bends into fog.',
      drops: []
    }
  ];

  function byId(id) {
    for (var i = 0; i < ENEMIES.length; i++) if (ENEMIES[i].id === id) return ENEMIES[i];
    return null;
  }

  function routeFor(dreamId) {
    var out = [];
    for (var i = 0; i < ENEMIES.length; i++) {
      if (ENEMIES[i].dreamId === dreamId) out.push(ENEMIES[i]);
    }
    out.sort(function (a, b) { return a.index - b.index; });
    return out;
  }

  function forDream(dreamId) {
    var route = routeFor(dreamId);
    for (var i = 0; i < route.length; i++) if (!route[i].locked) return route[i];
    return route[0] || null;
  }

  function rankIndex(rank) {
    var i = RANKS.indexOf(rank);
    return i < 0 ? 0 : i;
  }

  window.SYN = window.SYN || {};
  window.SYN.Enemies = {
    RANKS: RANKS,
    LIST: ENEMIES,
    byId: byId,
    routeFor: routeFor,
    forDream: forDream,
    rankIndex: rankIndex
  };
})();
