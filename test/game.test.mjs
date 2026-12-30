import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, ENDLESS, ENEMIES, PARTY_MAX, TOWERS } from '../src/data.js';
import { MAPS } from '../src/maps.js';
import { lineDist } from '../src/layout.js';
import { Game } from '../src/sim.js';
import { Bot } from '../src/bot.js';
import { ELEMENTS, ORDER, SMALL, matchup, beats, heals, sides, choices, FAT } from '../src/elements.js';

const all = [...LEVELS, ENDLESS];
const run = (g, secs, drive = () => ({ x: 0, z: 0 }), dt = 1 / 30) => { for (let t = 0; t < secs && !g.over; t += dt) { g.step(dt, drive(g, dt)); g.events.length = 0; } return g; };

test('every pad can be unlocked on every level', () => {
  for (const level of all) {
    const g = new Game({ level });
    const done = new Set(); let grew = true;
    while (grew) { grew = false; for (const p of g.pads) if (!done.has(p.id) && p.req.every((r) => done.has(r))) { done.add(p.id); grew = true; } }
    assert.deepEqual(g.pads.filter((p) => !done.has(p.id)).map((p) => p.id), [], `level ${level.id}`);
  }
});

test('pads, buildings and roads do not overlap', () => {
  const problems = [];
  for (const level of all) {
    const g = new Game({ level });
    const need = (id, out = new Set()) => { for (const r of g.pads.find((p) => p.id === id).req) if (!out.has(r)) { out.add(r); need(r, out); } return out; };
    for (const p of g.pads) {
      for (const r of g.roads) { const d = r.nearest(p.x, p.z).d; if (d < 2.45) problems.push(`L${level.id} ${p.id} on road ${r.kind} (${d.toFixed(2)})`); }
      for (const q of g.pads) {
        if (p.id >= q.id) continue;
        const d = Math.hypot(p.x - q.x, p.z - q.z);
        if (d > 2.6 || need(p.id).has(q.id) && d < 0.1 || need(q.id).has(p.id) && d < 0.1) continue;
        if (p.excl && q.excl) continue; // handled below
        const same = p.id.split(/[-u]/)[0] === q.id.split(/[-u]/)[0];
        if (same) continue; // upgrade pads of one tower replace each other
        problems.push(`L${level.id} ${p.id} ~ ${q.id} (${d.toFixed(2)})`);
      }
      if (Math.hypot(p.x, p.z) < 4) problems.push(`L${level.id} ${p.id} under the hall`);
    }
  }
  assert.deepEqual([...new Set(problems)], []);
});

test('gates sit on every road that crosses a wall', () => {
  for (const level of all) {
    const g = new Game({ level });
    for (const r of g.roads) assert.ok(g.gates.some((q) => q.on.some((o) => o.road === r.id)), `level ${level.id} road ${r.kind}`);
  }
});

test('part payments are remembered', () => {
  const g = new Game({ level: LEVELS[0] });
  const p = g.pads.find((q) => q.id === 'T1');
  g.hero.coins = 3; g.hero.x = p.x; g.hero.z = p.z;
  run(g, 1);
  assert.equal(p.paid, 3); assert.equal(g.hero.coins, 0); assert.ok(!g.done.has('T1'));
  g.hero.coins = 4; run(g, 1);
  assert.ok(g.done.has('T1')); assert.equal(g.towers.length, 1);
});

test('choosing one tower branch removes the other and refunds it', () => {
  const g = new Game({ level: LEVELS[2] });
  for (const id of ['T1', 'T2', 'M1', 'M2', 'RC', 'W1', 'BAILEY', 'EXPAND', 'T1u']) g.complete(g.pads.find((p) => p.id === id));
  const [a, b] = g.pads.filter((p) => p.excl === 'T1x');
  assert.ok(a.on && b.on);
  b.paid = 40; const before = g.hero.coins;
  g.complete(a);
  assert.ok(b.gone); assert.equal(g.hero.coins, before + 40);
});

test('standing still loses every level', () => {
  for (const level of LEVELS) assert.equal(run(new Game({ level }), 600).over, 'lose', `level ${level.id}`);
});

