# Synesthesia // Lucid Dreams — v0.3.2 (per-hand lucid energy)

## Where this folder sits

The repository is **versioned**: every shipped build keeps its own folder and the root `index.html` is only a launcher.

| Path | What it is | Rules |
| --- | --- | --- |
| `/index.html` | The **launcher** | Reads `versions/versions.json` and links to the live build. Never put game code here. |
| `versions/versions.json` | The version registry | `current` names the live version. `node tools/set-version.js <id>` switches it. |
| `current/` | The live playable game — v0.2.1, ten enemies | Only edited by a deliberate registry move. |
| `versions/v0.3.2/` (this folder) | v0.3.2 — each hand's own lucid energy on top of v0.3.1 | Current build. Copy it for any later version. |
| `versions/v0.3.1/` | Split-screen co-op, shared lucid energy | Shipped build. Do not edit. |
| `versions/v0.3.0/` | Harvest & Hearth and the issue pass, with the old shared-ring co-op | Archived build. |
| `versions/000-legacy-glyph-prototype/` | The old four-world single-file prototype, built from its `parts/` | **Legacy: do not copy its shape**, and never edit the generated `index.html` — edit its `parts/`. |

When a new version ships, copy this folder to a new version folder, add a registry entry, and repoint `current`. A shipped folder is not edited afterwards.

This folder is plain classic `<script>` files plus three stylesheets. No build step, no bundler, no dependencies, no assets, no network calls. It must run by opening `index.html` or through `tools/serve.js` (Bun). Do not introduce npm packages, TypeScript, frameworks, a bundler, or remote fonts.

## Run and check

```sh
# serve (Bun). 127.0.0.1 only, never 0.0.0.0
cd versions/v0.3.2 && bun tools/serve.js        # http://127.0.0.1:4173/

# syntax check every script (run after every edit)
cd versions/v0.3.2 && for f in js/*.js; do bun build "$f" --outfile "/tmp/check-$(basename "$f")" >/tmp/check.log 2>&1 || { echo "SYNTAX FAIL: $f"; cat /tmp/check.log; exit 1; }; done; echo "ALL JS PARSE OK"
```

There is no test suite. Verify behaviour in the running page (Console / `preview_evaluate`), not by reading the code back.

Useful URL overrides for testing a specific device or budget: `?input=touch|wasd|ijkl|arrows` and `?quality=auto|high|medium|low`.

## Files

