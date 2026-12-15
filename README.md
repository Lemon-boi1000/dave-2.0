# Gem Runner (Dave 2.0)

**[▶ Play in your browser](https://lemon-boi1000.github.io/dave-2.0/)**

An original browser platformer in the classic DOS style, a rebuild of `dave-1.0-alpha`.
Collect the gems, grab the trophy to unlock the door, and avoid fire, water and enemies.
There are 3 levels and you have 3 lives. Pick up a gun to shoot enemies, or a jetpack to fly for 10 seconds.

The only libraries are `lib/p5.js` (drawing, input, game loop) and `lib/p5.sound.js` (sound effects), from the alpha.
The physics is our own tile-grid code in `src/engine.js`, which fixes the alpha's two bugs:
it no longer creates new wall sprites every frame (the slowdown), and holding jump no longer lets you fly.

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
Needs Node.js 18 or newer:
```
node --test
```
`tests/engine.test.js` checks the physics and rules. `tests/levels.test.js` searches every place the player can reach
with the real physics and fails if any gem, the trophy or the door can't be reached without the jetpack.

## Make a level
Edit `src/levels.js`: 11 rows of 20 characters each. The legend is at the top of `src/engine.js`. Then run `node --test`.
