// The rules of chapter 2 on top of the castle defence in sim.js: goods, trees, counters, customers, workers and raids.
// Like the base it draws nothing. The renderer reads the state and drains `events`.
import { Game } from '../sim.js';
import { ENEMIES, TUNE, PARTY_MAX } from '../data.js';
import { GOODS, BAGS, WORKS } from './data.js';

const hyp = Math.hypot;
const REACH = 1.8, LOOT = 2.3, FRONT = 1.7; // how close to stand to a pile or tree, to pick up meat, and how far in front of a counter the hero serves

export class Works extends Game {
  constructor(o) {
    super(o);
    const { level, layout, hero } = this, F = level.town.forest;
    this.isTown = true; this.carry = BAGS[o.meta?.works?.bag || 0].carry;
    hero.coins += (level.coins || 0) - TUNE.startCoins(this.L);
    hero.goods = Object.fromEntries(Object.keys(GOODS).map((k) => [k, 0])); hero.move = 0; hero.chop = 0; hero.tree = null;
    this.counters = {}; this.folk = []; this.loot = []; this.jobs = []; this.yard = null;
    this.sold = 0; this.angry = 0; this.final = false; this.met = false;
    this.mill = null; this.taken = 0; this.lastT = level.last || WORKS.last;
    this.bridge = this.pads.find((p) => p.act.t === 'bridge') || null; this.bridged = false;
    this.waveTotal = Infinity; this.waveT = WORKS.first;
    this.trees = [];
    for (let i = 0; i < 900 && this.trees.length < F.n; i++) {
      const [x, z] = layout.fx([F.x[0] + this.rand() * (F.x[1] - F.x[0]), F.z[0] + this.rand() * (F.z[1] - F.z[0])]);
      if (this.trees.every((t) => hyp(t.x - x, t.z - z) > 2)) this.trees.push({ x, z, n: WORKS.tree, t: 0, hit: 9, size: 0.9 + this.rand() * 0.25, turn: this.rand() * 6 });
    }
    if (level.start) this.settle(o.meta?.works?.towns?.[level.n] || level.start);
  }
  settle(from) { // the town as the last mission left it
    for (const id of from.done) { const p = this.pads.find((q) => q.id === id); if (p && !p.gone) this.complete(p); else this.done.add(id); }
    this.hero.coins = Math.min(80, from.coins || 0); if (this.yard) this.yard.pile.n = Math.min(WORKS.yard, from.pile || 0);
    for (const c of Object.values(this.counters)) c.stock = Math.min(WORKS.stock, from.stock?.[c.good] || 0); // what was left on the stalls and at the sawmill is still there
    if (this.mill) [this.mill.in.n, this.mill.out.n] = [0, 1].map((i) => Math.min(WORKS.saw.room, from.saw?.[i] || 0));
    for (const k of Object.keys(this.hero.goods)) this.hero.goods[k] = Math.min(this.room, from.goods?.[k] || 0);
    if (this.muster.on) for (let i = 0; i < PARTY_MAX; i++) this.muster.ready.push(this.recruit(this.muster.x + Math.cos(i) * 1.3, this.muster.z + Math.sin(i) * 1.3));
    this.refreshPads();
  }
  get load() { return Object.values(this.hero.goods).reduce((a, n) => a + n, 0); }
  get room() { return this.carry - this.load; }
  takes(good) { if (good !== 'meat') return this.room > 0; const c = this.counters[good]; return this.room > 0 && !!c && this.hero.goods[good] < WORKS.stock - c.stock; } // what no stall can hold stays on the ground, so it never blocks the bag
  get calm() { return this.quiet && this.waveT > WORKS.horn && !this.over; }
  get goal() { return this.level.goal.sell || this.level.goal.planks; }
  get got() { return Math.min(this.goal, this.level.goal.sell ? this.sold : this.bridge.paid); }
  get sides() { return this.bridged ? ['north', 'east'] : ['north']; } // where the next raid comes from
  reach() { if (this.met) return; this.met = this.final = true; this.waveT = Math.min(this.waveT, this.lastT); this.emit('goal', { n: this.goal }); }

