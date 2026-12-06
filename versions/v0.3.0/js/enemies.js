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
      bpm: 108, bossHp: 800, shield: .8,
      patternName: 'The Slow Tide', patternHint: 'One lane at a time. Read the ring before you answer it.',
      splitHp: [140, 100],
      splits: true,
      shieldLabel: 'Shielded · −20%', shieldPct: 20,
      shieldHint: 'Splinters hold the core', splitHint: 'splits at 50% & 25%',
      coreHeld: 'CORE HELD BY SPLINTERS',
      minionName: 'Gloopling', minionWord: 'Gloopling',
      introTitle: 'SIR GLOOP', introSub: 'The Moat Knight rises. Read the ring.',
      introSfx: 'bossLine',
      defenseSub: 'One beat at a time. Wide rings — build Defence and Mana.',
      attackSub: 'The slime is open. Answer in kind.',
      failTitle: '“Rest now, little flame.”',
      failSub: 'Sir Gloop bows. The dream will keep your place.',
      winTitle: 'DREAM CLEARED',
      winSub: 'The moat goes still. Sir Gloop salutes with a dented helm.',
      resumeSub: '60 lucid energy. The splinters still hold their ground.',
      gate: 'the moat', routeName: 'Sir Gloop', clearName: 'moat',
      resultsLabel: 'Splinters felled', railLabel: 'Splintered slimes',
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
      bpm: 116, audioVariant: 'goblins', bossHp: 1350, shield: .78,
      patternName: 'Ambush Pairs', patternHint: 'Two fast beats from the same hand. The pack throws the first.',
      lackeys: [
        { name: 'Nib', label: 'Nib' },
        { name: 'Krag', label: 'Krag' }
      ],
      lackeyHp: 270,
      shieldLabel: 'Pack guard · −22%', shieldPct: 22,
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
      gate: 'the toll road', routeName: "Skarn's Pack", clearName: 'toll road',
      resultsLabel: 'Goblins felled', railLabel: 'The goblin pack', victorySfx: 'goblinLine',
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
      name: 'The Bone Choir', bossName: 'The Bone Choir', title: 'two voices in the nave',
      encounterName: 'The Bone Choir, the Hollow Nave',
      kicker: 'The hollow nave', model: 'bone', chart: 'bone',
      bpm: 112, audioVariant: 'bone', bossHp: 1400, shield: 1, voiceLabel: 'Two voices',
      patternName: 'Antiphony', patternHint: 'Two voices answer from opposite sides. Chords share one beat.',
      splits: false,
      shieldLabel: 'No guard', shieldPct: 0,
      shieldHint: 'No guard — answer both voices', splitHint: 'Chords share a beat · answer both',
      minionWord: 'Voice',
      introTitle: 'THE BONE CHOIR', introSub: 'Two voices, two directions. Answer both.',
      introSfx: 'boneLine',
      defenseSub: 'The choir sings from both sides. Read the pair.',
      attackSub: 'The nave opens. Strike through the hymn.',
      failTitle: '“Stay. Sing with us.”',
      failSub: 'The Bone Choir closes the nave. The fog keeps your place.',
      winTitle: 'THE NAVE FALLS SILENT',
      winSub: 'Two voices go out like candles. The road beyond is quiet.',
      resumeSub: '60 lucid energy. The choir has not finished its hymn.',
      gate: 'the hollow nave', routeName: 'Bone Choir', clearName: 'hollow nave',
      resultsLabel: 'Choristers faced', resultsValue: 2, railLabel: 'The Bone Choir voices',
      victorySfx: 'boneLine',
      routeBlurb: 'Two voices, two directions at once. Silence them on the beat.',
      resourceTip: 'Chords arrive together — both circles light up. Answer both.',
      drops: ['choirbone', 'requiemmail', 'hymntooth'],
      gradeNotes: {
        S: 'Two voices, and you answered every one of them. The nave is yours.',
        A: 'The hymn breaks cleanly. The choir has no second verse.',
        B: 'You held the nave. The candles gutter but stay lit.',
        C: 'The choir nearly buried you in its own song. You climbed out.',
        D: 'The dream carried you through the fog. The road remembers.',
        E: 'You woke under the pews. The choir kept your place.'
      }
    },
    {
      id: 'widow', dreamId: 'darkknight', index: 4, rank: 'E-', tier: 3,
      name: 'The Bell Widow', bossName: 'The Bell Widow', title: 'weaver of the rope bridge',
      encounterName: 'The Bell Widow, the Rope Bridge',
      kicker: 'The rope bridge', model: 'widow', chart: 'widow', arena: 'web', audioVariant: 'widow',
      bpm: 116, bossHp: 1850, shield: .78, splits: false,
      lackeys: [
        { name: 'Widowling', label: 'Widowling I' },
        { name: 'Widowling', label: 'Widowling II' }
      ],
      lackeyHp: 280,
      shieldLabel: 'Brood guard · −22%', shieldPct: 22,
      shieldHint: 'The brood holds the web', splitHint: 'Brood down · the Widow is exposed',
      coreHeld: 'THE WEB HOLDS THE WIDOW',
      minionName: 'Widowling', minionWord: 'Widowling',
      patternName: 'The Web', patternHint: 'A lane and its mirror, half a beat apart. The widowlings throw first.',
      introTitle: 'THE BELL WIDOW', introSub: 'A silk bridge, a bell that rings backwards. Read the mirrors.',
      introSfx: 'bossLine',
      defenseSub: 'Her brood strikes first. Answer each lane, then its mirror.',
      attackSub: 'The web is cut. Pluck it back.',
      failTitle: '“Stay for the ringing.”',
      failSub: 'The Widow wraps the bridge in silk. The dream keeps your place.',
      winTitle: 'THE WEB GOES QUIET',
      winSub: 'Eight legs fold into the fog. The bell rings forward again.',
      resumeSub: '60 lucid energy. The brood is still holding the threads.',
      gate: 'the rope bridge', routeName: 'Bell Widow', clearName: 'rope bridge',
      resultsLabel: 'Brood felled', railLabel: 'The Widow’s brood', victorySfx: 'bossLine',
      routeBlurb: 'A weaver with a bell for a heart. Every thread answers its mirror.',
      resourceTip: 'Chords are pairs: two lanes, two fingers. Never more than two.',
      whipColor: '#b9a2e8',
      drops: ['widowfang', 'silkvest', 'webcharm'],
      gradeNotes: {
        S: 'Every thread, every mirror. The Widow cuts her own web to let you pass.',
        A: 'The bell rings clean. The brood scatters into the dark.',
        B: 'You crossed the bridge with silk on your blade.',
        C: 'The web held, then let go. So did you, barely.',
        D: 'The dream carried you across. The threads remember the weight.',
        E: 'You woke wrapped in silk. The Widow kept your place.'
      }
    },
    {
      id: 'verger', dreamId: 'darkknight', index: 5, rank: 'E', tier: 4,
      name: 'The Iron Verger', bossName: 'The Iron Verger', title: 'bell-warden of the tower',
      encounterName: 'The Iron Verger, the Bell Tower',
      kicker: 'The bell tower', model: 'verger', chart: 'verger', arena: 'bell', audioVariant: 'verger',
      bpm: 104, bossHp: 2050, shield: .76, splits: false,
      lackeys: [
        { name: 'Bellow', label: 'Bellow I' },
        { name: 'Bellow', label: 'Bellow II' }
      ],
      lackeyHp: 360,
      shieldLabel: 'Bellows guard · −24%', shieldPct: 24,
      shieldHint: 'The bellows feed the bell', splitHint: 'Bellows down · the Verger is exposed',
      coreHeld: 'THE BELL TOWER GUARDS ITS VERGER',
      minionName: 'Bellow', minionWord: 'Bellow',
      patternName: 'The Toll', patternHint: 'The clapper strikes the same lane twice. Do not flinch early.',
      introTitle: 'THE IRON VERGER', introSub: 'The bell walks. Every toll lands twice.',
      introSfx: 'bossLine',
      defenseSub: 'Heavy downbeats. Same lane, twice — wait for the second stroke.',
      attackSub: 'The bell is swinging wide. Strike on the return.',
      failTitle: '“The bell tolls for thee.”',
      failSub: 'The Verger swings once more. The dream keeps your place.',
      winTitle: 'THE TOWER FALLS SILENT',
      winSub: 'The great bell cracks. For the first time in a hundred years, the tower is quiet.',
      resumeSub: '60 lucid energy. The bellows are still breathing.',
      gate: 'the bell tower', routeName: 'Iron Verger', clearName: 'bell tower',
      resultsLabel: 'Bellows felled', railLabel: 'The tower’s bellows', victorySfx: 'bossLine',
      routeBlurb: 'A golem of bells and iron. Its clapper always comes back.',
      resourceTip: 'A double toll is two separate beats, not a chord. Answer each in turn.',
      whipColor: '#c9a86a',
      drops: ['bellhammer', 'vergerplate', 'tollbell'],
      gradeNotes: {
        S: 'You answered the second stroke every time. The bell has no third.',
        A: 'The tower rings true. The Verger kneels in rust.',
        B: 'Iron bowed to timing. That is the whole lesson.',
        C: 'You survived the toll. The bell remembers a near miss.',
        D: 'The dream dragged you out from under the bell.',
        E: 'You woke in the bell rope. The Verger kept your place.'
      }
    },
    {
      id: 'mirror', dreamId: 'darkknight', index: 6, rank: 'E+', tier: 5,
      name: 'The Mirror Knight', bossName: 'The Mirror Knight', title: 'the glass hall’s answer',
      encounterName: 'The Mirror Knight, the Glass Hall',
      kicker: 'The glass hall', model: 'mirror', chart: 'mirror', arena: 'glass', audioVariant: 'mirror',
      bpm: 132, bossHp: 2300, shield: .75, splits: false,
      lackeys: [
        { name: 'Reflection', label: 'Reflection I' },
        { name: 'Reflection', label: 'Reflection II' }
      ],
      lackeyHp: 320,
      shieldLabel: 'Reflected guard · −25%', shieldPct: 25,
      shieldHint: 'Every reflection shields the knight', splitHint: 'Reflections broken · the knight is alone',
      coreHeld: 'THE GLASS ANSWERS FOR HIM',
      minionName: 'Reflection', minionWord: 'Reflection',
      patternName: 'The Reflection', patternHint: 'A phrase plays forward, then backward. Read the turn, not just the pair.',
      introTitle: 'THE MIRROR KNIGHT', introSub: 'It plays your phrase forward, then walks it back. Read the turn.',
      introSfx: 'bossLine',
      defenseSub: 'The phrase turns around and comes back. Read the turn, not the pair.',
      attackSub: 'The glass is cracked. Break the answer.',
      failTitle: '“You are the reflection.”',
      failSub: 'The Mirror Knight bows to a copy of you. The dream keeps your place.',
      winTitle: 'THE GLASS HALL SHATTERS',
      winSub: 'A hundred reflections fall at once. Only one of you is left standing.',
      resumeSub: '60 lucid energy. The reflections are still mirroring.',
      gate: 'the glass hall', routeName: 'Mirror Knight', clearName: 'glass hall',
      resultsLabel: 'Reflections broken', railLabel: 'The glass reflections', victorySfx: 'bossLine',
      routeBlurb: 'Your own silhouette in plate. It knows your first move because it already played it backward.',
      resourceTip: 'The mirror repeats your phrase backward. Learn the turn and the second half is free.',
      whipColor: '#9fd8ff',
      drops: ['mirroredge', 'glassguard', 'reflectcharm'],
      gradeNotes: {
        S: 'The mirror never surprised you once. It shatters rather than be read.',
        A: 'Glass breaks cleanly. So does the knight’s answer.',
        B: 'You out-read your own reflection.',
        C: 'The hall rang with near misses. You left through the right door.',
        D: 'The dream pulled you through the glass.',
        E: 'You woke on the wrong side of the mirror.'
      }
    },
    {
      id: 'stag', dreamId: 'darkknight', index: 7, rank: 'D-', tier: 6,
      name: 'The Briar Stag', bossName: 'The Briar Stag', title: 'crown of the thistle wood',
      encounterName: 'The Briar Stag, the Thistle Wood',
      kicker: 'The thistle wood', model: 'stag', chart: 'stag', arena: 'thistle', audioVariant: 'stag',
      bpm: 138, bossHp: 2550, shield: .74, splits: false,
      lackeys: [
        { name: 'Thornling', label: 'Thornling I' },
        { name: 'Thornling', label: 'Thornling II' }
      ],
      lackeyHp: 300,
      shieldLabel: 'Thicket guard · −26%', shieldPct: 26,
      shieldHint: 'The thornlings hold the thicket', splitHint: 'Thicket cut · the Stag is exposed',
      coreHeld: 'THE THICKET HOLDS THE STAG',
      minionName: 'Thornling', minionWord: 'Thornling',
      patternName: 'The Pounce', patternHint: 'Three quick steps, then a breath. Follow the leap, never the bar.',
      introTitle: 'THE BRIAR STAG', introSub: 'Three steps, then the leap. Do not chase.',
      introSfx: 'bossLine',
      defenseSub: 'Three quick steps and a breath. Count the burst, not the bar.',
      attackSub: 'The stag is winded. Close before it leaps.',
      failTitle: '“The wood keeps what it catches.”',
      failSub: 'Antlers lower. The dream keeps your place.',
      winTitle: 'THE THISTLE WOOD PARTS',
      winSub: 'The Stag lowers its crown and becomes a path.',
      resumeSub: '60 lucid energy. The thicket is still breathing.',
      gate: 'the thistle wood', routeName: 'Briar Stag', clearName: 'thistle wood',
      resultsLabel: 'Thornlings felled', railLabel: 'The thistle thicket', victorySfx: 'bossLine',
      routeBlurb: 'A stag of thorn and root. It leaps in threes and rests in between.',
      resourceTip: 'Bursts are three single lanes. Breathe between phrases and do not rush the gap.',
      whipColor: '#a8d47a',
      drops: ['thornlance', 'barkmail', 'antlercharm'],
      gradeNotes: {
        S: 'You moved like the wood itself. The Stag bows its crown.',
        A: 'Every leap answered. The thicket opens.',
        B: 'You followed the burst and survived the landing.',
        C: 'The thorns found you, but the path did not close.',
        D: 'The dream carried you out of the briars.',
        E: 'You woke in a thorn bush. The Stag kept your place.'
      }
    },
    {
      id: 'wraith', dreamId: 'darkknight', index: 8, rank: 'D', tier: 7,
      name: 'The Lantern Wraith', bossName: 'The Lantern Wraith', title: 'light of the drowned fen',
      encounterName: 'The Lantern Wraith, the Drowned Fen',
      kicker: 'The drowned fen', model: 'wraith', chart: 'wraith', arena: 'fen', audioVariant: 'wraith',
      bpm: 124, bossHp: 2850, shield: .73, splits: false,
      lackeys: [
        { name: 'Mote', label: 'Mote I' },
        { name: 'Mote', label: 'Mote II' }
      ],
      lackeyHp: 250,
      shieldLabel: 'Mote guard · −27%', shieldPct: 27,
      shieldHint: 'Its motes hold the lantern', splitHint: 'Motes down · the lantern is bare',
      coreHeld: 'THE MOTES HOLD THE LIGHT',
      minionName: 'Mote', minionWord: 'Mote',
      patternName: 'The Drift', patternHint: 'Most beats land between the beats. Listen for the lantern, not the drum.',
      introTitle: 'THE LANTERN WRAITH', introSub: 'It drifts between the beats. Follow the light.',
      introSfx: 'boneLine',
      defenseSub: 'The light arrives off the beat. Listen where the drum is not.',
      attackSub: 'The lantern gutters. Strike through the dark.',
      failTitle: '“Come into the light.”',
      failSub: 'The lantern dims. The fen keeps your place.',
      winTitle: 'THE LANTERN GOES OUT',
      winSub: 'The fen is dark and quiet. Something in it exhales.',
      resumeSub: '60 lucid energy. The motes are still drifting.',
      gate: 'the drowned fen', routeName: 'Lantern Wraith', clearName: 'drowned fen',
      resultsLabel: 'Motes scattered', railLabel: 'The fen motes', victorySfx: 'boneLine',
      routeBlurb: 'A lantern with a grief inside it. Its light keeps half-time.',
      resourceTip: 'Off-beats are still beats. Tap the space just after the click, not on it.',
      whipColor: '#8fe0d0',
      drops: ['wispblade', 'fogwrap', 'lanterncharm'],
      gradeNotes: {
        S: 'You heard the spaces between the beats. The fen lets you through.',
        A: 'The light steadies. The Wraith fades with it.',
        B: 'You drifted with the lantern and did not drown.',
        C: 'The fen pulled at your ankles. You kept walking.',
        D: 'The dream dragged you to the bank.',
        E: 'You woke in black water. The lantern kept your place.'
      }
    },
    {
      id: 'duchess', dreamId: 'darkknight', index: 9, rank: 'D+', tier: 8,
      name: 'The Drowned Duchess', bossName: 'The Drowned Duchess', title: 'host of the flooded court',
      encounterName: 'The Drowned Duchess, the Flooded Court',
      kicker: 'The flooded court', model: 'duchess', chart: 'duchess', arena: 'court', audioVariant: 'duchess',
      bpm: 144, bossHp: 3200, shield: .72, splits: false,
      lackeys: [
        { name: 'Handmaiden', label: 'Handmaiden I' },
        { name: 'Handmaiden', label: 'Handmaiden II' }
      ],
      lackeyHp: 480,
      shieldLabel: 'Court guard · −28%', shieldPct: 28,
      shieldHint: 'Her court holds the throne', splitHint: 'Court dismissed · the Duchess is exposed',
      coreHeld: 'THE COURT HOLDS THE THRONE',
      minionName: 'Handmaiden', minionWord: 'Handmaiden',
      patternName: 'The Undertow', patternHint: 'Diagonal pairs pull you under; the court answers in straight chords.',
      introTitle: 'THE DROWNED DUCHESS', introSub: 'The court is underwater. The music is not.',
      introSfx: 'boneLine',
      defenseSub: 'Diagonals first, then straight chords. The undertow turns your hand.',
      attackSub: 'Her court is bowing. Answer while they are low.',
      failTitle: '“The court is always in session.”',
      failSub: 'The water closes over the throne. The dream keeps your place.',
      winTitle: 'THE FLOODED COURT RECEDES',
      winSub: 'The Duchess takes her last bow. The water goes still.',
      resumeSub: '60 lucid energy. Her handmaidens are still standing.',
      gate: 'the flooded court', routeName: 'Drowned Duchess', clearName: 'flooded court',
      resultsLabel: 'Handmaidens dismissed', railLabel: 'The drowned court', victorySfx: 'boneLine',
      routeBlurb: 'A queen beneath the water, keeping time with a drowned orchestra.',
      resourceTip: 'Diagonals are two lanes at once. Press them together — two hands, one chord.',
      whipColor: '#7fc6d8',
      drops: ['tideblade', 'courtmail', 'pearlcharm'],
      gradeNotes: {
        S: 'You led the court instead of following it. The Duchess curtsies.',
        A: 'The undertow broke around you. The throne is empty.',
        B: 'You kept your feet in the flooded court.',
        C: 'The water nearly took you. The bow saved you.',
        D: 'The dream floated you to the stairs.',
        E: 'You woke on the throne. The court kept your place.'
      }
    },
    {
      id: 'oath', dreamId: 'darkknight', index: 10, rank: 'C-', tier: 9,
      name: 'The Last Oath', bossName: 'The Last Oath', title: 'warden of the oathgate',
      encounterName: 'The Last Oath, the Oathgate',
      kicker: 'The oathgate', model: 'oath', chart: 'oath', arena: 'gate', audioVariant: 'oath',
      bpm: 150, bossHp: 3800, shield: .7, splits: false,
      lackeys: [
        { name: 'Oathbound', label: 'Oathbound I' },
        { name: 'Oathbound', label: 'Oathbound II' }
      ],
      lackeyHp: 620,
      shieldLabel: 'Oathbound guard · −30%', shieldPct: 30,
      shieldHint: 'The Oathbound hold the gate', splitHint: 'Oathbound fallen · the warden stands alone',
      coreHeld: 'THE GATE HOLDS ITS WARDEN',
      minionName: 'Oathbound', minionWord: 'Oathbound',
      patternName: 'The Last Oath', patternHint: 'Every road you have learned, returned at once. Two lanes. Never three.',
      introTitle: 'THE LAST OATH', introSub: 'Every road you have walked, at the gate. Two lanes. Never three.',
      introSfx: 'bossLine',
      defenseSub: 'Mirrors, tolls, pounces, undertow — every lesson at once. Read the pair, not the storm.',
      attackSub: 'The gate is open. Make the last answer count.',
      failTitle: '“The oath outlasts the oathbreaker.”',
      failSub: 'The gate closes gently. The dream keeps your place.',
      winTitle: 'THE OATHGATE OPENS',
      winSub: 'The warden steps aside. Beyond the gate, the dream is still dreaming.',
      resumeSub: '60 lucid energy. The Oathbound have not yielded.',
      gate: 'the oathgate', routeName: 'Last Oath', clearName: 'oathgate',
      resultsLabel: 'Oathbound felled', railLabel: 'The oathbound guard', victorySfx: 'bossLine',
      routeBlurb: 'The gate’s warden. It has learned every enemy you have already survived.',
      resourceTip: 'Mastery is density, not a fist. No phrase in this dream ever asks for three lanes.',
      whipColor: '#f0c98a',
      drops: ['oathblade', 'oathplate', 'oathseal'],
      gradeNotes: {
        S: 'You kept every oath and broke the gate. The warden salutes.',
        A: 'The last answer lands. The gate opens on the first try.',
        B: 'You walked through everything the road had taught you.',
        C: 'The gate nearly closed on you. Nearly is not closed.',
        D: 'The dream carried you past the warden.',
        E: 'You woke at the gate. The oath kept your place.'
      }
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