test('every enemy type can be spawned, hurt and killed', () => {
  for (const k of Object.keys(ENEMIES)) {
    const g = new Game({ level: LEVELS[11] }); g.wave = 0;
    const e = g.spawn(k, 0, 20);
    run(g, 2);
    for (let i = 0; i < 4000 && !e.dead; i++) g.hurt(e, 20, 'arrow', 'hero');
    assert.ok(e.dead, k);
    assert.ok(g.coins.length > 0, k);
  }
});

test('no NaN positions in a long late game', () => {
  const g = new Game({ level: LEVELS[11], meta: { weapon: 'staff', perks: { tower: 6, troop: 6, gate: 6, chest: 6 } } }), bot = new Bot(1);
  run(g, 240, (q, dt) => bot.input(q, dt));
  for (const o of [g.hero, ...g.enemies, ...g.soldiers]) assert.ok(Number.isFinite(o.x + o.z), JSON.stringify(o.type || o.d?.name));
});

// ---- the hero's own band
const camp = (level = LEVELS[2], ids = ['T1', 'M1', 'RC']) => { const g = new Game({ level }); for (const id of ids) g.complete(g.pads.find((p) => p.id === id)); g.wave = 0; g.quiet = true; g.waveT = 1e9; g.queue = []; return g; };
const put = (g, o) => { g.hero.x = o.x; g.hero.z = o.z; g.hero.vx = g.hero.vz = 0; };
const quiet = (g, secs, input = { x: 0, z: 0 }) => { for (let t = 0; t < secs; t += 1 / 30) { g.waveT = 1e9; g.step(1 / 30, input); g.events.length = 0; } };

test('the camp fills the band to five and no further', () => {
  const g = camp(); put(g, { x: 20, z: -20 }); quiet(g, 40);
  assert.equal(g.party.length, 0); assert.equal(g.muster.ready.length, PARTY_MAX);
  put(g, g.muster); quiet(g, 60);
  assert.equal(g.party.length, PARTY_MAX); assert.equal(g.muster.ready.length, PARTY_MAX);
});

test('standing by a post lends archers until it is full, walking past does not', () => {
  const g = camp(); put(g, g.muster); quiet(g, 30);
  const t = g.towers[0];
  put(g, { x: t.x - 6, z: t.z }); quiet(g, 1.6, { x: 1, z: 0 });
  assert.equal(g.party.length, 5); assert.equal(t.men.length, 1);
  put(g, t); quiet(g, 0.9); assert.equal(t.men.length, 2, 'one lent first');
  quiet(g, 5);
  assert.equal(t.men.length, TOWERS.archer1.seats); assert.equal(g.party.length, 5 - (TOWERS.archer1.seats - 1));
  put(g, g.muster); quiet(g, 20); assert.equal(g.party.length, 5, 'refilled at the camp');
});

test('the arrow suggests a post at first, then leaves the band alone', () => {
  const g = camp(); put(g, g.muster); quiet(g, 3); put(g, { x: 0, z: 5 });
  assert.equal(g.findHint().k, 'post');
  for (let i = 0; i < 26; i++) { put(g, { x: 0, z: 5 }); quiet(g, 1); }
  assert.ok(g.party.length > 0); assert.notEqual(g.findHint()?.k, 'post');
});

test('lent archers stay through an upgrade; one stays on an engine and the rest come back', () => {
  const g = camp(LEVELS[2], ['T1', 'T2', 'M1', 'M2', 'RC', 'W1', 'BAILEY', 'EXPAND']); put(g, g.muster); quiet(g, 30);
  const t = g.towers.find((q) => q.slot === 'T1'); put(g, t); quiet(g, 3);
  const lent = t.lent; assert.equal(lent, 2);
  g.complete(g.pads.find((p) => p.id === 'T1u')); assert.equal(t.men.length, TOWERS.archer2.men + lent);
  const before = g.party.length + g.muster.ready.length;
  g.complete(g.pads.find((p) => p.id === 'T1-cannon' || (p.id.startsWith('T1-') && p.on && p.act.kind.startsWith('cannon'))));
  assert.equal(t.lent, 1); assert.equal(g.party.length + g.muster.ready.length, before + lent - 1); assert.ok(g.party.length <= PARTY_MAX);
});

