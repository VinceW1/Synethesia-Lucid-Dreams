# Synesthesia // Lucid Dreams — full game prompt (rewritten)

> **How to use this file — quickest way:** open **`slice/GAME_PROMPT.txt`** (same text, plain, no markers), select all, copy, paste into a fresh chat. It is ~3,400 words and contains only the prompt.
>
> **This file** holds the same prompt between "PROMPT START" and "PROMPT END", plus notes for you afterwards. Everything in between explains the whole game, not only Step 1, and points at the working slice build in `slice/` as the reference implementation to copy from. If you edit the prompt here, regenerate the .txt with `cd slice && awk 'f && /^## PROMPT END/{exit} f{print} /^## PROMPT START/{f=1}' GAME_PROMPT.md | sed 's/^### /## /' > GAME_PROMPT.txt`.

---

## PROMPT START

### TASK & ROLE

Act as a senior game developer and technical designer. You are continuing **Synesthesia // Lucid Dreams**, a browser rhythm-fantasy game about fighting inside dreams. Build and extend it as a playable game — never as a mock-up, and never with placeholder rhythm timing. The music, the beat chart, the judgment and the enemy's behaviour must all be real.

The repository already contains a **working vertical slice** of the first dream, in `slice/`. Treat it as the reference implementation: read it, run it, copy its patterns, and keep its contracts. `slice/AGENTS.md` is the authority on architecture, timing, performance and balance — read it before editing anything.

The root `index.html` and `parts/` are an older, larger single-file build. Do **not** copy its shape and do not edit it unless explicitly asked.

---

### 1. The idea, in full

This is a rhythm game made of **dreams**. Each dream is a different kind of world — a fantasy RPG battlefield, and later other genres and moods — each one shaped like the dreams people actually have: foggy, half-remembered, emotionally coloured, sometimes calm and sometimes violent.

The dream decides how the game *feels*, not just how it looks:

- the **shapes** of incoming beats,
- the **sounds** they make,
- the **colour language** of attacks and warnings,
- the **way failure is expressed** (the screen shakes, fades or flickers),
- the **music** and its tempo,
- the **enemy's behaviour**.

All of it runs on one shared core system, so a new dream is content on top of a stable engine, not a rewrite.

**The core is osu!-like in timing but not in input.** Beats approach from four sides with a shrinking approach circle that tells you *when* to hit, exactly like osu!'s approach rings — but you never move a mouse cursor along a path. You answer a direction with a direction:

> A beat arrives from the top → you slash upward (press `W`, or swipe up, or tap the up ring).

That is the whole game in one sentence, and it is what every dream must preserve.

**The player is a lucid dreamer.** In the main menu they are asleep, and dreams float above them. They "synthesise" lucidity to enter a dream, choose which dream, and then fight inside it. When their **Lucid Energy** runs out they lose lucidity, wake up, and must breathe themselves back under to continue. That loop — sleep, lucid, lose it, breathe back — is the identity of the game, not a fail screen bolted on.

---

### 2. Input: the four laws

1. **Keyboard is locked to the game.** `WASD` + `F` for player one, `IJKL` + `H` for player two (splitscreen, later). The right mouse button and its context menu are disabled so no browser popup can interrupt a run. Nothing in the game requires a mouse.
2. **Touch is first-class, and detected, not assumed.** A coarse-pointer device (phone or tablet) offers touch and a latency calibration check; a touchscreen laptop keeps its keyboard as the default and can choose touch in Settings. Once touch is chosen, it tells the player plainly: *swipe or tap to play*. Touch is never a degraded fallback — the tap targets and swipes must be as accurate as a keypress, and the keyboard stays live as a fallback.
3. **The input mode is a setting, not a guess.** Touch, `WASD`+`F`, `IJKL`+`H` (and arrows as a convenience) are switchable from Settings at any time, including mid-battle, without a reload. Every on-screen affordance — key labels, the target-lock button, hints — follows the chosen mode rather than the hardware. The target-lock button is present in every mode, not just touch.
4. **One clock.** Timing comes from the audio clock, never from frame timing. A dropped frame must never desynchronise the chart from the music or change a judgment.

Optional aids: a per-player timing offset (in ms), and pause (`Escape`), mute (`M`), and breathing input on `Enter`.

---

### 3. Flow, screen by screen

