import test from 'node:test';
import assert from 'node:assert/strict';
import { Works } from '../src/works/works.js';
import { WorksBot } from '../src/works/bot.js';
import { BAGS, MISSIONS, GOODS, WORKS } from '../src/works/data.js';

const make2 = (seed = 1, meta = {}) => new Works({ level: MISSIONS[1], seed, meta });
const make = (seed = 1, meta = {}) => new Works({ level: MISSIONS[0], seed, meta });
const still = () => ({ x: 0, z: 0 });
const run = (g, secs, drive = still, dt = 1 / 30) => { const seen = []; for (let t = 0; t < secs && !g.over; t += dt) { g.step(dt, drive(g, dt)); seen.push(...g.events.splice(0)); } return seen; };
const put = (g, o) => { g.hero.x = o.x; g.hero.z = o.z; g.hero.vx = g.hero.vz = 0; };
const pad = (g, id) => g.pads.find((p) => p.id === id);
const build = (g, ...ids) => { for (const id of ids) { const p = pad(g, id); p.on = true; g.complete(p); } g.events.length = 0; };

test('every tile can be reached, and nothing in town overlaps', () => {
  for (const level of MISSIONS) {
    const g = new Works({ level }), done = new Set(['raid']), bad = []; let grew = true;
    while (grew) { grew = false; for (const p of g.pads) if (!done.has(p.id) && p.req.every((r) => done.has(r))) { done.add(p.id); grew = true; } }
    assert.deepEqual(g.pads.filter((p) => !done.has(p.id)).map((p) => p.id), []);
    const far = (a, b, d, what) => { if (Math.hypot(a.x - b.x, a.z - b.z) < d) bad.push(what); };
    g.pads.forEach((p, i) => {
      if (p.act.t !== 'bridge') for (const r of [...g.roads, ...g.layout.lanes]) if (r.nearest(p.x, p.z).d < 2.4) bad.push(`${p.id} on a road`);
      for (const t of g.trees) far(p, t, 1.9, `${p.id} under a tree`);
      for (const h of g.homes) far(p, h, 2.6, `${p.id} in a cottage`);
      if (Math.hypot(p.x, p.z) < 4) bad.push(`${p.id} under the hall`);
      for (const q of g.pads.slice(i + 1)) if (!(p.act.t === q.act.t && Math.hypot(p.x - q.x, p.z - q.z) < 0.1)) far(p, q, 2.6, `${p.id} ~ ${q.id}`);
    });
    for (const h of g.homes) for (const r of [...g.roads, ...g.layout.lanes]) if (r.nearest(h.x, h.z).d < 3.2) bad.push('cottage on a road');
    assert.deepEqual(bad, []); assert.ok(g.trees.length >= 24, `${g.trees.length} trees`);
  }
});

test('a bigger bag holds more goods, all kinds together', () => {
  assert.deepEqual(BAGS.map((b) => b.carry), [12, 16, 20]);
  for (const [bag, { carry }] of BAGS.entries()) {
    const g = new Works({ level: MISSIONS[0], seed: 1, meta: { weapon: 'bow', weapons: { bow: 1 }, works: { bag } } }), t = g.trees[0]; g.waveT = 500; g.hero.goods.meat = 5;
    for (let i = 0; i < 30; i++) { t.n = 5; put(g, { x: t.x, z: t.z + 1 }); run(g, 0.5); } assert.equal(g.load, carry); assert.equal(g.hero.goods.wood, carry - 5);
  }
});

test('the hero chops next to a tree until the bag is full, and the tree grows back', () => {
  const g = make(), t = g.trees[0]; put(g, { x: t.x, z: t.z + 1.2 });
  run(g, WORKS.chop * WORKS.tree + 0.3); assert.ok(g.hero.goods.wood >= WORKS.tree); assert.equal(t.n, 0);
  for (const q of g.trees) { put(g, { x: q.x, z: q.z + 1.2 }); run(g, 2.2); }
  assert.equal(g.load, BAGS[0].carry);
  run(g, WORKS.regrow * 1.3); assert.equal(t.n, WORKS.tree);
});

