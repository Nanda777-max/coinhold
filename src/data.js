// All tunable game content lives here: enemies, towers, squads, weapons, perks, biomes, levels.

// ---------------------------------------------------------------- enemies
// threat = how much of a wave's budget one unit uses. coins = what it drops.
export const ENEMIES = {
  grunt:   { name: 'Raider',       hp: 14,  spd: 2.6, dmg: 5,  cd: 1.0, reach: 0.9, r: 0.42, coins: 2,  threat: 1,   tip: 'Marches in long lines. Weak alone.' },
  runner:  { name: 'Scamp',        hp: 9,   spd: 4.7, dmg: 3,  cd: 0.7, reach: 0.8, r: 0.36, coins: 2,  threat: 1,   tip: 'Fast. Reaches the gate before the rest.' },
  brute:   { name: 'Log Brute',    hp: 90,  spd: 1.8, dmg: 20, cd: 1.5, reach: 1.2, r: 0.8,  coins: 9,  threat: 5,   tip: 'Slow and tough. Smashes gates.' },
  shield:  { name: 'Shieldman',    hp: 24,  spd: 2.3, dmg: 6,  cd: 1.0, reach: 0.9, r: 0.46, coins: 4,  threat: 2.6, shield: 42, tip: 'Shield soaks arrows. Swords and blasts break it fast.' },
  slinger: { name: 'Slinger',      hp: 18,  spd: 2.4, dmg: 6,  cd: 1.5, reach: 6.5, r: 0.4,  coins: 4,  threat: 2.2, ranged: true, tip: 'Throws stones from a distance.' },
  bomber:  { name: 'Powder Carrier', hp: 26, spd: 3.0, dmg: 95, cd: 1,  reach: 1.0, r: 0.45, coins: 5,  threat: 2.8, boom: 2.6, tip: 'Explodes on gates. Shoot it early to hurt its friends.' },
  rider:   { name: 'Boar Rider',   hp: 58,  spd: 4.8, dmg: 12, cd: 0.9, reach: 1.1, r: 0.66, coins: 7,  threat: 4,   tip: 'Fast and sturdy. Breaks through thin lines.' },
  glider:  { name: 'Kite Raider',  hp: 30,  spd: 3.1, dmg: 8,  cd: 1.1, reach: 1.4, r: 0.6,  coins: 6,  threat: 3.6, fly: true, tip: 'Flies over walls. Only arrows, bolts and magic reach it.' },
  shaman:  { name: 'Drum Shaman',  hp: 55,  spd: 2.1, dmg: 5,  cd: 1.4, reach: 5,   r: 0.5,  coins: 9,  threat: 5,   ranged: true, heal: { r: 5, frac: 0.1, cd: 2.4 }, tip: 'Heals everyone nearby. Take it out first.' },
  ram:     { name: 'Battering Ram', hp: 280, spd: 1.35, dmg: 70, cd: 2.4, reach: 1.5, r: 1.15, coins: 20, threat: 10, armor: 4, siege: true, tip: 'Armoured. Only cares about gates. Use cannons and swords.' },
  hexer:   { name: 'Frost Hexer',  hp: 75,  spd: 2.1, dmg: 8,  cd: 1.6, reach: 6,   r: 0.5,  coins: 12, threat: 7,   ranged: true, hex: { r: 13, dur: 5, cd: 8 }, tip: 'Freezes your towers solid.' },
  // elementals. el = what they are made of, see elements.js. They only shrug off or feed on magic; plain weapons do half.
  cinder:  { name: 'Cinder Imp',     el: 'fire',    hp: 20,  spd: 3.3, dmg: 5,  cd: 0.9, reach: 0.9, r: 0.4,  coins: 3,  threat: 1.7, tip: 'Made of fire. Some magic only feeds it. Check the manual.' },
  magma:   { name: 'Magma Hulk',     el: 'fire',    hp: 135, spd: 1.7, dmg: 24, cd: 1.5, reach: 1.3, r: 0.85, coins: 11, threat: 7,   tip: 'A walking furnace. Bring the right wizard.' },
  drip:    { name: 'Puddler',        el: 'water',   hp: 26,  spd: 2.6, dmg: 5,  cd: 1.0, reach: 0.9, r: 0.42, coins: 3,  threat: 1.7, tip: 'Made of water. Arrows splash through it.' },
  tide:    { name: 'Tide Hulk',      el: 'water',   hp: 150, spd: 1.6, dmg: 26, cd: 1.6, reach: 1.4, r: 0.9,  coins: 11, threat: 7,   tip: 'A wave that hits like a wall.' },
  sprig:   { name: 'Thornling',      el: 'thorn',   hp: 22,  spd: 2.8, dmg: 5,  cd: 0.9, reach: 0.9, r: 0.4,  coins: 3,  threat: 1.8, regen: 0.05, tip: 'Grows back while you look away.' },
  bramble: { name: 'Bramble Giant',  el: 'thorn',   hp: 140, spd: 1.5, dmg: 28, cd: 1.6, reach: 1.5, r: 0.9,  coins: 12, threat: 7.5, regen: 0.025, tip: 'Heals all the time. Hit it hard, with the right magic.' },
  wisp:    { name: 'Spark Wisp',     el: 'storm',   hp: 15,  spd: 4.5, dmg: 4,  cd: 0.7, reach: 0.9, r: 0.36, coins: 3,  threat: 1.7, tip: 'Quick as lightning. It is lightning.' },
  thunder: { name: 'Thunderhead',    el: 'storm',   hp: 115, spd: 2.1, dmg: 18, cd: 1.3, reach: 1.3, r: 0.85, coins: 12, threat: 7.5, hex: { r: 10, dur: 3, cd: 9 }, tip: 'Shocks a tower and stops it for a while.' },
  ooze:    { name: 'Acid Ooze',      el: 'alchemy', hp: 26,  spd: 2.2, dmg: 6,  cd: 1.0, reach: 0.9, r: 0.45, coins: 2,  threat: 2.2, split: ['blob', 2], tip: 'Splits in two when it bursts.' },
  blob:    { name: 'Blobling',       el: 'alchemy', hp: 9,   spd: 3.0, dmg: 3,  cd: 0.8, reach: 0.8, r: 0.3,  coins: 1,  threat: 0.6, quiet: true, tip: 'What is left of an ooze.' },
  vat:     { name: 'Cauldron Beast', el: 'alchemy', hp: 125, spd: 1.6, dmg: 24, cd: 1.5, reach: 1.4, r: 0.9,  coins: 10, threat: 8.5, split: ['ooze', 3], tip: 'Spills three oozes when it breaks.' },
  // hero: true = only the player's own shots can hurt it. fuse = seconds between setting the bomb and the bang.
  breaker: { name: 'Wallbreaker',    hp: 36, spd: 2.1, dmg: 120, cd: 1, reach: 1, r: 0.6, coins: 24, threat: 0, hero: true, fuse: 4.5, payload: 3.4, tip: 'Blows a hole in your wall. Only your own shots can hurt him!' },
  // bosses
  // ---- beasts of chapter 2. meat = pieces dropped, to pick up and sell
  wolf:    { name: 'Wolf',        hp: 15,  spd: 4.2, dmg: 5,  cd: 0.9, reach: 0.9, r: 0.42, coins: 1,  threat: 1, meat: 1, tip: 'Fast, and never alone. Drops meat.' },
  boar:    { name: 'Wild Boar',   hp: 62,  spd: 3.1, dmg: 16, cd: 1.3, reach: 1.1, r: 0.66, coins: 3,  threat: 4, meat: 3, tip: 'Thick skin. Rams the gate. Drops a lot of meat.' },
  ironhide: { name: 'Ironhide',   hp: 85,  spd: 2.6, dmg: 20, cd: 1.4, reach: 1.1, r: 0.72, coins: 6,  threat: 5, armor: 6, meat: 3, tip: 'Wears iron plates. Plain arrows hardly scratch it. Forge iron arrows, or use cannons and spikes.' },
  packrat: { name: 'Packrat',     hp: 75,  spd: 5.6, dmg: 0,  cd: 1,   reach: 0.9, r: 0.45, coins: 3,  threat: 2, thief: 5, tip: 'Jumps the fence, grabs goods and runs. Shoot it to get them back.' },
  beetle:  { name: 'Rail Beetle', hp: 135, spd: 2.7, dmg: 13, cd: 1.4, reach: 1.1, r: 0.78, coins: 5,  threat: 4, armor: 2, meat: 2, gnaw: 4, tip: 'Comes from the east and chews through the rails. Shoot it at the crossing.' },
  bear:    { name: 'The Great Bear', hp: 480, spd: 1.6, dmg: 26, cd: 1.4, reach: 1.9, r: 1.3, coins: 40, threat: 0, meat: 12, boss: true, skill: 'roar', bar: 3.5, tip: 'Its roar calls more wolves.' },
  giant:   { name: 'Iron Giant', hp: 900, spd: 1.35, dmg: 40, cd: 2.4, reach: 2.2, r: 1.6, coins: 90, threat: 0, boss: true, iron: true, skill: 'stomp', bar: 7, tip: 'Arrows and towers cannot hurt it. Stand behind the giant cannon to fire.' },
  warlord: { name: 'Warlord Grub',   hp: 620,  spd: 1.5, dmg: 30, cd: 1.4, reach: 1.8, r: 1.35, coins: 60,  threat: 0, boss: true, skill: 'summon', tip: 'Calls raiders to his side.' },
  baron:   { name: 'The Iron Baron', hp: 900,  spd: 1.4, dmg: 38, cd: 1.5, reach: 1.9, r: 1.45, coins: 90,  threat: 0, boss: true, armor: 3, shield: 260, skill: 'slam', tip: 'Regrows his shield and slams the ground.' },
  khan:    { name: 'Dune Khan',      hp: 1200, spd: 1.9, dmg: 40, cd: 1.2, reach: 2.0, r: 1.5,  coins: 120, threat: 0, boss: true, skill: 'riders', tip: 'Speeds up his army and calls riders.' },
  chimera: { name: 'The Chimera',    hp: 2300, spd: 1.3, dmg: 58, cd: 1.4, reach: 2.2, r: 1.6, coins: 260, threat: 0, boss: true, skill: 'shift', shift: 11, tip: 'It changes element. Watch its colour before you build.' },
  archon:  { name: 'Archon of Five', hp: 2000, spd: 1.2, dmg: 70, cd: 1.4, reach: 2.3, r: 1.7, coins: 400, threat: 0, boss: true, shield: 500, skill: 'archon', shift: 8, tip: 'All five elements, one after another.' },
  king:    { name: 'The Hollow King', hp: 2100, spd: 1.3, dmg: 55, cd: 1.4, reach: 2.2, r: 1.7, coins: 250, threat: 0, boss: true, armor: 4, shield: 400, skill: 'king', tip: 'Slams, summons and freezes towers.' },
};

