// p5 side of Gem Runner: input, drawing and sound. All game rules live in src/engine.js.
const HUD = 40;
let game, walls, wallsFor, osc, jetPressed = false, started = false;

function setup() {
  createCanvas(20 * TILE, 11 * TILE + HUD);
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

  background(10, 10, 20);
  drawHud();
  push();
  translate(0, HUD);
  if (wallsFor !== game.level) bakeWalls(); // walls never change within a level: draw them once
  image(walls, 0, 0);
  game.level.tiles.forEach((row, r) => row.forEach((ch, c) => drawTile(ch, c * TILE, r * TILE, c)));
  game.enemies.forEach(drawEnemy);
  fill(255, 240, 120);
  game.bullets.forEach(b => rect(b.x, b.y, b.w, b.h));
  if (game.deadTimer === 0 || frameCount % 8 < 4) drawHero(game.player);
  pop();
  drawOverlay();
}

function keyPressed() {
  getAudioContext().resume(); // browsers keep audio muted until a key or click
  if (!started) { started = true; return false; }
  if (key === 'j' || key === 'J') jetPressed = true;
  if (keyCode === ENTER && game.state !== 'playing') game = newGame(LEVELS);
  if ([32, 37, 38, 39, 40].includes(keyCode)) return false; // stop arrows and space scrolling the page
}