test('during a raid the hero still chops, until an enemy comes close', () => {
  const g = make(), t = g.trees.reduce((a, b) => (b.x < a.x ? b : a)); g.towers.length = 0; g.quiet = false; g.waveT = 500; const at = { x: t.x, z: t.z + 1.2 };
  g.spawn('boar', 0, 2); put(g, at); run(g, 1); assert.ok(g.enemies.length && g.hero.goods.wood >= 2, 'the boar is still far up the road');
  g.enemies.length = 0; const e = g.spawn('boar', 0, 2); g.hero.goods.wood = 0; g.stepEnemies = () => { e.x = at.x + g.weapon.range + 1; e.z = at.z; }; run(g, 1.5); assert.equal(g.hero.goods.wood, 0); assert.equal(g.hero.tree, null);
});

test('wood tiles take wood and leave coins alone', () => {
  const g = make(), p = pad(g, 'WC'); g.hero.coins = 50; g.hero.goods.wood = 4; put(g, p); run(g, 2);
  assert.equal(p.paid, 4); assert.equal(g.hero.coins, 50); g.hero.goods.wood = 5; run(g, 1);
  assert.ok(g.counters.wood); assert.equal(g.hero.goods.wood + g.counters.wood.stock, 3, 'only the missing two were taken');
});

test('a customer gets the goods and pays the full price', () => {
  const g = make(3); build(g, 'WC'); const c = g.counters.wood; c.stock = 20; put(g, c.stand); g.hero.coins = 0;
  const ev = run(g, 25), sales = ev.filter((e) => e.type === 'sale'); assert.ok(sales.length);
  const n = sales.reduce((a, e) => a + e.n, 0); assert.equal(g.sold, n); assert.equal(c.stock, 20 - n); run(g, 1.5);
  assert.ok(g.hero.coins >= n * GOODS.wood.sell); assert.equal(g.angry, 0);
});

test('nobody is served at an empty stall or without a seller, and waiting too long costs a star', () => {
  const g = make(3); build(g, 'WC'); const c = g.counters.wood; c.stock = 20; put(g, { x: 3, z: 3 });
  run(g, 20); assert.equal(g.sold, 0, 'no one behind the counter');
  build(g, 'WS'); run(g, 6); assert.ok(g.sold > 0, 'a seller does it');
  const h = make(4); h.waveT = 500; build(h, 'WC'); put(h, { x: 3, z: 3 }); run(h, WORKS.wait + 20); assert.ok(h.angry > 0); assert.equal(h.marks().folk, false);
});

test('meat stays on the ground until a stall can take it', () => {
  const g = make(); g.spawn('boar', 0, 20); g.kill(g.enemies[0], 'hero'); assert.equal(g.loot.length, 3);
  put(g, { x: g.loot[0].fx, z: g.loot[0].fz }); run(g, 2); assert.equal(g.hero.goods.meat, 0);
  build(g, 'WC', 'MC'); run(g, 2); assert.equal(g.hero.goods.meat, 3); assert.equal(g.loot.length, 0);
});

test('ten seconds before a raid the customers leave, without a grudge', () => {
  const g = make(2); build(g, 'WC'); put(g, { x: 3, z: 3 }); run(g, 40); assert.ok(g.folk.length > 1);
  g.waveT = WORKS.horn + 0.02; const ev = run(g, 9.5); assert.ok(ev.some((e) => e.type === 'alarm')); assert.equal(g.angry, 0);
  assert.equal(g.counters.wood.q.length, 0); assert.ok(g.folk.every((f) => f.st === 'go')); run(g, 1); assert.equal(g.quiet, false, 'the raid has begun');
});

test('ringing the bell skips to the horn and pays one coin a second', () => {
  const g = make(); run(g, 5); assert.equal(g.skipWait(), 0, 'not before the first raid'); g.wave = 0; const left = Math.floor(g.waveT - WORKS.horn); g.hero.coins = 0;
  assert.equal(g.skipWait(), left); assert.equal(g.hero.coins, left); assert.equal(g.canSkip(), false); run(g, WORKS.horn + 0.5); assert.equal(g.wave, 1);
});