test('archers walking with the hero shoot, can fall, and can be replaced', () => {
  const g = camp(); put(g, g.muster); quiet(g, 30);
  g.weapon.range = 0; // only the band shoots
  const e = g.spawn('grunt', 0, 20); put(g, { x: e.x - 4, z: e.z - 3 }); quiet(g, 6);
  assert.ok(e.dead, 'the band killed the raider');
  for (const f of g.party.slice(0, 2)) g.hurtSoldier(f, 999);
  quiet(g, 0.1); assert.equal(g.party.length, 3);
  put(g, g.muster); quiet(g, 20); assert.equal(g.party.length, 5);
});

// ---- elementals and the towers that answer them
const site = (level, el, ids = ['T1', 'T2', 'M1', 'RC']) => {
  const g = camp(level, ids); put(g, g.muster); quiet(g, 25);
  const s = g.sites[0]; s.open = true; g.sitePads(s);
  if (el) { g.complete(g.pads.find((p) => p.act.site === s.id && p.el === el)); }
  return [g, s, g.towers.find((t) => t.slot === s.id)];
};

test('every element has an answer among the towers its levels offer', () => {
  for (const k of ORDER) assert.ok(ELEMENTS[k].hurtBy.length && ELEMENTS[k].fedBy.includes(k), k);
  for (const level of all) for (let w = 0; w < Math.min(level.waves, 40); w++) for (let spin = 0; spin < 5; spin++) {
    for (const els of sides(level, w, spin)) for (const el of els || []) assert.ok(choices(level, w).some((c) => matchup(c, el) > 0), `level ${level.id} wave ${w} ${el}`);
  }
});

test('sides really differ: two open roads never bring the same single element in the same wave', () => {
  for (const level of LEVELS.filter((l) => l.magic && l.magic.els.length >= l.roads.length && !l.magic.only)) for (let w = level.magic.from; w < level.waves; w++) {
    const main = sides(level, w).filter(Boolean).map((e) => e[0]);
    assert.equal(new Set(main).size, main.length, `level ${level.id} wave ${w}`);
  }
});

test('wizard sites keep clear of roads, walls, pads and buildings', () => {
  const problems = [];
  for (const level of all.filter((l) => l.magic)) {
    const g = new Game({ level });
    for (const s of g.sites) for (const [x, z] of [[s.x, s.z], ...s.ring]) {
      for (const r of g.roads) if (r.nearest(x, z).d < 2.45) problems.push(`L${level.id} ${s.id} on road ${r.kind}`);
      for (const p of g.pads) if (Math.hypot(p.x - x, p.z - z) < 2.6) problems.push(`L${level.id} ${s.id} ~ ${p.id}`);
      for (const c of g.layout.cliffs) if (Math.hypot(c.x - x, c.z - z) < c.r + 1) problems.push(`L${level.id} ${s.id} in a cliff`);
      for (const q of g.sites) if (q !== s) for (const o of q.ring) if (Math.hypot(o[0] - x, o[1] - z) < 2.6) problems.push(`L${level.id} ${s.id} ~ ${q.id}`);
    }
  }
  assert.deepEqual([...new Set(problems)], []);
});

test('the wrong magic feeds a monster, the right magic kills it, arrows do half', () => {
  const g = camp(LEVELS[5]), a = g.spawn('cinder', 0, 5), full = a.maxHp;
  for (let i = 0; i < 99; i++) g.hurt(a, 10, 'magic', 'tower', 'fire');
  assert.equal(a.hp, full * FAT, 'grows, but only so far');
  const b = g.spawn('cinder', 0, 5); g.hurt(b, 4); assert.equal(b.hp, full - 2);
  const c = g.spawn('cinder', 0, 5); g.hurt(c, 4, 'magic', 'tower', 'water'); assert.ok(Math.abs(c.hp - (full - 8)) < 1e-6);
  const d = g.spawn('grunt', 0, 5), hp = d.hp; g.hurt(d, 4, 'magic', 'tower', 'fire'); assert.equal(d.hp, hp - 4, 'ordinary raiders do not care');
});

