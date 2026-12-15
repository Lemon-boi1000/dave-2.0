// Gem Runner engine: tile-grid physics and game rules. No p5 here, so `node --test` can run it.
// Level legend: # wall, P start, g gem, T trophy, D door, F fire, W water, J jetpack, G gun,
// E enemy that patrols sideways, V enemy that patrols up and down.
const TILE = 32;
const GRAVITY = 0.5, JUMP_V = -11, MAX_FALL = 10, RUN = 3, JET_SPEED = 3, BULLET_SPEED = 8;
const BULLET_LIFE = 45; // frames; a miss on a wide level would otherwise lock the gun until it hit a far wall
const PLAYER_W = 20, PLAYER_H = 28;
const LIVES = 3, JET_FUEL = 600, DEATH_FRAMES = 60; // fuel and death pause in frames (60 = 1 s)

function parseLevel(rows) {
  const tiles = rows.map(r => r.split(''));
  let start = null;
  const enemies = [];
  tiles.forEach((row, r) => row.forEach((ch, c) => {
    if (ch === 'P') start = { x: c * TILE + (TILE - PLAYER_W) / 2, y: r * TILE + TILE - PLAYER_H };
    if (ch === 'E' || ch === 'V') enemies.push({ x: c * TILE + 4, y: r * TILE + 4, w: 24, h: 24, vx: ch === 'E' ? 1.5 : 0, vy: ch === 'V' ? 1.5 : 0 });
    if ('PEV'.includes(ch)) row[c] = ' ';
  }));
  if (!start) throw new Error('level has no P');
  return { tiles, w: tiles[0].length, h: tiles.length, start, enemies };
}

const tileAt = (lv, c, r) => (r < 0 || r >= lv.h || c < 0 || c >= lv.w) ? '#' : lv.tiles[r][c];

// Every tile a box overlaps; inset shrinks the box so grazing a hazard's corner is forgiven.
function touched(lv, b, inset = 3) {
  const out = [];
  for (let r = Math.floor((b.y + inset) / TILE); r <= Math.floor((b.y + b.h - inset - 0.01) / TILE); r++)
    for (let c = Math.floor((b.x + inset) / TILE); c <= Math.floor((b.x + b.w - inset - 0.01) / TILE); c++)
      out.push({ r, c, ch: tileAt(lv, c, r) });
  return out;
}

const hitsWall = (lv, b) => touched(lv, b, 0).some(t => t.ch === '#');
const overlap = (a, b, inset = 0) =>
  a.x + inset < b.x + b.w && b.x + inset < a.x + a.w && a.y + inset < b.y + b.h && b.y + inset < a.y + a.h;

// Move one axis at a time so a wall stops only the axis that hit it.
// Speeds stay below TILE, so a body can never skip through a wall in one frame.
function moveBody(lv, b) {
  let hitX = false, hitY = false;
  b.x += b.vx;
  if (hitsWall(lv, b)) { b.x = b.vx > 0 ? Math.floor((b.x + b.w) / TILE) * TILE - b.w : (Math.floor(b.x / TILE) + 1) * TILE; hitX = true; }
  b.y += b.vy;
  if (hitsWall(lv, b)) { b.y = b.vy > 0 ? Math.floor((b.y + b.h) / TILE) * TILE - b.h : (Math.floor(b.y / TILE) + 1) * TILE; hitY = true; }
  return { hitX, hitY };
}

function stepPlayer(lv, p, input, jumpV = JUMP_V) {
  p.vx = (input.right ? RUN : 0) - (input.left ? RUN : 0);
  if (p.vx) p.dir = Math.sign(p.vx);
  if (p.jet) p.vy = (input.down ? JET_SPEED : 0) - (input.up ? JET_SPEED : 0);
  else {
    if (input.jump && p.onGround) p.vy = jumpV; // only from the ground: holding jump can't fly (alpha bug 2)
    p.vy = Math.min(p.vy + GRAVITY, MAX_FALL);
  }
  const { hitY } = moveBody(lv, p);
  p.onGround = hitY && p.vy > 0;
  if (hitY) p.vy = 0;
}

function newGame(levels) {
  const g = { levels, score: 0, lives: LIVES, state: 'playing' };
  loadLevel(g, 0);
  return g;
}