test('raids grow, and stop growing after the sixth', () => {
  const g = make(), size = []; for (let i = 0; i < 9; i++) { g.startWave(); size.push(g.queue.length); g.quiet = true; }
  for (let i = 1; i < 6; i++) assert.ok(size[i] > size[i - 1]); assert.equal(size[5], size[6]); assert.equal(size[6], size[8]);
});

test('the goal calls one last raid with a bear, and beating it wins', () => {
  const g = make(2); build(g, 'WC'); g.sold = g.goal - 1; g.counters.wood.stock = 20; put(g, g.counters.wood.stand);
  let ev = run(g, 14); assert.ok(ev.some((e) => e.type === 'goal')); assert.ok(g.final); g.waveT = 1;
  ev = run(g, 2); assert.ok(ev.some((e) => e.type === 'raid' && e.final && e.boss === 'bear')); assert.equal(g.over, null);
  for (let i = 0; i < 60 && !g.over; i++) { run(g, 1); for (const e of [...g.enemies]) g.kill(e, 'hero'); }
  assert.equal(g.over, 'win'); assert.deepEqual(g.marks(), { win: true, hall: true, folk: true }); assert.equal(g.stars(), 3);
});

test('the wood yard takes a person, brings wood by itself, and hides from raids', () => {
  const g = make(2); g.waveT = 400; build(g, 'WC', 'T1', 'RC', 'YARD'); put(g, { x: 3, z: 3 }); assert.ok(g.idle(g.yard));
  run(g, 14); assert.equal(g.yard.men.length, 1, 'the camp sends one'); run(g, 40); assert.ok(g.yard.pile.n >= 8, `${g.yard.pile.n} wood`);
  g.waveT = WORKS.horn; run(g, 8); assert.ok(g.yard.men[0].z > 2, 'behind the hall');
});

test('the camp never runs out of people, as in chapter 1', () => {
  const g = make(2); g.waveT = 900; build(g, 'WC', 'T1', 'T2', 'T3', 'T4', 'RC', 'YARD', 'Y2'); let trained = 0;
  for (let round = 0; round < 4; round++) { trained += run(g, 40).filter((e) => e.type === 'recruit').length; assert.equal(g.muster.ready.length, 5, 'five are waiting again'); g.muster.ready.length = 0; }
  assert.ok(trained >= 20, `${trained} trained`); assert.equal(g.yard.men.length, 2, 'work places are filled by themselves');
});

test('following the guide arrow wins the mission in a sensible time', () => {
  for (const [skill, seed] of [[0.35, 1], [0.6, 2], [0.9, 3]]) {
    const g = make(seed, { weapons: { bow: 2 }, weapon: 'bow' }), b = new WorksBot(skill, seed * 31); run(g, 700, (q, dt) => b.input(q, dt));
    assert.equal(g.over, 'win', `skill ${skill}: ${g.over} after ${g.time | 0}s, sold ${g.sold}`); assert.ok(g.time > 200 && g.time < 450, `${g.time | 0}s`); assert.ok(g.wave >= 1);
  }
});

test('doing nothing loses', () => { const g = make(1); run(g, 900, still, 1 / 20); assert.equal(g.over, 'lose'); });

test('old saves get an empty chapter 2 and keep everything else', async () => {
  const box = { 'coinhold.v1': JSON.stringify({ stars: { 1: 3, 6: 2 }, crowns: 44, perks: { tower: 2 } }) };
  globalThis.localStorage = { getItem: (k) => box[k] ?? null, setItem: (k, v) => { box[k] = v; } };
  const S = await import('../src/save.js'), s = S.load(); assert.equal(s.crowns, 44); assert.equal(S.cleared(s), 6); assert.deepEqual(s.works, { stars: {}, towns: {}, bag: 0 });
  s.works.stars[1] = 2; S.store(s); assert.equal(S.load().works.stars[1], 2); assert.equal(S.cleared(S.load()), 6, 'chapter 2 stars do not open chapter 1 levels');
  box['coinhold.v1'] = JSON.stringify({ works: { stars: { 1: 3 }, town: { from: 1, done: ['WC'], coins: 12 } } });
  assert.deepEqual(S.load().works.towns[2], { from: 1, done: ['WC'], coins: 12 }, 'a town saved by the first version of mission 1 is kept');
  delete globalThis.localStorage;
});

