# Synesthesia // Lucid Dreams — Step 1 + Step 2 vertical slice (`slice/`)

## The two versions in this repository

| Path | What it is | Rules |
| --- | --- | --- |
| `/index.html` (built from `parts/` with `parts/build.sh`) | The older, larger single-file build | **Treated as legacy architecture: do not copy its shape.** Only change it if explicitly asked, and then edit `parts/`, never the generated `index.html`. |
| `slice/` | The active Step 1 vertical slice | All new work happens here. |

`slice/` is plain classic `<script>` files plus one stylesheet. No build step, no bundler, no dependencies, no assets, no network calls. It must run by opening `slice/index.html` or through `slice/tools/serve.js` (Bun). Do not introduce npm packages, TypeScript, frameworks, a bundler, or remote fonts.

## Run and check

```sh
# serve (Bun). 127.0.0.1 only, never 0.0.0.0
cd slice && bun tools/serve.js          # http://127.0.0.1:4173/

# syntax check every script (run after every edit)
cd slice && for f in js/*.js; do bun build "$f" --outfile "/tmp/check-$(basename "$f")" >/tmp/check.log 2>&1 || { echo "SYNTAX FAIL: $f"; cat /tmp/check.log; exit 1; }; done; echo "ALL JS PARSE OK"
```

There is no test suite. Verify behaviour in the running page (Console / `preview_evaluate`), not by reading the code back.

Useful URL overrides for testing a specific device or budget: `?input=touch|wasd|ijkl|arrows` and `?quality=auto|high|medium|low`.

## Files

| File | Responsibility |
| --- | --- |
| `index.html` | Screens (menu / selector / battle), overlays (pause, results, settings, tutorial, credits, calibrate), breathing HUD, the lucid map SVG. |
| `css/game.css` | The visual system, compact/mobile media queries. |
| `js/util.js` | Math, colour, storage, `isTouch`, `inputMode`, `quality`. Loaded first. |
| `js/audio.js` | `AudioEngine`: live-synthesised music per scene and every SFX. |
| `js/art.js` | Canvas art: sleeper room, orbs, arena, slime, rune rings, fog. |
| `js/chart.js` | The authored charts (slime + goblins), judgment windows, builds the note timeline. Keeps `ambush` and `who` on goblin notes. |
| `js/enemies.js` | The Dark Knight route roster and rank ladder: Gloop, Skarn's Pack, the locked Bone Choir; charts, HP, shields, dialogue, drops. |
| `js/gear.js` | Earned gear, persistence (`syn.lucid.gear.v1`), loadout/stats, rank drops, clear records. |
| `js/armoury.js` | The armoury overlay: slots, stats, owned gear, equipping. |
| `js/ui.js` | Settings persistence, overlays, toasts, calibration, FPS readout. |
| `js/menu.js` / `js/selector.js` | Main menu; revolving dream selector + lucid map navigation. |
| `js/breathing.js` | Enter/touch breathing recovery. |
| `js/battle.js` | Rhythm engine: input, judgment, damage, splits, victory/failure. |
| `js/battle_render.js` | Everything the battle draws, plus HUD sync. |
| `js/app.js` | Scene switching, main loop, frame pacing, input routing. |

## Timing and input architecture (do not regress)

- **One clock.** `audio.now()` is `ctx.currentTime` whenever an AudioContext exists. Notes, judgment, animation and the music scheduler all read it. Never mix in `performance.now()` while a context exists; doing so puts scheduled beats minutes into the future.
- **Playhead = audio clock + `UI.settings.offset`**, via `inputTime()`. Desktop and touch share it.
- **Windows:** ±55 ms Perfect, ±110 ms Good, ±165 ms Nice. A note is only judged inside a window; an out-of-window press calls `missNote`, a press with no note in catch range is a ghost tap. Auto-miss at +190 ms.
- **Input modes:** `touch`, `wasd` (WASD+F), `ijkl` (IJKL+H), `arrows` (Arrows+F), and `auto`. Defined once in `INPUT_MODES` (`util.js`). `battle.js` rebuilds key maps from it (`applyInputMode`), and `ui.js`'s `syncInputUI`/`syncTouchChrome` drive labels, the LOCK button and hints. Change the map in `util.js`, never in `battle.js`.
- **Keys arrive as physical codes** (`e.code`, lowercased: `keyw`, `arrowup`) from `app.js`. `setBindings` maps both the physical code and the short visible key to each lane, so `?input=`, layout and a missing `e.code` all resolve. Lock keys use `lockCodes` (e.g. `keyf`, or `keyf`+`space` for arrows).
- **HUD keycaps carry `data-lane`**; `applyKeyLabels` writes the active layout into `laneEls`, never keyed by a physical letter that can collide (`D` down vs `D` right).
- In touch mode the lock hint says `LOCK`, the touch button replaces the key row, and `.swipe-hint` is set to `display:block` explicitly (the stylesheet hides it under `body.is-touch`).
- `auto` is a policy: it resolves to touch on touch-capable hardware and to WASD on a non-touch desktop before the key map is built. Never leave an automatic player with an empty lane map.
- Settings is reachable from the menu, the selector (gear button) and the pause overlay, and `arrows` is a visible fourth control choice. The menu footer and tutorial keycaps read from the active mode.
- Dialogs are a stack: Settings opened over Pause hides/inerts Pause, Escape closes only the top dialog and keeps the battle paused, and closing restores the lower dialog. Only `pause` closing resumes the fight.
- Desktop rhythm input is keyboard only; touch taps/swipes only fire when `U.isTouch` is true.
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

