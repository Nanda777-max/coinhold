// Chapter 2, mission 3: mine, forge, rails, carts, the train and the Rail Beetle.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Works } from '../src/works/works.js';
import { WorksBot } from '../src/works/bot.js';
import { MISSIONS, WORKS } from '../src/works/data.js';

const make = (seed = 1, meta = {}) => new Works({ level: MISSIONS[2], seed, meta });
const still = () => ({ x: 0, z: 0 });
const run = (g, secs, drive = still, dt = 1 / 30) => { const seen = []; for (let t = 0; t < secs && !g.over; t += dt) { g.step(dt, drive(g, dt)); seen.push(...g.events.splice(0)); } return seen; };
const put = (g, o) => { g.hero.x = o.x; g.hero.z = o.z; g.hero.vx = g.hero.vz = 0; };
const pad = (g, id) => g.pads.find((p) => p.id === id);
const build = (g, ...ids) => { for (const id of ids) { const p = pad(g, id); p.on = true; g.complete(p); } g.events.length = 0; };
const away = { x: 3, z: 30 }, calm = (seed, ...ids) => { const g = make(seed); g.waveT = 5000; build(g, ...ids); put(g, away); return g; };

test('mission 3 starts with the bridge standing, and keeps what mission 2 left behind', () => {
  const g = make(); assert.ok(g.bridged); assert.ok(g.mill && g.counters.planks); assert.equal(g.met, false); assert.equal(g.towers.length, 6); assert.ok(pad(g, 'MN').on && pad(g, 'FG').on); assert.equal(pad(g, 'R1').on, false);
  const two = new Works({ level: MISSIONS[1], seed: 1, meta: {} }); build(two, 'SM', 'BR'); two.counters.wood.stock = 9; two.mill.out.n = 5;
  const own = make(1, { works: { towns: { 3: JSON.parse(JSON.stringify(two.snapshot())) } } }); assert.equal(own.counters.wood.stock, 9); assert.equal(own.mill.out.n, 5); assert.ok(own.bridged); assert.equal(own.towers.length, 4);
});

test('the mine digs ore and the forge turns two ore into one iron, each with one person', () => {
  const g = calm(2, 'MN', 'FG'); run(g, 25); assert.equal(g.mine.men.length, 1); assert.equal(g.forge.men.length, 1); assert.ok(g.mine.out.n >= 4, `${g.mine.out.n} ore`); assert.equal(g.forge.out.n, 0, 'no ore was brought');
  g.forge.in.n = 9; run(g, WORKS.forge.every * 4 + 1); assert.equal(g.forge.out.n, 4); assert.equal(g.forge.in.n, 1);
});

test('ore and iron can be carried by hand, and running past a machine keeps the load', () => {
  const g = calm(3, 'MN', 'FG'); g.mine.max = g.forge.max = 0; g.mine.out.n = 7; put(g, g.mine.out); run(g, 1); assert.equal(g.hero.goods.ore, 7);
  put(g, { x: g.forge.in.x - 4, z: g.forge.in.z + 1 }); run(g, 1.1, () => ({ x: 1, z: 0 })); assert.equal(g.hero.goods.ore, 7, 'nothing lost on the way');
  put(g, g.forge.in); run(g, 1); assert.equal(g.hero.goods.ore, 0); assert.equal(g.forge.in.n, 7);
});

test('a rail costs 24 wood, lays itself and starts a cart that brings the goods', () => {
  const g = calm(4, 'MN', 'FG'); g.mine.max = g.forge.max = 0; g.mine.out.n = 10; const p = pad(g, 'R1'); assert.equal(p.cost, 24);
  for (let i = 0; i < 2; i++) { g.hero.goods.wood = 12; put(g, p); run(g, 1.5); } assert.equal(g.joined, 1); put(g, away);
  run(g, 14); assert.equal(g.forge.in.n, 10); assert.equal(g.mine.out.n, 0);
});

test('a cart always leaves some wood at the yard', () => {
  const g = calm(5, 'MN', 'FG', 'R1', 'C1', 'C2'); g.yard.max = 0; g.yard.men.length = 0; g.mill.max = 0; g.mill.men.length = 0; g.mill.in.n = 0; g.yard.pile.n = 30; g.counters.wood.seller = null; g.counters.wood.stock = 0; run(g, 40);
  assert.equal(g.yard.pile.n, 12); assert.equal(g.mill.in.n + g.counters.wood.stock, 18); assert.ok(g.mill.in.n > 0 && g.counters.wood.stock > 0);
});

test('nothing is lost or made up on the rails', () => {
  const g = calm(6, 'MN', 'FG', 'R1', 'R2'); g.mine.max = g.forge.max = 0; g.mine.out.n = 20; g.forge.out.n = 20;
  for (let i = 0; i < 40; i++) { run(g, 1); assert.equal(g.mine.out.n + g.links.ore.cart.n + g.forge.in.n, 20); assert.equal(g.forge.out.n + g.links.iron.cart.n + g.dock.n, 20); }
  assert.equal(g.dock.n, 20); g.dock.n = WORKS.dock; g.forge.out.n = 8; run(g, 20); assert.equal(g.links.iron.cart.n, 8, 'a full station keeps the cart waiting');
});

test('carts stand still during a raid, and the miners lock themselves in', () => {
  const g = calm(7, 'MN', 'FG', 'R1', 'R2'); run(g, 30); g.waveT = WORKS.horn + 0.02; run(g, 5); const at = g.links.ore.cart.s, n = g.forge.in.n + g.dock.n; run(g, 4); assert.equal(g.links.ore.cart.s, at); assert.ok(g.mine.men[0].hid && g.forge.men[0].hid); assert.equal(g.forge.in.n + g.dock.n, n);
  g.waveT = 5000; run(g, 3); assert.equal(g.mine.men[0].hid, false);
});

