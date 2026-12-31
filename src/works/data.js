// Chapter 2, The Works: one town, its goods, its missions and every number behind them.
import { BIOMES } from '../data.js';

// sell = coins a customer pays for one
export const GOODS = {
  wood: { name: 'Wood', sell: 3 },
  meat: { name: 'Meat', sell: 4 },
  planks: { name: 'Planks', sell: 7 },
  ore: { name: 'Ore', sell: 0 }, // nobody buys it, only the forge wants it
  iron: { name: 'Iron', sell: 11 },
};

// The hero's bag: how many goods fit, in any mix and besides coins. One bag for all goods, so what to carry stays a choice.
// after: the mission to win before it can be bought. cost: crowns, a little less than one win of that mission pays.
export const BAGS = [{ carry: 12 }, { carry: 16, after: 1, cost: 30 }, { carry: 20, after: 2, cost: 60 }];

export const WORKS = {
  chop: 0.4,          // seconds for one piece of wood
  safe: 2,            // chopping stops when an enemy is this much further away than the hero can shoot
  tree: 5,            // pieces in one tree
  regrow: 24,         // seconds until a felled tree stands again
  move: 0.07,         // seconds to pick up or put down one piece
  first: 90, calm: 75, horn: 10, last: 16, // seconds: before the first raid, between raids, warning, and before the last raid once the goal is met
  stop: 6,            // raids stop growing after this many
  every: 5.5,         // seconds between two customers at one counter
  queue: 5,
  want: [3, 6],
  wait: 55,           // seconds before a customer gives up
  serve: 0.35,
  stock: 24,          // room on a counter
  yard: 36,           // room on the wood yard's pile
  worker: { spd: 4.4, load: 4, chop: 0.8 },
  // machines. use: what goes in and how much of it makes one piece. every: seconds one person needs for it. room: on each of its piles.
  saw: { use: 'wood', per: 2, make: 'planks', every: 0.7, room: 24 },
  dig: { make: 'ore', every: 1.2, room: 24 },
  forge: { use: 'ore', per: 2, make: 'iron', every: 1.7, room: 24 },
  dock: 24,           // room for iron at the station
  cart: { first: 24, load: 8, spd: 5, move: 0.12, wait: 1.5 }, // pieces per trip, speed, seconds to load or unload one, and how long it waits for more before it leaves half full. first: wood the stall's cart leaves while the sawmill still needs some
  mend: 5,            // wood for a broken rail
  train: 8,
  drill: 0.12,        // archer training: more damage per level
  tips: 2,            // iron arrows: armour they ignore per level
  hall: 0.2,          // strong hall: more health for hall and gates per level
  spikes: { dmg: 24, slow: 0.45, uses: 26, from: 13.5, to: 17.5 }, // spikes on the road: damage, how much they slow, how many beasts they stop, and where they lie, measured from the hall
  cast: { iron: 20, planks: 8, every: 6, parts: 3 }, // the cannon works: what one part takes, seconds to forge it, and how many the cannon has
  cannon: { range: 15, fuse: 3.2, cool: 3, stun: 2.5, rage: 1.3 }, // seconds the hero stands there per shot, seconds until the next, how long a hit stops the Giant, and how much faster it walks afterwards
};

