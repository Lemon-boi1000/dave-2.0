# Gem Runner (Dave 2.0)

**[▶ Play in your browser](https://lemon-boi1000.github.io/dave-2.0/)**

An original browser platformer with a classic DOS feel, a rebuild of `dave-1.0-alpha`.
Run through five wide, scrolling levels: collect gems, grab the trophy to open the door, and avoid fire, water and
flying enemies. Each level is followed by a bonus room full of gems. You start with 3 lives. Pick up a gun to shoot
enemies, or a jetpack to fly for 10 seconds.

It uses only `lib/p5.js` (drawing, input, game loop) and `lib/p5.sound.js` (square-wave beeps) from the alpha, and
only the 16 EGA colours. The physics is our own tile-grid code in `src/engine.js`, which fixes the alpha's slowdown
and its hold-to-fly jump.

## Play (Windows)
Double-click `index.html`. It opens straight from disk and needs no server or install.

| Key | Action |
|---|---|
| Arrows / A D | move |
| Up / W / Space | jump |
| Up / Down (jetpack on) | fly |
| X | shoot (once you have the gun) |
| J | jetpack on/off (once you have it) |
| Enter | restart after game over or a win |

## Test
Needs Node.js 18 or newer. The full run takes about a minute:
```
node --test
```
- `tests/engine.test.js` checks the physics, the rules and the camera.
- `tests/difficulty.test.js` checks that every level is fair, using the real physics. It fails a level if any pickup
  needs more than 80% of the max jump height, if a ledge hangs over fire or water, or if the trophy or the door can
  only be reached by flying through an enemy's patrol.

## Make a level
Levels in `src/levels.js` are strips of small chunks (`start`, `flat`, `pit`, `stairs`, `end`) laid side by side,
10 rows tall. The tile legend is at the top of `src/engine.js`. Then run `node --test`.

Design and plan: `docs/superpowers/`.
