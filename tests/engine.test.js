const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');

const NONE = {};
// A small room: floor on row 4, player starts at column 1.
const room = (extra = '    ') => [
  '##########',
  '#        #',
  '#        #',
  '#P ' + extra + '  #',
  '##########',
];
const run = (g, input, frames) => { let ev = []; for (let i = 0; i < frames; i++) ev = ev.concat(E.update(g, input)); return ev; };

test('player falls onto the floor and stands still', () => {
  const g = E.newGame([room()]);
  run(g, NONE, 30);
  assert.ok(g.player.onGround);
  assert.strictEqual(g.player.y + g.player.h, 4 * E.TILE);
});

test('holding jump does not let the player fly (alpha bug 2)', () => {
  const g = E.newGame([room()]);
  run(g, NONE, 30);
  let top = Infinity;
  for (let i = 0; i < 200; i++) { E.update(g, { jump: true }); top = Math.min(top, g.player.y); }
  const floorY = 4 * E.TILE - g.player.h;
  assert.ok(floorY - top < 4 * E.TILE, 'rise is bounded by one jump');
  assert.ok(floorY - top > 2 * E.TILE, 'a jump clears two tiles');
});

test('walls stop the player', () => {
  const g = E.newGame([room()]);
  run(g, { right: true }, 200);
  assert.strictEqual(g.player.x + g.player.w, 9 * E.TILE);
  run(g, { left: true }, 200);
  assert.strictEqual(g.player.x, 1 * E.TILE);
});

test('gems score 100 and disappear', () => {
  const g = E.newGame([room('g   ')]);
  const ev = run(g, { right: true }, 60);
  assert.strictEqual(g.score, 100);
  assert.ok(ev.includes('gem'));
  assert.strictEqual(g.level.tiles[3][3], ' ');
});

test('door is locked until the trophy is taken, then moves to the next level', () => {
  const g = E.newGame([room('D T '), room()]);
  run(g, { right: true }, 60);
  assert.strictEqual(g.levelIndex, 0, 'locked without trophy');
  const g2 = E.newGame([room('T D '), room()]);
  const ev = run(g2, { right: true }, 80);
  assert.ok(ev.includes('trophy') && ev.includes('door'));
  assert.strictEqual(g2.levelIndex, 1);
  assert.strictEqual(g2.score, 1000);
});

test('door on the last level wins the game', () => {
  const g = E.newGame([room('T D ')]);
  const ev = run(g, { right: true }, 80);
  assert.strictEqual(g.state, 'won');
  assert.ok(ev.includes('win'));
});

test('fire costs a life and respawns; no lives left is game over', () => {
  const g = E.newGame([room('F   ')]);
  const ev = run(g, { right: true }, 40);
  assert.ok(ev.includes('die'));
  assert.strictEqual(g.lives, E.LIVES - 1);
  run(g, NONE, E.DEATH_FRAMES + 1);
  assert.strictEqual(g.player.x, g.level.start.x, 'respawned at start');
  const ev2 = run(g, { right: true }, 400);
  assert.strictEqual(g.state, 'gameover');
  assert.ok(ev2.includes('gameover'));
});

test('water kills too', () => {
  const g = E.newGame([room('W   ')]);
  assert.ok(run(g, { right: true }, 40).includes('die'));
});

test('enemies patrol and kill on touch', () => {
  const g = E.newGame([room('  E ')]);
  assert.ok(run(g, NONE, 400).includes('die'));
});

test('gun: pick it up, shoot an enemy for 300', () => {
  const g = E.newGame([[
    '##########',
    '#        #',
    '#        #',
    '#PG    E #',
    '##########',
  ]]);
  run(g, { right: true }, 10);
  assert.ok(g.hasGun);
  run(g, NONE, 1);
  const ev = run(g, { fire: true }, 30);
  assert.ok(ev.includes('shoot') && ev.includes('kill'));
  assert.strictEqual(g.enemies.length, 0);
  assert.strictEqual(g.score, 300);
});

test('no gun, no shooting', () => {
  const g = E.newGame([room()]);
  assert.ok(!run(g, { fire: true }, 10).includes('shoot'));
});

test('jetpack flies up while it has fuel, then runs out', () => {
  const g = E.newGame([room('J   ')]);
  run(g, { right: true }, 30);
  assert.strictEqual(g.fuel, E.JET_FUEL);
  E.update(g, { jetToggle: true });
  assert.ok(g.player.jet);
  run(g, { up: true }, 60);
  assert.strictEqual(g.player.y, 1 * E.TILE, 'flew up to the ceiling');
  run(g, NONE, E.JET_FUEL);
  assert.ok(!g.player.jet);
  assert.strictEqual(g.fuel, 0);
  E.update(g, { jetToggle: true });
  assert.ok(!g.player.jet, 'cannot turn on with no fuel');
});

test('door opens without a trophy in a room that has none', () => {
  const g = E.newGame([room('  D ')]);
  run(g, { right: true }, 60);
  assert.strictEqual(g.state, 'won');
});

test('camera stays put while the player is mid-screen', () => assert.strictEqual(E.cameraX(0, 300, 640, 3200), 0));
test('camera jumps half a screen past 80%', () => assert.strictEqual(E.cameraX(0, 520, 640, 3200), 320));
test('camera clamps to the level end', () => assert.strictEqual(E.cameraX(2560, 3150, 640, 3200), 2560));
test('camera follows a respawn far to the left', () => assert.strictEqual(E.cameraX(2560, 40, 640, 3200), 0));

test('a missed shot frees the gun again quickly', () => {
  const open = ' '.repeat(58);
  const g = E.newGame([['#'.repeat(60), '#' + open + '#', '#' + open + '#', '#PG' + ' '.repeat(56) + '#', '#'.repeat(60)]]);
  run(g, { right: true }, 10);
  run(g, NONE, 1);
  const ev = run(g, { fire: true }, E.BULLET_LIFE + 2);
  assert.strictEqual(ev.filter(e => e === 'shoot').length, 2);
});