// The town. Hall at 0,0, +x is screen right, +z is towards the viewer. The same fields as in maps.js, plus lanes, forest and market.
export const TOWN = {
  roads: [[[-3, -46], [-1.5, -35], [-1, -25], [1, -16], [0, -9], [0, -2.4]], [[50, 2], [43, 1.6], [37, 1], [28, -1], [21, 0], [10, 0], [2.4, 0]]],
  lanes: [[[4, 50], [2.6, 38], [2, 28], [-1, 20], [-0.8, 15], [0, 9], [0, 2.4]]],
  rings: { front: [[[-2.9, 17], [-17, 17], [-17, -9.5], [11, -9.5], [11, 17], [1.3, 17]]] },
  slots: {
    T1: { x: 3.7, z: -9.5, up: [3.9, -12.2], fan: [1, 0], road: 0 },
    T2: { x: -3.7, z: -9.5, up: [-3.7, -12.2], fan: [-1, 0], road: 0 },
    T3: { x: 7.9, z: -9.5, up: [7.9, -12.2], fan: [1, 0], road: 0 },
    T4: { x: -7.9, z: -9.5, up: [-7.9, -12.2], fan: [-1, 0], road: 0 },
    E1: { x: 11, z: 3.8, up: [8.6, 5.2], fan: [0, 1], road: 1 },
    E2: { x: 11, z: -3.8, up: [8.4, -3], fan: [0, -1], road: 1 },
  },
  spots: { pile: [-3, 4.4], recruit: [-6, 0.8], tent: [-8.4, -0.4], walls: [3.7, -5.6], yard: [-11, -6.4], heap: [-14.2, -5.4], axe: [-6.6, -5.4], bell: [-4.2, -3], saw: [7.4, -5.9], sawIn: [4.9, -2.9], sawOut: [8.2, -2.9], sawyer: [6.6, -3.7], saw2: [6.6, 2.9], bridge: [8.9, 0] },
  dens: [[-32, 5], [-7, 36], [9, 36]], // where a thief disappears with its loot
  counters: { wood: [-10.2, 9], meat: [-5, 9], planks: [4.4, 9] },
  forest: { x: [-22.5, -5.6], z: [-21, -13.6], n: 28 },
  homes: [[8.3, 7.2], [6.9, 13], [-22, -3], [-22.5, 4], [-21, 11]],
  cliffs: [[-34, -8, 6], [25, -28, 6], [-30, 24, 6], [34, 14, 5]],
  water: { w: 1.75, pts: [[24, -54], [19, -36], [16.6, -25], [14.3, -12], [14.9, 0], [14.3, 13], [17, 28], [19, 50]] },
  paths: [[[-14, -3.6], [-13.4, 1.6], [-11.8, 5], [-10.2, 7]], [[-5, 7], [-3.4, 4.4], [-1.6, 3.4]]],
};

// Mission 3: the same town, with the east bank opened up. Rails run between two piles; the train line leads out of the valley.
const EAST = {
  ...TOWN,
  slots: { ...TOWN.slots, E2: { ...TOWN.slots.E2, up: [18.6, -4.2] } }, // straight across the river, beside the forge: inside the wall it lay on the plank pile
  cliffs: [...TOWN.cliffs.slice(0, 3), [43, 16, 5]], // further out, so it does not hide the grove
  spots: { ...TOWN.spots, bell: [-10.9, -0.6], mine: [33.5, -15], mineOut: [30.6, -13], miner: [33.4, -12.6], forge: [23.8, -8], forgeIn: [26.9, -5.6], forgeOut: [20.9, -5.5], smelter: [23.9, -5.4], dock: [7.4, 9.4], load: [7.1, 13.7], drill: [-7.8, 13.8], tips: [2.6, 13.9], hall: [-4.2, -1.6], spikeN: [-3, -16.4], spikeE: [18.6, 3.2], r1: [30.6, -6.6], r2: [24.6, 4.4], c1: [-2.9, -6.6], c2: [-15.3, 1] },
  counters: { iron: [-14.6, 9], ...TOWN.counters },
  homes: [[-27, -3.4], [-26.5, 11], [-22, -3], [-22.5, 4], [-21, 11]], // the two cottages on the east side made room for the railway
  grove: { x: [28, 34.5], z: [5, 10.5], n: 9 }, // trees on the far bank, so wood for its rails need not cross the river
  rails: {
    ore: [[30.4, -11.6], [29.6, -9.4], [28.2, -8], [26.9, -7.2]],
    iron: [[20.9, -4], [21.4, -1.5], [21.6, 1.5], [20.4, 4.8], [17.4, 7], [14.3, 7.6], [11.5, 7.6], [9.9, 8], [9.3, 9.4]],
    train: [[9.3, 10.2], [9.3, 14], [9.3, 20], [9.1, 28], [9.8, 38], [11.5, 52]],
    mill: [[-12.9, -3.9], [-9.6, -3.4], [-6.2, -3.1], [-3.2, -4], [0, -4.4], [2.2, -3.8], [3.3, -2.9]],
    stall: [[-14.3, -3.9], [-13.7, -0.4], [-12.6, 2.6], [-12.4, 5.4], [-12.2, 7.6]],
  },
};
// Mission 4: the town grows out of the north gate. The cannon stands beside the road the Giant comes down.
const NORTH = {
  ...EAST,
  spots: { ...EAST.spots, cannon: [5, -19], gunner: [5, -16.4], cast: [11, -20], caster: [11, -17.4], castIn: [10.2, -14.8], mine2: [36.6, -12], forge2: [27.4, -9.4], c3: [17.4, -8.6] },
  rails: { ...EAST.rails, cast: [[20.9, -7.2], [20.4, -10], [18.6, -12.8], [15.8, -14.4], [12.8, -14.8]] },
};
// from, to: names of piles, see Works.store. main: one of the three links the mission asks for. keep: goods a cart always leaves behind, so a machine never eats all the wood.
export const LINKS = {
  ore: { name: 'Mine to forge', good: 'ore', from: 'mine', to: 'smelt', main: true },
  iron: { name: 'Forge to town', good: 'iron', from: 'forge', to: 'dock', main: true },
  train: { name: 'Train line', main: true },
  mill: { name: 'Yard to sawmill', good: 'wood', from: 'yard', to: 'mill', keep: 12 },
  stall: { name: 'Yard to wood stall', good: 'wood', from: 'yard', to: 'stall', keep: 12 },
  cast: { name: 'Forge to works', good: 'iron', from: 'forge', to: 'cast' },
};