## Balance (verified)

**Enemy I — Sir Gloop** is unchanged: `BOSS_HP` 1400, `MINION_HP` [200, 150], `BOSS_SHIELD` .8 (damage kept while splinters live), `MISS_COST` {defense 5, attack 4, unguarded 3}. The starter kit is neutral (`dmg` 1, `guard/cut/energy/mana/mult` 0) so first-clear balance does not move.

**Enemy II — Skarn's Pack** (`enemies.js`): BPM 126, `audioVariant: 'goblins'` (the reed/woodblock `goblinBattleStep`, not the slime score), Skarn 1600 HP, Nib/Krag 330 HP each, chief takes 70% damage while a lackey lives, 156 authored ambush notes over the full chart, 40 cycles (the fight ends on HP long before the loop). Its attack phrases are its own (paired call-and-response, scattershot ring, the chief's descending answer), not copies of the slime's. Target the pack first; lackey kills give +12 energy, raise `mult`, and a charm can raise both.

Scripted with the real `handleLane`/`missNote`/`damageTarget` paths and neutral gear (all inputs judged Good at +90 ms; 35% of notes hit at random):

- Gloop: Good-only wins at 32.5 s, 100 energy; 35% fails at 21.6 s and reaches breathing.
- Goblins: Good-only wins at 26.8 s, 100 energy, 2 Lucent Waves; 35% fails at 15.0 s and reaches breathing.

Re-run those two cases if HP, shield, damage windows or gear stats change. New gear makes an already-cleared rank easier; that is progression, not a first-clear fairness change. Best and clear records live in `Gear` (`syn.lucid.gear.v1`) only; the results screen and selector read the same store. Step 1's old dream-id best is merged on every `progress('gloop')` read and before `markCleared`, keeping the higher score/accuracy and the larger clear count.

## Ward and mana

- A defense note hit banks Ward and Mana by timing (Perfect 10/14, Good 6/9, Nice 3/4, plus gear).
- A broken block with 100 Ward spends 40 and absorbs the hit with no energy loss; with 12+ Ward it spends 12 and costs 5 energy; below 12 it costs 8 energy and says `INSUFFICIENT DEFENCE-CHARGE`.
- A failed attack spends 10 Mana and 4 energy; below 10 Mana it costs 6 energy and says `INSUFFICIENT MANA`.
- At 100 Mana the next clean strike unleashes the Lucent Wave (190 to every target).

## Known limitations

- Per-frame visuals are inspected only through geometry/state in this environment, not by eye; the new goblin arena, armoury layout and ambush chevrons were not eyeballed.
- The map is in-game world navigation inside the selector, not a walkable tile map.
- The Bone Choir (skeleton) is authored as a locked fog node; Enemy III, walkable traversal and 2P are not implemented.
- The two playable enemies form a picker, not a hard unlock chain: Skarn can be challenged before Gloop, and clearing Gloop does not open a third fight. The fog node is the honest end of this slice.
- Lackey kills restore energy directly and raise the loot multiplier. There is no separate potion item or consumable inventory yet; the `potion` sound/message is the feedback for that recovery.
- Gear changes damage, trail, ward economy and kill rewards; a separate gear-gated "special beat" unlock is not in this slice.
- The camp/fog background still paints some gradients per frame; actor paints and pose objects are cached, but no frame-time measurement was taken on low-end hardware.
- The goblin chart is 40 cycles for the backing score; the authored fight ends on HP, but a very slow player can hear the loop reprise.
