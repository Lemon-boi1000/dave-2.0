// Five original levels and four warp rooms, each 10 rows tall. Legend is at the top of engine.js.
// Levels are strips of small chunks laid side by side, so every row is always the same width.
// tests/difficulty.test.js checks each one is fair: easy climbs, no ledges over hazards, no forced enemies.

// A chunk n tiles wide: ceiling on row 0, floor on row 9, and marks = { row: [col, text, col, text, ...] }.
function chunk(n, marks = {}, floor = '#'.repeat(n)) {
  const rows = ['#'.repeat(n)];
  for (let r = 1; r < 9; r++) {
    const a = Array(n).fill(' '), m = marks[r] || [];
    for (let i = 0; i < m.length; i += 2) [...m[i + 1]].forEach((ch, k) => { a[m[i] + k] = ch; });
    rows.push(a.join(''));
  }
  rows.push(floor);
  return rows;
}
const strip = (...chunks) => chunks[0].map((_, r) => chunks.map(c => c[r]).join(''));
const wall = (r, c) => Array.from({ length: 8 }, (_, i) => [c, '#']).reduce((m, x, i) => ({ ...m, [i + 1]: x }), r);

const start = (extra = '  g ') => chunk(6, { ...wall({}, 0), 8: [0, '#', 2, 'P' + extra.slice(1)] });
const end = () => chunk(6, { ...wall({}, 5), 8: [1, 'g  D', 5, '#'] });
const flat = (n, items = '') => chunk(n, { 8: [0, items] });
const pit = (w, ch) => chunk(w + 6, { 6: [3, 'g'.repeat(w)] }, '###' + ch.repeat(w) + '###');
// Three tiers, each climb 2 tiles high, with a clear column beside every tier to jump up through.
// top: what sits on the top tier ('gg' or 'T'). enemy: a flyer at top-tier height, so a shot from there hits it.
const stairs = (top = 'gg', enemy = false) => chunk(20, {
  1: enemy ? [0, '#', 19, '#'] : [],
  2: enemy ? [0, '#', 3, 'E', 9, top, 19, '#'] : [9, top],
  3: [8, '####'],
  4: [5, 'g', 14, 'g'],
  5: [4, '###', 13, '###'],
  6: [1, 'g', 18, 'g'],
  7: [0, '###', 17, '###'],
});
const warp = () => strip(start(' g g'), stairs('gg'), flat(6, 'g g g '), end());

const LEVELS = [
  strip(start(), flat(10, '  g  g  g '), pit(1, 'F'), stairs(), flat(8, ' g  g   '), pit(2, 'F'),
    stairs('T'), flat(10, '  g   g   '), pit(2, 'F'), end()),
  warp(),
  strip(start(), flat(8, '  G  g  '), pit(2, 'W'), stairs('gg', true), flat(6, ' g  g '), pit(2, 'F'),
    stairs('T'), flat(8, ' g    g '), pit(3, 'W'), end()),
  warp(),
  strip(start(), flat(6, '  G   '), pit(2, 'F'), stairs(), flat(8, '   J  g '), pit(3, 'F'),
    stairs('gg', true), pit(2, 'W'), stairs('T'), flat(6, ' g  g '), pit(3, 'F'), end()),
  warp(),
  strip(start(), flat(6, '  G   '), pit(2, 'W'), stairs('gg', true), pit(3, 'F'), flat(6, ' g J  '),
    stairs('gg', true), pit(2, 'F'), flat(4, ' g  '), pit(3, 'W'), stairs('T'), flat(6, '  g   '), pit(3, 'F'), end()),
  warp(),
  strip(start(), flat(6, '  G   '), pit(3, 'F'), stairs('gg', true), pit(2, 'W'), stairs(), pit(3, 'F'),
    flat(6, ' g J  '), stairs('gg', true), pit(3, 'W'), flat(4, ' g  '), pit(3, 'F'), stairs('T'),
    flat(6, ' g  g '), pit(3, 'W'), end()),
];

if (typeof module !== 'undefined') module.exports = LEVELS;