const summer = { name: 'Summer', grass: '#7fae4e', blotch: '#8fbd59', road: '#ecd6ae', roadEdge: '#d2b486', rockTop: '#cbb9a8', rock: '#9a8676', tree: '#3f8a45', treeTop: '#5aa94e', trunk: '#6b4636', sun: '#fff0c4', sky: '#d6ecff', fog: '#7fae4e', water: '#35a5d8', foam: '#d3f1fb' };

const autumn = { name: 'Autumn', grass: '#b3a457', blotch: '#c1b267', road: '#ecd2b0', roadEdge: '#cda77f', rockTop: '#c2aab0', rock: '#94808d', tree: '#c9632b', treeTop: '#e08a35', trunk: '#5d3b2a', sun: '#ffe7c0', sky: '#ffe9cf', fog: '#b3a457', water: '#3d8fb0', foam: '#d3ebee', forest: '#a08a45', leaf: ['#c9712b', '#f0a53c'] }; // leaf: crowns of the trees to chop, side and top

const winter = { ...BIOMES.snow, name: 'Winter', road: '#c3b9c4', roadEdge: '#a59ba9', forest: '#b7cbd9', leaf: ['#5f978f', '#f4faff'] };

const town = { town: TOWN, power: 5, view: 41, roads: [0], roadFrom: [0], waves: Infinity, pool: {}, build: {} };

// Tiles: good = paid in goods instead of coins. still = only taken when the hero stands still on it.
const MARKET = [
  ['WC', 'wood counter', { good: 'wood', cost: 6 }, { t: 'counter', good: 'wood' }, [], 1, 'Wood stall', 'stall'],
  ['T1', 'T1', { cost: 10 }, { t: 'tower', slot: 'T1' }, 'WC', 2, 'Archer Post', 'tower'],
  ['T2', 'T2', { cost: 15 }, { t: 'tower', slot: 'T2' }, 'T1', 3, 'Archer Post', 'tower'],
  ['W1', 'walls', { good: 'wood', cost: 12 }, { t: 'walls', tier: 1 }, 'T1', 4, 'Palisade', 'wall'],
  ['RC', 'recruit', { cost: 20 }, { t: 'recruit', tier: 1 }, 'T2', 5, 'People camp', 'recruit'],
  ['YARD', 'yard', { good: 'wood', cost: 10 }, { t: 'yard' }, 'RC', 6, 'Wood yard', 'axe'],
  ['WS', 'wood seller', { cost: 30, still: true }, { t: 'seller', good: 'wood' }, 'YARD', 7, 'Hire a seller', 'recruit'],
  ['MC', 'meat counter', { good: 'wood', cost: 10 }, { t: 'counter', good: 'meat' }, ['WC', 'raid'], 3.5, 'Meat stall', 'stall'],
  ['Y2', 'axe', { cost: 30 }, { t: 'axe' }, 'YARD', 8, 'Second woodcutter', 'axe'],
  ['MS', 'meat seller', { cost: 40, still: true }, { t: 'seller', good: 'meat' }, ['MC', 'WS'], 9, 'Hire a seller', 'recruit'],
  ['T3', 'T3', { cost: 45 }, { t: 'tower', slot: 'T3' }, ['T2', 'YARD'], 10, 'Archer Post', 'tower'],
  ['T4', 'T4', { cost: 45 }, { t: 'tower', slot: 'T4' }, 'T3', 11, 'Archer Post', 'tower'],
  ['W2', 'walls', { good: 'wood', cost: 36 }, { t: 'walls', tier: 2 }, ['W1', 'Y2'], 12, 'Heavy Palisade', 'wall'],
  ['T1u', 'T1 up', { cost: 60 }, { t: 'towerUp', slot: 'T1', kind: 'archer2' }, 'T3', 13, 'Archer Tower', 'tower'],
  ['T2u', 'T2 up', { cost: 60 }, { t: 'towerUp', slot: 'T2', kind: 'archer2' }, 'T1u', 14, 'Archer Tower', 'tower'],
];

