/* ==========================================================================
   CHART — deterministic note streams per dream + intensity
   ========================================================================== */

  var BASE_WINDOWS = { perfect: 0.058, good: 0.105, nice: 0.158 };

  function buildChart(world, intensityIndex, level, levelIndex) {
    var inten = INTENSITIES[clamp(intensityIndex | 0, 0, 2)];
    var chapter = level || (LEVELS[world.id] ? LEVELS[world.id][0] : null);
    var chapterIndex = isFinite(levelIndex) ? levelIndex : 0;
    var beat = 60 / world.bpm;
    var eighth = beat / 2;
    var sixteenth = beat / 4;
    var speedFactor = 1 + 0.12 * save.upgrades.current;
    var approach = inten.approach * speedFactor;
    var leadIn = Math.max(3.6, approach + 1.75);
    var songLen = chapter ? chapter.duration : 72;
    var density = chapter ? chapter.density : 1;
    var duration = leadIn + songLen + 2.8;
    var grace = graceMs() / 1000;
    var windows = {
      perfect: BASE_WINDOWS.perfect + grace,
      good: BASE_WINDOWS.good + grace,
      nice: BASE_WINDOWS.nice + grace
    };

    var rng = mulberry32(hashStr(world.id + '|' + (chapter ? chapter.id : 'free') + '|' + inten.id + '|chart5'));
    var totalSlots = Math.floor(songLen / eighth);
    var patterns = [
      [0, 1, 2, 3, 2, 1, 0, 2],
      [3, 2, 1, 0, 2, 1, 3, 2],
      [0, 2, 1, 3, 0, 2, 3, 1],
      [1, 0, 2, 0, 3, 2, 1, 2],
      [0, 0, 2, 2, 1, 3, 1, 3],
      [2, 3, 0, 1, 3, 0, 2, 1],
      [0, 3, 1, 2, 0, 2, 3, 1],
      [3, 1, 2, 0, 1, 3, 0, 2],
      [0, 2, 3, 2, 1, 0, 2, 1],
      [2, 1, 0, 3, 1, 2, 0, 3]
    ];
    var notes = [];
    var pattern = patterns[randInt(rng, 0, patterns.length - 1)];
    var patternPos = 0;
    var lastLane = -1;
    var lastTime = -10;
    var lastSlotLane = -1;

    function free(time, lane, gap) {
      for (var j = notes.length - 1; j >= 0; j--) {
        if (time - notes[j].time > 0.45) break;
        if (notes[j].lane === lane && Math.abs(notes[j].time - time) < gap) return false;
      }
      return true;
    }

    function add(time, lane, strength) {
      if (time < leadIn - 0.01 || time > leadIn + songLen - 0.35) return false;
      if (lane < 0 || lane > 3) return false;
      if (!free(time, lane, 0.1)) return false;
      notes.push({
        time: time,
        lane: lane,
        judged: false,
        result: '',
        accent: strength || 1
      });
      return true;
    }

    for (var i = 0; i < totalSlots; i++) {
      var t = leadIn + i * eighth;
      var progress = i / totalSlots;
      var section = Math.min(7, Math.floor(progress * 8));
      var curve = inten.curve[section];
      var p = clamp(inten.nps * eighth * curve * density, 0.06, 0.94);

      /* breathers: the first four slots of every fourth phrase stay sparse */
      if (i % 128 < 3) p *= 0.35;

      if (rng() < p) {
        var lane = pattern[patternPos % pattern.length];
        patternPos++;
        if (lane === lastLane && t - lastTime < 0.2) lane = (lane + 1 + (rng() < 0.5 ? 1 : 0)) % 4;
        if (!free(t, lane, 0.12)) lane = (lane + 2) % 4;
        if (add(t, lane)) {
          lastLane = lane;
          lastTime = t;
          lastSlotLane = lane;

          /* 16th-note flourish once the dream has opened up */
          if (inten.id !== 'dreamy' && progress > 0.34 && rng() < 0.1) {
            var flourishLane = (lane + (rng() < 0.5 ? 1 : 3)) % 4;
            add(t + sixteenth, flourishLane, 0.7);
          }

          /* double-note jumps later in the song */
          if (progress > 0.52 && rng() < (inten.id === 'fever' ? 0.055 : 0.028)) {
            var jumpLane = (lane + 2) % 4;
            add(t, jumpLane, 0.5);
          }
        }
      }

      /* every 16 bars, a short four-note roll across the lanes */
      if (i > 0 && i % 256 === 0 && progress > 0.2) {
        for (var k = 0; k < 4; k++) {
          var rt = t + k * sixteenth;
          var rlane = (lastSlotLane + k + 1) % 4;
          add(rt, rlane, 0.6);
        }
        lastLane = (lastSlotLane + 4) % 4;
        lastTime = t + sixteenth * 3;
      }

      if (i % 32 === 31) {
        pattern = patterns[randInt(rng, 0, patterns.length - 1)];
        patternPos = 0;
      }
    }

    notes.sort(function (a, b) {
      if (a.time !== b.time) return a.time - b.time;
      return a.lane - b.lane;
    });

    /* Guarantee the chart is never empty or thin. */
    if (notes.length < 40) {
      var step = Math.max(eighth, songLen / 60);
      var laneSeq = [0, 1, 2, 3, 2, 1];
      for (var q = 0, tt = leadIn; tt < leadIn + songLen - 1; q++, tt += step) {
        var ln = laneSeq[q % laneSeq.length];
        if (free(tt, ln, 0.1)) notes.push({ time: tt, lane: ln, judged: false, result: '', accent: 1 });
      }
      notes.sort(function (a, b) { return a.time - b.time || a.lane - b.lane; });
    }

    var firstNote = notes.length ? notes[0].time : leadIn;
    var lastNote = notes.length ? notes[notes.length - 1].time : leadIn;

    return {
      notes: notes,
      total: notes.length,
      duration: duration,
      leadIn: leadIn,
      firstNote: firstNote,
      lastNote: lastNote,
      approach: approach,
      windows: windows,
      bpm: world.bpm,
      world: world,
      level: chapter,
      levelIndex: chapterIndex,
      intensity: intensityIndex,
      sectionBounds: null
    };
  }