| File | Responsibility |
| --- | --- |
| `index.html` | Screens (menu / selector / battle), overlays (pause, results, settings, tutorial, credits, calibrate), breathing HUD, the lucid map SVG. |
| `css/game.css` | The visual system, compact/mobile media queries. |
| `js/util.js` | Math, colour, storage, `isTouch`, `inputMode`, `quality`. Loaded first. |
| `js/audio.js` | `AudioEngine`: live-synthesised music per scene and every SFX. Battle variants: `goblins`, `bone`, and the seven `FOE_SCORES` (`widow`, `verger`, `mirror`, `stag`, `wraith`, `duchess`, `oath`). |
| `js/art.js` | Canvas art: sleeper room, orbs, arena, slime, goblin, bone, `drawFoe` (seven later bosses), `drawFoeMinion` (seven underling silhouettes), `drawFoeBiome`, rune rings, fog. |
| `js/chart.js` | The ten authored charts (`slime`, `goblins`, `bone`, `widow`, `verger`, `mirror`, `stag`, `wraith`, `duchess`, `oath`), judgment windows and the note timeline. `MAX_CHORD = 2` is enforced in `limitChords`; `tagChords` pairs simultaneous lanes. The slime chart is single-lane; goblins add ambush pairs; bone, widow, mirror, duchess and oath use authored two-note chords. |
| `js/enemies.js` | The Dark Knight route roster and rank ladder, now ten playable ranks F− → C−: Gloop, Skarn's Pack, Bone Choir, Bell Widow, Iron Verger, Mirror Knight, Briar Stag, Lantern Wraith, Drowned Duchess, Last Oath. Each has its own `chart`, `patternName`, `audioVariant`, guards, HP, shield, dialogue and drops. |
| `js/gear.js` | Earned gear, persistence (`syn.lucid.gear.v1`), loadout/stats, rank drops, clear records. |
| `js/armoury.js` | The armoury overlay: slots, stats, owned gear, equipping. |
| `js/ui.js` | Settings persistence, overlays, toasts, calibration, FPS readout. |
| `js/menu.js` / `js/selector.js` | Main menu; revolving dream selector + lucid map navigation. |
| `js/breathing.js` | Enter/touch breathing recovery. |
| `js/battle.js` | Rhythm engine: input, judgment, damage, splits, victory/failure. In co-op it owns two ring geometries, per-side note copies, per-side judgment, combo and **lucid energy**, per-side downs, and the ×1.9 boss/guard HP scale. |
| `js/battle_render.js` | Everything the battle draws, plus HUD sync. In co-op it draws the arena, bosses, telegraphs, anchors, notes, locks and judges once per side under that side's geometry, prints a DOWN scrim over a fallen half, and syncs the two HUD energy bars. |
| `js/app.js` | Scene switching, main loop, frame pacing, input routing. `App.makeBattle` picks the scene: Dream 01 → `BattleScene`, Dream 02 → `CalmDream`. |
| `js/calm.js` | **Dream 02 content.** `SYN.Farm`: the two rooms (field, hearth), their stations, dish, grades and notes; progress in `syn.lucid.harvest.v1`; `isOpen()` (the hearth opens after the field); the **chain** — the field's basket, the hearth's pantry and the guest's five reactions (`syn.lucid.harvest.chain.v1`). |
| `js/coop.js` | **Issue #8, local two-player.** `SYN.Coop`: who is recruited, fixed key ownership (left WASD+F, right IJKL+H), the latency check (ten alternating prompts, per-hand and pair grades, saved in `syn.lucid.coop.v1`), and the touch half rule. No networking. UI is painted by `ui.js` (`overlay-latency`). |
| `js/harvest.js` | **Dream 02 scene** (`SYN.CalmDream`): the tender band, the row (eight tender beats + one spoon-beat), the spoon (F), nudge/verdict, pause, results. No enemy, no failure, no lucidity loss. |
| `js/calm_art.js` | Field-at-dusk and hearth-at-night backdrops (built once per size), the basket/pot, rings, petals. |
| `js/calm_render.js` | The calm half of the battle screen: HUD sync (relabels the battle panels, restores them on exit), ring, band, notes, floaters. |
| `css/calm.css` | Everything scoped under `.is-calm` / `.is-kitchen`; Dream 01 cannot inherit a colour from it. |
| `tools/calm-shot.js` | Dev aid: one still of a calm room at a chosen size into `shots/`. Not loaded by the page. |

## Timing and input architecture (do not regress)

- **One clock.** `audio.now()` is `ctx.currentTime` whenever an AudioContext exists. Notes, judgment, animation and the music scheduler all read it. Never mix in `performance.now()` while a context exists; doing so puts scheduled beats minutes into the future.
- **Playhead = audio clock + `UI.settings.offset`**, via `inputTime()`. Desktop and touch share it.
- **Calibration:** the touch test is timer-driven (`setInterval`), not rAF-driven, so a throttled/background tab still advances. Its first pulse is at `start` (index 0), the class is held 320 ms for a visible flash, and the first pulse is tappable. Do not reintroduce `requestAnimationFrame` as the only driver.