**A. Main Menu — the sleeping state.**
A person sleeping, slightly grey-tinted, calm. Dream orbs drift in slow random motion above them, each an unread dream. Bottom-left, stacked casually: **Synthesize Lucid Energy** (the start button), Tutorial, Settings, Credits. Nothing else competes for attention; the menu should feel like the moment before sleep.

**B. Lucid Selector — the dreams align.**
Pressing *Synthesize Lucid Energy* does not jump to a list. The screen says, in effect, that you have entered lucid dreaming, and the drifting orbs **align into a structured revolving carousel** above the sleeper. The carousel can be browsed by swipe or by click; each dream shows its **difficulty, music genre and calmness** so the choice is informed, not blind. A lucid **map** is visible here — the world route, the enemies beaten and the vague shadows of those not yet beaten — so the selector reads as a place, not a menu. Clicking a dream zooms the camera into it (a real transition, not a cut) and the battle begins.

**C. Battle.**
The dream's arena. The enemy moves, telegraphs, and throws directional beats. The player blocks and attacks on the beat. Lucid Energy drains on failure. See §4.

**D. Losing lucidity.**
When Lucid Energy hits **zero**, the enemy says goodbye, the dream dissolves, and the camera zooms out to the sleeping character from the main menu, with the music muffled behind a low-pass filter. Nothing is "Game Over": the player is simply no longer lucid, and knows exactly how to get back.

**E. Breathing recovery.**
`Enter` (or a touch hold/release) begins the breathing rhythm: inhale, hold, exhale, three full cycles. Each completed cycle restores energy, opens the audio filter a little, and pushes the ring from murky grey-blue toward gold/cyan. Completing it re-enters the dream and the fight resumes at the point it fell apart. See §5.

**F. Results.**
Victory or waking: accuracy, best combo, grade and stars, and what was earned. This is where loot, gear and progression are shown once Dream 1's RPG layer exists.

---

### 4. The rhythm engine (the part that must never be faked)

**Beats and approach circles.** A beat is spawned for one of four lanes (Up / Down / Left / Right) at an authored time. While it travels, an outer ring shrinks toward the note's target ring and closes exactly on the beat. The **shrink speed encodes the attack's power**: a very fast, very powerful attack has a ring that closes much faster, so hitting it is legitimately harder; in the early levels this must be gentle. The beat itself is a **circle** — near-white with a dark rim — so its edge is the edge the player judges. Do not stretch it into a bar, a blade or a spinning arrow; that was tried and made the timing unreadable. The sound varies by dream, but the circle-to-target grammar does not.

**Answering.** The player presses (or swipes/taps) the lane the note came from. Correct lane and correct time = hit. Correct lane, wrong time = miss. Wrong lane = a ghost answer that costs them.

**Judgment windows** (base values; the shipped slice scales them by rank):
±60 ms **Perfect**, ±120 ms **Good**, ±180 ms **Nice**, auto-miss at **+205 ms**. `Chart.windowScaleFor(tier)` multiplies every window and the catch radius: F− 1.35 (≈±81/162/243), F 1.2, F+ 1.08, higher ranks tighter. A splinter or lackey note can widen its own beat further. These are a deliberate first-clear allowance; widen them only as a balance decision, never to hide an input bug, and never judge a note outside a window.

**Two combat phases, alternating.** Beats arrive in authored *phrases*, not endless random spray:
- **Defense phase** — the enemy attacks; the player blocks on the beat. Landing blocks charges the defense/mana bars. Mistimed or wrong-lane blocks are reported as **"insufficient mana"** / **"insufficient defense-charge"** and increase the damage actually taken. A fully charged defense means the incoming spell is absorbed cleanly.
- **Attack phase** — the enemy pauses; the player spends what they charged. Better timing and lane accuracy means more damage on the next slash or spell. Precision is the whole damage model: you did not hit the high-damage beat because you were not *precise*, and the game must say so rather than silently subtracting a random number.

**Lucid Energy** is the player's lucidity and their life. Missing costs energy. Late in a fight, losing **one third** of maximum energy triggers the dream's own failure expression (shake, fade or flicker, depending on the dream); near zero, a clear warning; at zero, §3D.

**Enemies telegraph physically.** Before a directional beat, the enemy moves toward the side it will strike from — dashing left, leaping high, circling — so the rhythm marker is confirmed by staging. This is how a player learns the enemy's language without a tutorial screen.

---

### 5. Breathing recovery (specification)