// ---------------------------------------------------------------- mission 2
test('mission 2 starts with the town of mission 1, or with a ready one', () => {
  const g = make2(); assert.ok(g.counters.wood && g.counters.meat && g.yard); assert.equal(g.towers.length, 4); assert.equal(pad(g, 'SM').on, true); assert.equal(g.hero.coins >= 40, true);
  const own = make2(1, { works: { towns: { 2: { done: ['WC', 'T1', 'T2', 'raid', 'RC', 'YARD'], coins: 500, goods: { wood: 5, meat: 0 }, pile: 9 } } } });
  assert.equal(own.towers.length, 2); assert.equal(own.counters.meat, undefined); assert.equal(own.hero.goods.wood, 5); assert.equal(own.yard.pile.n, 9); assert.ok(own.hero.coins < 120, 'a rich start is cut down'); assert.equal(pad(own, 'MC').on, true);
});

test('goods left on the stalls, the yard and at the sawmill are still there in the next mission', () => {
  const a = make(3); a.waveT = 900; build(a, 'WC', 'T1', 'T2', 'RC', 'MC', 'YARD'); a.counters.wood.stock = 13; a.counters.meat.stock = 7; a.yard.pile.n = 9;
  const b = make2(1, { works: { towns: { 2: JSON.parse(JSON.stringify(a.snapshot())) } } }); assert.equal(b.counters.wood.stock, 13); assert.equal(b.counters.meat.stock, 7); assert.equal(b.yard.pile.n, 9);
  build(b, 'SM'); b.mill.in.n = 6; b.mill.out.n = 4; const c = make2(1, { works: { towns: { 2: b.snapshot() } } }); assert.deepEqual([c.mill.in.n, c.mill.out.n], [6, 4]);
  const old = make2(1, { works: { towns: { 2: { done: ['WC', 'MC'], coins: 5, pile: 0 } } } }); assert.equal(old.counters.wood.stock, 0, 'a town saved before this still loads');
});

test('two wood become one plank, only with somebody at the saw', () => {
  const g = make2(2); g.waveT = 500; build(g, 'SM'); g.mill.in.n = 9; put(g, { x: 3, z: 3 }); run(g, 1); assert.equal(g.mill.out.n, 0);
  run(g, 20); assert.equal(g.mill.men.length, 1); assert.equal(g.mill.out.n, 4); assert.equal(g.mill.in.n, 1);
  put(g, g.mill.out); run(g, 1); assert.equal(g.hero.goods.planks, 4); put(g, g.mill.in); g.hero.goods.wood = 6; run(g, 1); assert.equal(g.hero.goods.wood, 0);
});

test('the bridge takes planks in parts, and finishing it calls the last raid from two sides', () => {
  const g = make2(3); g.waveT = 500; build(g, 'SM'); const p = pad(g, 'BR'); p.on = true; assert.equal(g.goal, 40);
  g.hero.goods.planks = 12; put(g, p); run(g, 2); assert.equal(g.got, 12); assert.equal(g.bridged, false); assert.deepEqual(g.sides, ['north']);
  let ev = []; for (let i = 0; i < 3; i++) { g.hero.goods.planks = 12; put(g, p); ev.push(...run(g, 2)); }
  assert.ok(ev.some((e) => e.type === 'goal')); assert.equal(g.bridged, true); assert.equal(g.hero.goods.planks, 8, 'only what was missing is taken'); assert.ok(g.waveT <= g.lastT);
  g.hero.coins = 500; assert.ok(!['saw2', 'seller', 'counter'].includes(g.findHint()?.pad?.act.t), 'the arrow stops asking for trade');
  g.waveT = 0.5; g.startWave(); const sides = new Set(g.queue.map((q) => q.road)); assert.equal(sides.size, 2); assert.equal(g.queue.filter((q) => q.type === 'bear').length, 2);
});