function loadLevel(g, i) {
  // a room with no trophy (a warp room) has its door open from the start
  Object.assign(g, { levelIndex: i, level: parseLevel(g.levels[i]), bullets: [], hasTrophy: !g.levels[i].join('').includes('T'), hasGun: false, fuel: 0 });
  g.enemies = g.level.enemies;
  spawn(g);
}

function spawn(g) {
  const s = g.level.start;
  g.player = { x: s.x, y: s.y, w: PLAYER_W, h: PLAYER_H, vx: 0, vy: 0, onGround: false, jet: false, dir: 1 };
  g.deadTimer = 0;
}

function die(g, ev) {
  g.lives--;
  g.deadTimer = DEATH_FRAMES;
  ev.push('die');
}

// One frame of the game. Returns event names ('gem', 'die', ...) for the sketch to play sounds.
function update(g, input) {
  const ev = [];
  if (g.state !== 'playing') return ev;
  if (g.deadTimer > 0) {
    if (--g.deadTimer === 0) {
      if (g.lives > 0) spawn(g);
      else { g.state = 'gameover'; ev.push('gameover'); }
    }
    return ev;
  }
  const p = g.player;
  if (input.jetToggle && (p.jet || g.fuel > 0)) { p.jet = !p.jet; p.vy = 0; }
  if (p.jet && --g.fuel <= 0) p.jet = false;
  if (input.jump && p.onGround && !p.jet) ev.push('jump');
  stepPlayer(g.level, p, input);

  for (const t of touched(g.level, p)) {
    const clear = () => { g.level.tiles[t.r][t.c] = ' '; };
    if (t.ch === 'g') { g.score += 100; clear(); ev.push('gem'); }
    else if (t.ch === 'T') { g.score += 1000; g.hasTrophy = true; clear(); ev.push('trophy'); }
    else if (t.ch === 'J') { g.fuel = JET_FUEL; clear(); ev.push('pickup'); }
    else if (t.ch === 'G') { g.hasGun = true; clear(); ev.push('pickup'); }
    else if (t.ch === 'F' || t.ch === 'W') { die(g, ev); return ev; }
    else if (t.ch === 'D' && g.hasTrophy) {
      ev.push('door');
      if (g.levelIndex + 1 < g.levels.length) loadLevel(g, g.levelIndex + 1);
      else { g.state = 'won'; ev.push('win'); }
      return ev;
    }
  }

  if (input.fire && g.hasGun && g.bullets.length === 0) { // one bullet on screen at a time
    g.bullets.push({ x: p.dir > 0 ? p.x + p.w : p.x - 8, y: p.y + 10, w: 8, h: 4, vx: BULLET_SPEED * p.dir, vy: 0, life: BULLET_LIFE });
    ev.push('shoot');
  }
  g.bullets = g.bullets.filter(b => {
    b.x += b.vx;
    if (--b.life <= 0 || hitsWall(g.level, b)) return false;
    const i = g.enemies.findIndex(e => overlap(b, e));
    if (i < 0) return true;
    g.enemies.splice(i, 1);
    g.score += 300;
    ev.push('kill');
    return false;
  });

  for (const e of g.enemies) {
    const { hitX, hitY } = moveBody(g.level, e);
    if (hitX) e.vx = -e.vx;
    if (hitY) e.vy = -e.vy;
  }
  if (g.enemies.some(e => overlap(e, p, 3))) die(g, ev);
  return ev;
}

// DOS-style camera: it holds still, then jumps half a screen when the player nears an edge.
function cameraX(cam, px, viewW, levelW) {
  const max = Math.max(0, levelW - viewW);
  while (px > cam + 0.8 * viewW && cam < max) cam = Math.min(cam + viewW / 2, max);
  while (px < cam + 0.2 * viewW && cam > 0) cam = Math.max(cam - viewW / 2, 0);
  return Math.min(Math.max(cam, 0), max);
}

if (typeof module !== 'undefined') module.exports = { TILE, LIVES, JET_FUEL, BULLET_LIFE, DEATH_FRAMES, JUMP_V, parseLevel, touched, moveBody, stepPlayer, newGame, update, cameraX };