// ---------------------------------------------------------------- towers
// Every tower starts as an archer post. After its first upgrade it can branch.
// men = archers that come with it. seats = how many it can hold once you lend it some of yours.
// Every other kind of tower stands idle until one of your people climbs up to work it.
export const TOWERS = {
  archer1:  { name: 'Archer Post',    base: 'archer',  men: 1, seats: 3, dmg: 7,  cd: 0.9,  range: 10.5, shot: 'arrow' },
  archer2:  { name: 'Archer Tower',   base: 'archer',  men: 2, seats: 5, dmg: 7,  cd: 0.9,  range: 11.5, shot: 'arrow' },
  archer3:  { name: 'Longbow Tower',  base: 'archer',  men: 2, seats: 5, dmg: 10, cd: 0.8,  range: 14,   shot: 'arrow' },
  archer4:  { name: 'Royal Longbows', base: 'archer',  men: 2, seats: 5, dmg: 18, cd: 0.7,  range: 15.5, shot: 'arrow' },
  cannon3:  { name: 'Cannon Tower',   base: 'cannon',  men: 1, dmg: 40, cd: 2.0,  range: 11.5, shot: 'ball',  splash: 2.5, noAir: true, type: 'blast' },
  cannon4:  { name: 'Twin Cannons',   base: 'cannon',  men: 1, dmg: 58, cd: 1.35, range: 12.5, shot: 'ball',  splash: 2.9, noAir: true, type: 'blast' },
  frost3:   { name: 'Frost Tower',    base: 'frost',   el: 'water',   men: 1, dmg: 15, cd: 1.3,  range: 11,   shot: 'orb',   splash: 2.6, slow: 0.45, type: 'magic' },
  frost4:   { name: 'Blizzard Tower', base: 'frost',   el: 'water',   men: 1, dmg: 28, cd: 1.0,  range: 12,   shot: 'orb',   splash: 3.2, slow: 0.6,  type: 'magic' },
  ballista3:{ name: 'Ballista',       base: 'ballista', men: 1, dmg: 62, cd: 1.9, range: 17,   shot: 'bolt',  type: 'pierce' },
  ballista4:{ name: 'Siege Ballista', base: 'ballista', men: 1, dmg: 105, cd: 1.6, range: 19,  shot: 'bolt',  type: 'pierce' },
  storm3:   { name: 'Storm Spire',    base: 'storm',   el: 'storm',   men: 0, dmg: 26, cd: 1.3,  range: 12.5, shot: 'zap',   chain: 5, type: 'magic' },
  storm4:   { name: 'Thunder Spire',  base: 'storm',   el: 'storm',   men: 0, dmg: 40, cd: 1.0,  range: 13.5, shot: 'zap',   chain: 8, type: 'magic' },
};
// Element towers stand on their own sites, one beside each road. Three tiers, one more caster per tier.
export const MAGES = {
  fire:    { name: 'Fire Wizard',  dmg: 16.5, cd: 1.25, range: 11.5, shot: 'ember', splash: 1.7, burn: 6,   text: 'Fireballs that burn a small group.' },
  water:   { name: 'Water Wizard', dmg: 15.5, cd: 1.25, range: 11.5, shot: 'wave',  splash: 2.0, slow: 0.25, text: 'Splashes that slow a small group.' },
  thorn:   { name: 'Thorn Druid',  dmg: 27, cd: 1.15, range: 12,   shot: 'seed',  slow: 0.6,  text: 'Hard-hitting seeds that root one foe.' },
  storm:   { name: 'Storm Caller', dmg: 15.5, cd: 1.3,  range: 11.5, shot: 'zap',   chain: 3,   text: 'Lightning that jumps to three foes.' },
  alchemy: { name: 'Alchemist',    dmg: 14.5, cd: 1.35, range: 11.5, shot: 'flask', splash: 2.3, burn: 9,   text: 'Flasks that leave acid on a wide group.' },
};
for (const [el, m] of Object.entries(MAGES)) for (let n = 1; n <= 3; n++) TOWERS[el + n] = { ...m, name: m.name + ['', ' II', ' III'][n - 1], base: 'mage', el, men: n, dmg: m.dmg * [1, 1.2, 1.5][n - 1], range: m.range + (n - 1) * 0.8, type: 'magic' };
export const MAGE_COST = { build: 40, up: [0, 110, 240], swap: 30 }; // swap is per tier; the tier is kept