**Windows:** base ±60 ms Perfect, ±120 ms Good, ±180 ms Nice, with auto-miss at +205 ms, multiplied by `Chart.windowScaleFor(encounter.tier)`: F− 1.35 (≈±81/162/243, auto-miss +277), F 1.2, F+ 1.08, and tiers 3–9 tightening toward .86 (C−). `Chart.noteWindows(note, sceneScale)` is the single object for judgment, catch range, auto-miss, the lit gate's on/off timing and the note's visible lifetime, so the circle that looks forgiving is the circle that judges. A per-note `forgive` (splinter 1.25, pack lackey 1.12) widens one beat further; the renderer must never hard-code ±180/±60 again. A note is only judged inside a window; an out-of-window press calls `missNote`, a press with no note in catch range is a ghost tap. Auto-miss and `MISS.ms` read the same value, so a press can never arrive after the note was already failed.
- **Two-note law:** `Chart.MAX_CHORD = 2`. `limitChords` drops any third simultaneous lane before sorting, and `tagChords` marks the surviving pair with `chord`, `chordId`, `chordSize` and `chordMate`. Never author a 3- or 4-lane step; if a future chart does, the guard silently removes the extra lane — fix the chart rather than raising the cap. Chords are announced by `announceChords` (`TOGETHER ×2` + `chordCall`) and drawn with a dashed link and double-pip badge. `addSplinterNotes` still places late beats only in clear gaps, so it cannot create a chord.
- **Input modes:** `touch`, `wasd` (WASD+F), `ijkl` (IJKL+H), `arrows` (Arrows+F), and `auto`. Defined once in `INPUT_MODES` (`util.js`). `battle.js` rebuilds key maps from it (`applyInputMode`), and `ui.js`'s `syncInputUI`/`syncTouchChrome` drive labels, the LOCK button and hints. Change the map in `util.js`, never in `battle.js`.
- **Split-screen co-op (v0.3.1, per-hand energy in v0.3.2):** in a co-op Dream 01 battle `this.coop` is true and `this.geoms` holds two full ring geometries (`p1` at `w*0.25`, `p2` at `w*0.75`). Every side-specific call must pass a side (`handleLane`, `findNote`, `strike`, `missNote`, `judge`, `flashFor`, `cycleTarget`); the renderer loops `drawSide` and temporarily swaps `this.geom`. Never fall back to the solo single ring when `coop` is true.
- **Co-op note ids are side-scoped.** `startTimeline` expands the authored chart twice via `noteFromAuthored`, suffixing `noteId` and `chordMate`. `findNote` filters by side before distance, and `handleLane` only answers notes on its own side. A p1 key must never take a p2 note (and vice versa). Splinter notes copy the side and use the same suffix when they copy a chord mate. Boss/minion actors stay single and shared; only the presentation and the note stream are doubled. Shared HP is scaled once by `COOP_HP_SCALE` (1.9) at enter, not per side.
- **Touch co-op:** a pointer belongs to the half of the stage it starts in. `pointerStates` has one state per side, keyed by `pointerId`; a move updates only its own side and a `pointerup` clears only the matching pointer. Lifting one thumb must not cancel the other. Do not reintroduce a single `pointerState` in co-op.
- **Per-hand combo:** `comboBySide` keeps each ring's streak; `this.combo` is the hotter streak for the shared HUD. `dropCombo(side)` resets only that side. Results use the global counts; the per-hand judge lines are `#judge-p1` / `#judge-p2` via `UI.judge(text, cls, side)`.
- **Per-hand lucid energy (v0.3.2):** `energyBySide` is the authority in co-op; `energyOf(side)` / `setEnergy(side, value)` are the only reads and writes on damage, ghost taps, flow, kills and recovery. `downBySide` marks a hand that reached zero: `downSide()` clears its judge, retires its active notes to `result:'down'`, and the renderer scrims that half. `checkEnergyState(side)` must be called with the note's side; the no-argument form checks only `activeSides()`. `beginFail()` runs only when `activeSides()` is empty. Never write `this.energy` directly in a co-op path: it is the solo bar and the healthier hand's value.
- **The co-op HUD energy panel is dual.** In a non-calm co-op battle the solo label, meter and state hide while `#coop-energy` shows two rows (`#energy-fill-p1/p2`, `#energy-value-p1/p2`, `#energy-state-p1/p2`); the shared Ward row stays in `.energy-solo .hud-sub`, so solo and Dream 02 keep their v0.3.1 height. `syncSideEnergy` prints `Down` at zero. Dream 02's `.is-calm` override hides the two rows and keeps its single shared Harmony bar.
- **The scene, not the menu switch, owns input.** `BattleScene.keyDown` / `keyUp` read `this.coop` (fixed at enter), not `Coop.enabled()`. Toggling Co-op in Settings during a fight is refused with a toast, so the rings and key handling can never diverge mid-battle. `Coop.owner` is a property of the two key sets and never falls back to p1 when the menu switch is off.
- **The latency check closes before its follow-up.** `finishCheck` only records results; `finishLatency` captures `onDone` and `_afterCheck`, closes the overlay, then calls them. The menu and selector both refuse to move while a dialog is open, so calling back first left a checked pair stuck. Closing the check with X drops the follow-up; Continue fires it exactly once.
- **Keys arrive as physical codes** (`e.code`, lowercased: `keyw`, `arrowup`) from `app.js`. `setBindings` maps both the physical code and the short visible key to each lane, so `?input=`, layout and a missing `e.code` all resolve. Lock keys use `lockCodes` (e.g. `keyf`, or `keyf`+`space` for arrows).
- **HUD keycaps carry `data-lane`**; `applyKeyLabels` writes the active layout into `laneEls`, never keyed by a physical letter that can collide (`D` down vs `D` right).
- In touch mode the lock hint says `LOCK`, the touch button is the pointer control, and `.swipe-hint` is set to `display:block` explicitly (the stylesheet hides it under `body.is-touch`). The LOCK button is visible in every mode: a 96 px disc on touch (84 px on phones), a compact pill above Pause on pointer devices.
- **Touch is additive, never exclusive.** `setBindings('touch')` builds the WASD + F map, so W/A/S/D and F keep working while the screen is the chosen surface. Never leave a player with an empty lane map.
- `auto` resolves to touch when touch exists and either the primary pointer is coarse (`pointer: coarse`) or the UA is mobile/tablet (`iPad|iPhone|iPod|Android|Mobile`). A touchscreen laptop reports fine pointers and no mobile UA, so it defaults to WASD; its screen is an explicit Settings choice. `?input=` still overrides auto.
- **Beat guide:** a Settings toggle (default on) plays a short synthesized tick on every chart beat and the lane circles pulse on the same beat. It reads `audio.now()` through the normal clock, so it cannot drift from the notes.
- **Shielded targeting:** when a boss is guarded by living minions, the blade auto-locks the lowest-HP guard instead of letting a 1-HP core soak hits behind an unbroken shield. An explicit boss lock (hold F) is respected until the next guard wave; the lock notice says which guard was taken.
- Settings is reachable from the menu, the selector (gear button) and the pause overlay, and `arrows` is a visible fourth control choice. The menu footer and tutorial keycaps read from the active mode.
- Dialogs are a stack: Settings opened over Pause hides/inerts Pause, Escape closes only the top dialog and keeps the battle paused, and closing restores the lower dialog. Only `pause` closing resumes the fight.
- Pointer rhythm input (taps/swipes) only fires when `U.isTouch` is true. Keyboard input stays live in every mode, including touch.
- `resetInputState()` runs on enter, pause, resume and after breathing.