  // ------------------------------------------------------------ tiles
  makePads() {
    const { slots, spots } = this.layout, C = this.level.town.counters;
    const at = (w) => { // whoever pays for a stall is already standing where they serve
      const [a, b] = w.split(' ');
      if (b === 'counter') return [C[a][0], C[a][1] - FRONT]; if (b === 'seller') return [C[a][0], C[a][1] - FRONT - 2.9]; if (b === 'up') return slots[a].up;
      return slots[a] ? [slots[a].x, slots[a].z] : spots[a];
    };
    for (const [id, where, price, act, req, prio, label, icon] of this.level.pads) {
      const [x, z] = at(where);
      this.pads.push({ id, x, z, paid: 0, ...price, act, req: [].concat(req), prio, label, icon, on: false, gone: false, stand: 0 });
    }
  }
  complete(p) {
    const a = p.act;
    if (a.t === 'counter') {
      const z = p.z + FRONT;
      this.counters[a.good] = { good: a.good, x: p.x, z, stand: { x: p.x, z: p.z }, stock: 0, q: [], next: 0.4, serve: 0, seller: null };
      this.blocks.push([p.x - 0.8, z, 0.9], [p.x + 0.8, z, 0.9]);
    } else if (a.t === 'yard') {
      const [hx, hz] = this.layout.spots.heap;
      this.yard = { job: 'wood', x: p.x + 0.4, z: p.z + 2.4, max: 1, men: [], pile: { x: hx, z: hz, n: 0 } };
      this.jobs.push(this.yard); this.blocks.push([p.x, p.z, 1.7]);
    } else if (a.t === 'axe') this.yard.max = 2;
    else if (a.t === 'saw') {
      const { sawIn, sawOut, sawyer } = this.layout.spots, pile = ([x, z]) => ({ x, z, n: 0 });
      this.mill = { job: 'saw', x: sawyer[0], z: sawyer[1], max: 1, men: [], in: pile(sawIn), out: pile(sawOut), busy: 0 };
      this.jobs.push(this.mill); this.blocks.push([p.x, p.z, 1.7]);
    } else if (a.t === 'saw2') this.mill.max = 2;
    else if (a.t === 'bridge') this.bridged = true;
    else if (a.t === 'seller') this.counters[a.good].seller = { face: 0, atk: 0 };
    super.complete(p);
    if (a.t === 'bridge' && this.level.goal.planks) this.reach();
  }
  fenceHop(x, z) { // no bridge yet: wade
    const w = this.layout.water, d = this.bridged ? 9 : w.road.nearest(x, z).d; return d < w.w ? -0.42 * Math.min(1, (w.w - d) * 1.6) : super.fenceHop(x, z);
  }