// What mission 2 adds, apart from the bridge
const TIMBER = [
  ['SM', 'saw', { good: 'wood', cost: 12 }, { t: 'saw' }, 'WC', 1.5, 'Sawmill', 'saw'],
  ['BR', 'bridge', { good: 'planks', cost: 40 }, { t: 'bridge' }, 'SM', 6, 'Mend the bridge', 'bridge'],
  ['PC', 'planks counter', { good: 'wood', cost: 10 }, { t: 'counter', good: 'planks' }, 'SM', 4.5, 'Plank stall', 'stall'],
  ['E1', 'E1', { cost: 40 }, { t: 'tower', slot: 'E1' }, 'SM', 5, 'Archer Post', 'tower'],
  ['E2', 'E2', { cost: 40 }, { t: 'tower', slot: 'E2' }, 'E1', 5.5, 'Archer Post', 'tower'],
  ['S2', 'saw2', { cost: 35 }, { t: 'saw2' }, 'E1', 5.2, 'Second sawyer', 'saw'],
  ['PS', 'planks seller', { cost: 50, still: true }, { t: 'seller', good: 'planks' }, ['PC', 'E2'], 9.5, 'Hire a seller', 'recruit'],
  ['T3u', 'T3 up', { good: 'planks', cost: 12 }, { t: 'towerUp', slot: 'T3', kind: 'archer2' }, ['T3', 'BR'], 15, 'Archer Tower', 'tower'],
  ['T4u', 'T4 up', { good: 'planks', cost: 12 }, { t: 'towerUp', slot: 'T4', kind: 'archer2' }, ['T4', 'T3u'], 16, 'Archer Tower', 'tower'],
];
const rail = (id, where, link, req, prio) => [id, where, { good: 'wood', cost: 24 }, { t: 'rail', link }, req, prio, LINKS[link].name, 'rail'];

// What mission 3 adds
const IRON = [
  ['MN', 'mine', { good: 'wood', cost: 16 }, { t: 'mineOre' }, 'BR', 0.5, 'Mine', 'mine'],
  ['FG', 'forge', { good: 'planks', cost: 10 }, { t: 'forge' }, 'BR', 0.6, 'Forge', 'anvil'],
  rail('R1', 'r1', 'ore', ['MN', 'FG'], 1.1),
  rail('R2', 'r2', 'iron', ['FG'], 1.2),
  rail('R3', 'load', 'train', ['FG'], 1.3),
  rail('C1', 'c1', 'mill', ['YARD', 'SM', 'R1'], 7),
  rail('C2', 'c2', 'stall', ['YARD', 'WC', 'R1'], 7.5),
  ['IC', 'iron counter', { good: 'planks', cost: 8 }, { t: 'counter', good: 'iron' }, 'R2', 8, 'Iron stall', 'stall'],
  ['IS', 'iron seller', { cost: 60, still: true }, { t: 'seller', good: 'iron' }, 'IC', 11, 'Hire a seller', 'recruit'],
  ['W3', 'walls', { good: 'iron', cost: 16 }, { t: 'walls', tier: 3 }, ['W2', 'R2'], 12, 'Stone Wall', 'wall'],
  ['E1u', 'E1 up', { cost: 70 }, { t: 'towerUp', slot: 'E1', kind: 'archer2' }, ['E1', 'R1'], 8.5, 'Archer Tower', 'tower'],
  ['E2u', 'E2 up', { good: 'iron', cost: 10 }, { t: 'towerUp', slot: 'E2', kind: 'cannon3' }, ['E2', 'R2'], 9, 'Cannon Tower', 'cannon'],
];