## Performance rules (the game must stay smooth on weak devices)

- `U.quality` is `high` / `medium` / `low`, and `U.QUALITY_LEVELS` is the single source for DPR cap, ember density and particle scale. Read the level; do not hard-code counts.
- `App.autoDrops` may lower quality while the choice is `auto`, and only down, never up. A manual pick is never overridden.
- Do not allocate per frame. Gradients, paths and strings built inside `draw()` are a bug unless there is no alternative; cache them per lane or per scene.
- Do not set `shadowBlur` per drawn item. Set it once per batch.
- Canvas DPR is capped by quality; keep the cap in `resize()`.
- rAF freezes when the tab is hidden (`document.hidden` is true in this environment too). Scene state must never depend on frames arriving. Verify with DOM reads, direct method calls, `getAnimations().forEach(a => a.finish())`, or by pausing the scene first.

## Audio rules

- Web Audio needs a user gesture. Before one, set `audio.pendingScene`; `ensureScene()` starts it on the first real gesture. Never assume `playScene()` started while `ctx` is null.
- Scene gains are pre-MUSIC_BUS_GAIN headroom; keep the balance, raise `MUSIC_BUS_GAIN` only if the whole score is too quiet.
- Every strike plays a lane voice (`bladeUp/Down/Left/Right`), plus `slash`/`impact` on a hit and `wave` for the Lucent Wave. New attack types need their own voice.
- Pause always `suspend()`s and resume always `resume()`s.