export const BRANCHES = ['archer', 'cannon', 'frost', 'ballista', 'storm'];

// ---------------------------------------------------------------- your own band
// Archers from the recruit camp walk with the hero until lent to an archer post.
export const PARTY_MAX = 5;
export const RECRUITS = [null,
  { name: 'Recruits',    hp: 30, dmg: 5,  cd: 1.0,  range: 8.5,  every: 4,   model: 'bow' },
  { name: 'Marksmen',    hp: 55, dmg: 9,  cd: 0.9,  range: 9.5,  every: 3,   model: 'bow' },
  { name: 'Royal Guard', hp: 95, dmg: 15, cd: 0.85, range: 10.5, every: 2.2, model: 'bow' },
];

// ---------------------------------------------------------------- squads
export const SQUADS = {
  sword1: { name: 'Swordsmen',     hp: 30, dmg: 6,  cd: 0.8, spd: 3.6, reach: 1.0, cap: 9,  every: 2.0, model: 'sword' },
  sword2: { name: 'Veterans',      hp: 46, dmg: 9,  cd: 0.75, spd: 3.8, reach: 1.0, cap: 14, every: 1.5, model: 'sword' },
  sword3: { name: 'Knights',       hp: 85, dmg: 15, cd: 0.75, spd: 3.8, reach: 1.1, cap: 18, every: 1.3, model: 'knight' },
  bow1:   { name: 'Bowmen',        hp: 18, dmg: 7,  cd: 1.1, spd: 3.4, reach: 7,   cap: 7,  every: 2.6, model: 'bow', ranged: true },
  bow2:   { name: 'Rangers',       hp: 30, dmg: 12, cd: 0.95, spd: 3.6, reach: 8,  cap: 12, every: 1.9, model: 'bow', ranged: true },
  cav1:   { name: 'Lancers',       hp: 75, dmg: 18, cd: 0.9, spd: 6.4, reach: 1.4, cap: 6,  every: 3.4, model: 'cav', charge: 3 },
  cav2:   { name: 'Royal Cavalry', hp: 125, dmg: 30, cd: 0.8, spd: 6.8, reach: 1.5, cap: 9, every: 2.6, model: 'cav', charge: 3 },
};