test('a real fire wizard fattens fire monsters, a water wizard clears them', () => {
  const fight = (el) => {
    const [g, s, t] = site(LEVELS[5], el); t.lent = 1; put(g, { x: 0, z: 5 }); g.party.length = 0; g.weapon.range = 0;
    const at = g.roads[0].nearest(s.x, s.z).s, foes = [0, 1, 2].map((i) => { const e = g.spawn('cinder', 0, at - 4 - i); e.spd = 0.4; return e; });
    quiet(g, 9); return [foes, foes[0].maxHp];
  };
  const [fed, full] = fight('fire'); assert.ok(fed.every((e) => !e.dead) && fed.some((e) => e.hp > full * 1.3));
  assert.ok(fight('water')[0].every((e) => e.dead));
});

test('a wizard tower is chosen by standing still, can change element, and keeps its tier', () => {
  const [g, s] = site(LEVELS[5], null); g.hero.coins = 999;
  const tile = (el) => g.pads.find((p) => p.act.site === s.id && p.el === el);
  const f = tile('fire'); g.hero.x = f.x - 4; g.hero.z = f.z; g.hero.vx = 0;
  quiet(g, 1.1, { x: 1, z: 0 }); assert.equal(f.paid, 0, 'walking across buys nothing');
  put(g, f); quiet(g, 3.2); assert.equal(s.el, 'fire'); assert.equal(s.tier, 1);
  quiet(g, 3); assert.equal(s.tier, 1, 'does not run on into the upgrade underfoot');
  put(g, { x: 0, z: 5 }); quiet(g, 0.2); put(g, tile('fire')); quiet(g, 3.5); assert.equal(s.tier, 2);
  put(g, { x: 0, z: 5 }); quiet(g, 0.2); put(g, tile('water')); quiet(g, 3.5); assert.equal(s.el, 'water'); assert.equal(s.tier, 2);
  assert.equal(g.towers.filter((t) => t.slot === s.id).length, 1);
});

test('special towers and wizard towers do nothing until someone climbs up', () => {
  const [g, s, t] = site(LEVELS[5], 'water'); g.weapon.range = 0; const band = g.party.splice(0); g.muster.ready.length = 0; g.muster.t = 1e9;
  put(g, { x: 0, z: 5 });
  const e = g.spawn('cinder', 0, g.roads[0].nearest(s.x, s.z).s); e.spd = 0;
  quiet(g, 5); assert.equal(e.hp, e.maxHp, 'nobody up there');
  g.party.push(...band); put(g, { x: s.x + 1.5, z: s.z }); quiet(g, 1.5);
  assert.equal(t.lent, 1); assert.equal(g.party.length, 4, 'exactly one goes');
  quiet(g, 4); assert.ok(e.dead, 'now it shoots');
  const L4 = camp(LEVELS[3], ['T1', 'T2', 'M1', 'M2', 'W1', 'BAILEY', 'EXPAND', 'T1u', 'T1-cannon']), c = L4.towers.find((q) => q.slot === 'T1');
  assert.ok(L4.idle(c));
});

const people = (g) => g.party.length + g.muster.ready.length + g.walkers.length + g.towers.reduce((n, t) => n + t.lent, 0);

test('a follower climbs up the moment a tower is built, even with a new tile underfoot', () => {
  for (const level of all.filter((l) => l.magic)) {
    const [g, s] = site(level, null); g.muster.ready.length = 0; g.muster.t = 1e9; g.hero.coins = 500;
    put(g, g.pads.find((p) => p.act.site === s.id));
    for (let t = 0; t < 5 && !s.el; t += 1 / 30) quiet(g, 1 / 60);
    const tower = g.towers.find((q) => q.slot === s.id); quiet(g, 0.2);
    assert.equal(tower.lent, 1, `level ${level.id}`); assert.equal(g.party.length, 4, 'exactly one goes');
  }
});

test('walking past an empty tower fills it, whichever way you come', () => {
  for (const level of [LEVELS[4], LEVELS[7], LEVELS[17]]) for (let a = 0; a < 12; a++) {
    const [g, s, t] = site(level, choices(level, 1)[0]); g.muster.ready.length = 0; g.muster.t = 1e9; g.walkers.length = 0;
    const ux = Math.sin(a * Math.PI / 6), uz = Math.cos(a * Math.PI / 6); // passes 3 from the middle and never stops
    put(g, { x: s.x + ux * 9 + uz * 3, z: s.z + uz * 9 - ux * 3 }); assert.ok(g.idle(t));
    quiet(g, 2.6, { x: -ux, z: -uz });
    assert.equal(t.lent, 1, `level ${level.id} from ${a * 30} degrees`); assert.equal(g.party.length, 4);
  }
});