## Balance (one-off measurement)

**Enemy I — Sir Gloop:** `enemies.js` 800 HP, splinter HP [140, 100], shield .8 (damage kept while splinters live); `battle.js` fallbacks match (`BOSS_HP` 800, `MINION_HP` [140, 100]); `MISS_COST` {defense 4, attack 3, unguarded 2}. Its chart is single-lane at every tier — never a chord, never four directions at once. Tier 0 spaces notes two beats apart; tier 2 tightens to one to one-and-a-half beats. Each split calls `addSplinterNotes`, which appends three (then four) late splinter beats with `forgive` 1.25, so more hands arrive but each is easier to hit. A splinter beat is placed only where every lane is clear for at least `.3 s` (or `.4` beat) around it; if no gap exists after 32 quarter-beat steps, that beat is dropped rather than stacked into a chord. Breathing and the reprise rebuild the authored timeline, so `restoreSplinterNotes()` re-inserts every split level's beats; living splinters never go silent. The starter kit is neutral (`dmg` 1, `guard/cut/energy/mana/mult` 0) so first-clear balance does not move.

**Enemy II — Skarn's Pack** (`enemies.js`): BPM 116, `audioVariant: 'goblins'` (the reed/woodblock `goblinBattleStep`, not the slime score), Skarn 1350 HP, Nib/Krag 270 HP each, chief takes 78% damage while a lackey lives, 40 cycles (the fight ends on HP long before the loop). Its entire F chart is chord-free: fast consecutive pairs teach ambush timing before simultaneous lanes appear at F+ and above. Its attack phrases are its own (paired call-and-response, scattershot ring, the chief's descending answer), not copies of the slime's. Target the pack first; lackey kills give +12 energy, raise `mult`, and a charm can raise both.

**Enemy III — The Bone Choir** (`enemies.js`, `chart.js`, `art.js`, `audio.js`): BPM 112, `audioVariant: 'bone'` (organ pedal, detuned choir, bone clack), 1400 HP, no shield, no minions, rank F+. Its chart is antiphonal: `LR`, `UD`, `LD`, `RU` and `UL` are simultaneous lanes, and the third tier turns the hand around, but the F+ patterns keep more single-lane space so the Bell Widow remains the denser chord fight. The nave art is `drawBone` + `drawBoneNave`; the two candle flames are the two voices. Drops `choirbone`, `requiemmail`, `hymntooth`.