// ---------------------------------------------------------------- hero weapons (armory)
export const WEAPONS = {
  bow:      { name: 'Hunting Bow',   dmg: 8,  cd: 0.48, range: 9.5, shot: 'arrow', unlock: 0,  text: 'Quick single arrows.' },
  crossbow: { name: 'Twin Crossbow', dmg: 7,  cd: 0.5,  range: 9.5, shot: 'arrow', count: 2, unlock: 2,  text: 'Hits two enemies at once.' },
  spear:    { name: 'War Javelin',   dmg: 24, cd: 0.85, range: 10.5, shot: 'bolt', type: 'pierce', unlock: 4,  text: 'Flies through a whole line.' },
  firebow:  { name: 'Fire Bow',      dmg: 11, cd: 0.52, range: 10, shot: 'fire', burn: 9, splash: 1.3, type: 'magic', unlock: 6,  text: 'Sets groups on fire.' },
  handgun:  { name: 'Hand Cannon',   dmg: 46, cd: 1.15, range: 9.5, shot: 'ball', splash: 2.4, type: 'blast', noAir: false, unlock: 8, text: 'Big blast, slow reload.' },
  staff:    { name: 'Storm Staff',   dmg: 24, cd: 0.7,  range: 10.5, shot: 'zap', chain: 4, type: 'magic', unlock: 10, text: 'Lightning jumps between enemies.' },
};
export const WEAPON_MAX = 8;
export const weaponMul = (lvl) => 1 + 0.16 * (lvl - 1);
export const weaponCost = (lvl) => 12 + lvl * 10;

