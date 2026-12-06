# SYNESTHESIA // LUCID DREAMS

**Ten gates. Ten rhythms. One dreamer.**

A browser rhythm-fantasy RPG about falling into the dreams of a sleeping knight, learning the music of the things that broke him, and waking up with a piece of the dream still in your hands. Every enemy is a song. Every song is a fight. Every fight is a memory you were not supposed to hear.

- **Play it now:** serve the repository root with any static server (see [Running it](#running-it)). The root [`index.html`](index.html) is a **launcher** that sends you to whichever version is live — today, `current/` is the v0.2.1 *Dream 01* build, while the newest folder is [`versions/v0.3.2/`](versions/v0.3.2/) (Dream 01 + Dream 02, split-screen local co-op, and a separate lucid-energy bar for each hand).
- **Built with:** HTML5 Canvas, vanilla JavaScript and Web Audio. No build step, no frameworks, no packages, no image or audio files. Every picture is drawn in code; every note is synthesised live.
- **The dreams:** *Harvest & Hearth* (farm + cooking) is playable in v0.3.0 and later. *The Quiet Choir*, *The Open Window*, and ten more enemies are still ahead.

---

## Credits

<!-- ✏️ CREDITS: replace every ENTER NAME below with the real name. This block is plain HTML so GitHub renders it as a clean table. Add or remove rows freely. -->

<table>
  <tr><td align="right"><strong>CEO</strong></td><td>Zhong Ting Wang</td></tr>
  <tr><td align="right"><strong>Creative Director</strong></td><td>...</td></tr>
  <tr><td align="right"><strong>Game Design</strong></td><td>...</td></tr>
  <tr><td align="right"><strong>Beta testers</strong></td><td>Victor Wang, </td></tr>
  <tr><td align="right"><strong>Story &amp; World</strong></td><td>...</td></tr>
  <tr><td align="right"><strong>Programming</strong></td><td>...</td></tr>
  <tr><td align="right"><strong>Art &amp; Animation</strong></td><td>...</td></tr>
  <tr><td align="right"><strong>Music &amp; Sound</strong></td><td>...</td></tr>
  <tr><td align="right"><strong>QA &amp; Playtesting</strong></td><td>...</td></tr>
  <tr><td align="right"><strong>Community</strong></td><td>Lucid Synthesizers</td></tr>
  <tr><td align="right"><strong>Special Thanks</strong></td><td>...</td></tr>
  <tr><td align="right"><strong>Dreamer</strong></td><td>YOU</td></tr>
</table>

---

## Why this game exists

Most rhythm games ask you to hit a note. **Synesthesia** asks you to *listen to a person who cannot say what is wrong.*

The knight in Dream 01 lost an oath. The dream has been replaying that loss as a battle for longer than the knight has been asleep. Ten enemies stand on the road to the thing he will not name — a slime who ate the last of the moat, a pack that charges toll, a choir with no congregation, a widow who weaves the bridge, a bell that walks, a mirror that answers first, a stag that leaps in threes, a lantern that keeps half-time, a duchess under water, and finally the warden of the oathgate itself.

You do not kill them. You **answer** them. Every clean block is a sentence in their language. Every perfect strike is a reply. When the song resolves, the dream lets go of one more room.

It is a fantasy game, a music game and a small story about grief, all at once — and it runs in a single browser tab with no downloads.

---

## Version log
**Every version gets an entry here before it is tagged and pushed.** Newest first. Each entry says exactly what changed, so you can decide whether an older version was better. Rollback steps are [below](#going-back-to-an-older-version). To switch which version is live without touching git, see [Which version is live](#which-version-is-live-and-how-to-switch-it).

### v0.3.2 — Each Dreamer's Own Lucid Energy *(split screen, separate health)*

*The issue #8 correction: v0.3.1 split the rings and the beats but left one lucid-energy bar for both hands, so one player's misses could end the other player's run. Each hand now owns its own bar.*

- **Two health bars, one boss.** In a co-op Dream 01 fight the HUD's single Lucid energy panel becomes two live rows, P1 and P2, with their own fill, number and state. The boss, its guards, Ward, Mana and the score stay shared.
- **A hand can fall alone.** At zero the hand is **down**: its ring darkens under a red LEFT/RIGHT HAND DOWN scrim, its future beats retire without counting as misses, its judge clears, and its keys are inert. The fight does not end.
- **The survivor keeps the fight.** The other hand keeps playing its own stream, damaging the same boss, and can win alone. A win with one hand down reports it — “The left/right hand held — the other fell, but the shared core is broken.” — and the results screen prints `Left N lucid · down — Right N lucid · standing`.
- **Only both hands end the run.** When the second hand reaches zero the pair fails together and goes to breathing recovery; the second wind restores both hands to 60. A kill feeds only the hands still standing.
- **Dream 02's shared bar is unchanged.** Harvest & Hearth keeps one shared Harmony bar even when a second hand is recruited; its `.is-calm` override hides the two hand rows and keeps the single bar visible, and its HUD geometry matches v0.3.1.
- **Checked:** a live co-op battle at 1280×800, 390×844 and 844×390: both hand bars visible; P1 down at 0 with P2 at 100 and the fight still live; a P1 key after down changes nothing; a P2 miss costs only P2 (100→96) and a P2 strike still deals 100 to the shared 1,520 HP; both hands at zero fail; solo still drains one bar and fails at zero; a win with P1 down opens the results with the down/standing line; warnings name the critical hand and clear when it heals; second wind restores both hands to 60; Dream 02 still shows one Harmony bar; no console or page errors; every script parses. Solo and Dream 02 HUD geometry matches v0.3.1 at 1281×720, 390×844 and 844×390, so the split-bar change did not reflow the one-hand HUD. `current/` remains v0.2.1.

### v0.3.1 — Split-Screen Co-op *(two rings, one boss)*

*The issue #8 follow-up: when a second synthesizer joins, each hand gets its own ring and its own beat stream while both strike the same boss. v0.3.0's shared ring was the wrong answer; this build replaces it.*

- **Two rings, one boss.** A co-op run in Dream 01 splits the arena at a luminous seam: the left hand gets a full ring and boss at a quarter of the width, the right hand gets another at three quarters. Each side has its own four anchors, its own note stream and its own judge line. Boss HP, shields, energy, ward, mana, score and the HUD stay shared, and each boss or minion exists once — both rings hit the same health bar.
- **Own beats, own keys.** The authored chart is copied per hand when the timeline is built (`noteId` / `chordMate` are suffixed), so a left-hand press can only find a left-hand note and a right-hand press can only find a right-hand note. Ownership is fixed regardless of the stored control choice: left **W/A/S/D + F**, right **I/J/K/L + H**. Ghost taps, splinter beats, telegraphs, misses and LOCK are side-scoped; either hand can cycle the shared target.
- **Per-hand combo, shared fight.** Each ring keeps its own combo and carries its own Perfect / Good / Nice / Miss line (`#judge-p1`, `#judge-p2`). The HUD combo shows the hotter hand. Boss and guard HP are scaled ×1.9 so a pair faces a fight rather than a speedrun.
- **Touch actually splits.** A touch pointer belongs to the half of the screen it lands on, and each thumb keeps its own swipe state. Two simultaneous swipes no longer overwrite each other, and lifting one thumb does not cancel the other. The keyboard legend is hidden in a co-op battle; the seam is always on.
- **Latency and recruiting.** The ten-prompt check is unchanged. **Play again split screen** on the results screen now really does restart the fight as a pair after the check (or immediately when this pair is already checked), and closing the check early cancels that follow-up instead of firing it later. A descent that opens the check also waits for **Continue** to close the dialog before moving to the selector or the dream; previously the menu and selector refused to move because the check was still open in front of them.
- **Selector fix found while testing.** On a fresh save the selector picked a Dream 02 room id while Dream 01 was selected, so **Enter the dream** did nothing. Default encounters now belong to the dream on the wheel (knight → Gloop, harvest → field), and turning the wheel switches routes with it.
- **Checked:** menu → recruit → 10/10 latency → selector → Enter → split battle; the menu and selector gates both opened the check and resumed only after Continue; 1,576 authored notes (2 × 788), both `p1` and `p2` streams; real keyboard `A` and `L` Perfect hits, and forced attack beats from each side each dealing 116 to the shared 1,520 HP; cross-hand lookup and a left key against a right-hand note both rejected; touching Settings mid-fight refuses to change the bench and leaves both rings live; two synthetic touch swipes held independent states and one thumb's release left the other intact; solo restart restored one ring, 788 notes, 800 HP, the key row and no console errors; every script parses. Still frames are in `versions/v0.3.1/shots/`. Not yet: two people on one keyboard by hand, or a physical phone pass. `current/` remains v0.2.1.
- **Correction in v0.3.2:** the single shared lucid-energy bar was the remaining pairing bug. Each hand now owns its own bar and can fall alone while the other keeps fighting the same boss. Everything else above stands.

### v0.3.0 — Harvest & Hearth *(Dream 02, playable)*

*A second dream with the same four fingers: a long golden dusk over six rows of soil, and a kitchen at night that smells like dinner. Nothing in it can be lost.*

- **A different mechanic, not a harder one.** Dream 01 closes a ring on each beat and asks you to be exact. Dream 02 instead slides a **golden tender band** over every beat: press the direction while the band covers it and you are *hot* at its centre or *kind* anywhere else in it. A press outside the band is a **nudge** — the temper dips, the dish loses a speck — and a beat nobody tends simply passes. There is no enemy, no failure state and no Lucidity drain. One lane per instant, always.
- **F is the spoon-beat.** Once a row, one beat wants F: in the field it **sows a seed**, at the hearth it **serves the pot**. It follows the same gold window as any tender beat.
- **The Field at Dusk, then The Hearth at Night.** Six rows, eight tender beats a row; three good answers ripen the row, five tender ones make it bloom (or plate it). The field's last rows shift a half-beat; the hearth answers a little quicker. Finishing the field opens the hearth; each room keeps its own clear count and best accuracy in `syn.lucid.harvest.v1`.
- **Your own music.** Two calm scores — felt piano in F over a breath of celesta, 66 and 74 BPM — with soft ticks instead of a beat drum, plus sprout, plate, sigh and per-lane sounds.
- **The same everything else.** Same WASD + F (IJKL + H, arrows, touch swipes and taps all work), same settings, pause, offset and results screen. The battle HUD is relabelled (Harmony / Temper / Dish, the row's name over the pot) and restored exactly for Dream 01 when you leave. `css/calm.css` is scoped to `.is-calm`, so no Dream 01 colour changes.
- **Dream 01 is untouched.** `current/` is byte-identical to v0.2.1; this build lives in `versions/v0.3.0/`. Play it with `cd versions/v0.3.0 && bun tools/serve.js`, or switch the live link with `node tools/set-version.js v0.3.0`.
- **Checked:** the live page driven from menu → selector → field → hearth, a row closing on its eighth tender beat and on its close beat exactly once, results writing progress, the hearth refusing to open before the field, every script parsing. Still frames are in `versions/v0.3.0/shots/`. Not yet: an ear check of the calm score, a touch-device pass, or a full six-row evening played by hand.

#### v0.3.0 — the issue pass (#3–#8)

*A round of fixes and additions asked for in the GitHub issues, all in the same build.*

- **No dead ends (issue #5).** Every dialog that can open inside a dream now has a direct way to the sleeper: **Main menu** in Pause, in Results and in Settings; **Play full screen** in Settings where the browser allows it (the panel has room there, which is the fix when a window feels cramped). Panels scroll from the top every time they open, the minion chips sit inside the boss panel instead of on top of it, the lock hint wraps, and the key cluster folds on narrow phones. If the battle screen is ever left with no scene, a plain **Back to the sleeper / Return to the selector** panel appears instead of an inert screen. Escape always reaches Pause.
- **Touch lock, calibration and right-click (issue #3 follow-up).** The LOCK control is larger, the touch calibration runs on the wall clock with a pointer/touch/mouse fallback so its first pulse always shows, and the touch path never depends on the right mouse button.
- **Every dream speaks its own controls (issue #6).** The menu shelf now holds **five** dream orbs (the knight is one of them, not the whole shelf) and the footer names what the four fingers mean in the dream you are about to enter: *strike / lock* in the knight, *tend / plant* in the field, *stir / serve* at the hearth. Inside Dream 02 the HUD says **Next beat**, **Tend · Grow** and **Plant / Serve** instead of sword words, and each foe throws its own note shape — slime round, bone choir a seated square, goblin pack a wide beating.
- **The harvest chain (issue #7).** The field now records a **basket** (each crop, and which came in at their best); the hearth opens by saying what is on the bench and from which night, and tells you if nothing was harvested yet. The dish is cooked, **a guest at the gate tastes it**, and their reaction has five tiers, from *They go quiet at the first spoonful* down to *They eat in silence* — every tier is fed. The results screen names the next step in the chain.
- **Two synthesizers (issue #8).** The menu offers **Recruit a second synthesizer** (also on the results screen). Before either hand may synthesize lucid energy, a **latency check** runs: ten prompts, five per hand, alternating — left **WASD + F**, right **IJKL + H** — timing each press and grading the pair together (average latency, how far apart the hands are). The check can be answered on the keyboard or by tapping each hand's card. The left hand owns W/A/S/D + F, the right hand I/J/K/L + H, so neither steals the other's input; the knight's ring stays shared, each hand from its own keys. **(v0.3.1 corrects this: each hand now owns a full ring and its own beat stream; see the v0.3.1 entry above.)** On a touch screen a bright seam splits the stage and the touch LOCK hides, so two thumbs land on their own halves. A hand that misses prompts still plays; it carries the evening one rank down. Everything is local on one keyboard and one screen — nothing is networked.
- **Checked for this pass:** the latency check answered 10/10 on both hands through the real keyboard path (pair latency graded, Continue enabled), the gate refusing to descend before the check, key ownership per hand in both dreams, the touch seam showing and the touch lock hiding, the menu footer switching words with the ring, the hearth's bench line and the guest's reaction. Not yet: a second person at a second keyboard, or a phone in someone else's hands.

### v0.2.1-repo — Versioned repository layout *(current layout)*

*Not a gameplay change. The repo now keeps every version side by side and lets you switch which one is live in one line.*

- **The root `index.html` is now a launcher, not a game.** It reads `versions/versions.json` and sends you to whatever build is listed as `current`. The old 372 KB single-file prototype no longer sits at the root pretending to be the game — which is what got published by mistake.
- **Old versions are kept and labelled.** The legacy prototype moved to `versions/000-legacy-glyph-prototype/` (v0.1.x). The ten-enemy game moved to `current/`. Both folders are intact; this was a move, so git history follows the files.
- **Switch the live version by editing one value.** `node tools/set-version.js v0.1.x` switches and checks the folder exists; `node tools/set-version.js --check` verifies the live entry. Or edit `"current"` in `versions/versions.json` and refresh — no rebuild, no code change.
- **Safety rails.** The launcher has an **All versions** list that works even if the registry fails to parse, and the switch tool refuses an entry whose folder is missing, so you can never point the live link at nothing.
- **Nothing visual changed.** `current/` is byte-identical to the v0.2.1 ten-enemy game you liked. No enemies, mechanics, colours or charts were touched.

### v0.2.1 — The Gentle Opening & Touch Pulse

*The first three ranks stop hazing new dreamers, and the touch test finally shows its heartbeat.*

- **Touch calibration pulses (issue #4).** The test no longer waits on `requestAnimationFrame`: it runs on a timer, starts its first pulse after 0.9 s at 84 BPM, flashes a bright ring and core for 320 ms, and advances on a timer instead of freezing silently when a background tab throttles. The first pulse is now a live, tappable beat rather than a skipped index.
- **Touch mode is playable (issue #3).** The battle **LOCK** control is 96 px on touch screens (84 px on phones), the Settings input-mode buttons are 44 px tall, and the calibration ✕ has a 44 px target. WASD + F stays live in every mode.
- **The opening is gentler (issue #2).** F−/F/F+ windows widen to ×1.35 / ×1.2 / ×1.08; Sir Gloop drops to 108 BPM and 800 HP; Skarn's Pack to 116 BPM, 1,350 HP and 270-HP guards; the Bone Choir to 112 BPM and 1,400 HP. On tiers 0–2, a missed beat costs 35 % less Lucid Energy. Enemy II's whole fight is now chord-free: F introduces fast pairs, not two-hand chords. The Bone Choir's F+ chart also leaves one hand free more often, so its chord pressure now sits below the Bell Widow's.
- **The Drowned Duchess eases the undertow.** Her court used to answer nearly every phrase with a chord. Single-lane answers now break up the diagonal pairs, so less than half her chart asks for two fingers and the fight sits below the Bell Widow's chord pressure, not on top of it.
- **Split splinters own their throws.** Gloop's splinters now start their dashed telegraph at the small body that threw the beat, and every lane of a minion chord stays on that same caster. When a splinter dies, its phrase passes to a living hand; when the last one dies, the phrase reads as the core's again.
- **Boss paint is cached.** The seven new silhouettes reuse their gradients until the canvas resizes or the boss's mass changes. The Lantern Wraith's victory fade no longer allocates a fresh gradient on every frame.
- **The wall stays the wall.** C− through the planned Enemy XX keep their tighter windows, denser charts and full miss costs. The ten-more roadmap is unchanged.

### v0.2.0 — The Tenfold Road

*The first ten enemies of the fantasy dream are playable, and the ring learns to keep two hands free.*

**The roster**
- **Ten playable enemies**, ranked **F− → C−**: Sir Gloop, Skarn's Pack, the Bone Choir, the Bell Widow, the Iron Verger, the Mirror Knight, the Briar Stag, the Lantern Wraith, the Drowned Duchess and the Last Oath.
- **Seven new fights**, each with a different authored attack pattern instead of a re-skin: **The Web** (mirrored pairs), **The Toll** (same-lane double strikes), **The Reflection** (a phrase played forward, then backward), **The Pounce** (three-step bursts), **The Drift** (off-beat syncopation), **The Undertow** (diagonal chords) and **The Last Oath** (every earlier lesson, combined).
- **Difficulty ramps across the road**, not just inside a fight: rank windows tighten from F− to C−, BPM spans 104–150, boss HP from 900 to 3,800, and guards from none to two 620-HP Oathbound. The true wall is still ahead: **ten more enemies are planned for later updates, and Enemy XX is the one the whole game is building toward.**
- **New guard casts**: widowlings, bellows, reflections, thornlings, motes, handmaidens and Oathbound. Every one throws its own beats, is targetable from the rail, and shields its keeper until broken.

**The two-note law**
- **Maximum two simultaneous beats, enforced in code.** `Chart.MAX_CHORD = 2`; the timeline builder trims malformed phrases and drops any third simultaneous lane before it can reach the ring. Two fingers is a chord. Three was never fun.
- **Chords are now a conversation, not a surprise.** Linked sigils, a double-pip badge, a `TOGETHER ×2` callout and a two-tone `chordCall` say *press these together* before the beat arrives.
- **Every chart was re-authored or audited against the cap.** Nothing in the ten-fight route asks for more than two lanes at once; the runtime splinter beats still land only in clear gaps.

**Underlings are visually and sonically different**
- An underling's throw is a **cold blue hollow diamond**, not the boss's warm white circle. Its telegraph is a dashed blue thread that starts at the small body that threw it; the boss's telegraph remains a solid lane-coloured thread from the core.
- Underling beats get their own **two-tick cue** and a higher, colder voice. The boss keeps the warm block voice.
- **Shield tethers** now draw from every living guard to its keeper on all guarded fights, so "why is the core taking 25 % damage?" is answered on screen.

**Art, music, world**
- **Seven new procedural bosses and seven new underling silhouettes**: spider queen, bell golem, split-plate mirror knight, antlered briar stag, lantern wraith, drowned duchess and oathgate warden — all drawn in code, no image files.
- **Seven new arena dressings**: silk web, bell tower, glass hall, thistle wood, drowned fen, flooded court and oathgate.
- **Seven new score variants** (drone, pulse, lead and bell settings per enemy), plus dedicated `chordCall` and `underling` effects. Music still schedules against the same audio clock as the chart.
- **Twenty-one new gear pieces** — a weapon, armour and charm from each new rank — bringing the armoury to 33 items.

**Routes and records**
- The selector's route strip now scrolls through all **ten ranks**; the lucid map shows ten playable markers and updates its stage line from the selected enemy.
- Results, grades, best-score records and drop tables work for every new rank. The armoury lists all new spoils.
- The old enemy fallbacks and the slime split rules are untouched, so v0.1.1's first-fight fairness does not move.

**Controls**
- **No keybind change.** WASD + F, IJKL + H, arrows and touch remain the four layouts. ASDF + R and JKL; + P were considered and rejected as defaults: they put strike and lock under one hand and make the right hand travel. An optional remap is future work, not a balance change.
- The tutorial, legend and credits copy now explain the two-lane law, the underling diamond and the new patterns.

**Docs**
- This README gains the credits block, the full design, the ten-enemy roster, the ten-more roadmap and the version-log promise.
- `current/AGENTS.md` now records the chord cap, the ten-chart roster, the underling visual language and the new art/audio paths.

### v0.1.1 — Timing & fairness pass

Fixes the three open GitHub issues.

- **Issue #1 — untimable blade/arrow beats.** Spinning blade and glyph notes are gone. Every beat is a white circle with a dark rim that shrinks into a lane-coloured target ring, with a non-spinning accent ring for extra emphasis. The visual approach and the actual judgment now come from one function (`Chart.noteWindows`), so what you see closing is exactly what is scored.
- **Issue #1 — late notes.** Notes used to vanish hard at the end of the window. A late note now stays at full opacity through the "Nice" window and fades for a further 60 ms, so a slightly late hit is still visible when you take it.
- **Issue #2 — the first enemy was unbeatable.** Sir Gloop's chart is now strictly one lane at a time at every difficulty tier (density rises per tier, but never chords), so no beat requires two hands.
- **Issue #2 — difficulty scales fairly.** Rank windows: F− ×1.25, F ×1.1, F+ ×1.0 of the ±60/120/180 ms base, tightening to ×0.72 at the highest tiers. Difficulty is a visible F− / F / F+ choice in the selector.
- **Issue #2 — easier mobs get more room.** Splinters get ×1.25 wider windows and pack lackeys ×1.12, applied to judgment, catch radius and auto-miss alike, and the circles are drawn larger to match.
- **Issue #2 — splits are survivable.** Each split adds 3 (first) / 4 (second) splinter beats, but only into real gaps (≥0.3 s / 0.4 beat across all lanes). If no gap can be found the beat is dropped rather than crammed in.
- **Issue #2 — recovery restores the chart.** Breathing recovery and the reprise after it now rebuild the splinter beats, so the chart never ends up sparse or stranded after a break.
- **Issue #2 — balance.** Sir Gloop 900 HP; splinter HP 160 / 120; battle fallbacks matched. Heavy damage while splinters live is kept 80 % to reward clearing the shield.
- **Issue #3 — WASD + F works.** Keyboard input is read from physical key codes and no longer dies in touch mode: touch mode keeps WASD + F live so a hybrid laptop can switch surfaces. IJKL + H and arrows are first-class modes.
- **Issue #3 — LOCK is always there.** The target button is an 80 px disc on touch and a compact pill above Pause on pointer devices; it can be clicked, tapped and activated from the keyboard (Enter/Space).
- **Issue #3 — Surface choice.** Settings offers Touch and keyboard, and auto-detection defaults to touch on phones/tablets/coarse pointers and to WASD on touchscreen laptops.
- Docs: `current/AGENTS.md`, `GAME_PROMPT.md`, `GAME_PROMPT.txt` and `HANDOVER.md` updated to match.

### v0.1.0 — Initial public import

The first version on disk, before the timing and fairness pass.

- The full three-fight route: **Sir Gloop, the Moat Knight** → **Skarn's Pack** → **The Bone Choir**.
- Main menu, rotating dream gallery with a lucid map panel, the armoury shop, SETTINGS, tutorial, credits, pause and results screens.
- Four-direction rhythm combat with two breaths per fight — **Defense** (build Ward and Mana) and **Attack** (spend them for damage) — plus the Lucent Wave at 100 Mana.
- Breathing recovery at zero Lucid Energy; grades, accuracy, combo, stars, Lucid Energy rewards and per-dream records.
- Input modes: touch, WASD + F, IJKL + H, arrows; quality (Auto / High / Low) with automatic downgrade for slow devices.
- All art and audio procedurally generated in the browser.
- Known problems at this version: spinning blade notes could not be timed reliably, Sir Gloop could be unbeatable for first-time players, and WASD + F could stop responding after switching to touch.

### How a version gets made from now on

1. Make the change.
2. Add its bullets to **this log**, newest first, under a new version number.
3. Commit the code and the README **together**.
4. Tag the commit (`vX.Y.Z`) and push the tag.
5. Draft the GitHub Release from the same bullets.

That is the promise: **no version is pushed without its README entry.** The tag, the Release and the log always tell the same story.

---

## Running it

Serve the **repository root**, not a game folder — the launcher needs to reach both `versions/` and `current/`.

```bash
bun tools/serve-root.js       # or: python -m http.server 4181
```

Open <http://127.0.0.1:4181/>. The launcher reads `versions/versions.json` and sends you to the live build. Any static file server works; there is nothing to compile.

To run one version on its own, `cd` into its folder and start any server:

```bash
cd current && bun tools/serve.js     # the live ten-enemy build
```

**Controls** (switchable in Settings, live, mid-battle):

| Mode | Strike | Lock / cycle target |
| --- | --- | --- |
| WASD + F | <kbd>W</kbd> up · <kbd>A</kbd> left · <kbd>S</kbd> down · <kbd>D</kbd> right | tap <kbd>F</kbd> (hold to snap to the boss) |
| IJKL + H | <kbd>I</kbd> up · <kbd>J</kbd> left · <kbd>K</kbd> down · <kbd>L</kbd> right | <kbd>H</kbd> |
| Arrows + F | arrow keys | <kbd>F</kbd> or <kbd>Space</kbd> |
| Touch | swipe toward a sigil, or tap its target ring | on-screen **LOCK** disc |

**Local co-op (v0.3.2):** with a second synthesizer recruited and the latency check passed, a Dream 01 battle becomes two full rings on one screen. The left hand owns **W/A/S/D + F** and the left ring; the right hand owns **I/J/K/L + H** and the right ring. Each ring has its own beats, judge, combo and **lucid energy**; both fight the same boss. A hand whose energy reaches zero goes down alone — its ring darkens, its beats stop, and the other hand keeps fighting. The run fails only when both are down. On touch, each thumb owns the half of the stage it touches. There is no networking: both players share one keyboard and one screen.

<kbd>Enter</kbd> descends from the menu · <kbd>Esc</kbd> pauses · <kbd>M</kbd> mutes · <kbd>T</kbd> / <kbd>S</kbd> / <kbd>C</kbd> open the tutorial, settings and credits. Hold <kbd>Enter</kbd> to breathe during recovery.

**A note on the two-lane law:** the game never asks for more than two simultaneous strikes. That is a design rule, not an accident of the current charts. If a future pattern breaks it, the timeline builder drops the extra lane before it reaches the ring.

### Repository layout

```
index.html                      LAUNCHER ONLY — redirects to the live version. Never put game code here.
tools/
  serve-root.js                 preview server for the whole repo (launcher + every version)
  set-version.js                switch the live version, with a check that its folder exists
versions/
  versions.json                 THE REGISTRY — `current` names the live version
  launcher.css                  styling for the root launcher
  000-legacy-glyph-prototype/   v0.1.x, the old four-world prototype (archived, untouched)
  v0.3.2/                       newest build — per-hand lucid energy, Dream 01 + Dream 02
  v0.3.1/                       split-screen co-op, shared lucid energy
  v0.3.0/                       Harvest & Hearth and the issue pass
current/                        v0.2.1 — the live ten-enemy game
  index.html                    markup, overlays, HUD, ten-rank map, script order
  css/game.css                  the whole look
  js/                           util, audio, art, chart, gear, enemies, ui, menu,
                                selector, armoury, breathing, battle, battle_render, app
  tools/serve.js                server for running this folder alone
  AGENTS.md                     architecture & balance authority — read before changing code
  GAME_PROMPT.md                design brief (GAME_PROMPT.txt is the same, plain)
  HANDOVER.md                   Step 1 → Step 2 handover notes
```

### Which version is live, and how to switch it

The root `index.html` never contains game code. It reads `versions/versions.json` and links to whichever folder is listed as `current`. Switching versions is a one-line edit:

```bash
node tools/set-version.js                 # list every version and where it lives
node tools/set-version.js --check         # confirm the live folder still exists
node tools/set-version.js v0.1.x          # make an older version live
node tools/set-version.js v0.2.1          # put the ten-enemy game back
```

Or skip the tool: open `versions/versions.json`, change `"current"` to another `"id"`, and refresh the root page. The launcher also has an **All versions** list if the registry fails to load, so a broken JSON file never leaves you with a blank page.

**Rules that keep this safe**

1. A shipped version folder is never edited. New work becomes a new folder and a new registry entry.
2. The root `index.html` stays a launcher. If it ever contains the game itself, a bad build takes down the only working link.
3. Tags and Releases still exist for downloading any version as a zip. Folders are for switching live; tags are for the archive.

---

## Going back to an older version

Git tags and GitHub **Releases** are the same thing here: tag a commit, attach it as a release, and the source zip of that exact version is always downloadable. Nothing in the working tree is lost when you roll back; you just check out a different version.

### From the GitHub website

1. Open the repository → **Releases** (right sidebar) — or **Tags** if you only see tags.
2. Pick the version you want, e.g. `v0.1.0` or `v0.2.0`.
3. Download **Source code (zip)** to play that version offline, or click the tag to browse its files.
4. To run a downloaded version from an old tag: unzip it, `cd` into the `slice/` folder (this layout, before the version folders existed) and start any static server (`bun tools/serve.js`).

### From the command line

```bash
git fetch --tags
git tag                        # list every version
git checkout v0.1.0            # run / inspect the old version
git checkout main              # come back to the newest code

# or, without leaving your branch:
git worktree add ../lucid-v0.1.0 v0.1.0   # old version in a second folder
git worktree remove ../lucid-v0.1.0       # tidy up when done
```

Rolling back the live branch (only when you mean it):

```bash
git revert v0.2.0                    # safest: adds a commit that undoes v0.2.0
git checkout main && git reset --hard v0.1.0   # discards newer commits — commit or tag first
```

### Making a new version

1. Commit the change **and its README log entry**.
2. Tag it: `git tag -a v0.2.1 -m "short summary"` and `git push origin v0.2.1`.
3. On GitHub, **Draft a new release**, choose the tag, give it the title and copy the bullets from this README's log into the notes.
4. Add the bullets to **this** log, newest first, under **Version log** (step 2, before the commit, is the habit).

That keeps three things aligned: the tag, the Release page and this README.

---

## The game

### Premise

Everyone dreams. Some dreams are heavy — a knight who never won, a toll-keeper who never closed his gate, a choir with no congregation. **Synesthesia** is what happens when someone sleeping in a quiet, papered bedroom and a very loud mind meet in the middle: you hear the dream as music and answer it with a blade made of the beat.

You are the dreamer. You are not asleep by accident. You fall into a dream, borrow its power, and take a piece of it home as **Lucid Energy** — the one thing you can carry between dreams.

### How it plays today — *Dream 01: Dark Knight Fantasy*

A rhythm-combat RPG. **Ten fights, one road, one armoury.** The first three teach you the language; the next seven make you speak it.

**The ring.** Beat sigils fly in from four sides toward four target rings. Strike the matching direction as the approach ring meets the sigil. Judgment is **Perfect / Good / Nice / Miss**, and the timing windows are widened or narrowed by the chosen rank (F− → C−). The circle that looks forgiving is the circle that judges: the renderer, the catch radius and the auto-miss all read the same `noteWindows()` object.

**Two hands, two lanes.** Every phrase in the game is authored to ask for **at most two simultaneous beats**. A chord is a deliberate pair — two lanes, two fingers, one instant — never a four-lane fist. Chords get a visible link, a double-pip badge, a `TOGETHER ×2` callout and their own two-tone sound. The cap is enforced in `chart.js` (`MAX_CHORD = 2`) and audited by the build; a malformed phrase loses its extra lane before it can reach you.

**Two synthesizers, two rings (v0.3.2).** Recruit a second synthesizer from the menu, pass the ten-prompt latency check, and the next Dream 01 fight splits the stage. The left hand gets its own full ring and beat stream on the left; the right hand gets another on the right. Both answer the same boss, but each press only answers its own ring's note: left **WASD + F**, right **IJKL + H**. Each ring has its own combo, judge line and lucid-energy bar; boss HP, ward, mana and score are shared. A hand that empties its own bar falls out of the fight while the other keeps striking the same core. On touch, each thumb owns the half of the screen it starts in. Nothing is networked — two players, one keyboard, one screen.

**Two breaths per fight.**
- **Defense.** Enemy beats arrive as attacks. Blocking them builds **Ward** and **Mana**. A break spends Ward; with none banked it hurts, and with Ward banked it is absorbed. Every clean block is progress toward the offence.
- **Attack.** When the enemy pauses, the same ring becomes yours: every clean note is a slash, and accuracy *is* damage. At 100 Mana the next clean strike unleashes a **Lucent Wave** on every target at once.

**The enemy owns the pattern.** Each fight has its own rhythmic signature, and you can read it in the first phrase:

| Enemy | Pattern | What it asks of you |
| --- | --- | --- |
| **Sir Gloop** | *The Slow Tide* | One lane at a time. Learn the ring. |
| **Skarn's Pack** | *Ambush Pairs* | Two fast beats from the same hand; kill the pack to expose the chief. |
| **The Bone Choir** | *Antiphony* | Two voices answer from opposite sides. Chords share a beat. |
| **The Bell Widow** | *The Web* | A lane and its mirror, half a beat apart. Her brood throws the first pair. |
| **The Iron Verger** | *The Toll* | Heavy downbeats struck twice on the same lane. Do not flinch early. |
| **The Mirror Knight** | *The Reflection* | A phrase plays forward, then backward. Read the turn, not just the pair. |
| **The Briar Stag** | *The Pounce* | Three quick steps, then a breath. Follow the leap, not the bar. |
| **The Lantern Wraith** | *The Drift* | Most beats land between the beats. Listen for the lantern. |
| **The Drowned Duchess** | *The Undertow* | Diagonal pairs pull you under; the court answers in straight chords. |
| **The Last Oath** | *The Last Oath* | Every earlier lesson at once. Still two lanes. Never three. |

**Boss and underling are different hands.** The big enemy throws a warm white circle on a solid lane-coloured thread. An underling throws a **cold blue hollow diamond** on a dashed thread that begins at its small body, with its own higher two-tick cue. When a guarded boss is shielded, a visible tether runs from every living guard to the core; break the guards and the core opens. The blade auto-locks the lowest-HP guard so you are never chewing a 1-HP core behind an unbroken shield. Kills restore energy and raise loot.

**Breathing.** At zero **Lucid Energy** the dream lets go. You hold <kbd>Enter</kbd> to inhale three seconds, keep holding through a one-and-a-half second hold, release to exhale three seconds — three breaths, then the music opens and you are back in the fight. It is the failure state that is also a mechanic: the game's only "healing" is calm.

**Grades.** Each fight ends with a grade, accuracy, combo, stars and Lucid Energy. Records are kept per enemy. Lucid Energy is spent in the armouries (weapons, wards, charms) so the route gets easier as you get better, and every dream has its own currency.

**Everything is music.** Music, weapon voices, blocks and impacts are synthesised live from the audio clock, and every judged note is scheduled against it, so a slow frame never desynchronises the chart — only touch latency, which Settings can calibrate.

### The ten enemies of Dream 01

| # | Rank | Enemy | Signature | Guard |
| --- | --- | --- | --- | --- |
| I | F− | **Sir Gloop, the Moat Knight** | The Slow Tide | Splinters at 50 % / 25 % |
| II | F | **Skarn's Pack, the Bridge Toll** | Ambush Pairs | Nib & Krag |
| III | F+ | **The Bone Choir, the Hollow Nave** | Antiphony | None — two voices |
| IV | E− | **The Bell Widow, the Rope Bridge** | The Web | Two widowlings |
| V | E | **The Iron Verger, the Bell Tower** | The Toll | Two bellows |
| VI | E+ | **The Mirror Knight, the Glass Hall** | The Reflection | Two reflections |
| VII | D− | **The Briar Stag, the Thistle Wood** | The Pounce | Two thornlings |
| VIII | D | **The Lantern Wraith, the Drowned Fen** | The Drift | Two motes |
| IX | D+ | **The Drowned Duchess, the Flooded Court** | The Undertow | Two handmaidens |
| X | C− | **The Last Oath, the Oathgate** | The Last Oath | Two Oathbound |

**Ten more are coming.** Dream 01 is the first half of the fantasy route. Later updates will add **ten more enemies** — ranks C through S — each with a new pattern, a new arena and a new reason to be on the road. **Enemy XX is the wall**: the fight the first ten have been training you for. The first ten get you fluent. The last ten find out what you learned.

### Storyline — the arc of the full game

**Act I — The sleeping room.** A papered bedroom, warm lamps, a window that will not close. The dreamer cannot remember what she is avoiding, only that she must keep sleeping to find it. Four dreams are reachable, one for each thing she has left unfinished.

**Act II — The four dreams.**

- **Dark Knight Fantasy — the battle dream.** A knight's defeat replayed as a fight. Sir Gloop is the moat he would not cross; Skarn's Pack is the toll he would not pay; the Bone Choir is the funeral he did not attend. The Bell Widow is the promise he tied in silk. The Iron Verger is the hour he kept missing. The Mirror Knight is the oathbreaker he sees in the glass. The Briar Stag is the wild thing he should have let run. The Lantern Wraith is the grief he carried instead of burying. The Drowned Duchess is the court he abandoned. **The Last Oath is the knight himself**, guarding the gate he built so he would never have to say what he swore. Its ending is not victory but *continuation*: the knight was never beaten, he only stopped singing.
- **Harvest & Hearth (farm + cooking) — the gentle dream.** Growing food with the dream's own season, cooking what grows, and feeding people who appear in the dreams with the right dish at the right time. Its rhythm is slower; its "combat" is timing a spring planting or a reduction sauce. Docile by design: this is the dream you return to when the battle dream is too much, and the one that makes the other dreams survivable. Crops and recipes carry into the other dreams; the dreamer learns that keeping something alive is also a kind of timing.
- **The Quiet Choir (planned) — the memory dream.** Pitch and harmony puzzles; the notes you earn in the battle dream are the voices you can bring to it. You do not fight the choir — you learn its parts and give it the ending it could not sing.
- **The Open Window (planned) — the waking dream.** Brings the borrowed pieces together to decide what the dreamer wakes into. Finale.

**Act III — Waking.** Each dream returns a piece of something the dreamer lost (courage, generosity, grief, and the breath itself). The four dreams interlock: things grown and cooked in the farm dream carry into the others, and Lucid Energy earned in battle buys tools for the farm. Waking is not a victory screen — it is a quieter, harder kind of ending.

### The full game

| Dream | Core loop | Status |
| --- | --- | --- |
| **01 · Dark Knight Fantasy** | Ten-enemy rhythm combat, ranks, guards, breathing, armoury | **Playable now** (10 fights) |
| **02 · Harvest & Hearth** | Plant, tend, harvest, cook, serve — timing instead of combat | **Playable now** (field + hearth) |
| **03 · The Quiet Choir** | Harmony and memory puzzles in the choir's head | Planned |
| **04 · The Open Window** | Finale and waking | Planned |
| Fantasy route, part two | **Ten more enemies** (ranks C → S), ending at Enemy XX | Planned |
| Between dreams | Lucid map, edge progression, cross-dream ingredients and gear | Early (map panel exists) |
| Systems | Accounts, cloud saves, leaderboards | **Not planned by default** — the game is local-first and has no backend |

**Design rules the game keeps:**

- **Two lanes, maximum.** A chord is a pair. Never a fist.
- **Fair first.** A first-time player who hits mostly *Good* can clear the first enemy, and a weak player can always reach breathing.
- **The enemy owns the pattern.** New enemy, new rhythm — never a palette swap.
- **Boss and underling look different.** Warm circle for the big hand, cold diamond for the small hand.
- **Nothing is faked.** Timing windows are a balance choice, never an input patch. Every sound and picture is generated, so the whole game is one small folder that runs anywhere.

---

## Known limitations

- There is no automated test suite. Everything is verified in the running page (DOM state, console, direct calls with the scene paused).
- Balance figures in `current/AGENTS.md` were measured with one-off harnesses and are labelled as such; the ten-fight ramp has not been re-measured end-to-end with every gear combination.
- Touch was verified through emulation, not physical hardware; the mobile layout and audio have not been exhaustively checked.
- Audio was verified by code path and runtime calls, not auditioned on every speaker/headphone setup.
- Dream 01 and Dream 02 (field + hearth) exist. The Quiet Choir, the Open Window, the second ten enemies and the Enemy XX finale are design, not code.
- The lucid map is in-game world navigation inside the selector, not a walkable tile map.
- Accounts, cloud saves, leaderboards and networked play are not implemented. Two-player is local split-screen on one keyboard and one screen; it is not online and has no second-device mode.
- The goblin and bone charts are 40 cycles for the backing score; each authored fight ends on HP long before the loop, but a very slow player can hear it reprise.

---

## The promise of the version log

This README is the game's memory. If a fight felt fairer before, if a pattern read better, if a song was warmer, the version log and the tags will take you back. And every new version — every enemy, every arena, every farm row, every ending — gets written here before it is pushed.

**Ten gates are open. Ten more are waiting. Wake up slowly.**