- **Trigger:** Lucid Energy reaches 0 in a dream.
- **Transition:** the combat screen shatters or dissolves into fog; the camera zooms out to the sleeping character with a pulsing dream orb above them; the music is low-passed and sounds underwater.
- **Interface:** a soft glowing inner circle inside a larger static outer ring, centred.
- **Loop, one cycle:** **Inhale** — 3 s, the inner circle expands to the outer ring; press and hold `Enter` (or press and hold the screen) to match it. **Hold** — 1.5 s at peak expansion, keep holding steady. **Exhale** — 3 s, the circle contracts; release exactly as it starts to contract.
- **Timing window:** generous, around **±0.3 s**. This must feel restorative, never stressful.
- **Colour feedback:** staying in rhythm moves the ring from dim grey-blue to vibrant gold/cyan; losing the rhythm drains it back toward grey.
- **Camera:** a subtle zoom in on inhale, out on exhale.
- **Sound:** rising synth swell or wind chime on inhale, a soft heartbeat pulse during the hold, a breathy whoosh on exhale. Each completed cycle opens the low-pass filter, so the music clears as the player returns to lucidity.
- **Win:** 3 full cycles fill the dream orb, restore Lucid Energy, and zoom back into the battle.
- **Fail-safe:** a lost cycle resets only that one breath, never the whole sequence.

---

### 6. Dream 1 — Dark Knight Fantasy

The first dream is the fantasy RPG, and it is the template every later dream will be measured against.

**Progression frame.** This dream is a journey, not a single duel. A **route map** shows the road ahead: enemies beaten, the next one, and vague shadows of those still unbeaten. Inventory and current equipment are checkable from the map. Enemies are ranked **F- to SSR+**; defeating the best you can beat opens the next rank up, which hits harder, moves differently, drops rarer cosmetic loot, and whose beats get faster and more complex. Think of it as a real RPG with a rhythm spine.

**Combat identity.** You are a dark knight with a runic shield. The enemy attacks; you **cast a defensive spell and then hold it by keeping a rhythm**; when their assault ends, the better your timing was, the harder your answering spell or slash lands.

**Attacks and their language:**
- *Quick slashes* — fast crescent energy waves, a metallic *shing*, a crisp coloured trail in the lane's colour.
- *Heavy cleaves* — a wind-up with gathering sparks and a glowing aura, then a ground-cracking shockwave; needs a held defense or a counter-rhythm. Slow, fat approach rings.
- *Phantom feints / multi-strikes* — shadow afterimages striking from alternating sides in rapid succession, purple mist bursts, sharp percussive hits. The lane order is the tell.
- *Arcane / elemental casts* — rune circles materialise, then projectiles (dark fireballs, lightning) fire; a rising choir or synth hum signals a shift in beat speed.

**Targeting with `F`.** `F` shifts the glowing target-lock reticle from the main enemy to a **lackey** with a dark-flame flash; *holding* `F` snaps it back to the boss. There is no cooldown on tapping `F`. This matters because lackeys are where the fight's economy lives: killing them drops **potions** and **combo multipliers** (per-material drop rates to be tuned later), and it is how a player who is struggling buys themselves a way through a fight that is too hard.

**Gear, `F-` to `SSR+`.** Gear is earned by defeating ranked enemies and is *never* cosmetic only: its type changes what your attacks look like and which **special beats** you can use. An equipped weapon's trail escalates from dull iron sparks at low ranks to blazing astral slashes, shattered-glass particle bursts and screen-shaking impact frames at `SSR+`.

**Visual & audio direction (Dream 1 only — other dreams must look like other dreams):**
- Moonlit ruined cathedrals, crumbling obsidian bridges, ash-swept battlefields, drifting volumetric fog.
- Palette: midnight blues, charcoal greys, cold silver light, with **crimson / violet / amber attack trails** so incoming beats pop against the dark.
- Depth: fog rolling across the arena floor, sparks rising from the ground on heavy beats, rim light on the silhouettes of both fighters.
- **High-mobility enemies:** they dash, blink-step, vault off pillars and circle the arena in time with the song, telegraphing each lane by moving toward it. Rank changes their motion as much as their model: F-rank slimes move clumsily with jagged shadows, S-rank vampires leave phantom afterimages and floating debris.

