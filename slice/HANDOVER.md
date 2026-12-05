# Handover prompt — Synesthesia // Lucid Dreams, Step 1 → Step 2

> Historical Step 1 → Step 2 handover. The current slice also includes the ten-rank Dark Knight route (Enemies I–X), the armoury and the lucid map; `AGENTS.md` is the current authority.

> The full, rewritten game prompt (whole game explained in detail, with `slice/` as the worked example) lives in [`GAME_PROMPT.md`](GAME_PROMPT.md). For the quickest handover, copy **[`GAME_PROMPT.txt`](GAME_PROMPT.txt)** — the same text, plain, no markers, prompt only. The shorter prompt below remains valid for a purely Step 1 → Step 2 handover.

Copy everything between the rules into a new chat. It is written for an AI that has never seen this project.

---

## PROMPT START

You are continuing work on **Synesthesia // Lucid Dreams**, a browser rhythm-fantasy game, inside this repository. The active code is in `slice/` and its `slice/AGENTS.md` is the authority on architecture, timing, performance and balance; read it first, then the files you need. Treat `index.html` at the repository root (and `parts/`) as legacy: do not copy its shape and do not edit it unless asked.

### What exists today (Step 1, working)

Main menu → revolving dream selector with an in-game lucid map panel → a four-direction rhythm battle against **Sir Gloop, the Moat Knight** (a slime that splits twice, and splinters that shield the core) → breathing recovery at zero Lucid Energy → victory with grade, accuracy, combo and stars. Music and every sound is synthesised live in Web Audio; there are no asset files and no network calls.

- Stack: plain classic `<script>` files plus one CSS file. No build step, no framework, no packages. Run with `cd slice && bun tools/serve.js` and open `http://127.0.0.1:4173/`.
- Controls: selectable in Settings, persisted, and switchable mid-game with no reload.
  - **Touch**: swipe toward a sigil or tap its target ring; the on-screen LOCK button cycles targets (hold returns to the boss). It is visible in every mode, as a disc on touch and a compact pill on pointer devices.
  - **WASD + F**: W/A/S/D strike Up/Left/Down/Right, F locks. Arrow keys are accepted too. The keyboard stays live in touch mode, so a hybrid laptop can switch surfaces without losing a run.
  - **IJKL + H**: I/J/K/L strike, H locks.
  - Enter (or touch-hold) breathes during recovery; Escape pauses; M mutes.
- Devices: a quality setting (Auto / High / Low) plus an automatic mode that lowers detail (DPR cap, embers, particles) when a battle runs slow, and never overrides a manual choice. A hidden tab pauses the battle instead of letting the audio clock skip ahead.

### Your job for this session

1. **Keep it running smoothly on any device.** Frame cost must not grow: read `U.QUALITY_LEVELS`, keep gradients and state changes out of per-frame loops, and keep everything driven by the audio clock so a stalled frame never desynchronises the chart. Prove a change helps by measuring, or say that you could not.
2. **Keep every input mode working.** Touch, WASD+F, IJKL+H and arrows are defined once in `INPUT_MODES` (`slice/js/util.js`). Any new control or HUD affordance must follow the chosen mode, not the hardware, and must be switchable live.
3. **Extend the slice only as asked** (for example Enemy II/III, a second dream, a real walkable map). Do not add accounts, a backend, analytics, dependencies or a bundler.
4. **Verify honestly.** There is no test suite. Check behaviour in the running page (console, DOM state, direct calls with the scene paused) and report exactly what ran and what could not be checked. Never claim you saw something you did not.

### Design constraints that must hold

- Judgment windows scale by rank from the ±60/120/180 ms base (F− ×1.25, F ×1.1, F+ ×1.0) and auto-miss scales with them; damage and defense scale with accuracy. Never fake timing. These are a deliberate first-clear allowance; change them as a balance decision, never to hide an input bug.
- Difficulty stays fair-first: a first-time player who hits mostly "Good" must clear Enemy I, and a weak player must still reach breathing recovery. The balance constants are at the top of `slice/js/battle.js`; re-check both cases if you touch them.
- Sound is synthesis, not samples: each lane has its own weapon voice, a hit has slash/impact, the Lucent Wave has a fireball voice. New attacks need their own sound.
- The aesthetic is dark-dream: deep ink blues, a warm gold accent, violet and teal lane colours, serif display type. Match it; do not switch to a flat or neon palette.

### Working rules

- Before editing, read `slice/AGENTS.md` and the file you are changing. Prefer the smallest change that fully does the job.
- After editing, run the syntax check from `slice/AGENTS.md` and exercise the affected flow in the browser.
- Keep files uncommitted unless asked; never push or deploy without being told.

## PROMPT END

---

## Advice for improving the game (ordered by impact)

These are suggestions, not done work. Pick what fits the next milestone.

1. **Teach the ring once, in battle.** The tutorial is a menu overlay; most players skip it. A first-battle scripted bar (three slow notes, a text prompt over the lane, judged forgivingly) teaches approach rings better than any manual, and it is where the player already is.
2. **Make the split the boss's voice, not just a mechanic.** Currently a callout and a number. Give Sir Gloop a telegraph animation and a line before each split, and let splinters inherit one lane each, so cleaning them up feels like the boss losing spokes rather than fighting a static shield.
3. **Show defense as armour on the slime.** Defense is a number in the corner; if the slime visibly plated up as defense rose and cracked off when a guard broke, the resource would explain itself.
4. **Surface the judgment offset behind a live socket.** The timing offset is a hidden slider. A short "strike the pulse" test with a running ±ms readout turns a blind setting into a tuned instrument, and says what to do about it.
5. **Give the map a second face.** It is world navigation today. One walkable or node-to-node traversal between dreams would make it feel like a place rather than a diagram, and it is the natural home for Enemy II and III of the Dark Knight Fantasy.
6. **Add a practice mode per phase.** Defense and attack phases are clearly separated by the chart; "practice defense" and "practice attack" from the pause menu would let players fix the phase that is killing them without replaying thirty seconds.
7. **Make the breathing matter more.** It currently restores energy and recovers; linking breath quality to a short-lived buff (a "clear-headed" window of wider windows, or a free wave) gives the mechanic a skill ceiling.
8. **Instrument the lag question.** A tiny debug overlay behind a URL flag (`?debug=1`) showing fps, frame-time p95, pool sizes and audio clock drift would turn every future "it feels laggy" report into a number.
9. **Revisit hold/chord notes.** Two lanes already fall on the same beat; a held note that rewards a sustained key would add texture at no new input cost.
10. **Trim the opening.** From the menu to the first note currently costs a transition, a selector, and an intro. Remember the last dream and offer "continue" so returning players are one keypress from the ring.
