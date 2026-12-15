// Three original levels, 20 x 11 tiles each. Legend is at the top of engine.js.
// tests/levels.test.js proves each one can be finished with the real physics.
const LEVELS = [
  [ // 1: Brick Yard — learn to jump, grab the trophy, mind the fire
    '####################',
    '#                  #',
    '#  g    T    g     #',
    '#  ###########     #',
    '#                g #',
    '#              ### #',
    '#  g     g         #',
    '# #####  ######    #',
    '#                  #',
    '#P   g   g    g   D#',
    '################FF##',
  ],
  [ // 2: Waterworks — water, a gun, a jetpack and the first enemies
    '####################',
    '#g      T       J  #',
    '#####  ####  #######',
    '#                  #',
    '#   E          g   #',
    '#  ####WW####   ####',
    '#                  #',
    '#g      E          #',
    '####   ######   ####',
    '#P  G   g      g  D#',
    '#############WWW####',
  ],
  [ // 3: Furnace — fire everywhere and an enemy that patrols up and down
    '####################',
    '#T           g     #',
    '####  ######  ######',
    '#         V        #',
    '#  g           g   #',
    '#  ######FF######  #',
    '#                  #',
    '#g    E        J  g#',
    '#####  ######  #####',
    '#P  G  g    gF    D#',
    '#####FF#############',
  ],
];

if (typeof module !== 'undefined') module.exports = LEVELS;