  // ------------------------------------------------------------ people. A work place (x, z is its door) takes them the way an empty tower does.
  idle(t) { return t.job ? !t.men.length : super.idle(t); }
  seats(t) { return t.job ? t.max - t.men.length : super.seats(t); }
  lend(t, f) {
    if (!t.job) return super.lend(t, f);
    if (!f) { f = this.party.reduce((a, b) => (hyp(b.x - t.x, b.z - t.z) < hyp(a.x - t.x, a.z - t.z) ? b : a)); this.party.splice(this.party.indexOf(f), 1); this.lent++; }
    t.men.push(Object.assign(f, { to: null, st: 'go', tree: null, load: 0, t: 0 }));
    this.emit('lend', { x: t.x, z: t.z, tower: t, left: this.party.length });
  }
  stepParty(dt) {
    const h = this.hero, m = this.muster;
    if (m.on && !this.over) for (const j of this.jobs) {
      const coming = this.walkers.filter((f) => f.to === j).length;
      if (this.seats(j) <= coming) continue;
      if (h.down <= 0 && this.party.length && hyp(j.x - h.x, j.z - h.z) < 5) { this.lend(j); continue; }
      let f = this.walkers.find((q) => !q.to) || null;
      if (!f && m.ready.length) this.walkers.push(f = m.ready.shift());
      if (f) f.to = j;
    }
    super.stepParty(dt);
    for (const j of this.jobs) for (const f of j.men) this.stepWorker(f, j, dt);
  }
  walk(f, x, z, v, dt) { // true once there
    const dx = x - f.x, dz = z - f.z, d = hyp(dx, dz), s = Math.min(d, v * dt);
    f.moving = d > 0.06;
    if (f.moving) { f.x += (dx / d) * s; f.z += (dz / d) * s; f.face = Math.atan2(dx, dz); f.walk += dt * 11; }
    return d <= v * dt + 0.05;
  }
  stepWorker(f, j, dt) {
    const W = WORKS.worker, p = j.pile, i = j.men.indexOf(f), nr = this.jobs.slice(0, this.jobs.indexOf(j)).reduce((n, q) => n + q.men.length, i);
    f.atk = Math.max(0, f.atk - dt * 4);
    const go = (x, z) => { const there = this.walk(f, x, z, W.spd, dt); if (!there) this.pushOut(f); f.hop += (this.fenceHop(f.x, f.z) - f.hop) * (1 - Math.exp(-dt * 22)); return there; };
    if (!this.calm && !(this.quiet && this.over)) { // raid: inside, behind the hall
      if (f.tree) { f.tree.by = null; f.tree = null; } f.st = 'hide';
      if (go(-2.6 - nr * 0.9, 4.4)) f.face = Math.PI;
      return;
    }
    if (j.job === 'saw') { // turns the wood somebody brought into planks
      f.st = 'saw'; if (!go(j.x + (i ? 1.5 : 0), j.z)) return;
      const S = WORKS.saw; f.moving = false; f.face = Math.PI;
      if (j.in.n < S.wood || j.out.n >= S.room) { f.t = 0; return; }
      f.t += dt; j.busy = 0.3; f.atk = 0.5 + 0.5 * Math.sin(f.t * 14);
      if (f.t >= S.every) { f.t = 0; j.in.n -= S.wood; j.out.n++; this.emit('saw', { x: j.x, z: j.z }); this.emit('haul', { good: 'planks', n: 1, from: [j.x, 1, j.z - 1], to: [j.out.x, 0.4, j.out.z] }); }
      return;
    }
    if (f.st === 'hide') f.st = f.load ? 'back' : 'go';
    if (f.st === 'go') {
      if (p.n + W.load > WORKS.yard) { if (go(p.x + 1.7, p.z - 0.6 - i)) f.moving = false; return; } // no room for more
      if (!f.tree || f.tree.n <= 0) {
        if (f.tree) f.tree.by = null;
        f.tree = this.trees.filter((t) => t.n > 0 && !t.by).sort((a, b) => hyp(a.x - p.x, a.z - p.z) - hyp(b.x - p.x, b.z - p.z))[0] || null;
        if (!f.tree) { f.moving = false; return; } f.tree.by = f;
      }
      if (go(f.tree.x, f.tree.z + 1.1)) { f.st = 'chop'; f.t = 0; }
    } else if (f.st === 'chop') {
      f.moving = false; f.face = Math.PI; f.t += dt;
      if (!f.tree || f.tree.n <= 0) { f.st = f.load ? 'back' : 'go'; return; }
      if (f.t >= W.chop) { f.t -= W.chop; f.atk = 1; f.load++; this.fell(f.tree); if (f.load >= W.load) { f.tree.by = null; f.tree = null; f.st = 'back'; } }
    } else if (go(p.x + 1.2, p.z - 0.8)) {
      const n = Math.min(f.load, WORKS.yard - p.n); p.n += n; f.load = 0; f.st = 'go';
      if (n) this.emit('haul', { good: 'wood', n, from: [f.x, 1.2, f.z], to: [p.x, 0.4, p.z] });
    }
  }
  fell(t) {
    t.n--; t.hit = 0; this.emit('chop', { x: t.x, z: t.z, down: t.n <= 0 });
    if (t.n <= 0) t.t = WORKS.regrow * (0.8 + this.rand() * 0.4);
  }