**Enemies IV–X — the later road** (`enemies.js`, `chart.js`, `art.js`, `audio.js`, `gear.js`): rank E− → C−, tier 3 → 9, BPM 104–150, HP 1,850 → 3,800, each with two guards (280 → 620 HP) and a distinct pattern. `widow` (The Web) mirrors a lane half a beat later; `verger` (The Toll) strikes the same lane twice; `mirror` (The Reflection) plays a phrase forward then backward; `stag` (The Pounce) bursts in threes then breathes; `wraith` (The Drift) lands off the beat; `duchess` (The Undertow) uses diagonal chords; `oath` (The Last Oath) combines the earlier motifs at 150 BPM. Each has its own `FOE_SCORES` variant, `drawFoe` silhouette and `drawFoeBiome` arena. Underling notes carry `who > 0` / `source: 'minion'`; the renderer draws them as cold hollow diamonds on dashed telegraphs and `announceUnderlings` gives them a higher two-tick cue. All seven guard pools are real: the boss takes `shield` damage (0.70–0.78) until both guards are dead. Underling ownership is centralized in `actorForNote` / `isUnderlingNote`, which read `aliveMinions()` — Gloop splinters included — not `enc.lackeys`; `telegraphOrigin` asks the same function, so a cold diamond always starts at the body that threw it.

Scripted with the real `handleLane`/`missNote`/`damageTarget` paths, `enter()` lifecycle and neutral gear (Perfect = every note at +1 ms; Good = every note at +90 ms; Casual = 50% of notes at +40 ±70 ms; 20 seeded runs, fixed 30 Hz driver). The harness was temporary and is not committed, so these are one-off sanity checks, not a reproducible CI threshold.

**The figures below are the v0.2.0 baseline, before the v0.2.1 opening-rank easing** (wider F−/F/F+ windows, lower Gloop/Pack/Choir BPM and HP, and a 35 % smaller early miss cost). Do not quote them as current; re-run the same cases before publishing new balance claims.

- Gloop F− (v0.2.0): Perfect 33.2 s, 20/20; Good-only 34.1 s, 20/20; Casual 10/20 wins. v0.2.1 makes this strictly easier.
- Goblins F (v0.2.0): Perfect 14.8 s, 20/20; Good-only 26.8 s, 20/20; Casual 8/20 wins. The current F pattern is also chord-free.
- Bone Choir F+ (v0.2.0): Perfect 15.8 s, 20/20; Good-only 28.1 s, 20/20; Casual 3/20 wins. It remains the hardest of the opening three by design, but v0.2.1 widens its window and slows its pulse.

The F− fight is deliberately the longest-reading fight: its notes are spaced for teaching, while F and F+ are shorter but denser and less forgiving. Difficulty is read from the win rate and the window width, not from time-to-clear.

Re-run those cases if HP, shield, windows, miss costs or gear stats change. New gear makes an already-cleared rank easier; that is progression, not a first-clear fairness change. Best and clear records live in `Gear` (`syn.lucid.gear.v1`) only; the results screen and selector read the same store. Step 1's old dream-id best is merged on every `progress('gloop')` read and before `markCleared`, keeping the higher score/accuracy and the larger clear count.

## Ward and mana

- A defense note hit banks Ward and Mana by timing (Perfect 10/14, Good 6/9, Nice 3/4, plus gear).
- A broken block with 100 Ward spends 40 and absorbs the hit with no energy loss; with 12+ Ward it spends 12 and costs 4 energy; below 12 it costs 6 energy and says `INSUFFICIENT DEFENCE-CHARGE`.
- A failed attack spends 10 Mana and 3 energy; below 10 Mana it costs 5 energy and says `INSUFFICIENT MANA`.
- A ghost tap costs 1 energy and 1 Ward, breaks the combo, and never drains Mana.
- Repeated resource banners are throttled to one every 0.7 s; the cost and the `Miss` judgment still apply to every note. At 100 Mana the next clean strike unleashes the Lucent Wave (190 to every target).

## Known limitations