test('with no followers the camp sends one recruit to every empty tower', () => {
  for (const level of all.filter((l) => l.magic)) {
    const g = camp(level, ['T1', 'T2', 'M1', 'M2', 'RC', 'W1', 'BAILEY', 'EXPAND', 'B1', 'T1u', 'T2u'].filter((id) => new Game({ level }).pads.some((p) => p.id === id)));
    put(g, { x: 0, z: 5 }); quiet(g, 30);
    for (const s of g.sites) { s.open = true; g.sitePads(s); g.complete(g.pads.find((p) => p.act.site === s.id)); }
    const n = people(g); g.muster.t = 1e9; quiet(g, 14);
    assert.deepEqual(g.towers.filter((t) => g.idle(t)).map((t) => t.slot), [], `level ${level.id}`);
    assert.ok(g.towers.every((t) => t.lent <= 1)); assert.equal(g.walkers.length, 0); assert.equal(people(g), n, 'nobody lost or added');
    assert.equal(g.party.length, 0);
  }
});

test('a tower raised before the camp gets its person once the camp trains one', () => {
  const g = camp(LEVELS[5], ['T1', 'M1']), s = g.sites[0]; s.open = true; g.sitePads(s);
  g.complete(g.pads.find((p) => p.act.site === s.id)); put(g, { x: 0, z: 5 }); quiet(g, 5);
  const t = g.towers.find((q) => q.slot === s.id); assert.ok(g.idle(t));
  g.complete(g.pads.find((p) => p.id === 'RC')); quiet(g, 16); assert.equal(t.lent, 1);
});

test('when a follower is faster, the recruit on the way goes back to the camp', () => {
  const [g, s, t] = site(LEVELS[5], 'water'); g.muster.t = 1e9; put(g, { x: 0, z: 5 }); const n = people(g);
  quiet(g, 1); assert.equal(g.walkers.length, 1); assert.notEqual(g.findHint()?.k, 'post', 'no need to go there');
  put(g, s); quiet(g, 0.2); assert.equal(t.lent, 1); assert.equal(g.party.length, 4);
  put(g, { x: 0, z: 5 }); quiet(g, 12); assert.equal(g.walkers.length, 0); assert.equal(people(g), n);
});

test('oozes split and bosses change element', () => {
  const g = camp(LEVELS[14]), e = g.spawn('ooze', 0, 20); g.hurt(e, 999); quiet(g, 0.1);
  assert.equal(g.enemies.filter((q) => q.type === 'blob').length, 2);
  const b = g.spawn('chimera', 0, 10), was = b.el; quiet(g, 12); assert.notEqual(b.el, was);
});

// ---- wallbreakers
const breakin = (over = {}) => {
  const g = camp(LEVELS[8], ['T1', 'T2', 'M1', 'RC', 'W1', 'BAILEY']); Object.assign(g, over);
  const e = g.spawn('breaker', 0); return [g, e];
};

test('every gate on every map has a stretch of wall a wallbreaker can reach', () => {
  for (const level of all) {
    const g = new Game({ level });
    for (const q of g.gates) {
      assert.ok(q.holes.length, `L${level.id} gate ${q.id} ${q.ring}`);
      for (const h of q.holes) for (const o of h.on) assert.ok(Math.abs(o.off) < 8 && o.s > 6, `L${level.id} gate ${q.id} off ${o.off} s ${o.s}`);
    }
  }
});

test('only the hero can hurt a wallbreaker', () => {
  const [g, e] = breakin(), hp = e.hp;
  for (const src of ['tower', 'squad', undefined]) { g.hurt(e, 500, 'arrow', src); g.hurt(e, 500, 'magic', src, 'fire'); }
  g.blast(e.x, e.z, 4, 500, true);
  assert.equal(e.hp, hp); assert.equal(g.target(e.x, e.z, 9), null, 'nobody else even aims at him');
  assert.equal(g.target(e.x, e.z, 9, { hero: true }), e);
  g.hurt(e, 5, 'arrow', 'hero'); assert.equal(e.hp, hp - 5);
  g.hurt(e, 500, 'arrow', 'hero'); assert.ok(e.dead);
});

