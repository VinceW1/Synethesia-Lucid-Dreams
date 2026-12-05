/* ==========================================================================
   DATA — dreams, levels, intensities, palettes, forge catalogue
   ========================================================================== */

  var INTENSITIES = [
    {
      id: 'dreamy', name: 'Dreamy', note: 'A gentle current',
      nps: 1.35, approach: 2.55, curve: [0.55, 0.72, 0.9, 0.78, 0.95, 0.82, 1.0, 1.05],
      blurb: 'Wide windows, sparse notes.'
    },
    {
      id: 'lucid', name: 'Lucid', note: 'The intended dream',
      nps: 1.95, approach: 2.05, curve: [0.6, 0.82, 1.0, 0.84, 1.08, 0.92, 1.14, 1.2],
      blurb: 'The dream as it was written.'
    },
    {
      id: 'fever', name: 'Fever', note: 'No safety net',
      nps: 2.6, approach: 1.68, curve: [0.68, 0.9, 1.08, 0.9, 1.18, 1.0, 1.26, 1.34],
      blurb: 'Fast, bright, unforgiving.'
    }
  ];

  /* Flat, warm lane colours. These are used by both the notes and the D-pad. */
  var LANE_COLORS = ['#79c9c1', '#b3a3d9', '#efc06a', '#e88474'];
  var LANE_COLORS_DEEP = ['#4f9d96', '#8375b8', '#c99a45', '#c05f52'];
  var LANE_KEYS = ['A', 'S', 'W', 'D'];
  var LANE_ARROWS = ['\u2190', '\u2193', '\u2191', '\u2192'];
  var LANE_GLYPHS = ['left', 'down', 'up', 'right'];

  var WORLDS = [
    {
      id: 'keep',
      name: 'The Shadow Keep',
      epithet: 'Where the last banner burns',
      genre: 'Storybook fantasy',
      bpm: 112,
      keyName: 'D minor',
      stars: 3,
      mood: 'Adventurous \u00b7 Brave',
      desc: 'Storm-lit towers, a moon full of dragons, and a road made of embers. Three gates stand between you and the thing the castle dreams about.',
      hint: 'Ride the timpani. Answer every claw with a clean note.',
      intensityBlurb: 'Energetic, with a fight in it.',
      orb: { core: '#ffe7bd', mid: '#eaa477', deep: '#7d5366', glow: '#f2bd92', rune: '#fff9ee' },
      sky: ['#211b39', '#3b3160', '#84678c', '#f0b894'],
      accent: '#eaa477', accent2: '#a99bd8',
      ambience: [38, 50, 57, 62, 65],
      scale: [62, 65, 67, 69, 72, 74, 77],
      arranger: 'keep',
      skyline: 'castle',
      mapX: 0.16, mapY: 0.34
    },
    {
      id: 'bistro',
      name: 'The Midnight Bistro',
      epithet: 'Rain, warm cups, slow chords',
      genre: 'Bossa nova dream-pop',
      bpm: 86,
      keyName: 'F major',
      stars: 2,
      mood: 'Cozy \u00b7 Intimate',
      desc: 'A caf\u00e9 that never closes, somewhere after the last train. Rain writes on the windows while a guitar turns the night to honey. Stay for one more song.',
      hint: 'Soft hands. The off-beats are where the rain lives.',
      intensityBlurb: 'Warm, syncopated, unhurried.',
      orb: { core: '#ffe1c3', mid: '#e9957f', deep: '#7d4e57', glow: '#f0b090', rune: '#fff8ec' },
      sky: ['#291b2a', '#503742', '#a5665e', '#f2c79f'],
      accent: '#e9957f', accent2: '#79b4a6',
      ambience: [41, 57, 60, 64, 67],
      scale: [65, 67, 69, 72, 74, 77, 81],
      arranger: 'bistro',
      skyline: 'bistro',
      mapX: 0.42, mapY: 0.66
    },
    {
      id: 'neon',
      name: 'The Neon Speedway',
      epithet: 'Chrome dreams, no brakes',
      genre: 'Synthwave / city pop',
      bpm: 126,
      keyName: 'A minor',
      stars: 4,
      mood: 'Electric \u00b7 Restless',
      desc: 'A highway with no end, stitched from sunset and streetlight. The city is the instrument. Keep your hands steady and let the skyline blur into a chord.',
      hint: 'The bass never stops. Neither should you.',
      intensityBlurb: 'Fast arpeggios and a driving kick.',
      orb: { core: '#e9f8ff', mid: '#8dbedd', deep: '#5d568f', glow: '#bcdcef', rune: '#ffffff' },
      sky: ['#1d1936', '#3e3470', '#71609e', '#eeb18c'],
      accent: '#7f9fd1', accent2: '#e884a0',
      ambience: [33, 45, 57, 64, 69],
      scale: [57, 60, 62, 64, 67, 69, 72],
      arranger: 'neon',
      skyline: 'neon',
      mapX: 0.68, mapY: 0.3
    },
    {
      id: 'meadow',
      name: 'The Lucid Meadow',
      epithet: 'The quiet place inside the noise',
      genre: 'Lo-fi / ambient',
      bpm: 78,
      keyName: 'C major',
      stars: 2,
      mood: 'Peaceful \u00b7 Weightless',
      desc: 'Lavender to the horizon, a sun that never quite sets, and flowers that float like they forgot about gravity. Here, the dream remembers you.',
      hint: 'Let the bells guide you. Nothing here is in a hurry.',
      intensityBlurb: 'Gentle, floaty, wide open.',
      orb: { core: '#f6fbe5', mid: '#bcd9a4', deep: '#7b7099', glow: '#d9c9eb', rune: '#ffffff' },
      sky: ['#28253f', '#4a4168', '#9583a2', '#f3cdbc'],
      accent: '#a9c99a', accent2: '#b2a1d8',
      ambience: [36, 48, 55, 64, 67],
      scale: [60, 62, 64, 67, 69, 72, 76],
      arranger: 'meadow',
      skyline: 'meadow',
      mapX: 0.9, mapY: 0.63
    }
  ];

  /* Three chapters per dream. The Keep is a fighting chapter. */
  var LEVELS = {
    keep: [
      {
        id: 'keep-1', name: 'The Ashen Gate', subtitle: 'A door that remembers fire',
        desc: 'The first stone of the keep. A gate wraith guards the ember road, and every clean note is a swing of your blade.',
        seed: 7101, density: 0.82, duration: 64, recommend: 0, difficulty: 1, icon: 'gate',
        combat: {
          enemy: 'Gate Wraith', kind: 'wraith', hp: 1100, color: '#b3a3d9',
          intro: 'The gate exhales smoke.', attackEvery: 17, attackDamage: 10, blockCombo: 7
        }
      },
      {
        id: 'keep-2', name: 'Hall of Banners', subtitle: 'Names sewn into the dark',
        desc: 'The old knights still practice in the hall. Keep the combo alive, and the griffin knight will kneel.',
        seed: 7102, density: 0.98, duration: 70, recommend: 1, difficulty: 2, icon: 'banner',
        combat: {
          enemy: 'Griffin Knight', kind: 'griffin', hp: 1480, color: '#efc06a',
          intro: 'Steel feathers unfold.', attackEvery: 16, attackDamage: 11, blockCombo: 8
        }
      },
      {
        id: 'keep-3', name: "The Warden's Throne", subtitle: 'The last thing the castle dreams of',
        desc: 'At the top of the keep, the Umbral Warden waits. Outlast it, spend your lucidity, and end the dream\u2019s long night.',
        seed: 7103, density: 1.12, duration: 78, recommend: 2, difficulty: 3, icon: 'crown',
        combat: {
          enemy: 'The Umbral Warden', kind: 'warden', hp: 2450, color: '#e88474',
          intro: 'The throne room goes quiet.', attackEvery: 15, attackDamage: 12, blockCombo: 9
        }
      }
    ],
    bistro: [
      {
        id: 'bistro-1', name: 'The Last Train', subtitle: 'One more cup before midnight',
        desc: 'The caf\u00e9 is almost empty. Warm chords, rain on the glass, and a table saved just for you.',
        seed: 7201, density: 0.8, duration: 62, recommend: 0, difficulty: 1, icon: 'cup'
      },
      {
        id: 'bistro-2', name: 'Rain on the Window', subtitle: 'A conversation with the weather',
        desc: 'The storm settles in for the night. Lean into the offbeats and let the bossa carry you.',
        seed: 7202, density: 0.96, duration: 68, recommend: 1, difficulty: 2, icon: 'rain'
      },
      {
        id: 'bistro-3', name: 'Closing Time', subtitle: 'The lights hum their last note',
        desc: 'The last chair is upside down. The city is asleep. One final song before the dream lets go.',
        seed: 7203, density: 1.08, duration: 74, recommend: 1, difficulty: 3, icon: 'moon'
      }
    ],
    neon: [
      {
        id: 'neon-1', name: 'On-Ramp', subtitle: 'Where the city begins to blur',
        desc: 'Merge into the midnight lanes. The skyline is a keyboard and the bass is your engine.',
        seed: 7301, density: 0.85, duration: 62, recommend: 1, difficulty: 1, icon: 'road'
      },
      {
        id: 'neon-2', name: 'Skyline Run', subtitle: 'A hundred windows, all awake',
        desc: 'The highway climbs above the city. Keep your hands steady through the arpeggio rain.',
        seed: 7302, density: 1.0, duration: 68, recommend: 1, difficulty: 2, icon: 'city'
      },
      {
        id: 'neon-3', name: 'Redline', subtitle: 'No brakes, no morning',
        desc: 'The dream opens the throttle. The last stretch is all chrome, chorus and courage.',
        seed: 7303, density: 1.12, duration: 74, recommend: 2, difficulty: 3, icon: 'bolt'
      }
    ],
    meadow: [
      {
        id: 'meadow-1', name: 'First Light', subtitle: 'A field waking up',
        desc: 'The lavender is still wet with dream. Let the bells find your hands.',
        seed: 7401, density: 0.78, duration: 62, recommend: 0, difficulty: 1, icon: 'sun'
      },
      {
        id: 'meadow-2', name: 'Petal Drift', subtitle: 'The wind learns your name',
        desc: 'Flowers float by like slow notes. There is no hurry here; there is only the next chord.',
        seed: 7402, density: 0.95, duration: 68, recommend: 1, difficulty: 2, icon: 'petal'
      },
      {
        id: 'meadow-3', name: 'The Quiet', subtitle: 'A place that remembers you',
        desc: 'At the far edge of the meadow, the dream grows still enough to hear yourself breathe.',
        seed: 7403, density: 1.05, duration: 74, recommend: 1, difficulty: 3, icon: 'star'
      }
    ]
  };

  var THEMES = {
    aurora: {
      name: 'Aurora Veil', accent: '#e88474', accent2: '#79c9c1', spark: '#efc06a',
      sky: ['#241f3d', '#3a3260', '#6f5e7c', '#e8b393'],
      nebula: ['#6f5e8c', '#3f6e6a', '#8c5e6a']
    },
    ember: {
      name: 'Ember Dusk', accent: '#e88474', accent2: '#efc06a', spark: '#f6c7a4',
      sky: ['#2b1d2c', '#503040', '#8a534f', '#f0b584'],
      nebula: ['#8a4a3a', '#5e3450', '#a86a48']
    },
    verdant: {
      name: 'Verdant Hush', accent: '#6baea4', accent2: '#a9c99a', spark: '#efc06a',
      sky: ['#232a35', '#354b50', '#6a7f72', '#e8c7a2'],
      nebula: ['#3f6b5e', '#4a5a6e', '#6b7a4a']
    },
    astral: {
      name: 'Astral Tide', accent: '#7f9fd1', accent2: '#b2a1d8', spark: '#f7e8d2',
      sky: ['#1e2540', '#2f3f60', '#5e6d8a', '#e8b9a2'],
      nebula: ['#3a4f7a', '#4e3f6b', '#3a6a74']
    }
  };

  var SHOP_ITEMS = [
    /* companions */
    { id: 'wisp', cat: 'companion', name: 'Wisp of Morning', cost: 0, glyph: '\u2727', color: '#efc06a',
      desc: 'A warm mote that remembers being sunlight. Hums when you hit perfect.' },
    { id: 'moth', cat: 'companion', name: 'Paper Moth', cost: 300, glyph: '\u274b', color: '#e6d8f2',
      desc: 'Folded from the last page of a dream. Flutters near your shoulder.' },
    { id: 'drake', cat: 'companion', name: 'Star Drake', cost: 720, glyph: '\u27d0', color: '#efc06a',
      desc: 'A palm-sized dragon with a comet for a tail. Fiercely loyal to lucidity.' },
    { id: 'jelly', cat: 'companion', name: 'Moon Jelly', cost: 900, glyph: '\u25cd', color: '#a9dbe0',
      desc: 'Drifts through the air like a slow chord. Glows brighter when you combo.' },

    /* effects */
    { id: 'comet', cat: 'effect', name: 'Comet Trails', cost: 0, glyph: '\u2604', color: '#efc06a',
      desc: 'Notes pull a thin line of starlight behind them. Hits scatter sparks.' },
    { id: 'bloom', cat: 'effect', name: 'Bloomburst', cost: 380, glyph: '\u2740', color: '#e88474',
      desc: 'Every judgment blooms into petals. Perfects leave a ring of light.' },
    { id: 'ripple', cat: 'effect', name: 'Rippleglass', cost: 600, glyph: '\u25ce', color: '#79c9c1',
      desc: 'Hits send concentric glass ripples through the dream.' },

    /* themes */
    { id: 'aurora', cat: 'theme', name: 'Aurora Veil', cost: 0, glyph: '\u25d0', color: '#e88474',
      desc: 'Coral and soft teal, like the inside of a favourite sweater.' },
    { id: 'ember', cat: 'theme', name: 'Ember Dusk', cost: 480, glyph: '\u25d1', color: '#efc06a',
      desc: 'Amber, rust, and a sunset that refuses to end. Warms every screen.' },
    { id: 'verdant', cat: 'theme', name: 'Verdant Hush', cost: 640, glyph: '\u25d2', color: '#a9c99a',
      desc: 'Wet moss, pale jade, and the colour of a held breath.' },
    { id: 'astral', cat: 'theme', name: 'Astral Tide', cost: 820, glyph: '\u25d3', color: '#7f9fd1',
      desc: 'Deep-sea blue and liquid silver. Cold, calm, enormous.' },

    /* upgrades */
    { id: 'grace1', cat: 'upgrade', name: 'Lucid Grace I', cost: 260, glyph: '\u231b', color: '#79c9c1',
      desc: 'Widen every timing window by 8 ms. The notes are unchanged.', tier: 'grace', level: 1 },
    { id: 'grace2', cat: 'upgrade', name: 'Lucid Grace II', cost: 520, glyph: '\u231b', color: '#79c9c1',
      desc: 'Another 8 ms of forgiveness. Stacks with Grace I.', tier: 'grace', level: 2, req: 'grace1' },
    { id: 'grace3', cat: 'upgrade', name: 'Lucid Grace III', cost: 880, glyph: '\u231b', color: '#79c9c1',
      desc: 'A final 8 ms. Mastery, with softer edges.', tier: 'grace', level: 3, req: 'grace2' },
    { id: 'affinity1', cat: 'upgrade', name: 'Dream Affinity', cost: 340, glyph: '\u2736', color: '#efc06a',
      desc: 'Earn 12% more dream energy from every finished dream.', tier: 'affinity', level: 1 },
    { id: 'affinity2', cat: 'upgrade', name: 'Deep Affinity', cost: 700, glyph: '\u2736', color: '#efc06a',
      desc: 'Another 12% energy. The dream pays you back.', tier: 'affinity', level: 2, req: 'affinity1' },
    { id: 'current1', cat: 'upgrade', name: 'Gentle Current', cost: 420, glyph: '\u2248', color: '#a9c99a',
      desc: 'Notes drift 12% slower, with more time to read. Purely for comfort.', tier: 'current', level: 1 }
  ];

  var CAT_LABELS = {
    companion: 'Companion', effect: 'Dream effect', theme: 'Visual theme', upgrade: 'Upgrade'
  };

  var GRADE_NOTES = {
    S: 'You were lucid the whole time.',
    A: 'The dream leaned in to listen.',
    B: 'A beautiful drift, with a few snags.',
    C: 'You made it through. The dream noticed.',
    D: 'Awake, but only just. Try once more.',
    F: 'The dream closed its door. It will open again.'
  };

  var COMBAT_TUNING = {
    perfectDamage: 10,
    goodDamage: 6,
    niceDamage: 3,
    missDamage: 5,
    strikeFraction: 0.09,
    meterPerfect: 0.045,
    meterGood: 0.022,
    meterNice: 0.008,
    meterMiss: 0.02
  };
