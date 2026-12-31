// Chapter 2, mission 4: the cannon works, the giant cannon and the Iron Giant.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Works } from '../src/works/works.js';
import { WorksBot } from '../src/works/bot.js';
import { MISSIONS, WORKS } from '../src/works/data.js';

const C = WORKS.cast, K = WORKS.cannon, make = (seed = 1, meta = {}) => new Works({ level: MISSIONS[3], seed, meta });
const still = () => ({ x: 0, z: 0 });
const run = (g, secs, drive = still, dt = 1 / 30) => { const seen = []; for (let t = 0; t < secs && !g.over; t += dt) { g.step(dt, drive(g, dt)); seen.push(...g.events.splice(0)); } return seen; };
const put = (g, o) => { g.hero.x = o.x; g.hero.z = o.z; g.hero.vx = g.hero.vz = 0; };
const build = (g, ...ids) => { for (const id of ids) { const p = g.pads.find((q) => q.id === id); p.on = true; g.complete(p); } g.events.length = 0; };
const calm = (seed, ...ids) => { const g = make(seed); g.waveT = 5000; build(g, ...ids); put(g, { x: 3, z: 30 }); return g; };
const duel = (seed = 1) => { // only the Giant, only the cannon
  const g = calm(seed, 'CW', 'CN'); g.cast.parts = C.parts; g.reach(); g.waveT = 0.01; run(g, 0.1); g.queue.length = 0; g.enemies.length = 0; g.towers.length = 0; g.hero.hp = g.hero.maxHp = 1e6; g.spawn('giant', 0, 0); g.events.length = 0; return g;
};

test('mission 4 starts from the town of mission 3, without the train', () => {
  const g = make(); assert.equal(g.joined, 3); assert.equal(g.train, null); assert.ok(g.mine && g.forge && g.dock.n === 10); assert.ok(g.pads.find((p) => p.id === 'CW').on && g.pads.find((p) => p.id === 'CN').on);
  const three = new Works({ level: MISSIONS[2], seed: 1, meta: {} }); build(three, 'MN', 'FG', 'R1', 'R2', 'R3'); three.dock.n = 7; three.counters.planks.stock = 5;
  const own = make(1, { works: { towns: { 4: JSON.parse(JSON.stringify(three.snapshot())) } } }); assert.equal(own.dock.n, 7); assert.equal(own.counters.planks.stock, 5); assert.equal(own.joined, 3); assert.equal(own.towers.length, 6);
});

test('one part takes 20 iron and 8 planks, carried by hand, and one person', () => {
  const g = calm(2, 'CW'); g.links.iron.cut = null; g.cast.max = 0; g.carry = 40; g.hero.goods.iron = 26; g.hero.goods.planks = 10; put(g, g.cast.drop); run(g, 4);
  assert.deepEqual([g.cast.iron, g.cast.planks], [C.iron, C.planks]); assert.deepEqual([g.hero.goods.iron, g.hero.goods.planks], [6, 2], 'the works take no more than one part needs'); assert.equal(g.cast.t, null, 'nobody works here');
  g.cast.max = 1; put(g, { x: 3, z: 30 }); const ev = run(g, 40); assert.equal(g.got, 1); assert.equal(ev.filter((e) => e.type === 'part').length, 1); assert.deepEqual([g.cast.iron, g.cast.planks], [0, 0]);
});

test('running past the works keeps the load', () => { const g = calm(3, 'CW'); g.hero.goods.iron = 8; put(g, { x: g.cast.drop.x - 4, z: g.cast.drop.z + 0.8 }); run(g, 1, () => ({ x: 1, z: 0 })); assert.equal(g.hero.goods.iron, 8); });

test('the rail from the forge fills the works and stops when they have enough', () => {
  const g = calm(4, 'CW', 'C3'); g.cast.max = g.forge.max = 0; g.forge.men.length = 0; g.links.iron.cut = { x: 0, z: 0, fix: 0 }; g.links.iron.cart.n = 0; g.forge.out.n = 24; run(g, 60); assert.equal(g.cast.iron, C.iron); assert.equal(g.cast.iron + g.links.cast.cart.n + g.forge.out.n, 24);
});

test('a raid stops the work on a part and nothing is lost', () => {
  const g = calm(5, 'CW'); run(g, 25); g.cast.iron = C.iron; g.cast.planks = C.planks; run(g, 2); const t = g.cast.t; assert.ok(t > 0); g.waveT = WORKS.horn; run(g, 5); assert.ok(g.cast.t < t + 0.2 && g.cast.men[0].hid); g.waveT = 5000; run(g, 12); assert.equal(g.got, 1);
});

