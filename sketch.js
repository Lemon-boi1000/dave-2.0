// p5 side of Gem Runner: input, drawing and sound. All game rules live in src/engine.js.
const TOP = 40, BOTTOM = 40, VIEW_W = 20 * TILE, VIEW_H = 10 * TILE;
// The 16 EGA colours, and nothing else.
const EGA = {
  black: '#000000', blue: '#0000AA', green: '#00AA00', cyan: '#00AAAA', red: '#AA0000', magenta: '#AA00AA',
  brown: '#AA5500', gray: '#AAAAAA', dark: '#555555', lblue: '#5555FF', lgreen: '#55FF55', lcyan: '#55FFFF',
  lred: '#FF5555', lmagenta: '#FF55FF', yellow: '#FFFF55', white: '#FFFFFF',
};
let game, walls, wallsFor, osc, cam = 0, jetPressed = false, started = false;

function setup() {
  createCanvas(VIEW_W, TOP + VIEW_H + BOTTOM);
  textFont('monospace');
  game = newGame(LEVELS);
  osc = new p5.Oscillator('square'); // one reused oscillator for every effect, so nothing piles up
  osc.amp(0);
  osc.start();
}

function draw() {
  const k = c => keyIsDown(c);
  const up = k(UP_ARROW) || k(87);
  const input = {
    left: k(LEFT_ARROW) || k(65), right: k(RIGHT_ARROW) || k(68),
    up, down: k(DOWN_ARROW) || k(83), jump: up || k(32),
    fire: k(88), jetToggle: jetPressed,
  };
  jetPressed = false;
  if (started) for (const e of update(game, input)) sfx(e);

  const lv = game.level;
  cam = cameraX(cam, game.player.x, VIEW_W, lv.w * TILE);
  background(EGA.black);
  push();
  translate(-cam, TOP);
  if (wallsFor !== lv) bakeWalls(); // walls never change within a level: draw them once
  image(walls, 0, 0);
  const c0 = Math.floor(cam / TILE);
  for (let r = 0; r < lv.h; r++) for (let c = c0; c <= c0 + 20 && c < lv.w; c++) drawTile(lv.tiles[r][c], c * TILE, r * TILE, c);
  game.enemies.forEach(drawEnemy);
  fill(EGA.yellow);
  noStroke();
  game.bullets.forEach(b => rect(b.x, b.y, b.w, b.h));
  if (game.deadTimer === 0 || frameCount % 8 < 4) drawHero(game.player);
  pop();
  drawBars();
  drawOverlay();
}

function keyPressed() {
  getAudioContext().resume(); // browsers keep audio muted until a key or click
  if (!started) { started = true; return false; }
  if (key === 'j' || key === 'J') jetPressed = true;
  if (keyCode === ENTER && game.state !== 'playing') { game = newGame(LEVELS); cam = 0; }
  if ([32, 37, 38, 39, 40].includes(keyCode)) return false; // stop arrows and space scrolling the page
}

const SOUNDS = { // [start Hz, end Hz, seconds]: short PC-speaker-style square-wave beeps
  jump: [250, 600, 0.12], gem: [900, 1500, 0.08], trophy: [500, 1600, 0.4], pickup: [400, 900, 0.2],
  shoot: [900, 200, 0.08], kill: [300, 60, 0.25], die: [500, 50, 0.6], door: [300, 1200, 0.5],
  gameover: [200, 40, 1.2], win: [400, 2000, 1.2],
};
function sfx(name) {
  const [a, b, t] = SOUNDS[name];
  osc.freq(a);
  osc.freq(b, t);
  osc.amp(0.12, 0.005);
  osc.amp(0, 0.05, t);
}