test('towers, squads and followers around him do not stop a wallbreaker; the hero does', () => {
  const run = (fight) => {
    const [g, e] = breakin(); let hole = null;
    for (const t of g.towers) { t.men.forEach((m) => (m.cd = 0)); t.x = e.mark.x; t.z = e.mark.z; }
    for (let i = 0; i < 30 * 40 && !e.dead; i++) { g.queue.length = 0; g.quiet = true; g.waveT = 99; put(g, fight ? { x: e.x + 3, z: e.z + 3 } : { x: 0, z: -4 }); g.step(1 / 30); for (const q of g.events.splice(0)) if (q.type === 'breach') hole = q; }
    return [g, hole];
  };
  const [g, hole] = run(false); assert.ok(hole && hole.gate.breach, 'the wall is open');
  assert.equal(run(true)[1], null, 'the hero saved it');
  // raiders now pass that gate without breaking it
  const r = g.spawn('grunt', 0, hole.gate.on.find((o) => o.road === 0).s - 8), hp = hole.gate.hp; put(g, { x: 0, z: -4 }); g.party.length = 0; g.towers.length = 0;
  let widest = 0; for (let i = 0; i < 30 * 9; i++) { g.waveT = 99; g.quiet = true; g.step(1 / 30); if (Math.abs(r.s - hole.gate.on[0].s) < 0.5) widest = Math.abs(r.off); }
  assert.ok(r.s > hole.gate.on.find((o) => o.road === 0).s + 1 && hole.gate.hp >= hp, 'went through the hole'); assert.ok(widest > 2, 'not through the closed gate');
  // and it is patched once the side is quiet
  g.enemies.length = 0; for (let i = 0; i < 30 * 10; i++) { g.waveT = 99; g.quiet = true; g.step(1 / 30); } assert.equal(hole.gate.breach, null);
});

test('wallbreakers only come on the levels that announce them', () => {
  for (const level of LEVELS) {
    const g = new Game({ level }); let n = 0;
    for (let w = 0; w < level.waves; w++) { g.startWave(); n += g.queue.filter((q) => q.type === 'breaker').length; }
    assert.equal(n > 0, !!level.breakers, `level ${level.id}`);
  }
});

test('a wall built in front of a wallbreaker becomes his target', () => {
  const g = camp(LEVELS[8], ['T1', 'T2', 'M1', 'RC', 'W1']), e = g.spawn('breaker', 0); assert.notEqual(e.mark.gate.ring, 'bailey');
  g.complete(g.pads.find((p) => p.id === 'BAILEY')); quiet(g, 0.2); assert.equal(e.mark.gate.ring, 'bailey');
});

test('the badge says now until the last monster of that side is dead, then only next', () => {
  const g = camp(LEVELS[6]); g.wave = 4; const [was, next] = [4, 5].map((w) => g.sidesAt(w)[0]); assert.notDeepEqual(was, next, 'level 7 turns after wave 5');
  assert.deepEqual(g.foesOf(0), { now: null, next });
  g.queue = [{ t: 9, road: 0, type: SMALL[was[0]] }]; assert.deepEqual(g.foesOf(0).now, was, 'one is still to come');
  g.queue = []; const e = g.spawn(SMALL[was[0]], 0, 5); g.spawn('grunt', 0, 5); g.spawn(SMALL[next[0]], 1, 5);
  assert.deepEqual(g.foesOf(0).now, was); g.hurt(e, 1e6, 'magic', 'tower', null); quiet(g, 0.1); assert.equal(g.foesOf(0).now, null, 'raiders and other sides do not count');
});

test('what a tile says it beats and heals agrees with the rules', () => {
  for (const el of ORDER) {
    assert.ok(beats(el).length && beats(el).length <= 2, 'fits on the tile');
    for (const foe of ORDER) { assert.equal(beats(el).includes(foe), ELEMENTS[foe].hurtBy.includes(el)); assert.equal(heals(el).includes(foe), ELEMENTS[foe].fedBy.includes(el)); }
  }
});