**The roster, in order.** Only the first **ten** authored ranks are in scope for the current build; the rest exist so the systems are designed to hold them. **Current authored roster (v0.2.0):** Sir Gloop, Skarn's Pack, the Bone Choir, the Bell Widow, the Iron Verger, the Mirror Knight, the Briar Stag, the Lantern Wraith, the Drowned Duchess and the Last Oath — see `js/enemies.js` and the README. The original twenty-archetype wishlist below is the inspiration for the remaining ten, not a promise that every name ships unchanged.

1. **Slime** — mindless gel; splits at half health, and again at a quarter.
2. **Goblin** — weak, cowardly, arrives in groups of three with underlings, occasionally attacking fast to catch you off guard.
3. **Skeleton / Zombie** — slow, fragile, fearless. Zombie induces nausea (a subtly warping screen); Skeleton fires **two directions at once**.
4. Kobold — tunnellers and trappers, weak in a straight fight.
5. Orc — brute melee, far stronger than a human.
6. Harpy — flight, speed and disorienting screeches.
7. Werewolf — feral, regenerating, immune to ordinary weapons.
8. Troll — enormous, stupid, regenerates rapidly.
9. Minotaur — shatters stone and armour.
10. Gorgon / Medusa — a gaze that turns the living to stone.
11. Vampire — speed, hypnosis, dark magic, near-immortal.
12. Manticore — lion body, human face, scorpion tail firing venomous spikes.
13. Chimera — many heads, fire, three natures at once.
14. Giant — hurls boulders, crushes fortifications.
15. Hydra — two heads grow back for each one cut, unless cauterised.
16. Lich — death magic, kept alive by a phylactery.
17. Kraken — city-sized, drags fleets under.
18. Demon Lord / Archdevil — armies, corruption, elemental devastation.
19. Ancient Dragon — armoured, arcane, cataclysmic breath.
20. Tarrasque / World-Eater — a god-like engine of destruction that resists nearly all magic.

---

### 7. What the previous build already proves (use it as the example)

`slice/` is a complete, playable vertical slice and it is your reference for *how* to build the rest. It is plain classic `<script>` files and one stylesheet: no framework, no bundler, no packages, no asset files, no network calls. Run it with `cd slice && bun tools/serve.js` and open `http://127.0.0.1:4173/`.

It implements the Step 1 foundation plus the ten-rank Dark Knight route (Enemies I–X), the armoury and the lucid map, and nothing beyond that:

1. Main menu → revolving dream selector, including the lucid map panel.
2. A real four-lane rhythm engine with shrinking approach circles, authored chart, audio-clock timing, judgment windows, defense and attack phases, Lucid Energy.
3. Enemy #1: **Sir Gloop, the Moat Knight** — a slime that splits twice, with splinters that shield the core until cleared — plus the breathing recovery at zero energy, victory/defeat, and a results readout.

Concrete details worth copying rather than reinventing:

- **Judgment:** `slice/js/chart.js` owns the chart and the windows; `slice/js/battle.js` owns input, judgment, damage, splits and the win/lose transition.
- **One clock:** `audio.now()` is `ctx.currentTime`; the playhead is that clock plus the player's offset. Never mix in `performance.now()` while an audio context exists — scheduled beats land minutes in the future when you do.
- **Input:** every mode lives once in `INPUT_MODES` (`slice/js/util.js`); `battle.js` rebuilds its key maps from it, `ui.js` drives labels, the lock button and hints. Keys arrive as physical `e.code`, lowercased, so layouts don't break it. Add a mode there, never in the battle file.
- **Balance that was tuned by scripted play, not by feel:** Sir Gloop has 800 HP, splinter HP `[140, 100]`, and keeps 80% of incoming damage while splinters live; miss costs are `{defense 4, attack 3, unguarded 2}`, reduced by 35% on tiers 0–2. Its chart is one lane at a time at every tier, and each split adds late splinter beats with a wider circle. The v0.2.0 baseline had a Good-only player clear it 20/20 and a 50%-accuracy player win 10/20; v0.2.1 makes the opening strictly easier, so re-run those cases if you touch the numbers.
- **Breathing:** 3 s inhale / 1.5 s hold / 3 s exhale, three cycles, forgiving window, single-cycle reset on a break, low-pass filter that opens per cycle.
- **Device smoothness:** `U.QUALITY_LEVELS` is the single source for DPR cap, ember density and particle scale; `App.autoDrops` may step quality down (never up, never over a manual pick); gradients are cached per lane and `shadowBlur` is set once per batch; a hidden tab pauses the battle instead of letting the clock run ahead.
- **Audio:** everything is synthesised live. Each lane has its own weapon voice, hits add slash/impact, the Lucent Wave has a fireball voice, and music is scheduled from the audio clock with a look-ahead guard. Nothing is a sample file.
- **Look:** deep ink blues, warm gold accent, violet and teal lane colours, serif display type.