  // ------------------------------------------------------------ goods
  stepEconomy(dt) {
    super.stepEconomy(dt);
    for (const t of this.trees) { t.hit += dt; if (t.n <= 0 && (t.t -= dt) <= 0) t.n = WORKS.tree; }
    for (const l of this.loot) l.t += dt;
    const mill = this.mill; if (mill) mill.busy = Math.max(0, mill.busy - dt);
    const h = this.hero, G = h.goods, near = (o, r) => hyp(o.x - h.x, o.z - h.z) < r;
    if (h.down <= 0 && !this.over) {
      this.loot = this.loot.filter((l) => {
        if (l.t < 0.5 || !this.takes(l.good) || !near(l, LOOT)) return true;
        G[l.good]++; this.emit('haul', { good: l.good, n: 1, from: [l.x, 0.3, l.z], to: null }); return false;
      });
      h.move -= dt;
      if (h.move <= 0) {
        h.move = WORKS.move;
        const y = this.yard?.pile, c = Object.values(this.counters).find((q) => near(q.stand, REACH) && G[q.good] > 0 && q.stock < WORKS.stock);
        if (c) { G[c.good]--; c.stock++; this.emit('haul', { good: c.good, n: 1, from: null, to: [c.x, 1.2, c.z] }); }
        else if (mill && G.wood > 0 && mill.in.n < WORKS.saw.room && near(mill.in, REACH)) { G.wood--; mill.in.n++; this.emit('haul', { good: 'wood', n: 1, from: null, to: [mill.in.x, 0.5, mill.in.z] }); }
        else if (mill && mill.out.n > 0 && this.room > 0 && near(mill.out, REACH)) { mill.out.n--; G.planks++; this.emit('haul', { good: 'planks', n: 1, from: [mill.out.x, 0.5, mill.out.z], to: null }); }
        else if (y && y.n > 0 && this.room > 0 && near(y, REACH + 0.2)) { y.n--; G.wood++; this.emit('haul', { good: 'wood', n: 1, from: [y.x, 0.5, y.z], to: null }); }
      }
      this.payGoods(dt);
      // the axe swings by itself next to a tree, also during a raid, as long as no enemy is close
      const safe = this.weapon.range + WORKS.safe, alone = !this.enemies.some((e) => !e.dead && hyp(e.x - h.x, e.z - h.z) < safe);
      const tree = this.room > 0 && alone ? this.trees.reduce((a, t) => { const d = hyp(t.x - h.x, t.z - h.z); return t.n > 0 && d < REACH && d < (a ? a.d : 9) ? { t, d } : a; }, null)?.t : null;
      if (tree !== h.tree) h.chop = 0; h.tree = tree;
      if (tree) {
        if (!h.moving) h.face = Math.atan2(tree.x - h.x, tree.z - h.z);
        h.chop += dt;
        if (h.chop >= WORKS.chop) { h.chop = 0; h.atk = 1; G.wood++; this.fell(tree); this.emit('haul', { good: 'wood', n: 1, from: [tree.x, 1, tree.z], to: null }); }
      }
    }
    for (const c of Object.values(this.counters)) this.stepCounter(c, dt);
    this.stepFolk(dt);
  }
  payGoods(dt) {
    const h = this.hero, G = h.goods;
    for (const p of this.pads) {
      if (!p.on || !p.good) continue;
      if (hyp(p.x - h.x, p.z - h.z) >= 1.6) { p.stand = 0; p.flow = 0; continue; }
      p.stand += dt; if (p.stand < 0.16 || !G[p.good]) continue;
      p.flow = (p.flow || 0) + 16 * dt;
      const n = Math.min(G[p.good], p.cost - p.paid, Math.floor(p.flow)); if (n <= 0) continue;
      p.flow -= n; p.paid += n; G[p.good] -= n;
      this.emit('haul', { good: p.good, n, from: null, to: [p.x, 0.2, p.z] }); this.emit('pay', { pad: p, n });
      if (p.paid >= p.cost) { this.complete(p); break; }
    }
  }
  kill(e, src) {
    super.kill(e, src);
    const drop = Array(e.d.meat || 0).fill('meat'); if (e.bag) drop.push(...Array(e.bag.n).fill(e.bag.good)); // a thief drops what it took
    for (const good of drop) { const a = this.rand() * 6.28, r = 0.5 + this.rand() * (0.7 + e.d.r); this.loot.push({ id: this.uid++, good, x: e.x + Math.cos(a) * r, z: e.z + Math.sin(a) * r, fx: e.x, fz: e.z, t: 0 }); }
  }