const SOUNDS = { // [start Hz, end Hz, seconds]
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

function bakeWalls() {
  wallsFor = game.level;
  walls = createGraphics(width, height - HUD);
  walls.noStroke();
  game.level.tiles.forEach((row, r) => row.forEach((ch, c) => {
    if (ch !== '#') return;
    const x = c * TILE, y = r * TILE;
    walls.fill(90, 40, 30); walls.rect(x, y, TILE, TILE); // mortar
    walls.fill(165, 70, 45);
    walls.rect(x + 1, y + 1, 14, 14); walls.rect(x + 17, y + 1, 14, 14);
    walls.rect(x + 1, y + 17, 6, 14); walls.rect(x + 9, y + 17, 14, 14); walls.rect(x + 25, y + 17, 6, 14);
  }));
}

function drawTile(ch, x, y, c) {
  noStroke();
  const cx = x + 16, cy = y + 16;
  if (ch === 'g') {
    fill(60, 220, 240); quad(cx, y + 6, x + 26, cy, cx, y + 26, x + 6, cy);
    fill(255); if (frameCount % 60 < 8) rect(cx - 1, y + 10, 3, 3);
  } else if (ch === 'T') {
    fill(240, 190, 40); arc(cx, y + 8, 20, 22, 0, PI); rect(cx - 2, y + 18, 4, 6); rect(cx - 7, y + 24, 14, 4);
    noFill(); stroke(240, 190, 40); strokeWeight(2); ellipse(x + 6, y + 12, 6, 8); ellipse(x + 26, y + 12, 6, 8);
  } else if (ch === 'D') {
    fill(70, 40, 20); rect(x + 3, y, 26, TILE);
    fill(130, 80, 40); rect(x + 6, y + 3, 20, 29);
    fill(240, 200, 60); circle(x + 22, cy + 2, 4);
    if (!game.hasTrophy) { fill(170); rect(x + 10, y + 13, 12, 9); noFill(); stroke(170); strokeWeight(2); arc(cx, y + 13, 8, 10, PI, TWO_PI); }
  } else if (ch === 'F') {
    fill(180, 30, 10); rect(x, y + 22, TILE, 10);
    for (let i = 0; i < 3; i++) {
      const h = 14 + 6 * sin(frameCount * 0.3 + i * 2 + c);
      fill(255, 90 + i * 50, 0); triangle(x + 2 + i * 10, y + 24, x + 12 + i * 10, y + 24, x + 7 + i * 10, y + 24 - h);
    }
  } else if (ch === 'W') {
    fill(30, 80, 200); rect(x, y + 6, TILE, 26);
    fill(120, 180, 255); for (let i = 0; i < 4; i++) rect(x + i * 8, y + 6 + 2 * sin(frameCount * 0.15 + i + c), 6, 3);
  } else if (ch === 'J') {
    fill(150); rect(x + 7, y + 10, 8, 18, 3); rect(x + 17, y + 10, 8, 18, 3);
    fill(220, 60, 40); rect(x + 9, y + 6, 14, 4);
  } else if (ch === 'G') {
    fill(170); rect(x + 6, y + 12, 20, 6); rect(x + 8, y + 18, 6, 8);
  }
}

// Kit: green cap, orange jacket, blue trousers. Drawn in a 20 x 28 box.
function drawHero(p) {
  push();
  translate(p.x, p.y);
  noStroke();
  const back = p.dir > 0 ? -5 : 19, front = p.dir > 0 ? 1 : -1;
  if (game.fuel > 0) {
    fill(140); rect(back, 11, 6, 11, 2);
    if (p.jet) { fill(255, random(120, 220), 0); triangle(back, 22, back + 6, 22, back + 3, 30 + random(4)); }
  }
  const step = p.vx && p.onGround ? (frameCount >> 2) % 2 * 2 : 0;
  fill(40, 70, 200); rect(3, 20, 6, 8 - step); rect(11, 20, 6, 6 + step);
  fill(240, 130, 30); rect(2, 11, 16, 10); rect(p.dir > 0 ? 14 : 0, 13, 6, 4);
  if (game.hasGun) { fill(170); rect(p.dir > 0 ? 18 : -6, 13, 8, 3); }
  fill(240, 200, 160); rect(5, 4, 10, 8);
  fill(0); rect(10 + front * 3, 6, 2, 2);
  fill(40, 160, 60); rect(4, 0, 12, 5); rect(p.dir > 0 ? 12 : 2, 3, 6, 2);
  pop();
}

function drawEnemy(e) {
  push();
  translate(e.x + 12, e.y + 12);
  noStroke();
  fill(160, 60, 200);
  rotate(frameCount * 0.1);
  for (let i = 0; i < 4; i++) { rotate(HALF_PI); triangle(-5, -9, 5, -9, 0, -15); }
  circle(0, 0, 20);
  rotate(-frameCount * 0.1);
  fill(255); circle(-4, -2, 6); circle(4, -2, 6);
  fill(0); circle(-4, -2, 2); circle(4, -2, 2);
  pop();
}

function drawHud() {
  noStroke();
  fill(30, 30, 50); rect(0, 0, width, HUD);
  fill(255); textSize(16); textAlign(LEFT, CENTER);
  text(`SCORE ${String(game.score).padStart(6, '0')}   LEVEL ${game.levelIndex + 1}/${LEVELS.length}   LIVES`, 10, HUD / 2);
  for (let i = 0; i < game.lives; i++) { fill(40, 160, 60); rect(345 + i * 18, 14, 12, 6); rect(353 + i * 18, 17, 6, 3); fill(240, 200, 160); rect(346 + i * 18, 20, 10, 6); }
  textAlign(RIGHT, CENTER);
  fill(game.hasTrophy ? color(240, 190, 40) : 120);
  text(game.hasTrophy ? 'TO THE DOOR!' : 'GET TROPHY', width - 10, HUD / 2);
  if (game.hasGun) { fill(170); text('GUN', width - 130, HUD / 2); }
  if (game.fuel > 0) { fill(80); rect(405, 14, 40, 12); fill(game.player.jet ? color(255, 150, 0) : 200); rect(405, 14, 40 * game.fuel / JET_FUEL, 12); }
}

function drawOverlay() {
  const msg = !started ? 'GEM RUNNER\n\nArrows or WASD: move    Up / Space: jump\nX: shoot    J: jetpack on/off\n\nPress any key'
    : game.state === 'gameover' ? `GAME OVER\nScore ${game.score}\n\nPress Enter`
    : game.state === 'won' ? `YOU WIN!\nScore ${game.score}\n\nPress Enter to play again`
    : null;
  if (!msg) return;
  fill(0, 0, 0, 190); rect(0, 0, width, height);
  fill(255); textAlign(CENTER, CENTER); textSize(18);
  text(msg, width / 2, height / 2);
}