// Bricks in 2 px "pixels": a red brick face with a dark mortar line, offset every other row.
function bakeWalls() {
  wallsFor = game.level;
  if (walls) walls.remove(); // each createGraphics adds a hidden canvas to the page; free the old one
  walls = createGraphics(game.level.w * TILE, VIEW_H);
  walls.noStroke();
  game.level.tiles.forEach((row, r) => row.forEach((ch, c) => {
    if (ch !== '#') return;
    const x = c * TILE, y = r * TILE;
    walls.fill(EGA.brown); walls.rect(x, y, TILE, TILE);
    walls.fill(EGA.red);
    walls.rect(x + 2, y + 2, 12, 12); walls.rect(x + 18, y + 2, 12, 12);
    walls.rect(x + 2, y + 18, 4, 12); walls.rect(x + 10, y + 18, 12, 12); walls.rect(x + 26, y + 18, 4, 12);
    walls.fill(EGA.lred); walls.rect(x + 2, y + 2, 12, 2); walls.rect(x + 18, y + 2, 12, 2); walls.rect(x + 10, y + 18, 12, 2);
  }));
}

function drawTile(ch, x, y, c) {
  noStroke();
  const cx = x + 16, cy = y + 16;
  if (ch === 'g') {
    fill(EGA.cyan); quad(cx, y + 6, x + 26, cy, cx, y + 26, x + 6, cy);
    fill(EGA.lcyan); quad(cx, y + 8, x + 22, cy, cx, cy, x + 10, cy);
    if (frameCount % 60 < 8) { fill(EGA.white); rect(cx - 2, y + 10, 2, 2); }
  } else if (ch === 'T') {
    fill(EGA.yellow); rect(x + 8, y + 4, 16, 10); rect(x + 10, y + 14, 12, 4); rect(x + 14, y + 18, 4, 6); rect(x + 10, y + 24, 12, 4);
    rect(x + 4, y + 6, 4, 2); rect(x + 4, y + 6, 2, 6); rect(x + 24, y + 6, 4, 2); rect(x + 26, y + 6, 2, 6);
    fill(EGA.brown); rect(x + 10, y + 26, 12, 2);
  } else if (ch === 'D') {
    fill(EGA.dark); rect(x + 2, y, 28, TILE);
    fill(game.hasTrophy ? EGA.brown : EGA.red); rect(x + 6, y + 4, 20, 28);
    fill(EGA.yellow); rect(x + 20, y + 18, 4, 4);
    if (!game.hasTrophy) { fill(EGA.gray); rect(x + 10, y + 14, 12, 10); rect(x + 12, y + 10, 2, 4); rect(x + 18, y + 10, 2, 4); rect(x + 12, y + 8, 8, 2); }
  } else if (ch === 'F') {
    fill(EGA.red); rect(x, y + 24, TILE, 8);
    for (let i = 0; i < 4; i++) {
      const h = 10 + 8 * abs(sin(frameCount * 0.2 + i * 1.7 + c));
      fill(i % 2 ? EGA.yellow : EGA.lred); rect(x + 2 + i * 8, y + 24 - h, 6, h);
    }
  } else if (ch === 'W') {
    fill(EGA.blue); rect(x, y + 8, TILE, 24);
    fill(EGA.lblue); for (let i = 0; i < 4; i++) rect(x + i * 8, y + 8 + (frameCount / 8 + i + c) % 2 * 2, 6, 2);
  } else if (ch === 'J') {
    fill(EGA.gray); rect(x + 6, y + 10, 8, 18); rect(x + 18, y + 10, 8, 18);
    fill(EGA.lred); rect(x + 8, y + 6, 16, 4);
    fill(EGA.dark); rect(x + 14, y + 14, 4, 4);
  } else if (ch === 'G') {
    fill(EGA.gray); rect(x + 6, y + 12, 20, 6); rect(x + 8, y + 18, 6, 8);
    fill(EGA.dark); rect(x + 22, y + 12, 4, 2);
  }
}

// Kit, our own hero: green cap, orange (EGA brown) jacket, blue trousers. Drawn in a 20 x 28 box.
function drawHero(p) {
  push();
  translate(Math.round(p.x), Math.round(p.y));
  noStroke();
  const right = p.dir > 0, back = right ? -6 : 20;
  if (game.fuel > 0) {
    fill(EGA.gray); rect(back, 12, 6, 10);
    if (p.jet) { fill(frameCount % 4 < 2 ? EGA.yellow : EGA.lred); rect(back + 2, 22, 2, 6 + (frameCount % 3) * 2); }
  }
  const step = p.vx && p.onGround ? (frameCount >> 2) % 2 * 2 : 0;
  fill(EGA.blue); rect(4, 20, 6, 8 - step); rect(12, 20, 6, 6 + step);
  fill(EGA.brown); rect(2, 12, 16, 8); rect(right ? 14 : 0, 14, 6, 4);
  if (game.hasGun) { fill(EGA.gray); rect(right ? 18 : -6, 14, 8, 2); }
  fill(EGA.lred); rect(6, 4, 10, 8);
  fill(EGA.black); rect(right ? 12 : 8, 6, 2, 2);
  fill(EGA.green); rect(4, 0, 14, 4); rect(right ? 12 : 0, 2, 8, 2);
  pop();
}