  // ------------------------------------------------------------ customers
  slot(c, i) { return [c.x, c.z + 1.5 + i * 1.15]; }
  stepCounter(c, dt) {
    const h = this.hero;
    if (this.calm && !this.met) {
      c.next -= dt;
      if (c.next <= 0) { c.next = WORKS.every * (0.7 + this.rand() * 0.6); if (c.q.length < WORKS.queue && this.waveT > WORKS.horn + 5) this.arrive(c); }
    }
    const f = c.q[0], byHero = h.down <= 0 && hyp(c.stand.x - h.x, c.stand.z - h.z) < REACH + 0.5;
    if (c.seller) c.seller.atk = Math.max(0, c.seller.atk - dt * 4);
    if (!f || f.st !== 'wait' || c.stock < f.want || !(c.seller || byHero)) { c.serve = 0; return; }
    c.serve += dt; if (c.serve < WORKS.serve) return;
    c.serve = 0; c.stock -= f.want; c.q.shift(); if (c.seller) c.seller.atk = 1;
    const sum = f.want * GOODS[c.good].sell, parts = Math.min(4, sum);
    for (let i = 0; i < parts; i++) this.dropCoin(c.x + (this.rand() - 0.5) * 2.2, c.z - 1.3 - this.rand() * 0.7, Math.floor(sum / parts) + (i < sum % parts ? 1 : 0), c.x, c.z);
    this.sold += f.want; f.got = f.want; this.leave(f, c);
    this.emit('sale', { good: c.good, n: f.want, coins: sum, x: c.x, z: c.z });
    if (this.level.goal.sell && this.sold >= this.goal) this.reach();
  }
  arrive(c) {
    const lane = this.layout.lanes[0], s = lane.nearest(1, 25).s, p = lane.at(s, {}), [a, b] = WORKS.want;
    const f = { id: this.uid++, c, good: c.good, want: a + Math.floor(this.rand() * (b - a + 1)), got: 0, st: 'come', s, x: p.x, z: p.z, off: (this.rand() - 0.5) * 1.4, left: WORKS.wait, look: Math.floor(this.rand() * 4), face: Math.PI, walk: this.rand() * 6, spd: 3.5 + this.rand() * 0.5, moving: true, way: [[c.x, 15.7]] };
    this.folk.push(f); c.q.push(f);
  }
  leave(f, c, cross) { f.st = 'go'; f.cross = !!cross; f.way = [[c.x + 2.1, Math.max(f.z, c.z + 1.8)], [c.x + 2.1, 14.6], [-0.8, 15.2]]; f.s = this.layout.lanes[0].nearest(-0.8, 15.2).s; }
  stepFolk(dt) {
    const lane = this.layout.lanes[0], gate = lane.nearest(-0.8, 15.4).s, P = {};
    const road = (f, dir) => { f.s += dir * f.spd * dt; lane.at(f.s, P); return this.walk(f, P.x - P.dz * f.off, P.z + P.dx * f.off, f.spd * 1.3, dt); };
    this.folk = this.folk.filter((f) => {
      const c = f.c;
      if (f.st === 'go') {
        if (f.way.length) { if (this.walk(f, ...f.way[0], f.spd * (f.cross ? 1.35 : 1), dt)) f.way.shift(); return true; }
        road(f, -1); return f.z < 31;
      }
      const i = c.q.indexOf(f);
      if (f.st === 'come') {
        if (f.s < gate) { road(f, 1); return true; }
        if (f.way.length) { if (this.walk(f, ...f.way[0], f.spd, dt)) f.way.shift(); return true; }
      }
      if (!this.walk(f, ...this.slot(c, i), f.spd, dt)) return true;
      f.st = 'wait'; f.moving = false; f.face = Math.PI; f.left -= dt;
      if (f.left <= 0) { c.q.splice(i, 1); this.angry++; this.leave(f, c, true); this.emit('huff', { x: f.x, z: f.z }); }
      return true;
    });
  }