export const FILL_EVERY = (n) => 17 - 2 * n; // seconds between two archers sent by the camp, with n steps of Standing orders
export const PERKS = {
  tower: { name: 'Sharper arrows', per: 0.08, text: (n) => `Towers deal +${n * 8}% damage` },
  troop: { name: 'Drill yard',     per: 0.09, text: (n) => `Squads get +${n * 9}% health and damage` },
  mine:  { name: 'Rich veins',     per: 0.10, text: (n) => `Mines dig +${n * 10}% faster` },
  gate:  { name: 'Iron hinges',    per: 0.15, text: (n) => `Gates and hall get +${n * 15}% health` },
  hero:  { name: 'Light boots',    per: 0.04, text: (n) => `Hero moves +${n * 4}% faster, wider coin reach` },
  crew:  { name: 'Standing orders', per: 1,  text: (n) => `The camp fills free places on your archer posts by itself, one archer every ${FILL_EVERY(n)} seconds` },
  chest: { name: 'War chest',      per: 12,   text: (n) => `Start every level with +${n * 12} coins` },
};
export const PERK_MAX = 8;
export const perkCost = (lvl) => 10 + lvl * 9;

// ---------------------------------------------------------------- biomes
export const BIOMES = {
  meadow: { name: 'Green Vale',   grass: '#4fae86', blotch: '#5dbb92', road: '#e6c4bd', roadEdge: '#d9b1ab', rockTop: '#b9acc9', rock: '#8f86ab', tree: '#1f7a62', treeTop: '#2b9476', trunk: '#6b4636', sun: '#fff3dc', sky: '#cfe6ff', fog: '#4fae86', water: '#3f9fd6', foam: '#c9ecfa' },
  autumn: { name: 'Amber Woods',  grass: '#b3a457', blotch: '#c1b267', road: '#ecd2b0', roadEdge: '#cda77f', rockTop: '#c2aab0', rock: '#94808d', tree: '#c9632b', treeTop: '#e08a35', trunk: '#5d3b2a', sun: '#ffe7c0', sky: '#ffe9cf', fog: '#b3a457', water: '#3d8fb0', foam: '#d3ebee' },
  desert: { name: 'Red Dunes',    grass: '#dcae6d', blotch: '#e6bd80', road: '#f5e0bd', roadEdge: '#d8b384', rockTop: '#d78d67', rock: '#ad6350', tree: '#5b9158', treeTop: '#74a964', trunk: '#8a6a3f', sun: '#fff0cf', sky: '#ffe2c4', fog: '#dcae6d', water: '#35adb0', foam: '#d9f3e6' },
  snow:   { name: 'White Reach',  grass: '#cfe0ec', blotch: '#dfecf5', road: '#b9b3c9', roadEdge: '#9b95b0', rockTop: '#eef4fb', rock: '#8d9cc0', tree: '#3d7584', treeTop: '#e9f4fa', trunk: '#5a4a4a', sun: '#f3f6ff', sky: '#d9e6ff', fog: '#cfe0ec', water: '#8fc7e6', foam: '#ffffff' },
  fen:    { name: 'Witch Fen',    grass: '#6f7f8f', blotch: '#7d8e9c', road: '#cdbfd6', roadEdge: '#a593b5', rockTop: '#a08cc0', rock: '#6d5b90', tree: '#3f6f6b', treeTop: '#5a9488', trunk: '#4a3a4e', sun: '#efe6ff', sky: '#cbd3e6', fog: '#6f7f8f', water: '#4f7f86', foam: '#b8d6c8' },
  ember:  { name: 'Ember Crags',  grass: '#7d5f5c', blotch: '#8b6b66', road: '#e0b59a', roadEdge: '#b07f68', rockTop: '#a4503c', rock: '#5c3a40', tree: '#8f3a26', treeTop: '#d8622c', trunk: '#33262a', sun: '#ffdcc0', sky: '#ffd2b8', fog: '#7d5f5c', water: '#7a3f4c', foam: '#d9a08c' },
};