// ---- maps
test('levels in a row are played on different maps, and every map is used', () => {
  for (let i = 1; i < LEVELS.length; i++) assert.notEqual(LEVELS[i].map, LEVELS[i - 1].map, `level ${LEVELS[i].id}`);
  assert.deepEqual([...new Set(all.map((l) => l.map))].sort(), Object.keys(MAPS).sort());
  const looks = all.map((l) => [l.map, l.turn || 0, l.mirror, l.biome].join()); assert.equal(new Set(looks).size, looks.length);
});

test('rocks and cottages stay off the roads and the building spots', () => {
  const problems = [];
  for (const level of all) {
    const g = new Game({ level }), { cliffs, ridges, homes, water } = g.layout, tiles = [...g.pads.map((p) => [p.x, p.z, p.id]), ...g.sites.flatMap((s) => [[s.x, s.z, s.id], ...s.ring.map(([x, z]) => [x, z, s.id])])];
    for (const r of g.roads) for (const [x, z] of r.pts) {
      if (cliffs.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + 1.6)) problems.push(`L${level.id} cliff on road ${r.kind}`);
      if (ridges.some((q) => lineDist(x, z, q.pts) < q.r + 1.6)) problems.push(`L${level.id} ridge on road ${r.kind}`);
      if (homes.some(([hx, hz]) => Math.hypot(hx - x, hz - z) < 3.2)) problems.push(`L${level.id} cottage on road ${r.kind}`);
    }
    for (const [x, z, id] of tiles) {
      if (ridges.some((q) => lineDist(x, z, q.pts) < q.r + 1.2)) problems.push(`L${level.id} ${id} on a ridge`);
      if (homes.some(([hx, hz]) => Math.hypot(hx - x, hz - z) < 2.7)) problems.push(`L${level.id} ${id} by a cottage`);
      if (water && water.road.nearest(x, z).d < water.w + 1.2) problems.push(`L${level.id} ${id} in the river`);
    }
  }
  assert.deepEqual([...new Set(problems)], []);
});

test('the hero climbs over a ridge, wades through the river and stays dry on a bridge', () => {
  const g = new Game({ level: LEVELS[1] }), [ax, az] = g.layout.ridges[0].pts[2]; put(g, { x: ax + 6, z: az });
  let top = 0; for (let i = 0; i < 60; i++) { quiet(g, 1 / 30, { x: -1, z: 0 }); top = Math.max(top, g.hero.hop); } assert.ok(g.hero.x < ax - 4 && top > 1.5);
  const r = new Game({ level: LEVELS[3] }), W = r.layout.water.road; let wet = 0, dry = 0;
  for (const [x, z] of W.pts) { const h = r.fenceHop(x, z); if (r.roads.some((q) => q.nearest(x, z).d < 2)) { assert.ok(h >= 0); dry++; } else if (h < -0.3) wet++; } assert.ok(wet > 50 && dry > 5);
});

test('the village grows as you build', () => {
  const g = new Game({ level: LEVELS[2] }); assert.ok(g.homes.length > 5 && !g.homes.some((h) => h.up));
  for (const id of ['T1', 'T2', 'M1']) g.complete(g.pads.find((p) => p.id === id)); assert.equal(g.homes.filter((h) => h.up).length, 1);
});

test('with Standing orders the camp fills the archer posts, without them it never does', () => {
  const fill = (n) => {
    const g = new Game({ level: LEVELS[2], meta: { perks: { crew: n } } }); for (const id of ['T1', 'T2', 'M1', 'RC']) g.complete(g.pads.find((p) => p.id === id));
    put(g, { x: 0, z: 5 }); let t = 0; for (; t < 120 && g.towers.some((q) => g.seats(q) > 0); t++) quiet(g, 1);
    assert.ok(g.towers.every((q) => q.men.length <= q.def.seats)); return [t, g];
  };
  assert.equal(fill(0)[0], 120); const [slow, g] = fill(1), [fast] = fill(8); assert.ok(slow < 90 && fast < slow, `${slow} ${fast}`);
  quiet(g, 20); assert.equal(g.walkers.length, 0); assert.equal(g.muster.ready.length, PARTY_MAX); assert.equal(g.party.length, 0);
});