Follow its verification habit too: no test suite exists, so changes are proven in the running page — console, DOM state, direct method calls with the scene paused — and anything that could not be checked is reported as unchecked.

---

### 8. Scope for your session

Build on `slice/`. Do not start a new project, do not add a second architecture, and do not port to a framework.

- **Keep the slice working** exactly as it does now: menu, selector with map, four-lane engine, Split Slime, Enemy II/III route fights, breathing recovery, results.
- **Add only what you are asked to add.** The slice already includes ten route fights, the armoury and its gear drops, and the first dream's combat systems. Natural next steps are a second dream with its own palette, note shapes and failure expression, then the second ten enemies and the planned splitscreen.
- **Do not add** accounts, a backend, a database, analytics, a bundler, TypeScript, npm packages, remote fonts, or asset downloads. No build step. It must still run from a static folder.
- **Splitscreen for two players** (`WASD`+`F` and `IJKL`+`H`) is planned but not in this slice: design new systems so per-player state is separable (energy, combo, offset, lane colours) instead of reaching into globals, but do not build the mode until asked.

---

### 9. Contracts you must not break

- **Timing** is exact and audio-driven; windows are never loosened to mask an input bug.
- **Fair first.** A newcomer who hits mostly "Good" must clear the first enemy; a weak player must still reach the breathing recovery and be able to come back. Re-check both with a scripted player whenever balance changes.
- **Performance** must not regress: no per-frame allocation, no per-item `shadowBlur`, quality levels respected, DPR capped, all animation derived from the audio clock rather than accumulated frames.
- **Every input mode** stays live-switchable and every affordance follows the selected mode.
- **Sound is synthesis**: new attacks need their own voice; the music must keep its headroom and scene gains.
- **The dream's identity** is carried by failure expression, note shapes, palette and sound — a new dream that reuses Dream 1's visuals is not a new dream.
- **No silent failures.** If something is wrong, it says so ("insufficient mana", a warning, a woken state) rather than quietly subtracting a number.

---

### 10. How to verify (and how to report)

There is no test suite. For every change:

1. Run the syntax check in `slice/AGENTS.md`.
2. Exercise the affected flow in the running page: start from a fresh load (stale test overrides on a page lie about input), reach the state you changed, and read the state back through the console or direct calls.
3. For rhythm changes, confirm the chart, the windows and the audio clock agree — not just that a key press produced a sound.
4. For performance changes, measure (frame time, pool sizes, draw counts) or state plainly that you did not.
5. Report exactly what you ran and what you could not: a hidden tab freezes animation in this environment, so motion must be verified through state, geometry, or a paused scene — and if you only compiled something, say that you only compiled it.

Never claim you saw something you did not. An honest "not checked" is worth more than a false pass.

---

### 11. Working rules

- Read `slice/AGENTS.md` and the file you are about to change before editing.
- Prefer the smallest change that fully does the job; match the existing code's shape and naming.
- Keep it uncommitted unless asked; never push, deploy or publish without being told.
- Leave the root `index.html` and `parts/` alone.
- When a mechanic is ambiguous, choose the reading that keeps the **dream loop** intact (lose lucidity → breathe → return), because that is the game.

## PROMPT END

---

## Notes for the human (not part of the prompt)

**What changed from the previous prompt.** The earlier handover prompt described only Step 1 and its guard rails. This one explains the whole game — identity, the four input laws, every screen, the rhythm engine's grammar, Dream 1's world, combat, gear, ranks and full roster of 20, and the breathing spec — and then points at `slice/` as the worked example, with the exact constants, file responsibilities and measured balance behaviour that make it copyable. It also folds in what the GDD implies but did not state: that failure expression, note shape, palette and sound are what make a dream a dream, and that per-player state must be separable for the future splitscreen.

**Two deliberate interpretations** worth knowing:
- The GDD says beats arrive "from up to low" and you "press up to hit the beat"; this document generalises that to four lanes answered by direction (up→`W`/swipe up), which is what the shipped slice does.
- The GDD's `F` behaviour ("no limit on how fast F can be pressed, however with a hold it switches back") is written as tap-to-cycle-lackey, hold-to-snap-to-boss, matching the implementation.