// ---------------------------------------------------------------- levels
// map: where it is played, see maps.js. mirror and turn (quarter turns) flip it around, bend swings the crossroads.
// roads: which of the map's roads are used. roadFrom: wave a road wakes up.
// pool: enemy -> first wave it may appear in. unlocks: what can be built here.
// magic: elementals. from = first wave, els = elements in play, towers = what the sites offer (default els),
//   only = roads that get them, hold = waves before every side moves on to the next element,
//   mix = wave from which each side sends two elements, share = part of the wave made of elementals.
// breakers: wallbreakers. from = first wave, every = waves between them, n = how many in that wave.
const U = (o) => ({ squads: [], branches: [], expand: false, smith: false, roads: 1, ...o });
export const LEVELS = [
  { id: 1,  name: 'First Coins',      biome: 'meadow', map: 'cross', roads: [0],          roadFrom: [0],          waves: 6,  pool: { grunt: 0, brute: 2 }, bend: 0,  mirror: 1,
    build: U({}), news: 'Kill raiders, grab coins, stand on pads.' },
  { id: 2,  name: 'Two Roads',        biome: 'meadow', map: 'ridge', roads: [0, 1],       roadFrom: [0, 1],       waves: 8,  pool: { grunt: 0, brute: 1, runner: 2 }, mirror: 1,
    build: U({ squads: ['sword'] }), news: 'New: Barracks. Squads hold the roads for you.' },
  { id: 3,  name: 'Warlord Grub',     biome: 'meadow', map: 'rampart', roads: [0, 1],       roadFrom: [0, 0],       waves: 9, hard: 1.15,  pool: { grunt: 0, runner: 0, brute: 2, shield: 2 }, boss: 'warlord', mirror: 1,
    build: U({ squads: ['sword'], branches: ['archer', 'cannon'], expand: true, smith: true }), news: 'New: Cannon Tower, Smithy and Great Mine.' },
  { id: 4,  name: 'Stone Throwers',   biome: 'autumn', map: 'river', roads: [0, 1],       roadFrom: [0, 0],       waves: 9, hard: 1.2,  pool: { grunt: 0, runner: 0, slinger: 1, shield: 2, brute: 3 }, mirror: 1,
    build: U({ squads: ['sword', 'bow'], branches: ['archer', 'cannon'], expand: true, smith: true }), news: 'New: Archery Range. Bowmen fight behind your swords.' },
  { id: 5,  name: 'Powder Trail',     biome: 'autumn', map: 'ring', roads: [0, 1],       roadFrom: [0, 0],       waves: 10, hard: 1.25,  pool: { grunt: 0, runner: 0, bomber: 1, slinger: 2, shield: 3, brute: 3 }, mirror: 1,
    build: U({ squads: ['sword', 'bow'], branches: ['frost', 'cannon'], expand: true, smith: true }), magic: { from: 2, els: ['fire'], towers: ['fire', 'water'], only: [0], share: 0.45, spin: 0 }, news: 'New: fire monsters on one side. Pick your wizard with care.' },
  { id: 6,  name: 'The Iron Baron',   biome: 'autumn', map: 'cross', turn: 1, roads: [0, 1, 2],    roadFrom: [0, 0, 3],    waves: 10, hard: 1.1,  pool: { grunt: 0, shield: 0, rider: 2, bomber: 2, slinger: 3, brute: 3 }, boss: 'baron', bend: 3, mirror: 1,
    build: U({ squads: ['sword', 'bow'], branches: ['cannon', 'frost', 'archer'], expand: true, smith: true }), magic: { from: 1, els: ['fire', 'water'], share: 0.45 }, news: 'New: water monsters. Each side brings its own element.' },
  { id: 7,  name: 'Wings Over Sand',  biome: 'desert', map: 'canyon', roads: [0, 1, 2],    roadFrom: [0, 0, 2],    waves: 11, hard: 1.23,  pool: { grunt: 0, runner: 0, glider: 1, rider: 2, shield: 2, brute: 3 }, mirror: 1,
    build: U({ squads: ['sword', 'bow'], branches: ['ballista', 'archer', 'cannon'], expand: true, smith: true }), magic: { from: 1, els: ['fire', 'water'], hold: 4, share: 0.45 }, news: 'New: Ballista. And the elements change sides on you.' },
  { id: 8,  name: 'Drums at Dusk',    biome: 'desert', map: 'ridge', turn: 1, roads: [0, 1, 2],    roadFrom: [0, 0, 1],    waves: 11, hard: 1,  pool: { grunt: 0, runner: 0, shaman: 1, slinger: 1, rider: 3, brute: 3, bomber: 4 }, mirror: 1,
    build: U({ squads: ['sword', 'bow', 'cav'], branches: ['ballista', 'frost', 'cannon'], expand: true, smith: true }), magic: { from: 1, els: ['fire', 'water', 'thorn'], share: 0.45 }, news: 'New: Stable, and thorn monsters that heal themselves.' },
  { id: 9,  name: 'Dune Khan',        biome: 'desert', map: 'rampart', roads: [0, 1, 2],    roadFrom: [0, 0, 0],    waves: 12, hard: 1.02,  pool: { grunt: 0, shield: 0, ram: 2, glider: 2, rider: 2, shaman: 4, brute: 3 }, boss: 'khan', mirror: -1,
    build: U({ squads: ['sword', 'bow', 'cav'], branches: ['cannon', 'ballista', 'archer'], expand: true, smith: true }), magic: { from: 2, els: ['fire', 'water', 'thorn'], hold: 4, share: 0.4 }, breakers: { from: 3, every: 3, n: 1 }, news: 'New: wallbreakers. Only you can stop them.' },
  { id: 10, name: 'Cold Hands',       biome: 'snow',   map: 'river', turn: 2, roads: [0, 1, 2],    roadFrom: [0, 0, 1],    waves: 12, hard: 0.92,  pool: { grunt: 0, runner: 0, hexer: 1, shield: 2, glider: 3, bomber: 3, brute: 2, rider: 4 }, mirror: -1,
    build: U({ squads: ['sword', 'bow', 'cav'], branches: ['storm', 'frost', 'ballista'], expand: true, smith: true }), magic: { from: 1, els: ['storm', 'fire', 'water', 'thorn'], hold: 5, share: 0.45 }, news: 'New: storm monsters, and a Storm Spire to go with them.' },
  { id: 11, name: 'Four Gates',       biome: 'snow',   map: 'ring', turn: 1, roads: [0, 1, 2, 3], roadFrom: [0, 0, 2, 5], waves: 13, hard: 0.97, pool: { grunt: 0, runner: 0, rider: 1, slinger: 1, ram: 3, shaman: 3, glider: 3, hexer: 5, brute: 2, shield: 2 }, mirror: -1,
    build: U({ squads: ['sword', 'bow', 'cav'], branches: ['storm', 'cannon', 'ballista'], expand: true, smith: true }), magic: { from: 1, els: ['fire', 'water', 'thorn', 'storm'], hold: 4, share: 0.45 }, breakers: { from: 5, every: 3, n: 1 }, news: 'They come from every side, wallbreakers too.' },
  { id: 12, name: 'The Hollow King',  biome: 'snow',   map: 'cross', turn: 2, roads: [0, 1, 2, 3], roadFrom: [0, 0, 1, 4], waves: 14, hard: 0.92, pool: { grunt: 0, shield: 0, rider: 1, bomber: 2, glider: 2, shaman: 3, ram: 3, hexer: 4, brute: 1, slinger: 1 }, boss: 'king', bend: 2, mirror: 1,
    build: U({ squads: ['sword', 'bow', 'cav'], branches: ['storm', 'cannon', 'frost', 'ballista'], expand: true, smith: true }), magic: { from: 1, els: ['fire', 'water', 'thorn', 'storm'], hold: 4, share: 0.45 }, breakers: { from: 4, every: 4, n: 1 }, news: 'Everything they have left.' },
  { id: 13, name: 'Bubbling Pots',    biome: 'fen',    map: 'river', roads: [0, 1, 2],    roadFrom: [0, 0, 1],    waves: 12, hard: 0.5, pool: { grunt: 0, runner: 0, shield: 1, bomber: 2, slinger: 2, rider: 3 }, mirror: -1,
    build: U({ squads: ['sword', 'bow', 'cav'], branches: ['cannon', 'ballista', 'archer'], expand: true, smith: true }), magic: { from: 1, els: ['alchemy', 'fire', 'water'], hold: 4, share: 0.6 }, news: 'New: alchemy monsters. They split when they burst.' },
  { id: 14, name: 'Strange Weather',  biome: 'fen',    map: 'ridge', turn: 2, roads: [0, 1, 3],    roadFrom: [0, 0, 1],    waves: 12, hard: 0.54, pool: { grunt: 0, runner: 0, glider: 1, slinger: 1, shaman: 3, hexer: 4, brute: 2 }, mirror: 1,
    build: U({ squads: ['sword', 'bow', 'cav'], branches: ['storm', 'ballista', 'cannon'], expand: true, smith: true }), magic: { from: 1, els: ['water', 'thorn', 'storm', 'alchemy'], hold: 3, share: 0.6 }, breakers: { from: 3, every: 3, n: 1 }, news: 'No fire here. Find another way to burn the thorns.' },
  { id: 15, name: 'The Chimera',      biome: 'fen',    map: 'rampart', turn: 2, roads: [0, 1, 2],    roadFrom: [0, 0, 0],    waves: 13, hard: 0.72, pool: { grunt: 0, shield: 0, rider: 1, bomber: 2, ram: 4, shaman: 4 }, boss: 'chimera', mirror: 1,
    build: U({ squads: ['sword', 'bow', 'cav'], branches: ['cannon', 'frost', 'ballista', 'archer'], expand: true, smith: true }), magic: { from: 1, els: ['fire', 'water', 'thorn', 'alchemy'], hold: 3, mix: 7, share: 0.6 }, news: 'From wave 8, every side sends two elements at once.' },
  { id: 16, name: 'Cinder Road',      biome: 'ember',  map: 'canyon', roads: [0, 1, 2],    roadFrom: [0, 0, 0],    waves: 13, hard: 0.45, pool: { grunt: 0, runner: 0, brute: 1, bomber: 1, rider: 2, ram: 4 }, mirror: -1,
    build: U({ squads: ['sword', 'bow', 'cav'], branches: ['cannon', 'storm', 'frost', 'ballista'], expand: true, smith: true }), magic: { from: 1, els: ['fire', 'alchemy', 'storm', 'water', 'thorn'], hold: 3, mix: 7, share: 0.65 }, breakers: { from: 2, every: 3, n: 2 }, news: 'All five elements, and wallbreakers in pairs.' },
  { id: 17, name: 'Five Winds',       biome: 'ember',  map: 'ring', turn: 3, roads: [0, 1, 2, 3], roadFrom: [0, 0, 3, 6], waves: 14, hard: 0.42, pool: { grunt: 0, shield: 0, glider: 1, rider: 2, hexer: 4, shaman: 3 }, mirror: -1,
    build: U({ squads: ['sword', 'bow', 'cav'], branches: ['storm', 'ballista', 'cannon', 'frost'], expand: true, smith: true }), magic: { from: 1, els: ['water', 'storm', 'thorn', 'fire', 'alchemy'], hold: 3, mix: 9, share: 0.55 }, news: 'Four sides, five elements, and they change every three waves.' },
  { id: 18, name: 'Archon of Five',   biome: 'ember',  map: 'cross', turn: 3, roads: [0, 1, 2, 3], roadFrom: [0, 0, 3, 7], waves: 15, hard: 0.62, pool: { grunt: 0, shield: 0, rider: 1, bomber: 2, glider: 3, ram: 4, hexer: 5, shaman: 4 }, boss: 'archon', bend: -2, mirror: 1,
    build: U({ squads: ['sword', 'bow', 'cav'], branches: ['storm', 'cannon', 'frost', 'ballista'], expand: true, smith: true }), magic: { from: 1, els: ['fire', 'water', 'thorn', 'storm', 'alchemy'], hold: 3, mix: 9, share: 0.65 }, breakers: { from: 5, every: 4, n: 1 }, news: 'The one who taught them all.' },
];
export const ENDLESS = {
  id: 99, name: 'Endless Siege', biome: 'meadow', map: 'canyon', turn: 1, roads: [0, 1, 2], roadFrom: [0, 1, 5], waves: Infinity, endless: true, mirror: 1,
  pool: { grunt: 0, brute: 2, runner: 2, shield: 4, slinger: 5, bomber: 6, rider: 7, glider: 9, shaman: 10, ram: 12, hexer: 14 },
  build: U({ squads: ['sword', 'bow', 'cav'], branches: ['cannon', 'frost', 'ballista', 'storm'], expand: true, smith: true }),
  magic: { from: 3, els: ['fire', 'water', 'thorn', 'storm', 'alchemy'], at: [3, 3, 8, 12, 16], hold: 2, mix: 20, share: 0.4 },
  breakers: { from: 7, every: 5, n: 1 },
  news: 'No last wave. How long can you hold?',
};
export const ENDLESS_UNLOCK = 3; // clear this level to open endless