test('a Rail Beetle breaks the rails at the crossing, the cart stops, and five wood mend it', () => {
  const g = calm(8, 'MN', 'FG', 'R1', 'R2'); g.towers.length = 0; g.hero.down = 999; const e = g.spawn('beetle', 1, 15); let ev = run(g, 20);
  assert.ok(ev.some((q) => q.type === 'gnaw')); assert.ok(ev.some((q) => q.type === 'railBreak')); assert.ok(g.links.iron.cut); assert.ok(e.s > g.crossing.s + 1, 'then it goes on to the gate'); g.enemies.length = 0; g.hero.down = 0;
  const cart = g.links.iron.cart, s = cart.s, n = g.dock.n; g.forge.out.n = 12; put(g, away); run(g, 10); assert.equal(cart.s, s); assert.equal(g.dock.n, n);
  g.hero.goods.wood = 3; put(g, g.links.iron.cut); run(g, 1); assert.equal(g.links.iron.cut.fix, 3); g.hero.goods.wood = 4; ev = run(g, 1); assert.ok(ev.some((q) => q.type === 'railFix')); assert.equal(g.links.iron.cut, null); assert.equal(g.hero.goods.wood, 2, 'only what was missing is taken');
  put(g, away); run(g, 20); assert.ok(g.dock.n > n, 'the cart runs again');
});

test('without rails, or with broken ones, a beetle walks on like any other beast', () => {
  const g = calm(9); g.towers.length = 0; g.hero.down = 999; const e = g.spawn('beetle', 1, 25), ev = run(g, 6); assert.ok(!ev.some((q) => q.type === 'gnaw')); assert.ok(e.s > g.crossing.s + 1);
});

test('three joined rails bring the train, twenty iron send it off and call the last raid', () => {
  const g = calm(10, 'MN', 'FG', 'R1', 'R2'); assert.equal(g.train, null); build(g, 'R3'); assert.equal(g.joined, 3); assert.equal(g.train.st, 'come'); let ev = run(g, 14); assert.ok(ev.some((q) => q.type === 'train')); assert.equal(g.train.st, 'wait');
  const [x, z] = g.layout.spots.load; g.hero.goods.iron = 12; put(g, { x, z }); run(g, 2); assert.equal(g.got, 12); assert.equal(g.met, false); g.hero.goods.iron = 12; ev = run(g, 2); assert.ok(ev.some((q) => q.type === 'goal')); assert.equal(g.hero.goods.iron, 4, 'no more than twenty'); assert.equal(g.train.st, 'leave'); assert.ok(g.waveT <= g.lastT);
  g.waveT = 0.1; ev = run(g, 0.5); assert.ok(ev.some((q) => q.type === 'raid' && q.final)); assert.equal(g.queue.concat(g.enemies).filter((q) => q.type === 'beetle').length, MISSIONS[2].final.beetle);
  for (let i = 0; i < 60 && !g.over; i++) { run(g, 1); for (const e of [...g.enemies]) g.kill(e, 'hero'); } assert.equal(g.over, 'win');
});

test('every raid of mission 3 comes from both sides, with beetles only from the east', () => {
  const g = make(11); for (let i = 0; i < 4; i++) { g.startWave(); assert.equal(new Set(g.queue.map((q) => q.road)).size, 2); const b = g.queue.filter((q) => q.type === 'beetle'); assert.ok(b.length && b.every((q) => q.road === 1)); g.quiet = true; }
});

test('the iron left in the piles is still there in the next mission', () => {
  const a = calm(12, 'MN', 'FG', 'R1', 'R2'); a.mine.max = a.forge.max = 0; a.mine.out.n = 3; a.forge.in.n = 5; a.forge.out.n = 7; a.dock.n = 9; a.links.ore.cart.n = a.links.iron.cart.n = 0;
  const b = make(1, { works: { towns: { 3: JSON.parse(JSON.stringify(a.snapshot())) } } }); assert.deepEqual([b.mine.out.n, b.forge.in.n, b.forge.out.n, b.dock.n], [3, 5, 7, 9]); assert.equal(b.joined, 2);
});

test('no tile lies on a pile, where one stop would pay and pick up at once', () => {
  for (const level of MISSIONS) { const g = new Works({ level, seed: 1, meta: {} }), S = g.layout.spots; for (const p of g.pads) for (const k of ['sawIn', 'sawOut', 'mineOut', 'forgeIn', 'forgeOut', 'dock']) if (S[k]) assert.ok(Math.hypot(p.x - S[k][0], p.z - S[k][1]) > 1.9, `${level.name}: ${p.id} lies on ${k}`); }
});

for (const [skill, seed] of [[0.35, 1], [0.6, 2], [0.9, 3]]) test(`following the guide arrow wins mission 3 in a sensible time (skill ${skill})`, () => {
  const g = make(seed, { weapons: { bow: 2 }, weapon: 'bow', works: { bag: 1 } }), b = new WorksBot(skill, seed * 31); run(g, 760, (q, dt) => b.input(q, dt));
  assert.equal(g.over, 'win', `${g.over} after ${g.time | 0}s, ${g.joined} rails, ${g.got} iron`); assert.ok(g.time > 260 && g.time < 660, `${g.time | 0}s`); assert.ok(g.wave >= 2);
});

test('doing nothing loses mission 3 as well', () => { const g = make(1); run(g, 1200, still, 1 / 20); assert.equal(g.over, 'lose'); });