test('three parts call the last raid, but only once the base stands', () => {
  const g = calm(6, 'CW'); run(g, 25); for (let i = 0; i < 3; i++) { g.cast.iron = C.iron; g.cast.planks = C.planks; run(g, C.every + 1); } assert.equal(g.got, 3); assert.equal(g.met, false); assert.equal(g.lacks('iron'), 0);
  g.complete(g.pads.find((p) => p.id === 'CN')); assert.ok(g.met && g.final); g.waveT = 0.1; const ev = run(g, 0.4); assert.ok(ev.some((e) => e.type === 'raid' && e.final && e.boss === 'giant')); assert.ok(g.queue.some((q) => q.type === 'giant' && q.road === 0));
});

test('arrows, blasts and fire do nothing to the Giant, and no tower aims at it', () => {
  const g = duel(), e = g.titan, hp = e.hp; for (const type of ['arrow', 'blast', 'melee', 'pierce', 'burn']) g.hurt(e, 500, type, 'hero'); g.blast(e.x, e.z, 5, 500, true); assert.equal(e.hp, hp);
  assert.equal(g.target(e.x, e.z, 20), null); const w = g.spawn('wolf', 0, 0); assert.equal(g.target(e.x, e.z, 20), w);
});

test('three shots bring it down, and only while somebody stands behind the cannon', () => {
  const g = duel(), away = run(g, 14); assert.ok(!away.some((e) => e.type === 'cannonFire')); assert.equal(g.titan.hp, g.titan.maxHp);
  const ev = run(g, 40, () => { put(g, g.cannon.stand); return still(); }); assert.equal(ev.filter((e) => e.type === 'cannonFire').length, 3); assert.equal(ev.filter((e) => e.type === 'crack').length, 3); assert.equal(g.titan, null); assert.ok(ev.some((e) => e.type === 'kill' && e.kind === 'giant'));
});

test('a hit stops the Giant for a moment, then it walks faster. Stepping away keeps the fuse', () => {
  const g = duel(), e = g.titan, spd = e.spd, there = () => { put(g, g.cannon.stand); return still(); }; for (let i = 0; i < 1200 && !(g.cannon.fuse > 1); i++) run(g, 1 / 30, there); const f = g.cannon.fuse; put(g, { x: 12, z: -14 }); run(g, 0.5); assert.equal(g.cannon.fuse, f);
  for (let i = 0; i < 300 && !(e.stun > 0); i++) run(g, 1 / 30, there); const s = e.s; run(g, K.stun - 0.3); assert.ok(Math.abs(e.s - s) < 0.05); run(g, 1.5); assert.ok(e.s > s); assert.ok(e.spd > spd * 1.2);
});

test('whoever ignores the cannon loses the hall', () => { const g = duel(); g.hero.down = 1e9; run(g, 200); assert.equal(g.over, 'lose'); });

test('the Giant can still be shot when it is already at the hall', () => { const g = duel(); g.titan.s = g.roads[0].len - 4; g.gates.forEach((q) => { q.broken = true; }); g.hall.hp = g.hall.maxHp = 1e6; for (let i = 0; i < 30 && g.titan; i++) run(g, 1, () => { put(g, g.cannon.stand); return still(); }); assert.ok(g.titan === null || !(Math.hypot(g.titan.x - g.cannon.x, g.titan.z - g.cannon.z) < K.range)); });

for (const [skill, seed] of [[0.35, 1], [0.6, 2], [0.9, 3]]) test(`following the guide arrow wins mission 4 in a sensible time (skill ${skill})`, () => {
  const g = make(seed, { weapons: { bow: 2 }, weapon: 'bow', works: { bag: 1 } }), b = new WorksBot(skill, seed * 31); run(g, 780, (q, dt) => b.input(q, dt));
  assert.equal(g.over, 'win', `${g.over} after ${g.time | 0}s, ${g.got} parts`); assert.ok(g.time > 270 && g.time < 720, `${g.time | 0}s`); assert.equal(g.cannon.shots, 3);
});

test('doing nothing loses mission 4 as well', () => { const g = make(1); run(g, 1200, still, 1 / 20); assert.equal(g.over, 'lose'); });