- **Split-screen co-op (v0.3.1)** was verified by driving the live page: menu → recruit → 10/10 latency → selector → Enter → split battle (coop true, geoms p1/p2, 1,576 notes = 2 × 788), left `A` and right `J` Perfect hits on the shared 1,520 HP, cross-hand note lookup rejected, two synthetic touch swipes with independent `pointerStates` and a one-thumb release, solo restart restoring one ring / 788 notes / 800 HP / key row, and no console or page errors. It was not played by two people on one keyboard, and touch was synthetic rather than a physical phone. The selector's fresh-save encounter mismatch was found and fixed during that pass.
- **Per-hand lucid energy (v0.3.2)** was verified by driving the live page at 1280×800, 390×844 and 844×390: both HUD rows visible, P1 down at 0 with P2 at 100 and the fight still live, a fallen hand's key inert, a P2 miss costing only P2 while a P2 strike still damaged the shared 1,520 HP, both hands at zero failing together, solo still one bar and one failure, a one-hand win opening the results with the down/standing line, critical warnings naming the correct hand and clearing on heal, second wind restoring both hands to 60, Dream 02 still showing one Harmony bar, no console or page errors, and every script parsing. Solo and Dream 02 HUD geometry (energy panel, boss panel, HUD height) matches v0.3.1 at 1281×720, 390×844 and 844×390. Not yet played by two people on one keyboard or a physical phone; touch was synthetic.
- **Dream 02 (v0.3.0)** was verified by driving the live page: selector → field → hearth, a row closing on its eighth tender beat and on its close beat exactly once, results and `Farm.record` writing progress, the hearth refusing to open before the field. Still frames were taken with `tools/calm-shot.js` at 1100×700 and 1180×760. The calm score and SFX were not auditioned by ear, the calm frames were not seen on a touch device, and the full six-row evening was not played by hand start to finish — only rows 0–1 of each room in real time, with the rest driven by direct calls.
- Visuals were inspected through deterministic canvas frames at 1280×800 (desktop browser, quality high): the white circular notes, hot lane gate, target pill and Sir Gloop's first fight were checked. They were not checked on a physical touch device, and mobile layout was only checked through DOM/computed styles, not a screenshot.
- Audio was not auditioned by ear in this environment; the bone variant, beat tick and bone line are verified by code path and runtime calls only.
- The map is in-game world navigation inside the selector, not a walkable tile map.
- The ten playable enemies form a picker, not a hard unlock chain: any rank can be challenged first. Clearing the tenth opens no eleventh fight; the Dark Knight route ends at the Last Oath until the second ten are authored.
- This build is `versions/v0.3.2/`; `current/` remains the v0.2.1 Dream 01 build until the registry is deliberately repointed. The Quiet Choir, the Open Window, the second ten enemies and the Enemy XX finale are design, not code.
- The ten-fight difficulty ramp was checked chart-by-chart (note count, max chord, tier, BPM, HP) and every model was rendered offscreen, but it has not been playtested end-to-end with every gear loadout. Treat the later ranks as tuned-but-unmeasured.
- Walkable traversal is not implemented. Two-player is local split-screen only (one keyboard, one screen); there is no networking, no second-device play and no online lobby.
- Lackey kills restore energy directly and raise the loot multiplier. There is no separate potion item or consumable inventory yet; the `potion` sound/message is the feedback for that recovery.
- Gear changes damage, trail, ward economy and kill rewards; a separate gear-gated "special beat" unlock is not in this slice.
- The camp/fog background still paints some gradients per frame; actor paints and pose objects are cached, but no frame-time measurement was taken on low-end hardware.
- Every chart is 40 cycles for the backing score; each authored fight ends on HP long before the loop, but a very slow player can hear it reprise.
- The seven new `drawFoe` / `drawFoeMinion` silhouettes cache their gradients per context, geometry, colour, canvas size and scale; legacy slime/goblin/bone art and the fog still paint gradients per frame, and no frame-time measurement was taken on low-end hardware for the new bosses.
- Underling art is one shared small-body renderer with seven silhouettes; it is readable and colour-coded, but less detailed than the boss paintings.
