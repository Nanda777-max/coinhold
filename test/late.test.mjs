// Chapter 2, missions 3 and 4: what spare coins, iron and wood are good for.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Works } from '../src/works/works.js';
import { WorksBot } from '../src/works/bot.js';
import { MISSIONS, WORKS } from '../src/works/data.js';

const make = (seed = 1, i = 3, meta = {}) => new Works({ level: MISSIONS[i], seed, meta });
const still = () => ({ x: 0, z: 0 });
const run = (g, secs, drive = still, dt = 1 / 30) => { const seen = []; for (let t = 0; t < secs && !g.over; t += dt) { g.step(dt, drive(g, dt)); seen.push(...g.events.splice(0)); } return seen; };
const build = (g, ...ids) => { for (const id of ids) { const p = g.pads.find((q) => q.id === id); p.on = true; g.complete(p); } g.events.length = 0; };
const calm = (seed, i, ...ids) => { const g = make(seed, i); g.waveT = 5000; build(g, ...ids); g.hero.x = 3; g.hero.z = 30; return g; };

test('training makes towers and followers hit harder, one level after the other on one tile', () => {
  const g = calm(1, 3), t = g.mod.tower, s = g.mod.troop, on = () => g.pads.filter((p) => p.act.t === 'drill' && p.on).map((p) => p.id);
  assert.deepEqual(on(), ['DR1']); g.complete(g.pads.find((p) => p.id === 'DR1')); assert.deepEqual(on(), ['DR2']);
  assert.ok(Math.abs(g.mod.tower - t - WORKS.drill) < 1e-9 && Math.abs(g.mod.troop - s - WORKS.drill) < 1e-9);
});

test('a strong hall mends the damage and gives hall and gates more health', () => {
  const g = calm(1, 3), hall = g.hall.maxHp, gate = g.gates[0].maxHp; g.hall.hp = 50; build(g, 'HB1'); assert.equal(g.hall.hp, g.hall.maxHp);
  build(g, 'HB2', 'HB3'); assert.ok(Math.abs(g.hall.maxHp / hall - 1.6) < 0.01, `${g.hall.maxHp / hall}`); assert.ok(Math.abs(g.gates[0].maxHp / gate - 1.6) < 0.01);
});

test('plain arrows hardly scratch an Ironhide, iron arrows and cannonballs do', () => {
  const lost = (n, type) => { const g = calm(1, 3, ...['IA1', 'IA2', 'IA3'].slice(0, n)), e = g.spawn('ironhide', 0, 0), hp = e.hp; g.hurt(e, 8, type, 'hero'); return hp - e.hp; };
  assert.deepEqual([0, 1, 2, 3].map((n) => lost(n, 'arrow')), [2, 4, 6, 8]); assert.equal(lost(0, 'blast'), 8);
  const g = calm(1, 3, 'IA1', 'IA2', 'IA3'), w = g.spawn('wolf', 0, 0), hp = w.hp; g.hurt(w, 8, 'arrow', 'hero'); assert.equal(hp - w.hp, 8, 'no extra damage to beasts without plates');
});

test('spikes hurt and slow each beast once, wear out, and can be built again', () => {
  const g = calm(2, 3, 'SN'), s = g.spikes[0], e = g.spawn('boar', 0, 0), hp = e.hp; g.quiet = false; g.queue.length = 0; g.waveT = 5000; e.s = s.from + 0.1; g.towers.length = 0; run(g, 0.5);
  assert.equal(hp - e.hp, WORKS.spikes.dmg); assert.equal(s.n, WORKS.spikes.uses - 1); assert.ok(e.slow > 0);
  const rat = g.spawn('packrat', 0, 0), giant = g.spawn('giant', 0, 0); rat.s = giant.s = s.from + 0.1; run(g, 0.1); assert.equal(s.n, WORKS.spikes.uses - 1, 'thieves jump and the Giant does not care');
  s.n = 1; g.spawn('wolf', 0, 0).s = s.from + 0.1; const ev = run(g, 0.1), p = g.pads.find((q) => q.id === 'SN'); assert.ok(ev.some((q) => q.type === 'spikesGone')); assert.ok(p.on && !p.gone && p.paid === 0 && !g.spikes[0]); assert.ok(!g.done.has('SN'));
  g.complete(p); assert.equal(g.spikes[0].n, WORKS.spikes.uses);
});

test('what mission 3 trained is still there in mission 4', () => {
  const a = make(1, 2); build(a, 'MN', 'FG', 'R1', 'R2', 'R3', 'W2', 'DR1', 'DR2', 'HB1', 'IA1', 'SN'); const own = make(1, 3, { works: { towns: { 4: JSON.parse(JSON.stringify(a.snapshot())) } } });
  assert.deepEqual([own.drill, own.strong, own.tips, own.spikes[0]?.n], [2, 1, 1, WORKS.spikes.uses]); assert.ok(own.pads.find((p) => p.id === 'DR3').on);
});

test('the sawmill gets its wood before the wood stall', () => {
  const g = calm(1, 3, 'C1', 'C2'); run(g, 15); g.mill.in.n = 0; g.mill.max = 0; g.mill.men.length = 0; g.yard.max = 0; g.yard.men.length = 0; g.yard.pile.n = 23; g.links.stall.cart.n = 0; g.links.stall.cart.st = 'load'; g.links.stall.cart.s = 0; const before = g.counters.wood.stock; run(g, 1.5); assert.equal(g.links.stall.cart.n, 0); run(g, 20); assert.ok(g.mill.in.n >= WORKS.cart.load, `${g.mill.in.n}`); assert.ok(before >= 0);
});

test('Ironhides stay away from the first raid and lead the last one', () => {
  for (const i of [2, 3]) { assert.equal(MISSIONS[i].raid(0).ironhide, 0); assert.ok(MISSIONS[i].raid(4).ironhide > 1); const g = make(1, i); g.reach(); g.waveT = 0.01; run(g, 0.1); assert.ok(g.queue.filter((q) => q.type === 'ironhide').length + g.enemies.filter((e) => e.type === 'ironhide').length >= 4); }
});

test('the upgrades are worth it: the same players end with a healthier hall', () => {
  const health = (plain) => { let n = 0; for (const seed of [1, 2, 3, 4, 5, 6]) for (const i of [2, 3]) { const m = MISSIONS[i], level = plain ? { ...m, pads: m.pads.filter((p) => !/^(DR|IA|HB|SN|SE)/.test(p[0])) } : m, g = new Works({ level, seed, meta: { weapon: 'bow', weapons: { bow: 2 }, perks: { tower: 1, gate: 1 }, works: { bag: 1 } } }), b = new WorksBot(0.35, seed * 31); run(g, 900, (q, dt) => b.input(q, dt)); n += Math.max(0, g.hall.hp / g.hall.maxHp) / 12; } return n; };
  const [with_, without] = [health(false), health(true)]; assert.ok(with_ > without + 0.1, `${with_} with, ${without} without`);
});
