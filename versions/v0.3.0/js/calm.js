/* ══════════════════════════════════════════════════════════════════════════
   CALM — Dream 02 · Harvest & Hearth, as content.

   Two dreams on one mechanic: the FIELD grows six crops, the HEARTH cooks
   what the field grew. Same ring, same tender band, same WASD + F, same
   spoon-beat (F) — the hearth books a different arrival pattern and a slower
   pulse, and the field's last rows move a half-beat. Nothing here touches
   Dream 01.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var U = window.SYN.U;

  var CALM_ROUTES = [
    {
      id: 'field', dreamId: 'harvest', harvest: true, index: 0,
      name: 'The Field at Dusk', bossName: 'The Field', title: 'a garden between naps',
      kicker: 'Harvest · the field', kind: 'garden',
      bpm: 66, focus: 1.25, audioVariant: 'garden',
      patternName: 'The Patient Furrow',
      patternHint: 'One tender beat at a time. Press a direction while the golden band covers the beat.',
      resourceTip: 'F plants a seed on the spoon-beat.',
      introTitle: 'THE FIELD AT DUSK',
      introSub: 'The rows are already here. You only have to keep time with them.',
      stations: [
        { name: 'Sunroot', from: 'sunroot' },
        { name: 'Fernheart', from: 'fernheart' },
        { name: 'Goldbean', from: 'goldbean' },
        { name: 'Duskberry', from: 'duskberry' },
        { name: 'Hush Lentil', from: 'hushtlentil' },
        { name: 'Lull Marrow', from: 'lullmarrow' }
      ],
      winSub: 'The last row is watered. The field keeps its own time now.',
      gradeNotes: {
        S: 'Every furrow, every touch. The field will remember the shape of your hands.',
        A: 'The harvest is in. The evening is warm and nothing is urgent.',
        B: 'Good rows, a few green patches. Tomorrow has room for them.',
        C: 'Some of the seeds went in late. The soil is forgiving.',
        D: 'The field did most of the work while you watched. It does not mind.',
        E: 'Nothing was lost. The field keeps what you leave, and grows it slowly.'
      }
    },
    {
      id: 'hearth', dreamId: 'harvest', harvest: true, index: 1,
      name: 'The Hearth at Night', bossName: 'The Hearth', title: 'a kitchen that keeps your place',
      kicker: 'Harvest · the hearth', kind: 'kitchen',
      bpm: 74, focus: 1.15, audioVariant: 'hearth',
      patternName: 'The Slow Simmer',
      patternHint: 'The hearth answers a little quicker than the field. Wait for the band, then press the direction.',
      resourceTip: 'F serves on the spoon-beat.',
      introTitle: 'THE HEARTH AT NIGHT',
      introSub: 'Everything that woke in the field is already on the bench.',
      dish: 'Hearth Stew',
      stations: [
        { name: 'Warm Water', from: null },
        { name: 'Sunroot & Thyme', from: 'sunroot' },
        { name: 'Goldbean Runner', from: 'goldbean' },
        { name: 'Hush Lentil Stew', from: 'hushtlentil' },
        { name: 'Duskberry & Cream', from: 'duskberry' },
        { name: 'Hearth Stew', from: 'lullmarrow' }
      ],
      winSub: 'The fire is banked, the bowls are full, and the dream smells like dinner.',
      gradeNotes: {
        S: 'Not one burned thing. The hearth bows to a steady hand.',
        A: 'A proper supper. The pot is scraped clean.',
        B: 'Good food, a little rushed in places. Nobody will mind.',
        C: 'The soup went in a while after the onion. It became something else.',
        D: 'The kettle did most of it. It was a kind evening anyway.',
        E: 'Warm, whatever it was. The hearth kept your place.'
      }
    }
  ];

  var CROPS = {
    sunroot: { name: 'Sunroot', color: '#f2b45e', tint: '#ffe6b0' },
    fernheart: { name: 'Fernheart', color: '#8fd07e', tint: '#d8f2c6' },
    goldbean: { name: 'Goldbean', color: '#e6cf6a', tint: '#fff4c0' },
    duskberry: { name: 'Duskberry', color: '#a98ce0', tint: '#e2d3ff' },
    hushtlentil: { name: 'Hush Lentil', color: '#c9ad8e', tint: '#f2e4cf' },
    lullmarrow: { name: 'Lull Marrow', color: '#d8d0a4', tint: '#f6f1d8' }
  };

  var STORE_KEY = 'syn.lucid.harvest.v1';

  var Farm = {
    crops: CROPS,
    /* A room earns its next when it is finished at all: the calm dream is
       not a test, so it never walls the evening behind a grade. */
    isOpen: function (id) {
      var idx = 0;
      for (var i = 0; i < CALM_ROUTES.length; i++) if (CALM_ROUTES[i].id === id) idx = i;
      for (var j = 0; j < idx; j++) if (!Farm.progress(CALM_ROUTES[j].id).clears) return false;
      return true;
    },
    all: function () { return CALM_ROUTES.slice(); },
    byId: function (id) {
      for (var i = 0; i < CALM_ROUTES.length; i++) if (CALM_ROUTES[i].id === id) return CALM_ROUTES[i];
      return null;
    },
    progress: function (id) {
      var all = U.storage.get(STORE_KEY, {}) || {};
      return all[id] || { clears: 0, best: null };
    },
    record: function (id, result) {
      var all = U.storage.get(STORE_KEY, {}) || {};
      var p = all[id] || { clears: 0, best: null };
      p.clears = (p.clears || 0) + 1;
      p.last = result;
      if (!p.best || (result.accuracy || 0) > (p.best.accuracy || 0)) p.best = result;
      all[id] = p;
      U.storage.set(STORE_KEY, all);
      return p;
    },
    reset: function () { U.storage.set(STORE_KEY, {}); }
  };

  /* Issue #7: the story chain. A field harvest is a basket; the basket is
     what the hearth can cook from; the dish is what the guest tastes; the
     guest's reaction is the end of the evening. Each hop records the grade
     that carried it, so a late field night still arrives at the hearth as
     green food rather than as nothing. */
  var CHAIN_KEY = 'syn.lucid.harvest.chain.v1';
  var STAGE_NAMES = { S: 'a perfect night', A: 'a good night', B: 'a fair night', C: 'a patchy night', D: 'a thin night', E: 'a night that barely happened' };
  var GUEST = 'the neighbour at the gate';
  Farm.chain = function () {
    return U.storage.get(CHAIN_KEY, {}) || {};
  };
  Farm.chainStage = function (stage) {
    var c = Farm.chain();
    return c[stage] || null;
  };
  Farm.recordChain = function (stage, data) {
    var c = Farm.chain();
    c[stage] = data;
    c.updatedAt = Date.now();
    U.storage.set(CHAIN_KEY, c);
    return c[stage];
  };
  Farm.stageName = function (grade) { return STAGE_NAMES[grade] || STAGE_NAMES.C; };

  /* What the field left on the bench. No field yet means the hearth opens
     with warm water and whatever the pantry had. */
  Farm.pantry = function () {
    var field = Farm.chainStage('field');
    if (!field) return null;
    return { grade: field.grade || 'C', blooms: field.blooms || 0, crops: (field.crops || []).slice() };
  };

  /* The guest's five reactions, from the dish's grade and how many crops
     came in at their best. Nothing is a loss: every tier gets fed. */
  Farm.guestReaction = function (dishGrade, blooms) {
    var g = dishGrade || 'C';
    var b = blooms || 0;
    if (g === 'S') return { tier: 5, title: 'They go quiet at the first spoonful.', line: 'Then they put the spoon down and look at you like you have been hiding something.', extra: b + ' crops came in at their very best.' };
    if (g === 'A' || b >= 4) return { tier: 4, title: 'They ask what is in it.', line: 'You tell them. They write none of it down, and eat it all.', extra: b ? b + ' crops came in at their best.' : 'Everything on the bench made it into the pot.' };
    if (g === 'B' || b >= 2) return { tier: 3, title: 'They finish the bowl.', line: 'It is good. Not the meal they expected, which is better.', extra: b ? b + ' crops could not have done more.' : 'Nothing went green into the pot twice.' };
    if (g === 'C' || g === 'D') return { tier: 2, title: 'They warm their hands on the bowl.', line: 'A slow evening, and warm. Some suppers are only for sitting near.', extra: b ? b + ' crops were at their best.' : 'Some food is picked green and goes in anyway. It still counts.' };
    return { tier: 1, title: 'They eat in silence.', line: 'The pot was honest. The fire kept the room. Tomorrow the rows are still there.', extra: b ? b + ' crops were at their best.' : 'Green food, given warm. That is still a meal.' };
  };

  window.SYN.Farm = Farm;
  window.SYN.CALM_ROUTES = CALM_ROUTES;
  window.SYN.Calm = { routes: CALM_ROUTES, crops: CROPS, Farm: Farm };
})();