test('before the bridge stands every raid comes from the north', () => {
  const g = make2(4); for (let i = 0; i < 5; i++) { g.startWave(); assert.ok(g.queue.every((q) => q.road === 0)); assert.ok(g.queue.some((q) => q.type === 'packrat')); g.quiet = true; }
});

test('a Packrat takes goods from a pile, and gives them back when it is shot', () => {
  const g = make2(5); g.towers.length = 0; g.waveT = 500; g.yard.pile.n = 20; g.yard.men.length = 0; g.yard.max = 0; put(g, { x: 3, z: 30 });
  const e = g.spawn('packrat', 0); let ev = []; for (let i = 0; i < 40 && !e.bag; i++) ev.push(...run(g, 0.5)); assert.ok(e.bag, 'it stole something'); assert.ok(ev.some((q) => q.type === 'steal'));
  const { good, n } = e.bag, before = g.loot.filter((l) => l.good === good).length; g.kill(e, 'hero'); assert.equal(g.loot.filter((l) => l.good === good).length, before + n); assert.equal(g.taken, 0); assert.equal(g.marks().rats, true);
});

test('a Packrat nobody stops gets away, and that costs the star', () => {
  const g = make2(6); g.towers.length = 0; g.waveT = 500; g.yard.pile.n = 20; put(g, { x: 3, z: 30 }); g.hero.down = 999; const e = g.spawn('packrat', 0), ev = run(g, 60);
  assert.ok(ev.some((q) => q.type === 'escape')); assert.ok(e.dead); assert.equal(g.taken, 5); assert.equal(g.marks().rats, false); assert.equal(g.hall.hp, g.hall.maxHp, 'it never hurts the hall');
});

test('following the guide arrow wins mission 2 in a sensible time', () => {
  for (const [skill, seed] of [[0.35, 1], [0.6, 2], [0.9, 3]]) {
    const g = make2(seed, { weapons: { bow: 2 }, weapon: 'bow' }), b = new WorksBot(skill, seed * 31); run(g, 760, (q, dt) => b.input(q, dt));
    assert.equal(g.over, 'win', `skill ${skill}: ${g.over} after ${g.time | 0}s, ${g.got} planks`); assert.ok(g.time > 260 && g.time < 620, `${g.time | 0}s`); assert.ok(g.wave >= 2);
  }
});

test('doing nothing loses mission 2 as well', () => { const g = make2(1); run(g, 1200, still, 1 / 20); assert.equal(g.over, 'lose'); });

test('finishing the goal during a raid does not skip the last raid', () => {
  const g = make2(7); g.waveT = 500; build(g, 'SM'); g.startWave(); run(g, 4); assert.equal(g.quiet, false);
  const p = pad(g, 'BR'); p.on = true; p.paid = p.cost - 1; g.hero.goods.planks = 1; put(g, p); run(g, 1); assert.equal(g.met, true);
  const clear = () => { for (let i = 0; i < 60 && !g.quiet && !g.over; i++) { run(g, 1); for (const e of [...g.enemies]) g.kill(e, 'hero'); } run(g, 0.2); };
  clear(); assert.equal(g.over, null, 'that was only an ordinary raid'); assert.ok(g.waveT > 15 && g.waveT <= g.lastT, 'time to get ready');
  g.waveT = 0.1; const ev = run(g, 1); assert.ok(ev.some((e) => e.type === 'raid' && e.final && e.bosses === 2)); clear(); assert.equal(g.over, 'win');
});

test('every mission says before it starts what has to be done', () => { for (const m of MISSIONS.filter((q) => q.goal)) assert.ok(m.task?.length > 20, m.name); });
