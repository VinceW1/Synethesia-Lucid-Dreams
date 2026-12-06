/* ══════════════════════════════════════════════════════════════════════════
   CHART — the authored battle rhythm. Everything is measured in beats so a
   single BPM clock drives notes, animation, judgment and the music.

   One timeline builder, several authored charts. Enemy I is deliberately
   single-lane at every tier; Enemy II adds ambush pairs and pack voices,
   Enemy III chords and antiphonal turns. Enemies IV–X each get their own
   rhythmic signature (web, toll, reflection, pounce, drift, undertow, oath).
   Every chart shares the same windows — and never asks for more than two
   simultaneous lanes, because two fingers is a chord and three is a cramp.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var LANES = {
    U: { id: 'U', key: 'w', angle: -Math.PI / 2, name: 'Up', color: '#f3c37f' },
    D: { id: 'D', key: 's', angle: Math.PI / 2, name: 'Down', color: '#b493ff' },
    L: { id: 'L', key: 'a', angle: Math.PI, name: 'Left', color: '#ff4d6d' },
    R: { id: 'R', key: 'd', angle: 0, name: 'Right', color: '#6fe0ff' }
  };
  var LANE_ORDER = ['U', 'D', 'L', 'R'];

  /* Windows are deliberately a touch wider than the first slice: a beat you
     can see is a beat you can hit, and the target rings now light up for the
     whole window. Catch radius and auto-miss both read MISS.ms, so a press
     is never accepted after the note has already been failed. */
  var WINDOWS = [
    { id: 'perfect', name: 'Perfect', ms: 60, weight: 1, score: 300, damage: 115 },
    { id: 'good', name: 'Good', ms: 120, weight: .72, score: 160, damage: 68 },
    { id: 'nice', name: 'Nice', ms: 180, weight: .42, score: 80, damage: 34 }
  ];
  var MISS = { id: 'miss', name: 'Miss', ms: 205, weight: 0, score: 0, damage: 0 };

  /* Two hands, two lanes. A third simultaneous lane is never authored and is
     stripped by `limitChords` if a future chart forgets. */
  var MAX_CHORD = 2;

  /* The rank ladder buys forgiveness. F− opens the whole ring; each rank up
     narrows it, and the last tiers are the ones the ladder is named for.
     These multiply the windows and the catch radius alike, so what you see
     closing is exactly what you can hit. */
  var RANK_WINDOW = [1.35, 1.2, 1.08];
  function windowScaleFor(tier) {
    var t = isFinite(tier) ? Math.max(0, tier | 0) : 0;
    if (t < RANK_WINDOW.length) return RANK_WINDOW[t];
    return Math.max(.72, 1 - (t - (RANK_WINDOW.length - 1)) * .02);
  }

  /* ── Enemy I · Sir Gloop ────────────────────────────────────────────────
     The first fight teaches the ring. Every tier is still one lane at a
     time: the slime never asks a new hand to read two directions at once.
     Density rises with the tier, and the splinters add their own beats.
     Chords are reserved for the pack and the choir. */
  var DEFENSE_PATTERNS = [
    [
      { t: 4, l: 'L' }, { t: 6, l: 'R' }, { t: 8, l: 'U' },
      { t: 10, l: 'D' }, { t: 12, l: 'L' }, { t: 14, l: 'R', accent: true }
    ],
    [
      { t: 4, l: 'L' }, { t: 5.5, l: 'R' }, { t: 7, l: 'U' }, { t: 8.5, l: 'D' },
      { t: 10, l: 'L' }, { t: 11.5, l: 'R' }, { t: 13, l: 'U' }, { t: 14.5, l: 'D', accent: true }
    ],
    [
      { t: 4, l: 'L' }, { t: 5, l: 'R' }, { t: 6.5, l: 'U' }, { t: 7.5, l: 'D' },
      { t: 9, l: 'L' }, { t: 10, l: 'R' }, { t: 11.5, l: 'U' }, { t: 12.5, l: 'D' },
      { t: 14, l: 'L' }, { t: 15, l: 'R', accent: true }
    ]
  ];

  var ATTACK_PATTERNS = [
    [
      { t: 4, l: 'U' }, { t: 6, l: 'D' }, { t: 8, l: 'L' },
      { t: 10, l: 'R' }, { t: 12, l: 'U' }, { t: 14, l: 'D', accent: true }
    ],
    [
      { t: 4, l: 'U' }, { t: 5.5, l: 'L' }, { t: 7, l: 'D' }, { t: 8.5, l: 'R' },
      { t: 10, l: 'U' }, { t: 11.5, l: 'L' }, { t: 13, l: 'D' }, { t: 14.5, l: 'R', accent: true }
    ],
    [
      { t: 4, l: 'U' }, { t: 5, l: 'D' }, { t: 6.5, l: 'L' }, { t: 7.5, l: 'R' },
      { t: 9, l: 'U' }, { t: 10, l: 'D' }, { t: 11.5, l: 'L' }, { t: 12.5, l: 'R' },
      { t: 14, l: 'U' }, { t: 15, l: 'D', accent: true }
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
      { t: 12.5, l: 'U', w: 0 },
      { t: 14, l: 'L', w: 1, ambush: true }, { t: 14.5, l: 'R', w: 1, ambush: true },
      { t: 15.5, l: 'U', w: 0, accent: true }
    ],
    [
      { t: 4, l: 'L', w: 1 }, { t: 4.5, l: 'R', w: 2 }, { t: 5.5, l: 'U', w: 0 }, { t: 6.5, l: 'D', w: 1 },
      { t: 7, l: 'L', w: 2 }, { t: 8, l: 'U', w: 0 }, { t: 8.5, l: 'D', w: 1 },
      { t: 9.5, l: 'L', w: 2 }, { t: 10.5, l: 'R', w: 0 }, { t: 11, l: 'D', w: 1 },
      { t: 12.5, l: 'L', w: 2, ambush: true }, { t: 13, l: 'R', w: 2, ambush: true },
      { t: 14.5, l: 'U', w: 0 }, { t: 15.5, l: 'R', w: 1, accent: true }
    ],
    [
      { t: 4, l: 'L', w: 1 }, { t: 4.5, l: 'U', w: 2 }, { t: 5, l: 'D', w: 0 }, { t: 5.5, l: 'R', w: 1 },
      { t: 6, l: 'L', w: 2 }, { t: 6.5, l: 'R', w: 0 }, { t: 7.5, l: 'L', w: 1 },
      { t: 8, l: 'R', w: 2, ambush: true }, { t: 8.5, l: 'U', w: 2, ambush: true },
      { t: 9.5, l: 'D', w: 1 }, { t: 10, l: 'L', w: 0 }, { t: 10.5, l: 'U', w: 2 },
      { t: 11.5, l: 'R', w: 1, ambush: true }, { t: 12, l: 'L', w: 1, ambush: true },
      { t: 13, l: 'U', w: 0 }, { t: 13.5, l: 'D', w: 2 }, { t: 14, l: 'L', w: 1 },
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
      { t: 10, l: 'L' }, { t: 11, l: 'U' },
      { t: 12.5, l: 'L' }, { t: 13, l: 'R' }, { t: 14, l: 'U' }, { t: 15, l: 'D', accent: true }
    ],
    [
      { t: 4, l: 'U' }, { t: 4.5, l: 'R' }, { t: 5.5, l: 'D' }, { t: 6, l: 'L' },
      { t: 7, l: 'U' }, { t: 8, l: 'D' }, { t: 9, l: 'U' }, { t: 9.5, l: 'R' },
      { t: 10, l: 'D' }, { t: 10.5, l: 'L' },
      { t: 11.5, l: 'L' }, { t: 12.5, l: 'U' },
      { t: 14, l: 'R' }, { t: 15, l: 'U', accent: true }
    ],
    [
      { t: 4, l: 'D' }, { t: 4.5, l: 'U' }, { t: 5, l: 'R' }, { t: 5.5, l: 'L' },
      { t: 6.5, l: 'D' }, { t: 7, l: 'U' }, { t: 8, l: 'D' }, { t: 8.5, l: 'R' },
      { t: 9, l: 'U' }, { t: 9.5, l: 'L' },
      { t: 10.5, l: 'U' }, { t: 11, l: 'L' },
      { t: 12, l: 'D' }, { t: 12.5, l: 'R' }, { t: 13.5, l: 'U' }, { t: 14, l: 'L' },
      { t: 15, l: 'U', accent: true }
    ]
  ];

  /* ── Enemy III · The Bone Choir ────────────────────────────────────────
     Two voices answer each other. Chords are simultaneous lanes (`LR`),
     and the third tier adds antiphonal runs that turn the hand around.
     The choir has no pack to hide behind: every note is aimed at the
     dreamer, so its approach is slower than the goblins'. */
  var BONE_DEFENSE_PATTERNS = [
    [
      { t: 4, l: 'L' }, { t: 5, l: 'R' }, { t: 6, l: 'U' }, { t: 7, l: 'D' },
      { t: 8, l: 'LR' }, { t: 9, l: 'U' }, { t: 10, l: 'D' }, { t: 11, l: 'L' },
      { t: 12.5, l: 'U' }, { t: 13.5, l: 'D' }, { t: 14.5, l: 'UD', accent: true }
    ],
    [
      { t: 4, l: 'L' }, { t: 4.5, l: 'R' }, { t: 5.5, l: 'U' }, { t: 6, l: 'D' },
      { t: 7, l: 'LR' }, { t: 8, l: 'UD' }, { t: 9, l: 'L' }, { t: 9.5, l: 'R' },
      { t: 10.5, l: 'U' }, { t: 11, l: 'D' }, { t: 12, l: 'LR' }, { t: 13, l: 'UD' },
      { t: 14.5, l: 'L' }, { t: 15, l: 'R', accent: true }
    ],
    [
      { t: 4, l: 'L' }, { t: 4.5, l: 'R' }, { t: 5, l: 'U' }, { t: 5.5, l: 'D' },
      { t: 6.5, l: 'LR' }, { t: 7, l: 'U' }, { t: 8, l: 'L' }, { t: 8.5, l: 'R' },
      { t: 9, l: 'U' }, { t: 9.5, l: 'D' }, { t: 10.5, l: 'L' }, { t: 11, l: 'U' },
      { t: 12, l: 'L' }, { t: 12.5, l: 'R' }, { t: 13, l: 'U' }, { t: 13.5, l: 'D' },
      { t: 14.5, l: 'LD' }, { t: 15, l: 'RU', accent: true }
    ]
  ];

  var BONE_ATTACK_PATTERNS = [
    [
      { t: 4, l: 'U' }, { t: 4.5, l: 'D' }, { t: 5.5, l: 'L' }, { t: 6, l: 'R' },
      { t: 7, l: 'UD' }, { t: 8.5, l: 'L' }, { t: 9.5, l: 'R' }, { t: 10.5, l: 'U' },
      { t: 11.5, l: 'L' }, { t: 12.5, l: 'U' }, { t: 13.5, l: 'D' }, { t: 14.5, l: 'LR', accent: true }
    ],
    [
      { t: 4, l: 'U' }, { t: 4.5, l: 'L' }, { t: 5, l: 'D' }, { t: 5.5, l: 'R' },
      { t: 6.5, l: 'UL' }, { t: 7, l: 'DR' }, { t: 8, l: 'U' }, { t: 8.5, l: 'D' },
      { t: 9.5, l: 'L' }, { t: 10, l: 'R' }, { t: 10.5, l: 'UD' },
      { t: 11.5, l: 'LR' }, { t: 12.5, l: 'U' }, { t: 13, l: 'D' }, { t: 14, l: 'LR' },
      { t: 15, l: 'UD', accent: true }
    ],
    [
      { t: 4, l: 'D' }, { t: 4.5, l: 'U' }, { t: 5, l: 'R' }, { t: 5.5, l: 'L' },
      { t: 6.5, l: 'DR' }, { t: 7, l: 'UL' }, { t: 7.5, l: 'U' }, { t: 8, l: 'D' },
      { t: 9, l: 'LR' }, { t: 9.5, l: 'U' }, { t: 10.5, l: 'R' }, { t: 11, l: 'L' },
      { t: 12, l: 'U' }, { t: 12.5, l: 'D' }, { t: 13, l: 'LR' }, { t: 14, l: 'D' },
      { t: 15, l: 'UL', accent: true }
    ]
  ];

  /* ── Enemy IV · The Bell Widow ─────────────────────────────────────────
     The web answers in mirrors: a lane and its opposite, half a beat apart.
     Her widowlings throw the first pair of every phrase, so the underling
     beats are visually colder and come from the little bodies at her feet. */
  var WIDOW_DEFENSE_PATTERNS = [
    [
      { t: 4, l: 'L', w: 1 }, { t: 4.5, l: 'R', w: 2 }, { t: 6.5, l: 'L', w: 1 }, { t: 7, l: 'R', w: 2 },
      { t: 8.5, l: 'UD' }, { t: 10, l: 'L', w: 1 }, { t: 10.5, l: 'R', w: 2 },
      { t: 12, l: 'UD' }, { t: 13.5, l: 'L' }, { t: 14, l: 'R' }, { t: 15, l: 'UD', accent: true }
    ],
    [
      { t: 4, l: 'L', w: 1 }, { t: 4.5, l: 'R', w: 2 }, { t: 5.5, l: 'U' }, { t: 6, l: 'D' },
      { t: 7, l: 'LR' }, { t: 8.5, l: 'U', w: 1 }, { t: 9, l: 'D', w: 2 },
      { t: 10.5, l: 'LR' }, { t: 11.5, l: 'L', w: 1 }, { t: 12, l: 'R', w: 2 },
      { t: 13, l: 'UD' }, { t: 14, l: 'L' }, { t: 14.5, l: 'R' }, { t: 15, l: 'LR', accent: true }
    ],
    [
      { t: 4, l: 'L', w: 1 }, { t: 4.5, l: 'R', w: 2 }, { t: 5, l: 'U' }, { t: 5.5, l: 'D' },
      { t: 6.5, l: 'LR' }, { t: 7.5, l: 'U', w: 1 }, { t: 8, l: 'D', w: 2 },
      { t: 8.5, l: 'L' }, { t: 9, l: 'R' }, { t: 10, l: 'UD' }, { t: 11, l: 'LR' },
      { t: 12, l: 'U', w: 1 }, { t: 12.5, l: 'D', w: 2 }, { t: 13.5, l: 'LR' },
      { t: 14.5, l: 'UD' }, { t: 15, l: 'LR', accent: true }
    ]
  ];

  var WIDOW_ATTACK_PATTERNS = [
    [
      { t: 4, l: 'U' }, { t: 4.5, l: 'R' }, { t: 6, l: 'D' }, { t: 6.5, l: 'L' },
      { t: 8, l: 'UD' }, { t: 9.5, l: 'L' }, { t: 10, l: 'R' }, { t: 11.5, l: 'UD' },
      { t: 12.5, l: 'U' }, { t: 13, l: 'D' }, { t: 14, l: 'LR' }, { t: 15, l: 'UD', accent: true }
    ],
    [
      { t: 4, l: 'U' }, { t: 4.5, l: 'L' }, { t: 5.5, l: 'D' }, { t: 6, l: 'R' },
      { t: 7, l: 'UD' }, { t: 8.5, l: 'R' }, { t: 9, l: 'D' },
      { t: 10, l: 'L' }, { t: 10.5, l: 'U' }, { t: 11.5, l: 'LR' },
      { t: 12.5, l: 'UD' }, { t: 13.5, l: 'L' }, { t: 14, l: 'R' }, { t: 15, l: 'LR', accent: true }
    ],
    [
      { t: 4, l: 'U' }, { t: 4.5, l: 'L' }, { t: 5, l: 'R' }, { t: 5.5, l: 'D' },
      { t: 6.5, l: 'UD' }, { t: 7, l: 'L' }, { t: 7.5, l: 'R' },
      { t: 8.5, l: 'U' }, { t: 9, l: 'D' }, { t: 10, l: 'LR' }, { t: 11, l: 'UD' },
      { t: 12, l: 'L' }, { t: 12.5, l: 'U' }, { t: 13, l: 'D' }, { t: 13.5, l: 'R' },
      { t: 14.5, l: 'UD' }, { t: 15, l: 'LR', accent: true }
    ]
  ];

  /* ── Enemy V · The Iron Verger ─────────────────────────────────────────
     A bell that walks. Every phrase is struck twice on the same lane, like a
     clapper returning: heavy, patient, impossible to rush. */
  var VERGER_DEFENSE_PATTERNS = [
    [
      { t: 4, l: 'D', w: 1 }, { t: 5, l: 'D', w: 2 }, { t: 7, l: 'U' }, { t: 8, l: 'U' },
      { t: 10, l: 'L', w: 1 }, { t: 11, l: 'L', w: 2 }, { t: 13, l: 'R' }, { t: 14, l: 'R' },
      { t: 15, l: 'UD', accent: true }
    ],
    [
      { t: 4, l: 'D', w: 1 }, { t: 4.75, l: 'D', w: 2 }, { t: 6, l: 'U' }, { t: 6.75, l: 'U' },
      { t: 8, l: 'L', w: 1 }, { t: 9, l: 'L', w: 2 }, { t: 10.5, l: 'R' }, { t: 11.5, l: 'R' },
      { t: 13, l: 'UD' }, { t: 14, l: 'LR' }, { t: 15, l: 'UD', accent: true }
    ],
    [
      { t: 4, l: 'D', w: 1 }, { t: 4.5, l: 'D', w: 2 }, { t: 5.5, l: 'U' }, { t: 6, l: 'U' },
      { t: 7, l: 'L', w: 1 }, { t: 7.5, l: 'L', w: 2 }, { t: 8.5, l: 'R' }, { t: 9, l: 'R' },
      { t: 10.5, l: 'UD' }, { t: 11.5, l: 'LR' }, { t: 12.5, l: 'D', w: 1 }, { t: 13, l: 'D', w: 2 },
      { t: 14, l: 'UD' }, { t: 15, l: 'LR', accent: true }
    ]
  ];

  var VERGER_ATTACK_PATTERNS = [
    [
      { t: 4, l: 'L' }, { t: 5, l: 'L' }, { t: 7, l: 'R' }, { t: 8, l: 'R' },
      { t: 10, l: 'U' }, { t: 11, l: 'U' }, { t: 13, l: 'D' }, { t: 14, l: 'D' },
      { t: 15, l: 'UD', accent: true }
    ],
    [
      { t: 4, l: 'L' }, { t: 4.5, l: 'L' }, { t: 6, l: 'R' }, { t: 6.5, l: 'R' },
      { t: 8, l: 'U' }, { t: 9, l: 'U' }, { t: 10.5, l: 'D' }, { t: 11.5, l: 'D' },
      { t: 13, l: 'LR' }, { t: 14, l: 'UD' }, { t: 15, l: 'LR', accent: true }
    ],
    [
      { t: 4, l: 'L' }, { t: 4.5, l: 'L' }, { t: 5.5, l: 'R' }, { t: 6, l: 'R' },
      { t: 7, l: 'U' }, { t: 7.5, l: 'U' }, { t: 8.5, l: 'D' }, { t: 9, l: 'D' },
      { t: 10.5, l: 'LR' }, { t: 11.5, l: 'UD' }, { t: 12.5, l: 'L' }, { t: 13, l: 'L' },
      { t: 14, l: 'UD' }, { t: 15, l: 'LR', accent: true }
    ]
  ];

  /* ── Enemy VI · The Mirror Knight ──────────────────────────────────────
     The phrase is the mirror: it plays forward, then walks back along the
     same lanes in reverse. Widow mirrors a lane; the Knight mirrors time. */
  var MIRROR_DEFENSE_PATTERNS = [
    [
      { t: 4, l: 'L', w: 1 }, { t: 4.5, l: 'R', w: 2 }, { t: 5, l: 'U' }, { t: 5.5, l: 'D' },
      { t: 7, l: 'D' }, { t: 7.5, l: 'U' }, { t: 8, l: 'R' }, { t: 8.5, l: 'L' },
      { t: 10, l: 'LR' }, { t: 11.5, l: 'U' }, { t: 12, l: 'D' },
      { t: 13.5, l: 'UD' }, { t: 15, l: 'LR', accent: true }
    ],
    [
      { t: 4, l: 'L', w: 1 }, { t: 4.5, l: 'R', w: 2 }, { t: 5, l: 'U' }, { t: 5.5, l: 'D' },
      { t: 6.5, l: 'D' }, { t: 7, l: 'U' }, { t: 7.5, l: 'R' }, { t: 8, l: 'L' },
      { t: 9.5, l: 'LR' }, { t: 10.5, l: 'U' }, { t: 11, l: 'D' },
      { t: 12, l: 'UD' }, { t: 13, l: 'L' }, { t: 13.5, l: 'R' },
      { t: 15, l: 'LR', accent: true }
    ],
    [
      { t: 4, l: 'L', w: 1 }, { t: 4.5, l: 'R', w: 2 }, { t: 5, l: 'U' }, { t: 5.5, l: 'D' },
      { t: 6.5, l: 'D' }, { t: 7, l: 'U' }, { t: 7.5, l: 'R' }, { t: 8, l: 'L' },
      { t: 9, l: 'U' }, { t: 9.5, l: 'D' }, { t: 10, l: 'R' }, { t: 10.5, l: 'L' },
      { t: 11.5, l: 'LR' }, { t: 12.5, l: 'UD' },
      { t: 13.5, l: 'L' }, { t: 14, l: 'R' }, { t: 15, l: 'LR', accent: true }
    ]
  ];

  var MIRROR_ATTACK_PATTERNS = [
    [
      { t: 4, l: 'U' }, { t: 4.5, l: 'D' }, { t: 5, l: 'L' }, { t: 5.5, l: 'R' },
      { t: 7, l: 'R' }, { t: 7.5, l: 'L' }, { t: 8, l: 'D' }, { t: 8.5, l: 'U' },
      { t: 10, l: 'LR' }, { t: 11.5, l: 'UD' }, { t: 13, l: 'U' }, { t: 13.5, l: 'D' },
      { t: 15, l: 'LR', accent: true }
    ],
    [
      { t: 4, l: 'U' }, { t: 4.5, l: 'D' }, { t: 5, l: 'L' }, { t: 5.5, l: 'R' },
      { t: 6.5, l: 'R' }, { t: 7, l: 'L' }, { t: 7.5, l: 'D' }, { t: 8, l: 'U' },
      { t: 9.5, l: 'LR' }, { t: 10.5, l: 'D' }, { t: 11, l: 'U' },
      { t: 12, l: 'UD' }, { t: 13, l: 'R' }, { t: 13.5, l: 'L' },
      { t: 15, l: 'UD', accent: true }
    ],
    [
      { t: 4, l: 'U' }, { t: 4.5, l: 'D' }, { t: 5, l: 'L' }, { t: 5.5, l: 'R' },
      { t: 6.5, l: 'R' }, { t: 7, l: 'L' }, { t: 7.5, l: 'D' }, { t: 8, l: 'U' },
      { t: 9, l: 'D' }, { t: 9.5, l: 'U' }, { t: 10, l: 'L' }, { t: 10.5, l: 'R' },
      { t: 11.5, l: 'UD' }, { t: 12.5, l: 'LR' },
      { t: 13.5, l: 'U' }, { t: 14, l: 'D' }, { t: 15, l: 'UD', accent: true }
    ]
  ];

  /* ── Enemy VII · The Briar Stag ────────────────────────────────────────
     A pounce is three quick steps and a breath. The burst is never a chord:
     one hand can follow the whole leap. */
  var STAG_DEFENSE_PATTERNS = [
    [
      { t: 4, l: 'L', w: 1 }, { t: 4.5, l: 'R', w: 2 }, { t: 5, l: 'U' },
      { t: 7, l: 'R', w: 1 }, { t: 7.5, l: 'L', w: 2 }, { t: 8, l: 'D' },
      { t: 10, l: 'U' }, { t: 10.5, l: 'D' }, { t: 11, l: 'L' },
      { t: 13, l: 'R' }, { t: 13.5, l: 'U' }, { t: 14, l: 'D' }, { t: 15, l: 'LR', accent: true }
    ],
    [
      { t: 4, l: 'U', w: 1 }, { t: 4.5, l: 'D', w: 2 }, { t: 5, l: 'L' },
      { t: 6, l: 'R', w: 1 }, { t: 6.5, l: 'U', w: 2 }, { t: 7, l: 'D' },
      { t: 8.5, l: 'L' }, { t: 9, l: 'R' }, { t: 9.5, l: 'U' },
      { t: 11, l: 'D' }, { t: 11.5, l: 'L' }, { t: 12, l: 'R' },
      { t: 13, l: 'U' }, { t: 13.5, l: 'D' }, { t: 14, l: 'L' }, { t: 15, l: 'UD', accent: true }
    ],
    [
      { t: 4, l: 'L', w: 1 }, { t: 4.5, l: 'R', w: 2 }, { t: 5, l: 'U' }, { t: 5.5, l: 'D' },
      { t: 6, l: 'L' }, { t: 6.5, l: 'R' },
      { t: 7.5, l: 'U' }, { t: 8, l: 'D' }, { t: 8.5, l: 'L' },
      { t: 9.5, l: 'R' }, { t: 10, l: 'U' }, { t: 10.5, l: 'D' },
      { t: 11.5, l: 'L' }, { t: 12, l: 'R' }, { t: 12.5, l: 'U' },
      { t: 13.5, l: 'D' }, { t: 14, l: 'L' }, { t: 14.5, l: 'R' }, { t: 15, l: 'UD', accent: true }
    ]
  ];

  var STAG_ATTACK_PATTERNS = [
    [
      { t: 4, l: 'U' }, { t: 4.5, l: 'D' }, { t: 5, l: 'R' },
      { t: 7, l: 'L' }, { t: 7.5, l: 'R' }, { t: 8, l: 'U' },
      { t: 10, l: 'D' }, { t: 10.5, l: 'L' }, { t: 11, l: 'R' },
      { t: 13, l: 'U' }, { t: 13.5, l: 'R' }, { t: 14, l: 'L' }, { t: 15, l: 'UD', accent: true }
    ],
    [
      { t: 4, l: 'D' }, { t: 4.5, l: 'U' }, { t: 5, l: 'R' },
      { t: 6, l: 'L' }, { t: 6.5, l: 'D' }, { t: 7, l: 'U' },
      { t: 8.5, l: 'R' }, { t: 9, l: 'L' }, { t: 9.5, l: 'D' },
      { t: 11, l: 'U' }, { t: 11.5, l: 'R' }, { t: 12, l: 'L' },
      { t: 13, l: 'D' }, { t: 13.5, l: 'U' }, { t: 14, l: 'R' }, { t: 15, l: 'LR', accent: true }
    ],
    [
      { t: 4, l: 'R' }, { t: 4.5, l: 'L' }, { t: 5, l: 'D' }, { t: 5.5, l: 'U' },
      { t: 6, l: 'R' }, { t: 6.5, l: 'L' },
      { t: 7.5, l: 'D' }, { t: 8, l: 'U' }, { t: 8.5, l: 'R' },
      { t: 9.5, l: 'L' }, { t: 10, l: 'D' }, { t: 10.5, l: 'U' },
      { t: 11.5, l: 'R' }, { t: 12, l: 'L' }, { t: 12.5, l: 'D' },
      { t: 13.5, l: 'U' }, { t: 14, l: 'R' }, { t: 14.5, l: 'L' }, { t: 15, l: 'LR', accent: true }
    ]
  ];

  /* ── Enemy VIII · The Lantern Wraith ───────────────────────────────────
     It does not walk on the beat; it drifts between beats. Most notes land
     on the half-beat, so the player must hear the phrase, not count bars. */
  var WRAITH_DEFENSE_PATTERNS = [
    [
      { t: 4.5, l: 'L', w: 1 }, { t: 5.5, l: 'R', w: 2 }, { t: 6.5, l: 'U' }, { t: 7.5, l: 'D' },
      { t: 9, l: 'L', w: 1 }, { t: 10, l: 'R', w: 2 }, { t: 11, l: 'U' }, { t: 12, l: 'D' },
      { t: 13.5, l: 'LR', accent: true }
    ],
    [
      { t: 4, l: 'U', w: 1 }, { t: 4.5, l: 'L', w: 2 }, { t: 5.5, l: 'R' }, { t: 6.5, l: 'D' },
      { t: 7, l: 'U' }, { t: 7.5, l: 'R', w: 1 }, { t: 8.5, l: 'L', w: 2 }, { t: 9.5, l: 'D' },
      { t: 10.5, l: 'U' }, { t: 11.5, l: 'L', w: 1 }, { t: 12.5, l: 'R', w: 2 },
      { t: 13.5, l: 'UD', accent: true }
    ],
    [
      { t: 4.5, l: 'U', w: 1 }, { t: 5, l: 'L', w: 2 }, { t: 5.5, l: 'R' }, { t: 6.5, l: 'D' },
      { t: 7.5, l: 'L' }, { t: 8, l: 'R', w: 1 }, { t: 8.5, l: 'U', w: 2 }, { t: 9.5, l: 'D' },
      { t: 10, l: 'L' }, { t: 10.5, l: 'R' }, { t: 11.5, l: 'UD' }, { t: 12.5, l: 'LR' },
      { t: 13.5, l: 'UD' }, { t: 14.5, l: 'LR', accent: true }
    ]
  ];

  var WRAITH_ATTACK_PATTERNS = [
    [
      { t: 4, l: 'U' }, { t: 5, l: 'L' }, { t: 6, l: 'D' }, { t: 7, l: 'R' },
      { t: 8.5, l: 'UD' }, { t: 10, l: 'L' }, { t: 11, l: 'R' }, { t: 12.5, l: 'U' },
      { t: 13.5, l: 'D' }, { t: 15, l: 'LR', accent: true }
    ],
    [
      { t: 4, l: 'U' }, { t: 4.5, l: 'R' }, { t: 5.5, l: 'L' }, { t: 6.5, l: 'D' },
      { t: 7.5, l: 'U' }, { t: 8, l: 'L' }, { t: 9, l: 'D' }, { t: 10, l: 'R' },
      { t: 11, l: 'UD' }, { t: 12, l: 'L' }, { t: 12.5, l: 'R' }, { t: 13.5, l: 'LR' },
      { t: 15, l: 'UD', accent: true }
    ],
    [
      { t: 4, l: 'U' }, { t: 5, l: 'R' }, { t: 5.5, l: 'L' }, { t: 6.5, l: 'D' },
      { t: 7.5, l: 'R' }, { t: 8, l: 'L' }, { t: 8.5, l: 'U' }, { t: 9.5, l: 'D' },
      { t: 10.5, l: 'L' }, { t: 11, l: 'R' }, { t: 12, l: 'UD' }, { t: 12.5, l: 'LR' },
      { t: 13.5, l: 'U' }, { t: 14.5, l: 'D' }, { t: 15, l: 'LR', accent: true }
    ]
  ];

  /* ── Enemy IX · The Drowned Duchess ────────────────────────────────────
     Diagonal pairs pull the hand under, then the court answers in straight
     chords. Her handmaidens throw the diagonal half of every phrase. */
  var DUCHESS_DEFENSE_PATTERNS = [
    [
      { t: 4, l: 'UL', w: 1 }, { t: 5.5, l: 'D', w: 2 }, { t: 7, l: 'U' },
      { t: 8.5, l: 'L' }, { t: 10, l: 'U', w: 1 }, { t: 11.5, l: 'DR', w: 2 },
      { t: 13, l: 'U' }, { t: 14.5, l: 'L', accent: true }
    ],
    [
      { t: 4, l: 'UL', w: 1 }, { t: 5, l: 'D', w: 2 }, { t: 6, l: 'UD' },
      { t: 7.5, l: 'L', w: 1 }, { t: 8.5, l: 'L', w: 2 }, { t: 9.5, l: 'R', w: 1 },
      { t: 10.5, l: 'U' }, { t: 11.5, l: 'L' }, { t: 12.5, l: 'U', w: 1 },
      { t: 13.5, l: 'DR', w: 2 }, { t: 14.5, l: 'UD', accent: true }
    ],
    [
      { t: 4, l: 'UL', w: 1 }, { t: 4.5, l: 'D', w: 2 }, { t: 5.5, l: 'UD' },
      { t: 6.5, l: 'L', w: 1 }, { t: 7.5, l: 'UL', w: 2 }, { t: 8, l: 'R', w: 1 },
      { t: 9, l: 'U' }, { t: 9.5, l: 'L', w: 2 }, { t: 10.5, l: 'L', w: 1 },
      { t: 11.5, l: 'D', w: 2 }, { t: 12, l: 'U' }, { t: 13, l: 'L' },
      { t: 13.5, l: 'L', w: 1 }, { t: 14.5, l: 'D', w: 2 }, { t: 15, l: 'UD', accent: true }
    ]
  ];

  var DUCHESS_ATTACK_PATTERNS = [
    [
      { t: 4, l: 'UL' }, { t: 5.5, l: 'D' }, { t: 7, l: 'U' }, { t: 8.5, l: 'L' },
      { t: 10, l: 'L' }, { t: 11.5, l: 'R' }, { t: 13, l: 'U' }, { t: 14.5, l: 'LR', accent: true }
    ],
    [
      { t: 4, l: 'UL' }, { t: 5, l: 'D' }, { t: 6, l: 'UD' }, { t: 7, l: 'L' },
      { t: 8, l: 'L' }, { t: 9, l: 'R' }, { t: 10, l: 'U' }, { t: 11, l: 'L' },
      { t: 12, l: 'U' }, { t: 13, l: 'D' }, { t: 14, l: 'U' }, { t: 15, l: 'LR', accent: true }
    ],
    [
      { t: 4, l: 'UL' }, { t: 4.5, l: 'D' }, { t: 5.5, l: 'UD' }, { t: 6.5, l: 'L' },
      { t: 7.5, l: 'UL' }, { t: 8, l: 'R' }, { t: 9, l: 'U' }, { t: 9.5, l: 'L' },
      { t: 10.5, l: 'L' }, { t: 11.5, l: 'DR' }, { t: 12.5, l: 'U' }, { t: 13.5, l: 'L' },
      { t: 14.5, l: 'D' }, { t: 15, l: 'LR', accent: true }
    ]
  ];

  /* ── Enemy X · The Last Oath ───────────────────────────────────────────
     The gate's warden has learned every road: ambush pairs, mirrored turns,
     pounces, antiphony and undertow. Two Oathbound guard him. Every phrase
     still resolves to two lanes at most — mastery is density, never a fist. */
  var OATH_DEFENSE_PATTERNS = [
    [
      { t: 4, l: 'L', w: 1 }, { t: 4.5, l: 'R', w: 2 }, { t: 6, l: 'UD' },
      { t: 7.5, l: 'L', w: 1 }, { t: 8, l: 'R', w: 2 }, { t: 9.5, l: 'LR' },
      { t: 11, l: 'U', w: 1 }, { t: 11.5, l: 'D', w: 2 }, { t: 13, l: 'UD' },
      { t: 14, l: 'L' }, { t: 14.5, l: 'R' }, { t: 15, l: 'LR', accent: true }
    ],
    [
      { t: 4, l: 'U', w: 1 }, { t: 4.5, l: 'D', w: 2 }, { t: 5.5, l: 'LR' },
      { t: 6.5, l: 'L', w: 1 }, { t: 7, l: 'R', w: 2 }, { t: 8, l: 'UD' },
      { t: 9.5, l: 'UL' }, { t: 10, l: 'DR' }, { t: 11.5, l: 'LR' },
      { t: 12.5, l: 'U' }, { t: 13, l: 'D' }, { t: 14, l: 'UD' }, { t: 15, l: 'LR', accent: true }
    ],
    [
      { t: 4, l: 'L', w: 1 }, { t: 4.5, l: 'R', w: 2 }, { t: 5, l: 'U' }, { t: 5.5, l: 'D' },
      { t: 6.5, l: 'LR' }, { t: 7.5, l: 'UL' }, { t: 8, l: 'DR' }, { t: 9, l: 'UD' },
      { t: 10, l: 'L', w: 1 }, { t: 10.5, l: 'R', w: 2 }, { t: 11.5, l: 'LR' },
      { t: 12.5, l: 'UL' }, { t: 13, l: 'DR' }, { t: 14, l: 'UD' },
      { t: 14.5, l: 'LR' }, { t: 15, l: 'UD', accent: true }
    ]
  ];

  var OATH_ATTACK_PATTERNS = [
    [
      { t: 4, l: 'U' }, { t: 4.5, l: 'D' }, { t: 6, l: 'LR' },
      { t: 7.5, l: 'U' }, { t: 8, l: 'D' }, { t: 9.5, l: 'UD' },
      { t: 11, l: 'L' }, { t: 11.5, l: 'R' }, { t: 13, l: 'LR' },
      { t: 14, l: 'U' }, { t: 14.5, l: 'D' }, { t: 15, l: 'UD', accent: true }
    ],
    [
      { t: 4, l: 'L' }, { t: 4.5, l: 'R' }, { t: 5.5, l: 'UD' },
      { t: 6.5, l: 'U' }, { t: 7, l: 'D' }, { t: 8, l: 'LR' },
      { t: 9.5, l: 'UL' }, { t: 10, l: 'DR' }, { t: 11.5, l: 'UD' },
      { t: 12.5, l: 'L' }, { t: 13, l: 'R' }, { t: 14, l: 'LR' }, { t: 15, l: 'UD', accent: true }
    ],
    [
      { t: 4, l: 'U' }, { t: 4.5, l: 'D' }, { t: 5, l: 'L' }, { t: 5.5, l: 'R' },
      { t: 6.5, l: 'UD' }, { t: 7.5, l: 'UL' }, { t: 8, l: 'DR' }, { t: 9, l: 'LR' },
      { t: 10, l: 'U' }, { t: 10.5, l: 'D' }, { t: 11.5, l: 'UD' },
      { t: 12.5, l: 'UL' }, { t: 13, l: 'DR' }, { t: 14, l: 'LR' },
      { t: 14.5, l: 'UD' }, { t: 15, l: 'LR', accent: true }
    ]
  ];

  var DEF_APPROACH = [1.55, 1.35, 1.18];
  var ATK_APPROACH = [1.3, 1.08, .93];
  var GOBLIN_DEF_APPROACH = [1.4, 1.18, 1.02];
  var GOBLIN_ATK_APPROACH = [1.12, .96, .84];
  var BONE_DEF_APPROACH = [1.5, 1.32, 1.18];
  var BONE_ATK_APPROACH = [1.25, 1.08, .96];
  var WIDOW_DEF_APPROACH = [1.46, 1.28, 1.14];
  var WIDOW_ATK_APPROACH = [1.2, 1.04, .92];
  var VERGER_DEF_APPROACH = [1.92, 1.72, 1.52];
  var VERGER_ATK_APPROACH = [1.52, 1.3, 1.16];
  var MIRROR_DEF_APPROACH = [1.47, 1.29, 1.15];
  var MIRROR_ATK_APPROACH = [1.22, 1.06, .94];
  var STAG_DEF_APPROACH = [1.2, 1.05, .93];
  var STAG_ATK_APPROACH = [1.0, .9, .81];
  var WRAITH_DEF_APPROACH = [1.62, 1.42, 1.27];
  var WRAITH_ATK_APPROACH = [1.34, 1.17, 1.03];
  var DUCHESS_DEF_APPROACH = [1.42, 1.25, 1.11];
  var DUCHESS_ATK_APPROACH = [1.18, 1.02, .9];
  var OATH_DEF_APPROACH = [1.3, 1.15, 1.01];
  var OATH_ATK_APPROACH = [1.08, .94, .82];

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
    },
    bone: {
      defense: BONE_DEFENSE_PATTERNS,
      attack: BONE_ATTACK_PATTERNS,
      defApproach: BONE_DEF_APPROACH,
      atkApproach: BONE_ATK_APPROACH
    },
    widow: {
      defense: WIDOW_DEFENSE_PATTERNS,
      attack: WIDOW_ATTACK_PATTERNS,
      defApproach: WIDOW_DEF_APPROACH,
      atkApproach: WIDOW_ATK_APPROACH
    },
    verger: {
      defense: VERGER_DEFENSE_PATTERNS,
      attack: VERGER_ATTACK_PATTERNS,
      defApproach: VERGER_DEF_APPROACH,
      atkApproach: VERGER_ATK_APPROACH
    },
    mirror: {
      defense: MIRROR_DEFENSE_PATTERNS,
      attack: MIRROR_ATTACK_PATTERNS,
      defApproach: MIRROR_DEF_APPROACH,
      atkApproach: MIRROR_ATK_APPROACH
    },
    stag: {
      defense: STAG_DEFENSE_PATTERNS,
      attack: STAG_ATTACK_PATTERNS,
      defApproach: STAG_DEF_APPROACH,
      atkApproach: STAG_ATK_APPROACH
    },
    wraith: {
      defense: WRAITH_DEFENSE_PATTERNS,
      attack: WRAITH_ATTACK_PATTERNS,
      defApproach: WRAITH_DEF_APPROACH,
      atkApproach: WRAITH_ATK_APPROACH
    },
    duchess: {
      defense: DUCHESS_DEFENSE_PATTERNS,
      attack: DUCHESS_ATTACK_PATTERNS,
      defApproach: DUCHESS_DEF_APPROACH,
      atkApproach: DUCHESS_ATK_APPROACH
    },
    oath: {
      defense: OATH_DEFENSE_PATTERNS,
      attack: OATH_ATTACK_PATTERNS,
      defApproach: OATH_DEF_APPROACH,
      atkApproach: OATH_ATK_APPROACH
    }
  };
  /* Pattern names and hints live on the encounter (`enemies.js`). The timeline
     carries rhythm only, so there is no second copy to drift out of date. */

  /* Strip any third simultaneous lane. Authored charts already obey the cap;
     this guard exists so a future pattern can never ship an unplayable fist. */
  function limitChords(notes) {
    var groups = {};
    var out = [];
    var dropped = 0;
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      var key = Math.round(n.beat * 1000);
      var group = groups[key];
      if (!group) { group = groups[key] = []; }
      if (group.length >= MAX_CHORD) { dropped++; continue; }
      group.push(n);
      out.push(n);
    }
    out.dropped = dropped;
    return out;
  }

  /* A chord is two notes on the same beat. Tag the pair so the renderer can
     draw one "together" link and the cockpit can say so out loud. */
  function tagChords(notes) {
    var groups = {};
    for (var i = 0; i < notes.length; i++) {
      var n = notes[i];
      var key = Math.round(n.beat * 1000);
      if (!groups[key]) groups[key] = [];
      groups[key].push(n);
    }
    var seq = 0;
    for (var key2 in groups) {
      var group = groups[key2];
      if (group.length < 2) continue;
      var id = 'c' + (seq++);
      for (var g = 0; g < group.length; g++) {
        group[g].chord = true;
        group[g].chordId = id;
        group[g].chordSize = group.length;
        group[g].chordMate = group[1 - g].noteId;
      }
    }
  }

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
      var defs = sec.type === 'defense' ? chart.defense : chart.attack;
      var pat = defs[Math.min(sec.tier, defs.length - 1)];
      var approaches = sec.type === 'defense' ? chart.defApproach : chart.atkApproach;
      var approach = approaches[Math.min(sec.tier, approaches.length - 1)];
      for (var p = 0; p < pat.length; p++) {
        var step = pat[p];
        var noteApproach = step.ambush ? approach * .88 : approach;
        /* Trim a malformed pattern before it reaches the chord guard. */
        var lanes = step.l.slice(0, MAX_CHORD);
        for (var k = 0; k < lanes.length; k++) {
          var lane = lanes.charAt(k);
          notes.push({
            beat: sec.start + step.t,
            lane: lane,
            kind: sec.type,
            approach: noteApproach,
            accent: !!step.accent,
            ambush: !!step.ambush,
            /* Every lane of a minion's chord belongs to the same hand. Do not
               wrap the caster per lane: a `w: 2` chord would hand one lane
               back to the boss and lose its cold diamond. */
            who: step.w == null ? 0 : step.w,
            source: step.w ? 'minion' : 'boss',
            section: sec.index,
            tier: sec.tier,
            noteId: 'n' + notes.length
          });
        }
      }
    }
    notes = limitChords(notes);
    notes.sort(function (a, b) {
      if (a.beat !== b.beat) return a.beat - b.beat;
      return LANE_ORDER.indexOf(a.lane) - LANE_ORDER.indexOf(b.lane);
    });
    for (var n = 0; n < notes.length; n++) notes[n].index = n;
    tagChords(notes);

    return {
      bpm: opts.bpm || 112,
      chart: opts.chart || 'slime',
      sections: sections,
      notes: notes,
      droppedChords: notes.dropped || 0,
      maxChord: MAX_CHORD,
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

  function judgeOffset(deltaMs, scale) {
    var s = isFinite(scale) && scale > 0 ? scale : 1;
    var abs = Math.abs(deltaMs);
    for (var i = 0; i < WINDOWS.length; i++) {
      if (abs <= WINDOWS[i].ms * s) return WINDOWS[i];
    }
    return null;
  }

  /* One window calculation for judgment, the lit gate and the note's visible
     lifetime. `sceneScale` is the encounter's rank scale; a note may widen
     its own beat (splinter/lackey). Keys are milliseconds. */
  function noteWindows(note, sceneScale) {
    var scene = isFinite(sceneScale) && sceneScale > 0 ? sceneScale : 1;
    var scale = scene * (note && note.forgive ? note.forgive : 1);
    return {
      scale: scale,
      perfect: WINDOWS[0].ms * scale,
      good: WINDOWS[1].ms * scale,
      nice: WINDOWS[2].ms * scale,
      miss: MISS.ms * scale
    };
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

  /* ══ The harvest ring — Dream 02 · Harvest & Hearth ══════════════════════
     A gentler rhythm on the same WASD + F. There is no enemy: a crop, pot,
     oven or plate throws one tender beat at a time, and the question is not
     "block or strike" but "was that the moment". Nothing here can ask for
     two lanes at once — a chord is a battle word — and the windows are much
     wider than the ring's, because a pot is not trying to hurt you.

     HOT   the centre of the tender window: the dish is perfect
     GOOD  inside the tender window, a little early or late: still lovely
     EARLY a whisk that moved before the band opened
     LATE  a whisk that arrived after the band had passed

     `band` is how long before the beat the tender window opens, in seconds;
     the beat itself is the centre. The ring surface reads the same numbers,
     so what looks in-tune is exactly what scores in-tune. */
  var HARVEST = {
    hot: 150,
    good: 290,
    auto: 390,
    band: 1.25
  };

  function harvestWindows(focus) {
    var s = isFinite(focus) && focus > 0 ? focus : 1;
    return {
      scale: s,
      hot: HARVEST.hot * s,
      good: HARVEST.good * s,
      auto: HARVEST.auto * s + HARVEST.band * 1000,
      band: HARVEST.band * s
    };
  }

  function judgeHarvest(deltaMs, windows) {
    var w = windows || harvestWindows();
    var t = deltaMs + w.band * 1000;
    if (t < 0) return 'early';
    if (t <= w.good) {
      return Math.abs(t - w.band * 1000) <= w.hot ? 'hot' : 'good';
    }
    return t <= w.band * 1000 + w.good ? 'late' : null;
  }

  /* One lane at a time, by construction: `limitChords` would strip any
     simultaneous pair a future step tried to author. */
  function buildHarvestChart(steps) {
    var notes = [];
    for (var i = 0; i < steps.length; i++) {
      var step = steps[i];
      var lanes = String(step.l || '').slice(0, 1);
      for (var k = 0; k < lanes.length; k++) {
        notes.push({
          beat: step.beat,
          lane: lanes.charAt(k),
          kind: 'tender',
          nudge: !!step.nudge,
          noteId: 'h' + notes.length
        });
      }
    }
    notes.sort(function (a, b) { return a.beat - b.beat; });
    for (var n = 0; n < notes.length; n++) notes[n].index = n;
    return notes;
  }

  function secondsToBeat(seconds, bpm) {
    return seconds / (60 / (bpm || 72));
  }

  window.SYN.Chart = {
    LANES: LANES,
    LANE_ORDER: LANE_ORDER,
    WINDOWS: WINDOWS,
    MISS: MISS,
    MAX_CHORD: MAX_CHORD,
    CHARTS: CHARTS,
    WIDOW_DEFENSE_PATTERNS: WIDOW_DEFENSE_PATTERNS,
    WIDOW_ATTACK_PATTERNS: WIDOW_ATTACK_PATTERNS,
    VERGER_DEFENSE_PATTERNS: VERGER_DEFENSE_PATTERNS,
    VERGER_ATTACK_PATTERNS: VERGER_ATTACK_PATTERNS,
    MIRROR_DEFENSE_PATTERNS: MIRROR_DEFENSE_PATTERNS,
    MIRROR_ATTACK_PATTERNS: MIRROR_ATTACK_PATTERNS,
    STAG_DEFENSE_PATTERNS: STAG_DEFENSE_PATTERNS,
    STAG_ATTACK_PATTERNS: STAG_ATTACK_PATTERNS,
    WRAITH_DEFENSE_PATTERNS: WRAITH_DEFENSE_PATTERNS,
    WRAITH_ATTACK_PATTERNS: WRAITH_ATTACK_PATTERNS,
    DUCHESS_DEFENSE_PATTERNS: DUCHESS_DEFENSE_PATTERNS,
    DUCHESS_ATTACK_PATTERNS: DUCHESS_ATTACK_PATTERNS,
    OATH_DEFENSE_PATTERNS: OATH_DEFENSE_PATTERNS,
    OATH_ATTACK_PATTERNS: OATH_ATTACK_PATTERNS,
    DEFENSE_PATTERNS: DEFENSE_PATTERNS,
    ATTACK_PATTERNS: ATTACK_PATTERNS,
    GOBLIN_DEFENSE_PATTERNS: GOBLIN_DEFENSE_PATTERNS,
    GOBLIN_ATTACK_PATTERNS: GOBLIN_ATTACK_PATTERNS,
    BONE_DEFENSE_PATTERNS: BONE_DEFENSE_PATTERNS,
    BONE_ATTACK_PATTERNS: BONE_ATTACK_PATTERNS,
    buildTimeline: buildTimeline,
    sectionAtBeat: sectionAtBeat,
    judgeOffset: judgeOffset,
    noteWindows: noteWindows,
    windowScaleFor: windowScaleFor,
    accuracy: accuracy,
    grade: grade,
    stars: stars,
    laneForDirection: laneForDirection,
    HARVEST: HARVEST,
    harvestWindows: harvestWindows,
    judgeHarvest: judgeHarvest,
    buildHarvestChart: buildHarvestChart,
    secondsToBeat: secondsToBeat
  };
})();