  // ------------------------------------------------------------ thieves
  stores() { // every pile a Packrat can steal from
    const s = Object.values(this.counters).map((c) => ({ good: c.good, x: c.x, z: c.z - 1.1, get n() { return c.stock; }, take: (n) => { c.stock -= n; } })), pile = (p, good) => s.push({ good, x: p.x, z: p.z, get n() { return p.n; }, take: (n) => { p.n -= n; } });
    if (this.yard) pile(this.yard.pile, 'wood'); if (this.mill) { pile(this.mill.in, 'wood'); pile(this.mill.out, 'planks'); }
    return s.filter((q) => q.n > 0);
  }
  stepEnemies(dt) {
    const thieves = this.enemies.filter((e) => e.d.thief); if (!thieves.length) return super.stepEnemies(dt);
    this.enemies = this.enemies.filter((e) => !e.d.thief); super.stepEnemies(dt); this.enemies.push(...thieves);
    for (const e of thieves) if (!e.dead) this.stepThief(e, dt);
  }
  stepThief(e, dt) { // in along the road, off it before the gate, over the fence, then away into the woods
    const road = this.roads[e.road], gate = this.gates.find((g) => g.live && g.on.some((o) => o.road === e.road)), edge = gate ? gate.on.find((o) => o.road === e.road).s - 17 : road.len - 24;
    e.flash = Math.max(0, e.flash - dt * 7); if (e.slowT > 0) e.slowT -= dt; else e.slow = 0;
    if (e.burnT > 0) { e.burnT -= dt; this.hurt(e, e.burn * dt, 'burn', e.burnBy, e.burnEl); if (e.dead) return; }
    const v = e.spd * (1 - e.slow) * dt * (e.bag ? 0.85 : 1), to = (x, z) => { const dx = x - e.x, dz = z - e.z, d = hyp(dx, dz) || 1, k = Math.min(d, v); e.x += (dx / d) * k; e.z += (dz / d) * k; e.dx = dx / d; e.dz = dz / d; this.pushOut(e); return d < 0.5 + v; };
    e.moving = true; e.st ||= 'in';
    if (e.st === 'in') { e.s += v; this.place(e); if (e.s >= edge) e.st = 'hunt'; }
    else if (e.st === 'hunt') {
      const s = this.stores().sort((a, b) => hyp(a.x - e.x, a.z - e.z) - hyp(b.x - e.x, b.z - e.z))[0];
      if (!s) e.st = 'flee';
      else if (hyp(s.x - e.x, s.z - e.z) < 1.5) {
        e.moving = false; e.grab = (e.grab || 0) + dt;
        if (e.grab > 0.7) { const n = Math.min(e.d.thief, s.n); s.take(n); e.bag = { good: s.good, n }; e.st = 'flee'; this.emit('steal', { x: e.x, z: e.z, good: s.good, n }); }
      } else to(s.x, s.z);
    } else {
      e.den ||= this.level.town.dens.map(([x, z]) => ({ x, z })).sort((a, b) => hyp(a.x - e.x, a.z - e.z) - hyp(b.x - e.x, b.z - e.z))[0];
      if (to(e.den.x, e.den.z)) { e.dead = true; if (e.bag) { this.taken += e.bag.n; this.emit('escape', { x: e.x, z: e.z, ...e.bag }); } }
    }
    if (e.st === 'hunt' || e.st === 'flee') e.s = road.nearest(e.x, e.z).s;
    e.face = Math.atan2(e.dx, e.dz); if (e.moving) e.walk += dt * (4 + e.spd * 2.3);
    e.hop = this.fenceHop(e.x, e.z);
  }