// Things worth buying late. The levels of one upgrade share a tile. Spikes wear out, then their tile comes back.
const steps = (id, where, t, good, costs, req, prio, label, icon) => costs.map((cost, i) => [id + (i + 1), where, good ? { good, cost } : { cost }, { t, level: i + 1 }, i ? [id + i] : req, prio + i * 1.5, `${label} ${i + 1}`, icon]);
const late = (drill, hall, tips) => [
  ...steps('DR', 'drill', 'drill', null, [60, 90, 130, 170, 220].slice(0, drill), ['R1'], 9.2, 'Archer training', 'sword'),
  ...steps('IA', 'tips', 'tips', 'iron', [10, 14, 18].slice(0, tips), ['R2'], 9.4, 'Iron arrows', 'bow'),
  ['SN', 'spikeN', { good: 'wood', cost: 16 }, { t: 'spikes', road: 0 }, 'R2', 10, 'Road spikes', 'spikes'],
  ['SE', 'spikeE', { good: 'wood', cost: 16 }, { t: 'spikes', road: 1 }, 'R2', 10.1, 'Road spikes', 'spikes'],
  ...steps('HB', 'hall', 'hall', null, [80, 120, 170].slice(0, hall), ['R1'], 9.8, 'Strong hall', 'wall'),
];