// ---------------------------------------------------------------- difficulty curve
export const TUNE = {
  enemyHp: (l, w) => Math.pow(1.085, Math.min(l, 12) - 1 + Math.max(0, l - 12) * 0.45) * (1 + 0.03 * w),
  enemyDmg: (l) => Math.pow(1.05, l - 1),
  budget: (l, w) => (6.5 + 1.05 * (l - 1)) * (1 + 0.42 * w + 0.032 * w * w),
  cost: (l) => 1 + 0.025 * (l - 1),
  startCoins: (l) => (l === 1 ? 0 : Math.min(300, 10 + 14 * (l - 1) + Math.max(0, l - 12) * 8)),
  mine: 1.9,           // coins per second from one gold mine
  mega: 7,             // and from the great mine
  waveGap: 10,         // quiet seconds after a wave's last spawn
  clearGap: 6,         // shortened to this once the field is empty
  firstWave: 3,
  maxFoes: 170,        // later spawns wait until there is room
  endlessHp: 1.1,    // endless: enemy health and damage growth per wave
  endlessDmg: 1.03,
};
export const reward = (levelId, newStars, won) => (won ? 5 + levelId + newStars * (6 + 2 * levelId) : 2 + Math.floor(levelId / 2));
export const endlessReward = (wave) => 2 + wave * 2;
