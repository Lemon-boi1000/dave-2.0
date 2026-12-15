# Classic Feel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn Gem Runner into wide, scrolling, EGA-coloured levels with a classic top/bottom status layout, 5 original levels plus 4 warp rooms, and a test that guards difficulty.

**Architecture:** Keep `src/engine.js` (pure rules, node-testable), `src/levels.js` (data), `sketch.js` (p5 drawing/input/sound). Levels become horizontal strips built from small reusable chunks. The camera is a pure function in the engine so it can be tested.

**Tech Stack:** p5.js 0.10.2, p5.sound 0.3.11, Node `node:test`. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-15-classic-feel-design.md`

## Global Constraints
- Only `lib/p5.js` and `lib/p5.sound.js`; plain `<script>` tags so `index.html` opens from `file://` on Windows.
- No content from any existing game: no level layouts, sprites, hero, name, title screen, music or status-bar wording.
- Only the 16 EGA colours: 000000 0000AA 00AA00 00AAAA AA0000 AA00AA AA5500 AAAAAA 555555 5555FF 55FF55 55FFFF FF5555 FF55FF FFFF55 FFFFFF.
- Do not modify `dave-1.0-alpha`.
- Tests: `node --test` (Node 18+).

## Review Focus
1. Respawn far from the camera: after a death at x=3000 the player respawns at x≈40 and must be on screen the same frame (camera test).
2. Camera at level edges: it never shows past the left (0) or right (levelW - viewW) edge (camera test).
3. A warp room has no trophy, so its door must already be open (engine test).
4. Climbs tuned too close to max jump height (difficulty test: reachable with 80% jump height).
5. A level wider than the old 20 tiles must still draw at 60 fps (smoke test reads `frameRate()` >= 50 on level 5).

---

### Task 1: Engine — jump parameter, open door without a trophy, camera

**Files:** Modify `src/engine.js`, `tests/engine.test.js`

**Interfaces:**
- Produces: `stepPlayer(lv, p, input, jumpV = JUMP_V)`; `cameraX(cam, px, viewW, levelW) -> number`; exports `JUMP_V`, `moveBody`, `cameraX`.
- Produces: `loadLevel` sets `g.hasTrophy = true` when the level has no `T`.

- [ ] Step 1: Add tests:
  - `door opens without a trophy in a room that has none`: `newGame([room('  D ')])`, walk right 60 frames → `state === 'won'`.
  - `camera stays put while the player is mid-screen`: `cameraX(0, 300, 640, 3200) === 0`.
  - `camera jumps half a screen past 80%`: `cameraX(0, 520, 640, 3200) === 320`.
  - `camera clamps to the level end`: `cameraX(2560, 3150, 640, 3200) === 2560`.
  - `camera follows a respawn far to the left`: `cameraX(2560, 40, 640, 3200) === 0`.
- [ ] Step 2: `node --test` → the 5 new tests FAIL (`cameraX is not a function`, door locked).
- [ ] Step 3: Implement. `cameraX`: while px > cam + 0.8·viewW and cam < max, cam += viewW/2; while px < cam + 0.2·viewW and cam > 0, cam -= viewW/2; clamp to [0, max] where max = levelW − viewW.
- [ ] Step 4: `node --test` → all pass.
- [ ] Step 5: Commit "Engine: camera, jump parameter, trophy-less rooms".

### Task 2: Difficulty test

**Files:** Create `tests/difficulty.test.js`; delete `tests/levels.test.js` (folded in).

**Interfaces:** Consumes `stepPlayer(..., jumpV)`, `touched`, `moveBody`, `parseLevel`, `JUMP_V`.

- [ ] Step 1: Write the tests for every level in `LEVELS`:
  - well formed: 10 rows, all rows the same width, top row all `#`, closed left/right columns, exactly one `P` and one `D`, at most one `T`.
  - `explore(level, from, {jumpV, zones})`: BFS over 4-frame macro-actions (idle, left, right, jump, jump+left, jump+right). F/W is death; overlapping a zone (inset 3) is death.
  - easy reach: with `jumpV = JUMP_V * Math.sqrt(0.8)` every g, J and G is reachable.
  - forced path: with the same jump AND every enemy patrol zone deadly, T is reachable, and D is reachable from the state that touched T (from the start when there is no T).
  - patrol zone: simulate the enemy with `moveBody` for 1500 frames, bouncing like `update` does; the zone is the bounding box.
  - no ledge over a hazard: for each F/W at (r,c), the tiles at rows r−1..r−4 in columns c−1..c+1 hold no `#`.
- [ ] Step 2: `node --test` → FAIL on the current levels (level 3: ledge over hazard).
- [ ] Step 3: Commit "Test: difficulty rules" (red stays red until Task 3).

### Task 3: Five levels and four warp rooms

**Files:** Rewrite `src/levels.js`.

**Interfaces:** Produces `LEVELS` (array of row-string arrays, order L1, W, L2, W, L3, W, L4, W, L5). A warp room is a level with no `T`.

- [ ] Step 1: Add `strip(...chunks)`, which joins 10-row chunks side by side, and chunk builders: `start()`, `end()`, `flat(n, gems)`, `pit(w, ch)`, `stairs(top, enemy)`. Climbs are 2 tiles (64 px); stair tiers stand at rows 7, 5, 3 with a clear jump column next to each.
- [ ] Step 2: Levels get harder gradually: L1 pits of 1–2 fire, no enemies; L2 water, gun, one enemy; L3 jetpack, two enemies, 3-wide pits; L4–L5 longer, with the trophy deep in the level. About 100 tiles wide.
- [ ] Step 3: `node --test` → all pass (the difficulty test included). Expected run time under 60 s.
- [ ] Step 4: Commit "Levels: five classic-length levels and warp rooms".

### Task 4: Sketch — camera, EGA palette, status bars

**Files:** Modify `sketch.js`, `index.html` (title), `style.css`.

- [ ] Step 1: Canvas 640 × 400: top bar 40 (SCORE, LEVEL n or WARP, LIVES), playfield 320 (10 rows), bottom bar 40 (GUN, JETPACK fuel bar, "GET THE TROPHY" / "DOOR OPEN!").
- [ ] Step 2: Camera: `cam = cameraX(cam, p.x, width, lv.w*TILE)`, then `translate(-cam, TOP)`; draw only columns on screen; bake the walls per level.
- [ ] Step 3: Every colour comes from an `EGA` table of the 16 colours above. Hero: green cap, brown (EGA orange) jacket, blue trousers.
- [ ] Step 4: Smoke test (Playwright, file://): no console errors; screenshots of L1, warp room and L5; `frameRate() >= 50` on L5.
- [ ] Step 5: Update the README (wide levels, warp rooms, difficulty test), commit "Sketch: scrolling, EGA, classic status bars", push `main`.
