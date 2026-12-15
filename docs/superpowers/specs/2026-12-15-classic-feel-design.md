# Gem Runner: classic DOS feel (design)

Approved by Kurian, 2026-12-15.

## Intent
A non-commercial proof of concept that plays and feels as close as possible to the classic DOS gem-and-trophy
platformers, built with only p5.js and p5.sound.js. Kurian found the current levels too hard and asked for a test that
guards difficulty.

## Boundary (decided)
We match the genre's *feel and mechanics*. We do not reproduce any existing game's level layouts, sprites, hero,
name, title screen or music. The alpha repo's `Images/` (ripped sprites) is not used. The school repo
`dave-1.0-alpha` is not modified.

## Goals
- Wide levels (about 100 x 10 tiles) with a camera that jumps half a screen near the edge, the DOS way.
- Classic screen layout: score, level and lives along the top; a bottom bar showing the gun, the jetpack fuel, and
  "DOOR OPEN!" once the trophy is held (our own wording, not any game's).
- Only the 16 EGA colours. Chunky art drawn in code at 2x pixel scale.
- Classic movement: fixed-height jump, full air control, no momentum (the engine already works this way).
- 5 original levels that get harder gradually, with a short bonus warp room (gems only) between levels.
- PC-speaker-style square-wave beeps via p5.sound. Original sounds only.
- A difficulty test in `tests/` that fails a level when:
  1. a needed climb is taller than 80% of max jump height,
  2. a gap the player must jump up through sits directly above fire or water, or
  3. an enemy patrols a row the player is forced to cross.
  It also keeps the existing check that every gem, the trophy and the door can be reached without the jetpack.

## Non-goals
Smooth scrolling, a level editor, saving, high-score tables, music, and mobile/touch controls.

## Anti-goals
Anything that copies another game's content. Difficulty spikes that only a perfect input can beat.

## Approaches
- **A. Extend the Gem Runner engine (picked).** The physics, rules and 18 tests already cover the genre. We add a
  camera, the bonus rooms, the new palette and the new layout.
- B. Rewrite from scratch. This would re-solve problems that are already tested, so it was dropped.

## Builder's calls
The exact tile size on screen, the level themes, enemy placement, the sound pitches, and how the difficulty test
detects a "forced" row.
