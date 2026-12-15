const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const LEVELS = require('../src/levels.js');

// Search every place the player can reach using the real physics (no jetpack, no enemies).
// Returns the set of "r,c" tiles touched and, for each, a player state that touched it.
const ACTIONS = [{}, { left: true }, { right: true }, { jump: true }, { jump: true, left: true }, { jump: true, right: true }];
function explore(level, from) {
  const seen = new Set(), reached = new Map(), queue = [from];
  while (queue.length) {
    const p0 = queue.shift();
    for (const a of ACTIONS) {
      const p = { ...p0 };
      let dead = false;
      for (let f = 0; f < 4 && !dead; f++) {
        E.stepPlayer(level, p, a);
        for (const t of E.touched(level, p)) {
          if (t.ch === 'F' || t.ch === 'W') { dead = true; break; }
          if (!reached.has(t.r + ',' + t.c)) reached.set(t.r + ',' + t.c, { ...p });
        }
      }
      const key = `${Math.round(p.x)},${Math.round(p.y)},${p.vy},${p.onGround}`;
      if (!dead && !seen.has(key)) { seen.add(key); queue.push(p); }
    }
  }
  return reached;
}

LEVELS.forEach((rows, i) => {
  test(`level ${i + 1} is well formed`, () => {
    assert.strictEqual(rows.length, 11);
    rows.forEach(r => assert.strictEqual(r.length, 20, JSON.stringify(r)));
    const all = rows.join('');
    for (const ch of 'PTD') assert.strictEqual(all.split(ch).length - 1, 1, `exactly one ${ch}`);
    assert.ok(/^#+$/.test(rows[0]) && /^#/.test(rows.at(-1)), 'closed top');
    rows.forEach(r => assert.ok(r[0] === '#' && r[19] === '#', 'closed sides'));
  });

  test(`level ${i + 1} can be finished without the jetpack`, () => {
    const g = E.newGame([rows]);
    const lv = g.level;
    const reached = explore(lv, g.player);
    const want = [];
    lv.tiles.forEach((row, r) => row.forEach((ch, c) => { if ('gTDJG'.includes(ch)) want.push([r, c, ch]); }));
    for (const [r, c, ch] of want) assert.ok(reached.has(r + ',' + c), `${ch} at row ${r} col ${c} unreachable`);
    const t = want.find(w => w[2] === 'T'), d = want.find(w => w[2] === 'D');
    assert.ok(explore(lv, reached.get(t[0] + ',' + t[1])).has(d[0] + ',' + d[1]), 'door reachable from trophy');
  });
});
