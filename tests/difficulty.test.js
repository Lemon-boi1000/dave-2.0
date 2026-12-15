// Guards that every level is fair, not just possible. Rules come from the design doc:
// climbs need at most 80% of max jump height, no ledge hangs over fire or water, and no enemy
// patrols ground the player is forced to cross to reach the trophy and the door.
const test = require('node:test');
const assert = require('node:assert');
const E = require('../src/engine.js');
const LEVELS = require('../src/levels.js');

const EASY_JUMP = E.JUMP_V * Math.sqrt(0.8); // jump height grows with the square of speed
const ACTIONS = [{}, { left: true }, { right: true }, { jump: true }, { jump: true, left: true }, { jump: true, right: true }];
const hits = (z, p) => p.x + 3 < z.x + z.w && z.x + 3 < p.x + p.w && p.y + 3 < z.y + z.h && z.y + 3 < p.y + p.h;

// BFS over every place the player can stand or fly to. Returns "r,c" -> a player state that touched that tile.
function explore(level, from, zones = []) {
  const seen = new Set(), reached = new Map(), queue = [from], standYs = new Set();
  reached.standYs = standYs; // heights the player can stand at, for the can-shoot check
  for (let i = 0; i < queue.length; i++) { // index, not shift(): shift() re-copies the whole queue each step
    const p0 = queue[i];
    for (const a of ACTIONS) {
      const p = { ...p0 };
      let dead = false;
      for (let f = 0; f < 4 && !dead; f++) {
        E.stepPlayer(level, p, a, EASY_JUMP);
        if (p.onGround) standYs.add(p.y);
        if (zones.some(z => hits(z, p))) dead = true;
        for (const t of E.touched(level, p)) {
          if (t.ch === 'F' || t.ch === 'W') dead = true;
          else if (!reached.has(t.r + ',' + t.c)) reached.set(t.r + ',' + t.c, { ...p });
        }
      }
      const key = `${Math.round(p.x)},${Math.round(p.y)},${p.vy},${p.onGround}`;
      if (!dead && !seen.has(key)) { seen.add(key); queue.push(p); }
    }
  }
  return reached;
}

// Bounding box of everywhere an enemy flies, bouncing the same way the engine's update() does.
function patrolZone(level, e0) {
  const e = { ...e0 }, z = { x0: e.x, y0: e.y, x1: e.x + e.w, y1: e.y + e.h };
  for (let i = 0; i < 1500; i++) {
    const { hitX, hitY } = E.moveBody(level, e);
    if (hitX) e.vx = -e.vx;
    if (hitY) e.vy = -e.vy;
    z.x0 = Math.min(z.x0, e.x); z.y0 = Math.min(z.y0, e.y); z.x1 = Math.max(z.x1, e.x + e.w); z.y1 = Math.max(z.y1, e.y + e.h);
  }
  return { x: z.x0, y: z.y0, w: z.x1 - z.x0, h: z.y1 - z.y0 };
}

LEVELS.forEach((rows, i) => {
  const name = `level ${i + 1} of ${LEVELS.length}`;
  const g = E.newGame([rows]), lv = g.level;
  const find = chs => { const out = []; lv.tiles.forEach((row, r) => row.forEach((ch, c) => { if (chs.includes(ch)) out.push([r, c, ch]); })); return out; };

  test(`${name} is well formed`, () => {
    assert.strictEqual(rows.length, 10);
    rows.forEach((r, n) => assert.strictEqual(r.length, rows[0].length, `row ${n} width`));
    assert.ok(/^#+$/.test(rows[0]), 'closed top');
    rows.forEach(r => assert.ok(r[0] === '#' && r.at(-1) === '#', 'closed sides'));
    const all = rows.join('');
    for (const ch of 'PD') assert.strictEqual(all.split(ch).length - 1, 1, `exactly one ${ch}`);
    assert.ok(all.split('T').length - 1 <= 1, 'at most one T');
  });

  test(`${name}: no ledge hangs over fire or water`, () => {
    for (const [r, c, ch] of find('FW'))
      for (let dr = 1; dr <= 4; dr++) for (let dc = -1; dc <= 1; dc++)
        assert.notStrictEqual(lv.tiles[r - dr]?.[c + dc], '#', `ledge at row ${r - dr} col ${c + dc} over ${ch} at col ${c}`);
  });

  test(`${name}: every pickup is reachable with 80% of max jump height`, () => {
    const reached = explore(lv, g.player);
    for (const [r, c, ch] of find('gJGTD')) assert.ok(reached.has(r + ',' + c), `${ch} at row ${r} col ${c} unreachable`);
  });

  test(`${name}: every enemy can be shot from somewhere the player can stand`, () => {
    const standYs = [...explore(lv, g.player).standYs];
    for (const e of lv.enemies) {
      const z = patrolZone(lv, e);
      assert.ok(standYs.some(y => y + 10 < z.y + z.h && z.y < y + 14), `enemy at x ${e.x} flies above or below every bullet`);
    }
  });

  test(`${name}: trophy and door reachable without crossing an enemy's patrol`, () => {
    const zones = lv.enemies.map(e => patrolZone(lv, e));
    const t = find('T')[0], d = find('D')[0];
    let from = g.player;
    if (t) {
      const reached = explore(lv, from, zones);
      assert.ok(reached.has(t[0] + ',' + t[1]), 'trophy needs crossing an enemy patrol');
      from = reached.get(t[0] + ',' + t[1]);
    }
    assert.ok(explore(lv, from, zones).has(d[0] + ',' + d[1]), 'door needs crossing an enemy patrol');
  });
});