export const MISSIONS = [
  {
    ...town, id: 101, n: 1, name: 'First Market', season: 'Spring', biome: 'meadow',
    news: 'Chop wood, open a stall, sell 60 goods.', task: 'Sell 60 goods. Chop wood and open a stall first.', text: 'Sell 60 goods to the first customers.',
    goal: { sell: 60 }, last: 30, worth: 8, // crowns are paid as on this level of chapter 1
    pads: MARKET, won: 'Market open', met: '60 goods sold',
    star: 'folk', // the third star, next to winning and a healthy hall
    // what raid number k brings (k starts at 0), and what the last one adds
    raid: (k) => ({ wolf: 7 + 3 * k, boar: 1 + Math.floor(k * 1.5) }),
    final: { grow: 0.85, bosses: ['bear'] },
  },
  {
    ...town, id: 102, n: 2, name: 'Broken Bridge', season: 'Summer', biome: 'meadow', look: summer, power: 6,
    news: 'Saw planks and bring 40 to the bridge.', task: 'Bring 40 planks to the broken bridge. The sawmill makes them from wood.', text: 'Saw planks and mend the bridge.',
    goal: { planks: 40 }, worth: 10, roads: [0, 1], roadFrom: [0, 0], last: 22,
    // the town of somebody who never played mission 1 here. Everybody else keeps their own.
    start: { done: ['WC', 'T1', 'T2', 'W1', 'RC', 'raid', 'MC', 'YARD', 'WS', 'Y2', 'MS', 'T3', 'T4'], coins: 40 },
    pads: [...MARKET, ...TIMBER],
    won: 'The bridge stands', met: 'The bridge stands',
    star: 'rats',
    raid: (k) => ({ wolf: 10 + 2 * k, boar: 1 + Math.floor(k * 1.5), packrat: 1 + Math.floor((k + 1) / 2) }),
    final: { grow: 1.2, bosses: ['bear', 'bear'] }, // one on each road
  },
  {
    ...town, id: 103, n: 3, name: 'Iron Line', season: 'Autumn', biome: 'autumn', look: autumn, power: 7, town: EAST,
    news: 'Join three rails. Then load 20 iron on the train.', task: 'Join three rails. Then load 20 iron on the train.', text: 'Lay rails and load the train with iron.',
    goal: { iron: 20 }, worth: 12, roads: [0, 1], roadFrom: [0, 0], both: true, last: 45, // both: every raid comes from both sides
    start: { done: ['WC', 'T1', 'T2', 'W1', 'RC', 'raid', 'MC', 'YARD', 'WS', 'Y2', 'MS', 'T3', 'T4', 'SM', 'BR', 'PC', 'E1', 'E2'], coins: 60, pile: 16, saw: [0, 10] },
    pads: [...MARKET, ...TIMBER, ...IRON, ...late(3, 2, 2)],
    won: 'The iron line runs', met: 'The train is loaded',
    star: 'rats',
    raid: (k) => ({ wolf: 12 + 2 * k, boar: 2 + Math.floor(k * 1.3), ironhide: Math.floor(k / 2), packrat: 1 + Math.floor(k / 2), beetle: 1 + Math.floor(k / 2) }),
    final: { grow: 1.05, bosses: [], beetle: 3, ironhide: 4 }, // no boss: a big pack, and beetles from the east
  },
  {
    ...town, id: 104, n: 4, name: 'Iron Giant', season: 'Winter', biome: 'snow', look: winter, power: 8, town: NORTH,
    news: 'Forge three cannon parts before the Giant comes.', task: 'Forge three cannon parts from iron.', end: 'Then the last raid comes, with the Giant. Stop them all to win.', text: 'Forge a cannon that can stop a giant.',
    goal: { parts: 3 }, worth: 14, roads: [0, 1], roadFrom: [0, 0], both: true, last: 45,
    start: { done: ['WC', 'T1', 'T2', 'W1', 'RC', 'raid', 'MC', 'YARD', 'WS', 'Y2', 'MS', 'T3', 'T4', 'T1u', 'T2u', 'SM', 'BR', 'PC', 'E1', 'E2', 'S2', 'W2', 'MN', 'FG', 'R1', 'R2', 'R3'], coins: 70, pile: 16, saw: [0, 10], iron: [8, 4, 4, 10] },
    pads: [
      ...MARKET, ...TIMBER, ...IRON.map((p) => (p[0] === 'C1' ? rail('C1', 'c1', 'mill', ['YARD', 'SM', 'R1'], 1.2) : p)), ...late(5, 3, 3), // here the sawmill is busy from the start, so its rail comes early
      ['CN', 'cannon', { cost: 90 }, { t: 'cannon' }, 'FG', 0.6, 'Cannon base', 'cannon'],
      ['CW', 'cast', { good: 'planks', cost: 12 }, { t: 'cast' }, 'FG', 0.5, 'Cannon works', 'anvil'],
      rail('C3', 'c3', 'cast', 'CW', 1.3),
      ['F2', 'forge2', { cost: 50 }, { t: 'forge2' }, 'CW', 1.4, 'Second smelter', 'anvil'],
      ['M2', 'mine2', { cost: 50 }, { t: 'mine2' }, 'CW', 1.5, 'Second miner', 'mine'],
      ['T1x', 'T1 up', { cost: 120 }, { t: 'towerUp', slot: 'T1', kind: 'archer3' }, ['T1u', 'CN'], 13.5, 'Longbow Tower', 'tower'],
      ['T2x', 'T2 up', { cost: 120 }, { t: 'towerUp', slot: 'T2', kind: 'archer3' }, ['T2u', 'T1x'], 14.5, 'Longbow Tower', 'tower'],
    ],
    won: 'The Giant has fallen', met: 'The cannon is ready',
    star: 'rats',
    raid: (k) => ({ wolf: 13 + 2 * k, boar: 2 + Math.floor(k * 1.5), ironhide: Math.max(0, k - 1), packrat: 1 + Math.floor(k / 2), beetle: Math.floor((k + 1) / 2) }),
    final: { grow: 1.15, bosses: ['giant'], beetle: 2, ironhide: 5 }, // the Giant comes from the north
  },
];
export const LATER = []; // announced on the chapter page before they are built
export const WORKS_UNLOCK = 0; // clear this level of chapter 1 to open chapter 2. 0 = open to everyone while it is being tested, meant to be 6