  // ------------------------------------------------------------ calm and raids
  canSkip() { return this.wave >= 0 && this.calm && !this.met && this.waveT > WORKS.horn + 2; }
  skipWait() {
    if (!this.canSkip()) return 0;
    const bonus = this.bonus(); this.hero.coins += bonus; this.waveT = WORKS.horn + 0.01;
    this.emit('bonus', { n: bonus }); return bonus;
  }
  bonus() { return Math.floor(this.waveT - WORKS.horn); }
  stepWaves(dt) {
    if (this.quiet) {
      const was = this.waveT; this.waveT -= dt;
      if (was > WORKS.horn && this.waveT <= WORKS.horn) { // everybody goes home, nobody is angry about it
        for (const c of Object.values(this.counters)) { for (const f of c.q) this.leave(f, c); c.q = []; }
        this.emit('alarm', { final: this.final, sides: this.sides });
      }
      if (this.waveT <= 0) this.startWave();
      return;
    }
    this.qt += dt;
    while (this.queue.length && this.queue[0].t <= this.qt) { const q = this.queue.shift(); this.spawn(q.type, q.road, 0, ENEMIES[q.type].boss ? 0 : Math.floor(this.rand() * 3)); }
    if (this.queue.length || this.enemies.length || this.hatch.length) return;
    this.quiet = true; this.waveT = this.met ? this.lastT : WORKS.calm;
    if (this.closing) { this.waveTotal = this.wave + 1; return; } // the base game calls the win
    this.done.add('raid'); this.refreshPads();
    this.emit('calm', { n: this.wave + 1 });
  }
  startWave() {
    this.wave++; this.closing = this.final; // the goal can be reached in the middle of an ordinary raid; the last one still has to come
    const lv = this.level, plan = { ...lv.raid(Math.min(this.wave, WORKS.stop - 1)) }, q = [];
    if (this.final) for (const k of Object.keys(plan)) plan[k] = Math.round(plan[k] * lv.final.grow);
    let t = 0.3, pack = 0; const ways = this.final ? this.sides.length : 1; // only the last raid comes from every side
    while (plan.wolf + plan.boar > 0) { // packs of wolves, with a boar behind most of them
      const road = pack++ % ways;
      const n = Math.min(plan.wolf, 3 + Math.floor(this.rand() * 3)); plan.wolf -= n;
      for (let i = 0; i < n; i++) { q.push({ t, road, type: 'wolf' }); t += 0.35; }
      if (plan.boar > 0) { plan.boar--; q.push({ t: t + 0.6, road, type: 'boar' }); t += 1; }
      t += (1.6 + this.rand() * 1.6) / ways;
    }
    for (let i = 0; i < (plan.packrat || 0); i++) q.push({ t: 3 + i * 5 + this.rand() * 2, road: 0, type: 'packrat' });
    const bosses = this.final ? lv.final.bosses : []; bosses.forEach((type, i) => q.push({ t: 5 + i * 12, road: i % ways, type }));
    q.sort((a, b) => a.t - b.t);
    this.queue = q; this.qt = 0; this.quiet = false;
    this.emit('raid', { n: this.wave + 1, final: this.final, boss: bosses[0] || null, bosses: bosses.length });
  }
  marks() { return { win: true, hall: this.hall.hp / this.hall.maxHp > 0.95, [this.level.star]: this.level.star === 'rats' ? this.taken === 0 : this.angry === 0 }; } // what each star is for
  stars() { return Object.values(this.marks()).filter(Boolean).length; }
  // what the next mission will start from
  snapshot() { return { done: [...this.done], coins: this.hero.coins, goods: { ...this.hero.goods }, pile: this.yard?.pile.n || 0, stock: Object.fromEntries(Object.values(this.counters).map((c) => [c.good, c.stock])), saw: this.mill ? [this.mill.in.n, this.mill.out.n] : [0, 0] }; }