function drawEnemy(e) {
  push();
  translate(Math.round(e.x), Math.round(e.y));
  noStroke();
  const flap = frameCount % 16 < 8;
  fill(EGA.magenta); rect(6, 6, 12, 12);
  fill(EGA.lmagenta); rect(flap ? 0 : 2, flap ? 4 : 8, 6, 4); rect(flap ? 18 : 16, flap ? 4 : 8, 6, 4);
  fill(EGA.white); rect(8, 8, 4, 4); rect(14, 8, 4, 4);
  fill(EGA.black); rect(10, 10, 2, 2); rect(16, 10, 2, 2);
  fill(EGA.yellow); rect(10, 16, 6, 2);
  pop();
}

// Warp rooms are the levels with no trophy; real levels are numbered without them.
const levelNumber = () => LEVELS.slice(0, game.levelIndex + 1).filter(l => l.join('').includes('T')).length;
const isWarp = () => !LEVELS[game.levelIndex].join('').includes('T');

function drawBars() {
  noStroke();
  fill(EGA.blue); rect(0, 0, width, TOP); rect(0, height - BOTTOM, width, BOTTOM);
  fill(EGA.lblue); rect(0, TOP - 2, width, 2); rect(0, height - BOTTOM, width, 2);
  textSize(16); textAlign(LEFT, CENTER);
  fill(EGA.white); text(`SCORE: ${String(game.score).padStart(5, '0')}`, 12, TOP / 2);
  fill(EGA.yellow); text(isWarp() ? 'BONUS ROOM' : `LEVEL: ${levelNumber()}`, 250, TOP / 2);
  fill(EGA.white); text('LIVES:', 430, TOP / 2);
  for (let i = 0; i < game.lives; i++) {
    const x = 500 + i * 22;
    fill(EGA.green); rect(x, 12, 12, 4); fill(EGA.lred); rect(x + 2, 16, 10, 8); fill(EGA.brown); rect(x, 24, 14, 4);
  }
  const y = height - BOTTOM / 2;
  if (game.hasGun) {
    fill(EGA.gray); rect(14, y - 4, 18, 5); rect(16, y + 1, 5, 6);
    fill(EGA.white); text('GUN', 40, y);
  }
  if (game.fuel > 0) {
    fill(EGA.white); text('JETPACK', 110, y);
    fill(EGA.dark); rect(190, y - 6, 120, 12);
    fill(game.player.jet ? EGA.lred : EGA.lgreen); rect(190, y - 6, 120 * game.fuel / JET_FUEL, 12);
  }
  textAlign(RIGHT, CENTER);
  fill(game.hasTrophy ? EGA.yellow : EGA.lcyan);
  text(game.hasTrophy ? (frameCount % 40 < 30 ? 'DOOR OPEN!' : '') : 'GET THE TROPHY', width - 12, y);
}

function drawOverlay() {
  const msg = !started ? 'G E M   R U N N E R\n\nArrows or WASD: move    Up / Space: jump\nX: shoot    J: jetpack on/off\n\nPress any key'
    : game.state === 'gameover' ? `GAME OVER\nScore ${game.score}\n\nPress Enter`
    : game.state === 'won' ? `YOU WIN!\nScore ${game.score}\n\nPress Enter to play again`
    : null;
  if (!msg) return;
  noStroke();
  fill(EGA.black); rect(60, 110, width - 120, height - 220);
  fill(EGA.blue); rect(64, 114, width - 128, height - 228);
  fill(EGA.yellow); textAlign(CENTER, CENTER); textSize(18);
  text(msg, width / 2, height / 2);
}
