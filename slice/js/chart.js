/* ══════════════════════════════════════════════════════════════════════════
   CHART — the authored battle rhythm. Everything is measured in beats so a
   single BPM clock drives notes, animation, judgment and the music.

   One timeline builder, several authored charts. Enemy I's chart is byte-for-
   byte the Step 1 chart; Enemy II layers fast ambush pairs and pack voices on
   the same judgment windows.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var U = window.SYN.U;

  var LANES = {
    U: { id: 'U', key: 'w', angle: -Math.PI / 2, name: 'Up', color: '#f3c37f', deep: '#8e663a', glyph: '↑' },
    D: { id: 'D', key: 's', angle: Math.PI / 2, name: 'Down', color: '#b493ff', deep: '#5d4890', glyph: '↓' },
    L: { id: 'L', key: 'a', angle: Math.PI, name: 'Left', color: '#ff4d6d', deep: '#8f2338', glyph: '←' },
    R: { id: 'R', key: 'd', angle: 0, name: 'Right', color: '#6fe0ff', deep: '#2a708b', glyph: '→' }
  };
  var LANE_ORDER = ['U', 'D', 'L', 'R'];

  var WINDOWS = [
    { id: 'perfect', name: 'Perfect', ms: 55, weight: 1, score: 300, damage: 115 },
    { id: 'good', name: 'Good', ms: 110, weight: .72, score: 160, damage: 68 },
    { id: 'nice', name: 'Nice', ms: 165, weight: .42, score: 80, damage: 34 }
  ];
  var MISS = { id: 'miss', name: 'Miss', ms: 190, weight: 0, score: 0, damage: 0 };

  /* ── Enemy I · Sir Gloop (Step 1, unchanged) ─────────────────────────── */
  var DEFENSE_PATTERNS = [
    [
      { t: 4, l: 'L' }, { t: 5, l: 'R' }, { t: 6, l: 'U' }, { t: 7, l: 'D' },
      { t: 8, l: 'L' }, { t: 9, l: 'R' }, { t: 10, l: 'U' }, { t: 11, l: 'D' },
      { t: 12.5, l: 'U' }, { t: 13.5, l: 'D' }, { t: 14.5, l: 'L', accent: true }
    ],
    [
      { t: 4, l: 'L' }, { t: 4.5, l: 'R' }, { t: 5.5, l: 'U' }, { t: 6.5, l: 'D' },
      { t: 7.5, l: 'LR' }, { t: 8.5, l: 'U' }, { t: 9.5, l: 'D' }, { t: 10.5, l: 'L' },
      { t: 11.5, l: 'R' }, { t: 12.5, l: 'UD' }, { t: 14, l: 'L' }, { t: 15, l: 'R', accent: true }
    ],
    [
      { t: 4, l: 'L' }, { t: 4.5, l: 'U' }, { t: 5, l: 'R' }, { t: 5.5, l: 'D' },
      { t: 6.5, l: 'LR' }, { t: 7.5, l: 'U' }, { t: 8, l: 'D' }, { t: 8.5, l: 'UD' },
      { t: 9.5, l: 'L' }, { t: 10.5, l: 'R' }, { t: 11, l: 'LD' }, { t: 12, l: 'RU' },
      { t: 13, l: 'L' }, { t: 14, l: 'D' }, { t: 15, l: 'U', accent: true }
    ]
  ];

  var ATTACK_PATTERNS = [
    [
      { t: 4, l: 'U' }, { t: 4.5, l: 'D' }, { t: 5.5, l: 'L' }, { t: 6.5, l: 'R' },
      { t: 7.5, l: 'U' }, { t: 8.5, l: 'D' }, { t: 9.5, l: 'L' }, { t: 10.5, l: 'R' },
      { t: 11.5, l: 'U' }, { t: 12.5, l: 'D' }, { t: 13.5, l: 'L' }, { t: 14.5, l: 'R', accent: true }
    ],
    [
      { t: 4, l: 'U' }, { t: 4.5, l: 'L' }, { t: 5, l: 'D' }, { t: 5.5, l: 'R' },
      { t: 6.5, l: 'UD' }, { t: 7.5, l: 'L' }, { t: 8, l: 'R' }, { t: 8.5, l: 'LR' },
      { t: 9.5, l: 'U' }, { t: 10, l: 'D' }, { t: 10.5, l: 'UD' }, { t: 11.5, l: 'L' },
      { t: 12.5, l: 'R' }, { t: 13.5, l: 'LR' }, { t: 14.5, l: 'D', accent: true }
    ],
    [
      { t: 4, l: 'U' }, { t: 4.5, l: 'D' }, { t: 5, l: 'L' }, { t: 5.5, l: 'R' },
      { t: 6.5, l: 'LD' }, { t: 7, l: 'RU' }, { t: 7.5, l: 'U' }, { t: 8.5, l: 'D' },
      { t: 9, l: 'LR' }, { t: 10, l: 'U' }, { t: 10.5, l: 'D' }, { t: 11, l: 'UD' },
      { t: 12, l: 'L' }, { t: 12.5, l: 'R' }, { t: 13.5, l: 'LR' }, { t: 14.5, l: 'UD', accent: true }
    ]
  ];

  /* ── Enemy II · Skarn's Pack ───────────────────────────────────────────
     `w` names which goblin throws the beat: 0 Skarn, 1 Nib, 2 Krag. The
     renderer re-maps a dead goblin's beats onto a living packmate so the
     authored timing survives the kill. `ambush` marks the fast pairs. */
  var GOBLIN_DEFENSE_PATTERNS = [
    [
      { t: 4, l: 'L', w: 1 }, { t: 5, l: 'R', w: 2 }, { t: 6, l: 'U', w: 0 }, { t: 7, l: 'D', w: 1 },
      { t: 8, l: 'L', w: 2 }, { t: 9, l: 'R', w: 0 }, { t: 10, l: 'U', w: 1 }, { t: 11, l: 'D', w: 2 },
      { t: 12.5, l: 'UD', w: 0 },
      { t: 14, l: 'L', w: 1, ambush: true }, { t: 14.5, l: 'R', w: 1, ambush: true },
      { t: 15.5, l: 'U', w: 0, accent: true }
    ],
    [
      { t: 4, l: 'L', w: 1 }, { t: 4.5, l: 'R', w: 2 }, { t: 5.5, l: 'U', w: 0 }, { t: 6.5, l: 'D', w: 1 },
      { t: 7, l: 'LR', w: 2 }, { t: 8, l: 'U', w: 0 }, { t: 8.5, l: 'D', w: 1 },
      { t: 9.5, l: 'L', w: 2 }, { t: 10.5, l: 'R', w: 0 }, { t: 11, l: 'UD', w: 1 },
      { t: 12.5, l: 'L', w: 2, ambush: true }, { t: 13, l: 'R', w: 2, ambush: true },
      { t: 14.5, l: 'UD', w: 0 }, { t: 15.5, l: 'R', w: 1, accent: true }
    ],
    [
      { t: 4, l: 'L', w: 1 }, { t: 4.5, l: 'U', w: 2 }, { t: 5, l: 'D', w: 0 }, { t: 5.5, l: 'R', w: 1 },
      { t: 6, l: 'LD', w: 2 }, { t: 6.5, l: 'RU', w: 0 }, { t: 7.5, l: 'L', w: 1 },
      { t: 8, l: 'R', w: 2, ambush: true }, { t: 8.5, l: 'U', w: 2, ambush: true },
      { t: 9.5, l: 'D', w: 1 }, { t: 10, l: 'L', w: 0 }, { t: 10.5, l: 'UD', w: 2 },
      { t: 11.5, l: 'R', w: 1, ambush: true }, { t: 12, l: 'L', w: 1, ambush: true },
      { t: 13, l: 'U', w: 0 }, { t: 13.5, l: 'D', w: 2 }, { t: 14, l: 'LR', w: 1 },
      { t: 15, l: 'U', w: 0, accent: true }
    ]
  ];

  /* The pack answers differently from the slime: paired call-and-response
     in tier 0, a scattershot ring in tier 1, and the chief's descending
     answer in tier 2. Same 16-beat section, different hands. */
  var GOBLIN_ATTACK_PATTERNS = [
    [
      { t: 4, l: 'L' }, { t: 4.5, l: 'R' }, { t: 5.5, l: 'U' }, { t: 6, l: 'D' },
      { t: 7, l: 'L' }, { t: 7.5, l: 'R' }, { t: 8.5, l: 'U' }, { t: 9, l: 'D' },
      { t: 10, l: 'LR' }, { t: 11, l: 'UD' },
      { t: 12.5, l: 'L' }, { t: 13, l: 'R' }, { t: 14, l: 'U' }, { t: 15, l: 'D', accent: true }
    ],
    [
      { t: 4, l: 'U' }, { t: 4.5, l: 'R' }, { t: 5.5, l: 'D' }, { t: 6, l: 'L' },
      { t: 7, l: 'UR' }, { t: 8, l: 'DL' }, { t: 9, l: 'U' }, { t: 9.5, l: 'R' },
      { t: 10, l: 'D' }, { t: 10.5, l: 'L' },
      { t: 11.5, l: 'LR' }, { t: 12.5, l: 'UD' },
      { t: 14, l: 'R' }, { t: 15, l: 'U', accent: true }
    ],
    [
      { t: 4, l: 'D' }, { t: 4.5, l: 'U' }, { t: 5, l: 'R' }, { t: 5.5, l: 'L' },
      { t: 6.5, l: 'DR' }, { t: 7, l: 'UL' }, { t: 8, l: 'D' }, { t: 8.5, l: 'R' },
      { t: 9, l: 'U' }, { t: 9.5, l: 'L' },
      { t: 10.5, l: 'UD' }, { t: 11, l: 'LR' },
      { t: 12, l: 'D' }, { t: 12.5, l: 'R' }, { t: 13.5, l: 'U' }, { t: 14, l: 'L' },
      { t: 15, l: 'UD', accent: true }
    ]
  ];

  var DEF_APPROACH = [1.55, 1.35, 1.18];
  var ATK_APPROACH = [1.3, 1.08, .93];
  var GOBLIN_DEF_APPROACH = [1.4, 1.18, 1.02];
  var GOBLIN_ATK_APPROACH = [1.12, .96, .84];

  var CHARTS = {
    slime: {
      defense: DEFENSE_PATTERNS,
      attack: ATTACK_PATTERNS,
      defApproach: DEF_APPROACH,
      atkApproach: ATK_APPROACH
    },
    goblins: {
      defense: GOBLIN_DEFENSE_PATTERNS,
      attack: GOBLIN_ATTACK_PATTERNS,
      defApproach: GOBLIN_DEF_APPROACH,
      atkApproach: GOBLIN_ATK_APPROACH
    }
  };

  function buildTimeline(opts) {
    opts = opts || {};
    var chart = CHARTS[opts.chart] || CHARTS.slime;
    var cycles = opts.cycles || 16;
    var sections = [{ index: 0, type: 'intro', start: 0, len: 4, tier: 0, cycle: -1 }];
    var cursor = 4;
    for (var c = 0; c < cycles; c++) {
      var tier = Math.min(2, c);
      sections.push({ index: sections.length, type: 'defense', start: cursor, len: 16, tier: tier, cycle: c });
      cursor += 16;
      sections.push({ index: sections.length, type: 'attack', start: cursor, len: 16, tier: tier, cycle: c });
      cursor += 16;
    }
    sections.push({ index: sections.length, type: 'outro', start: cursor, len: 8, tier: 2, cycle: cycles });
    cursor += 8;

    var notes = [];
    for (var i = 1; i < sections.length - 1; i++) {
      var sec = sections[i];
      var pat = sec.type === 'defense' ? chart.defense[sec.tier] : chart.attack[sec.tier];
      var approach = sec.type === 'defense' ? chart.defApproach[sec.tier] : chart.atkApproach[sec.tier];
      for (var p = 0; p < pat.length; p++) {
        var step = pat[p];
        var noteApproach = step.ambush ? approach * .88 : approach;
        for (var k = 0; k < step.l.length; k++) {
          var lane = step.l.charAt(k);
          notes.push({
            beat: sec.start + step.t,
            lane: lane,
            kind: sec.type,
            approach: noteApproach,
            accent: !!step.accent,
            ambush: !!step.ambush,
            who: step.w == null ? 0 : (step.w + k) % 3,
            section: sec.index,
            tier: sec.tier,
            noteId: 'n' + notes.length
          });
        }
      }
    }
    notes.sort(function (a, b) {
      if (a.beat !== b.beat) return a.beat - b.beat;
      return LANE_ORDER.indexOf(a.lane) - LANE_ORDER.indexOf(b.lane);
    });
    for (var n = 0; n < notes.length; n++) notes[n].index = n;

    return {
      bpm: opts.bpm || 112,
      chart: opts.chart || 'slime',
      sections: sections,
      notes: notes,
      totalBeats: cursor,
      cycles: cycles
    };
  }

  function sectionAtBeat(timeline, beat) {
    var sections = timeline.sections;
    for (var i = sections.length - 1; i >= 0; i--) {
      if (beat >= sections[i].start) return sections[i];
    }
    return sections[0];
  }

  function judgeOffset(deltaMs) {
    var abs = Math.abs(deltaMs);
    for (var i = 0; i < WINDOWS.length; i++) {
      if (abs <= WINDOWS[i].ms) return WINDOWS[i];
    }
    return null;
  }

  function accuracy(counts) {
    var total = 0;
    var weighted = 0;
    var keys = ['perfect', 'good', 'nice', 'miss'];
    for (var i = 0; i < keys.length; i++) {
      var c = counts[keys[i]] || 0;
      total += c;
      var w = keys[i] === 'miss' ? 0 : WINDOWS.find(function (win) { return win.id === keys[i]; }).weight;
      weighted += c * w;
    }
    return total ? weighted / total * 100 : 100;
  }

  function grade(acc, misses) {
    if (acc >= 97 && misses === 0) return 'S';
    if (acc >= 93) return 'A';
    if (acc >= 84) return 'B';
    if (acc >= 72) return 'C';
    if (acc >= 58) return 'D';
    return 'E';
  }

  function stars(acc, win) {
    if (!win) return 0;
    if (acc >= 92) return 3;
    if (acc >= 78) return 2;
    return 1;
  }

  function laneForDirection(dx, dy) {
    if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 'L' : 'R';
    return dy < 0 ? 'U' : 'D';
  }

  window.SYN.Chart = {
    LANES: LANES,
    LANE_ORDER: LANE_ORDER,
    WINDOWS: WINDOWS,
    MISS: MISS,
    CHARTS: CHARTS,
    DEFENSE_PATTERNS: DEFENSE_PATTERNS,
    ATTACK_PATTERNS: ATTACK_PATTERNS,
    GOBLIN_DEFENSE_PATTERNS: GOBLIN_DEFENSE_PATTERNS,
    GOBLIN_ATTACK_PATTERNS: GOBLIN_ATTACK_PATTERNS,
    buildTimeline: buildTimeline,
    sectionAtBeat: sectionAtBeat,
    judgeOffset: judgeOffset,
    accuracy: accuracy,
    grade: grade,
    stars: stars,
    laneForDirection: laneForDirection
  };
})();