  // ------------------------------------------------------------ guide arrow, and the brain of the test player
  findHint() {
    const h = this.hero, G = h.goods, D = (o) => hyp(o.x - h.x, o.z - h.z), nearest = (l) => l.reduce((a, b) => (!a || D(b) < D(a) ? b : a), null);
    if (h.down > 0) return null;
    if (!this.quiet) {
      const live = this.enemies.filter((q) => !q.dead), left = (q) => this.roads[q.road].len - q.s, e = live.find((q) => q.bag) || live.sort((a, b) => left(a) - left(b))[0];
      return e && (e.bag || left(e) < 34) ? { k: 'foe', x: e.x, z: e.z } : null;
    }
    const m = this.muster, trade = ['counter', 'seller', 'yard', 'axe', 'saw', 'saw2'], open = this.pads.filter((p) => p.on && !(this.met && trade.includes(p.act.t))).sort((a, b) => a.prio - b.prio); // before the last raid only defence is worth buying
    const job = this.party.length && this.jobs.find((j) => this.seats(j) > 0); if (job) return { k: 'post', x: job.x, z: job.z };
    const counters = Object.values(this.counters), wants = (c) => c.q.reduce((n, f) => n + f.want, 0) - c.stock;
    const busy = (good) => this.calm && this.counters[good] && wants(this.counters[good]) > 0; // customers come before the bigger wood tiles
    const mill = this.mill, poor = open.some((p) => !p.good && p.prio < 6 && h.coins < p.cost - p.paid); // something worth selling planks for
    const y = this.yard?.pile, filling = (o, r) => o && o.n > 0 && this.room > 0 && D(o) < r; // still loading at this pile
    const enough = (p) => { const n = G[p.good], left = p.cost - p.paid; return n >= Math.min(left, this.carry) || (n >= 4 && this.room <= 0) || (p.act.t === 'bridge' && n >= 4 && !filling(mill.out, REACH + 0.5)); };
    const sell = (p) => p.act.t === 'bridge' && poor && busy('planks') && p.paid > 0;
    const can = open.filter((p) => !(p.good && p.prio > 6 && busy(p.good)) && !sell(p)).find((p) => (p.good ? enough(p) : h.coins >= p.cost - p.paid));
    if (can) return { k: 'pad', x: can.x, z: can.z, pad: can };
    if (this.calm) {
      const at = (c) => ({ k: 'counter', x: c.stand.x, z: c.stand.z });
      const ready = counters.find((c) => !c.seller && c.q[0]?.st === 'wait' && c.stock >= c.q[0].want); if (ready) return at(ready);
      if (mill && !this.met && G.wood >= 4 && mill.in.n < 16 && !filling(y, REACH + 0.5) && (!h.tree || G.wood >= 8)) return { k: 'mill', x: mill.in.x, z: mill.in.z };
      const saving = (good) => open.some((p) => p.good === good && p.prio < 2); // do not sell what the sawmill still needs
      const bring = counters.filter((c) => G[c.good] > 0 && (this.room <= 0 || !saving(c.good)) && c.stock < WORKS.stock - 4 && (this.room <= 0 || G[c.good] >= Math.min(this.carry, Math.max(6, wants(c))) || (c.good === 'meat' && !this.loot.length))).sort((a, b) => wants(b) - wants(a))[0]; if (bring) return at(bring);
    }
    if (!mill && open.some((p) => p.act.t === 'saw') && this.calm && y && y.n >= 6 && this.room >= 6) return { k: 'yard', x: y.x, z: y.z }; // the sawmill is the first thing to build
    if (mill && !this.met && this.calm && this.room >= 6 && !this.coins.some((c) => D(c) < 7)) { // the bridge comes before coins and meat that lie far away
      if (mill.out.n >= Math.min(8, this.bridge.on ? this.bridge.cost - this.bridge.paid : 8)) return { k: 'planks', x: mill.out.x, z: mill.out.z };
      if (mill.in.n < 8 && y && y.n >= 6) return { k: 'yard', x: y.x, z: y.z };
    }
    const coin = nearest(this.coins); if (coin && D(coin) < 30) return { k: 'coin', x: coin.x, z: coin.z };
    if (this.takes('meat')) { const l = nearest(this.loot); if (l) return { k: 'loot', x: l.x, z: l.z }; }
    if (this.party.length) { const t = this.openPost(h.x, h.z); if (t) return { k: 'post', x: t.x, z: t.z }; }
    if (m.on && m.ready.length && !this.party.length && this.towers.some((t) => this.seats(t) > 0)) return { k: 'recruit', x: m.x, z: m.z };
    if (!this.calm) return null;
    if (mill && this.room >= 4 && mill.out.n >= Math.min(8, this.room, this.bridge.on ? this.bridge.cost - this.bridge.paid : 99)) return { k: 'planks', x: mill.out.x, z: mill.out.z };
    if (this.room > 0) {
      if (y && y.n >= Math.min(6, this.room)) return { k: 'yard', x: y.x, z: y.z };
      const t = nearest(this.trees.filter((q) => q.n > 0 && !q.by)); if (t) return { k: 'tree', x: t.x, z: t.z + 1.2 };
    }
    return null;
  }
}
