// The whole game without any drawing. The renderer reads this state and drains `events`.
// Runs in Node too, which is how the levels are balanced (see test/balance.mjs).
import { ENEMIES, TOWERS, SQUADS, RECRUITS, PARTY_MAX, WEAPONS, PERKS, FILL_EVERY, TUNE, weaponMul } from './data.js';
import { MAGES, MAGE_COST } from './data.js';
import { matchup, sides, choices, ORDER, SMALL, BIG, STRONG, PLAIN, FEED, FAT } from './elements.js';
import { buildLayout, lineDist } from './layout.js';

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hyp = Math.hypot;
const LANES = [0, -1.05, 1.05];
const ARC = ['ball', 'orb', 'ember', 'wave', 'flask']; // shots that fly in an arc and land on a spot
const RANKS = [[-0.95, 1.5], [0.95, 1.5], [0, 2.5], [-1.75, 2.7], [1.75, 2.7]]; // where the band walks: sideways, behind
const LEND_R = 2.3, CREW_R = 5, WALKER = 6; // how close to be: archer posts, and towers with nobody to work them. WALKER: speed of a recruit sent by the camp
const WALL_HP = [0, 90, 280, 700];
export const WALL_NAMES = ['Broken fence', 'Palisade', 'Heavy palisade', 'Stone wall'];

export class Game {
  constructor({ level, meta = {}, seed = 1 }) {
    this.level = level;
    this.L = level.endless ? 4 : level.power || level.id;
    this.rand = rng(seed * 7919 + level.id * 104729);
    this.layout = buildLayout(level);
    this.roads = this.layout.roads;
    const perk = (k) => (meta.perks?.[k] || 0) * PERKS[k].per;
    this.mod = { tower: 1 + perk('tower'), troop: 1 + perk('troop'), mine: 1 + perk('mine'), gate: 1 + perk('gate'), hero: 1 + perk('hero') };
    this.orders = perk('crew'); this.fillT = 0; // Standing orders: the camp keeps the archer posts full
    const wid = meta.weapon && WEAPONS[meta.weapon] ? meta.weapon : 'bow';
    this.weapon = { id: wid, ...WEAPONS[wid], mul: weaponMul(meta.weapons?.[wid] || 1) };
    this.events = [];
    this.time = 0;
    this.over = null; // 'win' | 'lose'
    this.stats = { kills: 0, coins: 0, built: 0, fed: 0 };
    this.uid = 1;

    this.hero = { x: this.layout.fx([2.6, 4.2])[0], z: this.layout.fx([2.6, 4.2])[1], vx: 0, vz: 0, face: 0, hp: 100, maxHp: 100, cd: 0, atk: 0, hurtT: 9, down: 0, hop: 0, coins: TUNE.startCoins(this.L) + perk('chest') };
    const hallHp = Math.round((320 + 30 * this.L) * this.mod.gate);
    this.hall = { x: 0, z: 0, hp: hallHp, maxHp: hallHp, hit: 0 };
    this.wallTier = 0;
    this.rings = { front: true, back: true, bailey: false, expand: false };
    this.gates = this.layout.gates.map((g) => ({ ...g, hp: 0, maxHp: 0, hit: 9, broken: false, open: 0, breach: null }));
    this.refreshGates(true);

    this.enemies = []; this.soldiers = []; this.shots = []; this.coins = [];
    this.towers = []; this.mines = []; this.camps = [];
    this.smith = 0;
    this.pile = { x: this.layout.spots.pile[0], z: this.layout.spots.pile[1], n: 0, cap: 0, on: false };
    // the hero's own archers, and the camp they come from
    this.party = []; this.heading = { x: 0, z: 1 };
    this.muster = { x: this.layout.spots.recruit[0], z: this.layout.spots.recruit[1], on: false, tier: 0, t: 0, pick: 0, ready: [] };
    this.walkers = []; // recruits on their way from the camp to an empty tower (f.to), or back again
    this.lent = 0; this.lendTo = null; this.lendT = 0; this.led = 0; // led: seconds spent with a band
    // wizard sites, one beside each road; they open one wave before that side's first elementals
    this.sites = this.layout.sites.map((s) => ({ ...s, open: false, el: null, tier: 0, n: 0, offer: '' }));
    this.spin = level.magic ? level.magic.spin ?? Math.floor(this.rand() * 60) : 0;
    this.hatch = [];
    this.homes = this.layout.homes.map(([x, z]) => ({ x, z, up: false })); // the village grows with the base
    this.blocks = []; // extra round obstacles [x, z, r], used by chapter 2
    this.done = new Set();
    this.pads = [];
    this.makePads();
    this.refreshPads();

    this.wave = -1; this.waveTotal = level.waves; this.queue = []; this.waveT = TUNE.firstWave; this.quiet = true;
    this.seen = new Set(meta.seen || []);
    this.newSeen = [];
    this.hintT = 0; this.hint = null;
  }

  emit(type, data = {}) { this.events.push({ type, ...data }); }

  // ------------------------------------------------------------ building pads
  makePads() {
    const { slots, spots } = this.layout, b = this.level.build, k = TUNE.cost(this.L);
    const has = (s) => b.squads.includes(s), roads = this.level.roads;
    const add = (id, pos, cost, act, req, prio, label, icon, excl) => {
      const c = cost <= 10 ? cost : Math.round((cost * k) / 5) * 5;
      this.pads.push({ id, x: pos[0], z: pos[1], cost: c, paid: 0, act, req: [].concat(req || []), prio, label, icon, excl, on: false, gone: false, stand: 0 });
    };
    const two = roads.includes(1);
    const at = (s) => [slots[s].x, slots[s].z];
    add('T1', at('T1'), 7, { t: 'tower', slot: 'T1' }, [], 1, 'Archer Post', 'tower');
    add('T2', at('T2'), 10, { t: 'tower', slot: 'T2' }, 'T1', 2, 'Archer Post', 'tower');
    add('M1', spots.M1, 10, { t: 'mine', i: 0 }, 'T1', 3, 'Gold Mine', 'mine');
    add('M2', spots.M2, 20, { t: 'mine', i: 1 }, 'M1', 4, 'Gold Mine', 'mine');
    add('RC', spots.recruit, 15, { t: 'recruit', tier: 1 }, 'M1', 3.5, 'Recruit Camp', 'recruit');
    add('RCb', spots.recruitUp, 120, { t: 'recruit', tier: 2 }, ['RC', b.expand ? 'EXPAND' : 'W2'], 12.5, 'Marksmen', 'recruit');
    add('RCc', spots.recruitUp, 270, { t: 'recruit', tier: 3 }, ['RCb', 'W2'], 20.5, 'Royal Guard', 'recruit');
    add('W1', spots.walls, 25, { t: 'walls', tier: 1 }, 'T2', 5, 'Palisade', 'wall');
    add('BAILEY', spots.range, 45, { t: 'bailey' }, ['W1', 'M1'], 6, 'Outer Wall', 'wall');
    if (has('sword')) {
      add('B1', spots.B1, 60, { t: 'camp', slot: 'B1', kind: 'sword' }, ['M2', 'T2'], 7, 'Barracks', 'sword');
      if (two) add('B2', spots.B2, 90, { t: 'camp', slot: 'B2', kind: 'sword' }, ['B1', 'BAILEY'], 9, 'Barracks', 'sword');
    }
    add('T3', at('T3'), 45, { t: 'tower', slot: 'T3' }, 'BAILEY', 8, 'Archer Post', 'tower');
    if (two) add('T4', at('T4'), 45, { t: 'tower', slot: 'T4' }, 'BAILEY', 8, 'Archer Post', 'tower');
    if (has('bow')) add('R1', spots.range, 95, { t: 'camp', slot: 'R1', kind: 'bow' }, ['BAILEY', 'B1'], 10, 'Archery Range', 'bow');
    add('W2', spots.walls, 120, { t: 'walls', tier: 2 }, ['BAILEY', 'T3'], 12, 'Heavy Palisade', 'wall');
    if (b.expand) {
      add('EXPAND', spots.expand, 110, { t: 'expand' }, ['BAILEY', 'M2'], 11, 'Bigger Land', 'land');
      add('MEGA', spots.mega, 140, { t: 'mega' }, 'EXPAND', 11.5, 'Great Mine', 'mine');
      add('W3', spots.walls, 300, { t: 'walls', tier: 3 }, ['W2', 'MEGA'], 20, 'Stone Wall', 'wall');
    } else add('W3', spots.walls, 260, { t: 'walls', tier: 3 }, 'W2', 20, 'Stone Wall', 'wall');
    if (b.smith) {
      add('S1', spots.smith, 90, { t: 'smith', tier: 1 }, 'EXPAND', 13, 'Smithy', 'anvil');
      add('S2', spots.smithUp, 170, { t: 'smith', tier: 2 }, 'S1', 16, 'Sharper weapon', 'anvil');
      add('S3', spots.smithUp, 320, { t: 'smith', tier: 3 }, 'S2', 22, 'Master weapon', 'anvil');
    }
    if (has('sword')) {
      const gate = b.expand ? 'EXPAND' : 'W2';
      add('B1b', spots.B1up, 130, { t: 'campUp', slot: 'B1' }, ['B1', gate], 14, 'Veterans', 'sword');
      add('B1c', spots.B1up, 280, { t: 'campUp', slot: 'B1' }, ['B1b', 'W2'], 21, 'Knights', 'sword');
      if (two) {
        add('B2b', spots.B2up, 130, { t: 'campUp', slot: 'B2' }, ['B2', gate], 15, 'Veterans', 'sword');
        add('B2c', spots.B2up, 280, { t: 'campUp', slot: 'B2' }, ['B2b', 'W2'], 21, 'Knights', 'sword');
      }
    }
    if (has('bow')) add('R1b', spots.rangeUp, 200, { t: 'campUp', slot: 'R1' }, ['R1', 'W2'], 17, 'Rangers', 'bow');
    if (has('cav') && b.expand) {
      add('C1', spots.stable, 180, { t: 'camp', slot: 'C1', kind: 'cav' }, 'EXPAND', 13.5, 'Stable', 'horse');
      add('C1b', spots.stableUp, 340, { t: 'campUp', slot: 'C1' }, ['C1', 'MEGA'], 23, 'Royal Cavalry', 'horse');
    }
    // towers that guard the later roads, plus flank towers on the outer wall
    const first = { T7: 30, T8: 30, T9: 40, T10: 40 };
    for (const [s, c] of Object.entries(first)) if (slots[s]) add(s, at(s), c, { t: 'tower', slot: s }, s === 'T7' || s === 'T9' ? 'T2' : { T8: 'T7', T10: 'T9' }[s], 5.5, 'Archer Post', 'tower');
    add('T5', at('T5'), 70, { t: 'tower', slot: 'T5' }, ['T3', 'W2'], 18, 'Archer Post', 'tower');
    if (two) add('T6', at('T6'), 70, { t: 'tower', slot: 'T6' }, ['T4', 'W2'], 18, 'Archer Post', 'tower');
    // tower upgrades: archer 2, then a choice, then the final tier
    const br = b.branches;
    Object.keys(slots).forEach((s, i) => {
      const sl = slots[s];
      if (!this.pads.some((p) => p.id === s)) return;
      const outer = ['T3', 'T4', 'T5', 'T6'].includes(s);
      add(s + 'u', sl.up, 50, { t: 'towerUp', slot: s, kind: 'archer2' }, [s, 'BAILEY', ...(outer ? ['W2'] : [])], outer ? 17 : 10.5, 'Archer Tower', 'tower');
      if (br.length < 2) return;
      const opts = [br[i % br.length], br[(i + 1) % br.length]];
      opts.forEach((kind, j) => {
        const q = j ? 1.55 : -1.55, pos = [sl.up[0] + sl.fan[0] * q, sl.up[1] + sl.fan[1] * q];
        add(`${s}-${kind}`, pos, 110, { t: 'towerUp', slot: s, kind: kind + '3' }, [s + 'u', 'EXPAND', 'RC'], outer ? 19 : 11.8, TOWERS[kind + '3'].name, kind === 'archer' ? 'tower' : kind, s + 'x');
        add(`${s}-${kind}4`, sl.up, 260, { t: 'towerUp', slot: s, kind: kind + '4' }, [`${s}-${kind}`, 'W2'], outer ? 24 : 18.5, TOWERS[kind + '4'].name, kind === 'archer' ? 'tower' : kind);
      });
    });
  }

  refreshPads() {
    for (const p of this.pads) {
      if (p.on || p.gone) continue;
      if (p.req.every((r) => this.done.has(r))) {
        p.on = true;
        this.emit('pad', { pad: p });
      }
    }
  }

  complete(p) {
    p.on = false; p.gone = true;
    this.done.add(p.id);
    this.stats.built++;
    if (p.excl) {
      for (const q of this.pads) {
        if (q !== p && q.excl === p.excl && !q.gone) {
          if (q.paid) this.hero.coins += q.paid; // give back anything paid into the other choice
          q.on = false; q.gone = true;
          this.emit('padGone', { pad: q });
        }
      }
    }
    const a = p.act, { slots, spots } = this.layout;
    if (a.t === 'tower') {
      const s = slots[a.slot], t = { slot: a.slot, x: s.x, z: s.z, men: [], lent: 0, frozen: 0, atk: 0 };
      this.towers.push(t); this.setTower(t, 'archer1');
    } else if (a.t === 'towerUp') this.setTower(this.towers.find((t) => t.slot === a.slot), a.kind);
    else if (a.t === 'mine' || a.t === 'mega') {
      const pos = a.t === 'mega' ? spots.mega : a.i ? spots.M2 : spots.M1;
      this.mines.push({ x: pos[0], z: pos[1], mega: a.t === 'mega', rate: a.t === 'mega' ? TUNE.mega : TUNE.mine, acc: 0, n: this.mines.length });
      this.pile.on = true;
      this.pile.cap += a.t === 'mega' ? 180 : 50;
    } else if (a.t === 'walls') { this.wallTier = a.tier; this.refreshGates(); }
    else if (a.t === 'bailey') { this.rings.bailey = true; this.refreshGates(); }
    else if (a.t === 'expand') { this.rings.expand = true; this.rings.back = false; this.refreshGates(); }
    else if (a.t === 'camp') {
      const pos = { B1: spots.B1, B2: spots.B2, R1: spots.range, C1: spots.stable }[a.slot];
      const kinds = this.level.roads, idx = (k) => kinds.indexOf(k);
      const roads = { B1: [1, 2, 0], B2: [0, 3], R1: [0, 1], C1: [0, 1, 2, 3] }[a.slot].map(idx).filter((i) => i >= 0);
      // on one- and two-road maps the first barracks should not split itself three ways
      const mine = a.slot === 'B1' ? (idx(1) >= 0 ? [idx(1), idx(2)].filter((i) => i >= 0) : [idx(0)]) : roads;
      this.camps.push({ slot: a.slot, kind: a.kind, tier: 1, x: pos[0], z: pos[1], roads: mine, t: 0.4, def: SQUADS[a.kind + '1'] });
    } else if (a.t === 'campUp') {
      const c = this.camps.find((q) => q.slot === a.slot);
      c.tier++; c.def = SQUADS[c.kind + c.tier];
    } else if (a.t === 'smith') this.smith = a.tier;
    else if (a.t === 'mage') this.raiseMage(this.sites.find((s) => s.id === a.site), a.el);
    else if (a.t === 'recruit') {
      const m = this.muster, d = RECRUITS[a.tier];
      if (!m.on) { m.on = true; m.t = 0.5; }
      m.tier = a.tier;
      for (const f of [...this.party, ...m.ready, ...this.walkers]) { f.d = d; f.maxHp = f.hp = d.hp * this.mod.troop; }
    }
    this.emit('build', { pad: p, act: a, x: p.x, z: p.z });
    if (a.t === 'mage' || a.t === 'towerUp') { // whoever pays for a tower stands by it, so a follower can climb straight up
      const t = this.towers.find((q) => q.slot === (a.slot || a.site));
      if (this.idle(t) && this.party.length && hyp(t.x - this.hero.x, t.z - this.hero.z) < 6.5) this.lend(t);
    }
    if (a.t === 'mage') this.sitePads(this.sites.find((s) => s.id === a.site));
    const home = this.stats.built % 3 === 0 && this.homes.find((k) => !k.up);
    if (home) { home.up = true; this.emit('home', { home }); }
    this.refreshPads();
    this.hintT = 0;
  }

  setTower(t, kind) {
    const old = t.men;
    t.kind = kind; t.def = TOWERS[kind];
    const crew = this.needsCrew(t);
    if (crew && t.lent > 1) this.release(t, 1); // one of yours stays to work it, the others climb back down
    t.men = Array.from({ length: Math.max(1, t.def.men + (crew ? 0 : t.lent)) }, (_, i) => ({ cd: (i + 1) * 0.17, atk: 0, face: old[i]?.face ?? Math.atan2(t.x, t.z) }));
  }

  // ------------------------------------------------------------ wizard sites
  sidesAt(w) { return sides(this.level, w, this.spin); }
  // now: elements still walking or about to walk down this road, null once the last one is dead. next: what the coming wave brings.
  foesOf(road) {
    const now = new Set();
    for (const e of this.enemies) if (!e.dead && e.el && e.road === road && !e.d.boss) now.add(e.el);
    for (const q of this.queue) if (q.road === road && ENEMIES[q.type].el) now.add(ENEMIES[q.type].el);
    return { now: now.size ? ORDER.filter((el) => now.has(el)) : null, next: this.sidesAt(this.wave + 1)[road] };
  }
  openSites() {
    const next = this.sidesAt(this.wave + 1), was = this.sidesAt(this.wave);
    for (const s of this.sites) {
      const els = next[s.road];
      if (els && els.join() !== was[s.road]?.join()) this.emit('omen', { road: s.road, x: s.x, z: s.z, els });
      if (els) s.open = true;
      if (s.open && s.offer !== choices(this.level, this.wave + 1).join()) this.sitePads(s);
    }
  }
  sitePads(s) {
    // the tile of the element you own becomes its upgrade, the others become a change of element
    const k = TUNE.cost(this.L), els = choices(this.level, Math.max(this.wave + 1, 0));
    s.offer = els.join(); s.n++;
    this.pads = this.pads.filter((p) => { if (p.act.site !== s.id) return true; if (!p.gone) { this.hero.coins += p.paid; this.emit('padGone', { pad: p }); } return false; });
    els.forEach((el, i) => {
      const own = s.el === el;
      if (own && s.tier >= 3) return;
      const cost = !s.el ? MAGE_COST.build : own ? MAGE_COST.up[s.tier] : MAGE_COST.swap * s.tier;
      const pad = { id: `${s.id}-${el}-${s.n}`, x: s.ring[i][0], z: s.ring[i][1], cost: Math.round((cost * k) / 5) * 5, paid: 0, act: { t: 'mage', site: s.id, el, own, swap: !!s.el && !own }, req: [], wait: hyp(s.ring[i][0] - this.hero.x, s.ring[i][1] - this.hero.z) < 1.8, prio: !s.el ? 5.5 : own ? [0, 9.2, 14][s.tier] : 5.6, label: own ? TOWERS[el + (s.tier + 1)].name : s.el ? `Change to ${MAGES[el].name}` : MAGES[el].name, icon: el, el, still: true, on: true, gone: false, stand: 0 };
      this.pads.push(pad); this.emit('pad', { pad });
    });
  }
  raiseMage(s, el) {
    if (s.el === el) s.tier++; else { s.el = el; s.tier = Math.max(1, s.tier); }
    let t = this.towers.find((q) => q.slot === s.id);
    if (!t) { t = { slot: s.id, x: s.x, z: s.z, men: [], lent: 0, frozen: 0, atk: 0, site: s }; this.towers.push(t); }
    this.setTower(t, el + s.tier);
  }

  // ------------------------------------------------------------ the hero's band
  recruit(x, z) {
    const d = RECRUITS[this.muster.tier], hp = d.hp * this.mod.troop;
    return { id: this.uid++, d, x, z, hp, maxHp: hp, cd: 0.4, atk: 0, flash: 0, calm: 9, face: 0, walk: this.rand() * 6, hop: 0, moving: false };
  }
  needsCrew(t) { return t.def.base !== 'archer'; }
  idle(t) { return this.needsCrew(t) && !t.lent; }
  seats(t) { return this.needsCrew(t) ? (t.lent ? 0 : 1) : t.def.seats - t.men.length; }
  openPost(x, z, r = Infinity) { // nearest tower with room; ones that cannot fire yet come first
    let best = null, bs = Infinity;
    for (const t of this.towers) {
      const d = hyp(t.x - x, t.z - z), idle = this.idle(t), s = d + (idle ? 0 : 1000);
      if (this.seats(t) > 0 && d < r && s < bs) { bs = s; best = t; }
    }
    return best;
  }
  trains() { return this.muster.ready.length < PARTY_MAX; }
  sent(t) { return this.walkers.some((f) => f.to === t); }
  lend(t, f) { // f: a recruit from the camp. Without one, the nearest follower goes.
    if (!f) {
      f = this.party.reduce((a, b) => (hyp(b.x - t.x, b.z - t.z) < hyp(a.x - t.x, a.z - t.z) ? b : a));
      this.party.splice(this.party.indexOf(f), 1); this.lent++;
    }
    if (this.needsCrew(t)) Object.assign(t.men[0], { cd: 0.3, climb: 0, fx: f.x, fz: f.z });
    else t.men.push({ cd: 0.3, atk: 0, face: f.face, climb: 0, fx: f.x, fz: f.z });
    t.lent++;
    this.emit('lend', { x: t.x, z: t.z, tower: t, left: this.party.length });
  }
  release(t, keep = 0) { // back to the hero, or to the camp when the band is full
    for (; t.lent > keep; t.lent--) {
      const a = t.lent * 2.1, f = this.recruit(t.x + Math.sin(a) * 1.2, t.z + Math.cos(a) * 1.2);
      (this.party.length < PARTY_MAX ? this.party : this.muster.ready).push(f);
    }
  }
  stepParty(dt) {
    const h = this.hero, m = this.muster, up = h.down <= 0;
    if (!m.on) return;
    if (this.party.length) this.led += dt;
    const d = RECRUITS[m.tier];
    const walk = (f, x, z, v) => {
      const dx = x - f.x, dz = z - f.z, q = hyp(dx, dz), s = Math.min(q * 7, v);
      f.moving = s > 0.7;
      if (q > 0.02) { f.x += (dx / q) * s * dt; f.z += (dz / q) * s * dt; }
      if (f.moving) { f.face = Math.atan2(dx, dz); f.walk += dt * 11; }
    };
    // the camp trains one at a time and keeps a few waiting
    if (!this.over && this.trains()) {
      m.t -= dt;
      if (m.t <= 0) { m.t = d.every; const [x, z] = this.layout.spots.tent; const f = this.recruit(x, z + 0.9); m.ready.push(f); this.emit('recruit', { x: f.x, z: f.z - 1.4 }); }
    }
    m.ready.forEach((f, i) => {
      const a = -0.5 + (i % 6) * 0.62;
      const [ox, oz] = this.layout.fx([Math.cos(a) * 1.35, Math.sin(a) * 1.35]); walk(f, m.x + ox, m.z + oz, 5);
      if (!f.moving) f.face = Math.atan2(h.x - f.x, h.z - f.z);
    });
    // stand in the camp to take them along
    if (up && !this.over && m.ready.length && this.party.length < PARTY_MAX && hyp(m.x - h.x, m.z - h.z) < LEND_R) {
      m.pick -= dt;
      if (m.pick <= 0) { m.pick = 0.2; this.party.push(m.ready.shift()); this.emit('join', { x: m.x, z: m.z, n: this.party.length }); }
    } else m.pick = 0.12;
    // a tower with nobody to work it takes a follower as soon as one is near, even while you walk or stand on a tile
    if (up && !this.over) for (const t of this.towers) if (this.party.length && this.idle(t) && hyp(t.x - h.x, t.z - h.z) < CREW_R) this.lend(t);
    // the camp sends one of its own to every tower that is still empty. Monsters leave him alone.
    if (!this.over) for (const t of this.towers) if (this.idle(t) && !this.sent(t)) {
      let f = this.walkers.find((q) => !q.to);
      if (!f && m.ready.length) this.walkers.push(f = m.ready.shift());
      if (f) f.to = t;
    }
    if (this.orders && !this.over) { // with Standing orders it also fills the free places on archer posts, the emptiest post first
      this.fillT -= dt;
      if (this.fillT <= 0 && m.ready.length) {
        const free = (t) => (this.needsCrew(t) ? 0 : this.seats(t) - this.walkers.filter((f) => f.to === t).length);
        const t = this.towers.reduce((a, b) => (free(b) > (a ? free(a) : 0) ? b : a), null);
        if (t) { const f = m.ready.shift(); f.to = t; this.walkers.push(f); this.fillT = FILL_EVERY(this.orders); }
      }
    }
    this.walkers = this.walkers.filter((f) => {
      if (f.to && this.seats(f.to) <= 0) f.to = null; // someone else was faster: back to the camp
      const { x, z } = f.to || m;
      walk(f, x, z, WALKER); this.pushOut(f);
      f.hop += (this.fenceHop(f.x, f.z) - f.hop) * (1 - Math.exp(-dt * 22));
      if (hyp(x - f.x, z - f.z) > 1.7) return true;
      if (f.to) this.lend(f.to, f); else { f.hop = 0; m.ready.push(f); }
      return false;
    });
    // stand still by an archer post to lend them, one after another
    const post = up && !this.over && !h.moving && this.party.length && !this.pads.some((p) => p.on && p.stand > 0) ? this.openPost(h.x, h.z, LEND_R) : null;
    if (post && post === this.lendTo) { this.lendT -= dt; if (this.lendT <= 0) { this.lendT = 0.45; this.lend(post); } } else { this.lendTo = post; this.lendT = 0.6; }
    // the rest keep up with the hero and shoot whatever comes near
    if (h.moving) { const k = 1 - Math.exp(-dt * 6), v = hyp(h.vx, h.vz) || 1; this.heading.x += (h.vx / v - this.heading.x) * k; this.heading.z += (h.vz / v - this.heading.z) * k; }
    const l = hyp(this.heading.x, this.heading.z) || 1, fx = this.heading.x / l, fz = this.heading.z / l;
    this.party.forEach((f, i) => {
      const [side, back] = RANKS[i], tx = up ? h.x + fz * side - fx * back : f.x, tz = up ? h.z - fx * side - fz * back : f.z;
      const far = hyp(tx - f.x, tz - f.z);
      walk(f, tx, tz, 7.2 * this.mod.hero * (far > 9 ? 2 : 1.25));
      this.pushOut(f);
      f.hop += (this.fenceHop(f.x, f.z) - f.hop) * (1 - Math.exp(-dt * 22));
      f.flash = Math.max(0, f.flash - dt * 7); f.atk = Math.max(0, f.atk - dt * 4); f.cd -= dt; f.calm += dt;
      if (f.calm > 3) f.hp = Math.min(f.maxHp, f.hp + f.maxHp * 0.12 * dt);
      const e = this.target(f.x, f.z, f.d.range);
      if (!e) return;
      f.face = Math.atan2(e.x - f.x, e.z - f.z);
      if (f.cd <= 0) { f.cd = f.d.cd * (0.92 + this.rand() * 0.16); f.atk = 1; this.fire({ shot: 'arrow' }, f.x, 1 + f.hop, f.z, e, f.d.dmg * this.mod.troop, 'squad'); }
    });
  }

  refreshGates(first) {
    const max = Math.round(((WALL_HP[this.wallTier] || 45) * this.mod.gate) * (1 + 0.06 * (this.L - 1)));
    for (const g of this.gates) {
      const live = this.rings[g.ring];
      const fresh = live && !g.live;
      g.live = live;
      if (!live) continue;
      if (fresh || first || g.maxHp !== max) { g.maxHp = max; g.hp = max; g.broken = false; g.breach = null; }
    }
    this.emit('walls');
  }

  // ------------------------------------------------------------ waves
  startWave() {
    this.wave++;
    const w = this.wave, lv = this.level, q = [];
    const isLast = w === this.waveTotal - 1;
    let budget = TUNE.budget(this.L, w) * (lv.hard || 1);
    const pool = Object.keys(lv.pool).filter((k) => lv.pool[k] <= w);
    const open = lv.roadFrom.map((from, i) => (from <= w ? i : -1)).filter((i) => i >= 0);
    const fresh = pool.filter((k) => lv.pool[k] === w && w > 0);
    const share = budget / open.length, magic = this.sidesAt(w);
    for (const road of open) {
      const own = magic[road] ? share * (lv.magic.share || 0.5) : 0;
      if (own) this.queueMagic(q, road, magic[road], own, w - lv.magic.from);
      let left = share - own, t = 0.2 + this.rand() * 0.8, guard = 0, showcase = fresh.slice();
      while (left > 0.6 && guard++ < 40) {
        let type = showcase.length ? showcase.shift() : pool[Math.floor(this.rand() * pool.length)];
        if (this.rand() < 0.34) type = 'grunt'; // raiders fill the gaps between specials
        const d = ENEMIES[type];
        if (d.threat > left * 1.35 && type !== 'grunt') { if (guard > 25) type = 'grunt'; else continue; }
        const th = ENEMIES[type].threat;
        const most = Math.max(1, Math.floor(left / th));
        const size = type === 'grunt' ? 4 + Math.floor(this.rand() * 4) : type === 'runner' ? 3 + Math.floor(this.rand() * 3) : th > 4.5 ? 1 : 1 + Math.floor(this.rand() * 3);
        const n = Math.min(size, most);
        const gap = Math.max(0.3, (ENEMIES[type].r * 2 + 0.35) / ENEMIES[type].spd);
        for (let i = 0; i < n; i++) { q.push({ t, road, type }); t += gap; }
        left -= n * th;
        t += 0.5 + this.rand() * 1.3;
      }
    }
    const boss = lv.boss && isLast ? lv.boss : lv.endless && w % 10 === 9 ? ['warlord', 'baron', 'khan', 'king'][Math.floor(w / 10) % 4] : null;
    if (boss) q.push({ t: 3, road: open[Math.floor(this.rand() * open.length)], type: boss });
    const br = lv.breakers;
    if (br && w >= br.from && (w - br.from) % br.every === 0) { // a different side each, a little apart
      const at = open.slice(); for (let i = at.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [at[i], at[j]] = [at[j], at[i]]; }
      const n = br.n + (lv.endless ? Math.floor(w / 15) : 0);
      for (let i = 0; i < n; i++) q.push({ t: 4 + i * 9 + this.rand() * 3, road: at[i % at.length], type: 'breaker' });
    }
    q.sort((a, b) => a.t - b.t);
    this.queue = q; this.qt = 0; this.quiet = false;
    this.openSites();
    this.emit('wave', { n: w + 1, total: this.waveTotal, boss, opened: lv.roadFrom.map((f, i) => (f === w && w > 0 ? i : -1)).filter((i) => i >= 0) });
  }

  queueMagic(q, road, els, budget, age) { // packs of elementals; the big ones join from the third elemental wave
    els.forEach((el, j) => {
      let left = budget * (els.length === 1 ? 1 : j ? 0.4 : 0.6), t = 1 + j * 2 + this.rand() * 2, guard = 0;
      while (left > 1 && guard++ < 30) {
        const big = age >= 2 && left > ENEMIES[BIG[el]].threat && this.rand() < 0.4, type = big ? BIG[el] : SMALL[el], d = ENEMIES[type];
        const n = big ? 1 : Math.max(1, Math.min(2 + Math.floor(this.rand() * 4), Math.floor(left / d.threat)));
        for (let i = 0; i < n; i++) { q.push({ t, road, type }); t += Math.max(0.35, (d.r * 2 + 0.4) / d.spd); }
        left -= n * d.threat; t += 1.2 + this.rand() * 2.4;
      }
    });
  }

  skipWait() { // "call next wave" button: pays a small bonus for the seconds given up
    if (!this.canSkip()) return 0;
    const bonus = Math.max(1, Math.round(this.waveT * (1 + this.L * 0.25)));
    this.hero.coins += bonus; this.waveT = 0;
    this.emit('bonus', { n: bonus });
    return bonus;
  }
  canSkip() { return !this.over && this.quiet && this.waveT > 1.5 && this.wave + 1 < this.waveTotal && this.wave >= 0; }

  spawn(type, road, s = 0, lane = 0) {
    const d = ENEMIES[type], hpK = TUNE.enemyHp(this.L, Math.max(0, this.wave)) * (this.level.endless ? Math.pow(TUNE.endlessHp, this.wave) : 1);
    const hp = Math.round(d.hp * hpK);
    const e = {
      id: this.uid++, type, d, road, s, lane, off: LANES[lane], hp, maxHp: hp, shield: Math.round((d.shield || 0) * hpK), maxShield: Math.round((d.shield || 0) * hpK),
      dmg: d.dmg * TUNE.enemyDmg(this.L) * (this.level.endless ? Math.pow(TUNE.endlessDmg, Math.max(0, this.wave)) : 1), spd: d.spd * (0.95 + this.rand() * 0.1), cd: 0.3, atk: 0, flash: 0, slowT: 0, slow: 0, burnT: 0, burn: 0, sk: 4, x: 0, z: 0, face: 0, walk: this.rand() * 6, moving: true,
      el: d.el || null, fedT: 0, weakT: 0,
    };
    if (d.shift) { e.els = choices(this.level, this.wave); e.el = e.els[0]; e.shiftT = d.shift; }
    if (d.fuse) { e.fuse = 0; this.markWall(e); }
    this.place(e);
    this.enemies.push(e);
    if (!d.quiet && !this.seen.has(type)) { this.seen.add(type); this.newSeen.push(type); this.emit('newEnemy', { enemy: type }); }
    return e;
  }
  nextWall(e) { // the outermost wall ahead of him that still stands
    let best = null, bs = Infinity;
    for (const g of this.gates) { const o = g.live && !g.breach && g.holes.length && g.on.find((q) => q.road === e.road); if (o && o.s > e.s && o.s < bs) { bs = o.s; best = g; } }
    return best;
  }
  markWall(e) {
    const g = this.nextWall(e); e.mark = null; e.fuse = 0;
    if (!g) return;
    const h = g.holes[Math.floor(this.rand() * g.holes.length)], o = h.on.find((q) => q.road === e.road);
    e.mark = { gate: g, x: h.x, z: h.z, s: o.s, off: o.off, hole: h };
    this.emit('breaker', { foe: e, x: h.x, z: h.z });
  }
  // seconds until his bomb goes off
  breakIn(e) { return e.mark ? Math.max(0, e.mark.s - 1.5 - e.s) / e.spd + e.d.fuse - e.fuse : 0; }
  place(e) {
    const p = this.roads[e.road].at(e.s, this._p || (this._p = {}));
    e.x = p.x - p.dz * e.off; e.z = p.z + p.dx * e.off;
    e.dx = p.dx; e.dz = p.dz;
  }

  // ------------------------------------------------------------ damage
  // magic = element of the attack, if it has one
  hurt(e, amt, type = 'arrow', src, magic) {
    if (e.dead || (e.d.hero && src !== 'hero')) return; // wallbreakers shrug off everything but the player
    if (e.el) {
      const m = matchup(magic, e.el);
      if (m < 0) { // wrong magic: the monster drinks it up and swells
        const up = Math.min(amt * FEED, e.maxHp * FAT - e.hp);
        if (up > 0) { e.hp += up; this.stats.fed += up; }
        if (this.time - e.fedT > 0.3) { e.fedT = this.time; this.emit('feed', { x: e.x, z: e.z, y: e.d.r * 2 + 1, el: e.el, foe: e }); }
        return;
      }
      amt *= m > 0 ? STRONG : magic ? 1 : PLAIN;
      if (m > 0 && type !== 'burn' && this.time - e.weakT > 0.45) { e.weakT = this.time; this.emit('weak', { x: e.x, z: e.z, y: e.d.r * 2 + 0.6, el: magic }); }
    }
    if (e.shield > 0 && type !== 'burn') {
      const k = type === 'blast' || type === 'melee' ? 2.2 : 1;
      e.shield -= amt * k; e.flash = 1;
      if (e.shield > 0) { this.emit('block', { x: e.x, z: e.z }); return; }
      amt = -e.shield / k; e.shield = 0;
      this.emit('shieldBreak', { x: e.x, z: e.z });
    }
    const armor = type === 'blast' || type === 'melee' ? 0 : type === 'pierce' || type === 'burn' ? (e.d.armor || 0) * 0.4 : e.d.armor || 0;
    amt = Math.max(amt * 0.25, amt - armor);
    e.hp -= amt; e.flash = 1;
    if (e.hp <= 0) this.kill(e, src);
  }
  kill(e, src) {
    e.dead = true;
    this.stats.kills++;
    this.emit('kill', { x: e.x, z: e.z, kind: e.type, model: e.d.shift ? `${e.type}_${e.el}` : e.type, big: e.d.r > 0.75, el: e.el, dx: e.dx, dz: e.dz, face: e.face, src });
    const n = e.poor ? 0 : e.d.coins, parts = Math.min(6, Math.max(1, Math.ceil(n / 2)));
    if (n) for (let i = 0; i < parts; i++) {
      const v = Math.floor(n / parts) + (i < n % parts ? 1 : 0), a = this.rand() * 6.28, r = 0.3 + this.rand() * (0.6 + parts * 0.18);
      this.dropCoin(e.x + Math.cos(a) * r, e.z + Math.sin(a) * r, v, e.x, e.z);
    }
    if (e.d.boom) this.blast(e.x, e.z, e.d.boom, e.maxHp * 1.1, true);
    if (e.d.payload) { this.emit('breakerDown', { x: e.x, z: e.z }); this.blast(e.x, e.z, e.d.payload, e.maxHp * 1.2, true); } // his own bomb takes his friends with him
    if (e.d.split) this.hatch.push({ type: e.d.split[0], n: e.d.split[1], road: e.road, s: e.s });
  }
  dropCoin(x, z, v, fx, fz) {
    if (this.coins.length > 220) { // merge instead of growing forever
      const c = this.coins[Math.floor(this.rand() * this.coins.length)];
      c.v += v; return;
    }
    this.coins.push({ id: this.uid++, x, z, v, t: 0, fx, fz });
  }
  // friendly = hurts enemies, otherwise hurts soldiers, hero, gates
  blast(x, z, r, dmg, friendly) {
    this.emit('boom', { x, z, r });
    if (friendly) {
      for (const e of this.enemies) if (!e.dead && hyp(e.x - x, e.z - z) < r + e.d.r) this.hurt(e, dmg, 'blast');
    } else {
      for (const s of [...this.soldiers, ...this.party]) if (hyp(s.x - x, s.z - z) < r) this.hurtSoldier(s, dmg);
      if (hyp(this.hero.x - x, this.hero.z - z) < r) this.hurtHero(dmg * 0.5);
    }
  }
  hurtSoldier(s, dmg) {
    if (s.dead) return;
    s.hp -= dmg; s.flash = 1; s.calm = 0;
    if (s.hp <= 0) { s.dead = true; this.emit('soldierDown', { x: s.x, z: s.z, model: s.d.model, face: s.face }); }
  }
  hurtHero(dmg) {
    const h = this.hero;
    if (h.down > 0) return;
    h.hp -= dmg; h.hurtT = 0; h.flash = 1;
    this.emit('heroHurt', {});
    if (h.hp <= 0) {
      h.down = 4.5;
      const lose = Math.min(60, Math.floor(h.coins * 0.2));
      h.coins -= lose;
      for (let i = 0; i < Math.min(8, lose); i++) { const a = this.rand() * 6.28; this.dropCoin(h.x + Math.cos(a) * 1.6, h.z + Math.sin(a) * 1.6, Math.ceil(lose / Math.min(8, lose)), h.x, h.z); }
      this.emit('heroDown', { x: h.x, z: h.z, lost: lose });
    }
  }
  hurtGate(g, dmg) {
    if (g.broken) return;
    g.hp -= dmg; g.hit = 0;
    this.emit('gateHit', { gate: g });
    if (g.hp <= 0) { g.hp = 0; g.broken = true; this.emit('gateBreak', { gate: g, x: g.x, z: g.z }); }
  }

  // ------------------------------------------------------------ shooting
  target(x, z, range, o = {}) {
    let best = null, bs = Infinity;
    for (const e of this.enemies) {
      if (e.dead || (o.noAir && e.d.fly) || (e.d.hero && !o.hero)) continue; // nobody else wastes shots on a wallbreaker
      const d = hyp(e.x - x, e.z - z);
      if (d > range + e.d.r) continue;
      // towers shoot whoever is closest to the hall, the hero shoots whoever is closest to him
      const rank = o.magic && e.el ? 400 * (1 - matchup(o.magic, e.el)) : o.magic ? 400 : 0; // casters pick foes their magic hurts, but shoot the wrong ones if nothing else is near
      const score = (e.d.hero ? -999 : rank) + (o.far ? this.roads[e.road].len - e.s + (e.burnT > 0 && o.fresh ? 6 : 0) : d);
      if (score < bs && !(o.skip && o.skip.includes(e))) { bs = score; best = e; }
    }
    return best;
  }
  fire(w, x, y, z, tgt, dmg, from) {
    const type = w.type || 'arrow';
    if (w.shot === 'zap') {
      const hit = [tgt], pts = [[x, y, z], [tgt.x, tgt.d.fly ? 2.6 : 0.8, tgt.z]];
      let cur = tgt;
      for (let i = 1; i < (w.chain || 1); i++) {
        const nx = this.target(cur.x, cur.z, 4.2, { skip: hit, magic: w.el, hero: from === 'hero' });
        if (!nx) break;
        hit.push(nx); pts.push([nx.x, nx.d.fly ? 2.6 : 0.8, nx.z]); cur = nx;
      }
      hit.forEach((e, i) => this.hurt(e, dmg * Math.pow(0.88, i), type, from, w.el));
      this.emit('zap', { pts, from, el: w.el });
      return;
    }
    const p = { id: this.uid++, k: w.shot, x, y, z, sx: x, sy: y, sz: z, tgt, dmg, type, splash: w.splash || 0, slow: w.slow || 0, burn: w.burn || 0, el: w.el || null, from, t: 0 };
    if (w.shot === 'bolt') {
      const d = hyp(tgt.x - x, tgt.z - z) || 1, lead = (d / 26) * tgt.spd * (tgt.moving ? 1 : 0);
      const tx = tgt.x + tgt.dx * lead, tz = tgt.z + tgt.dz * lead, D = hyp(tx - x, tz - z) || 1;
      p.vx = ((tx - x) / D) * 26; p.vz = ((tz - z) / D) * 26; p.life = (Math.max(D, w.range) + 2) / 26; p.vy = (0.9 - y) / Math.max(0.12, D / 26); p.hits = new Set();
    } else if (ARC.includes(w.shot)) {
      const d = hyp(tgt.x - x, tgt.z - z), T = 0.25 + d / 17;
      const lead = T * tgt.spd * (tgt.moving ? 0.9 : 0);
      p.ex = tgt.x + tgt.dx * lead; p.ez = tgt.z + tgt.dz * lead; p.T = T; p.arc = 1.2 + d * 0.16;
    } else { p.spd = 24; p.lx = tgt.x; p.lz = tgt.z; p.ly = tgt.d.fly ? 2.6 : 0.8; }
    this.shots.push(p);
    this.emit('shoot', { k: w.shot, x, z, from });
  }
  land(p, x, z, e) {
    if (p.enemy) return;
    if (p.splash) {
      for (const q of this.enemies) {
        if (q.dead || hyp(q.x - x, q.z - z) > p.splash + q.d.r) continue;
        if ((q.d.fly && p.k === 'ball' || q.d.hero) && p.from !== 'hero') continue;
        this.hurt(q, p.dmg * (q === e ? 1 : 0.8), p.type, p.from, p.el);
        const fed = p.el && matchup(p.el, q.el) < 0;
        if (fed) continue;
        if (p.slow && !q.d.siege) { q.slow = Math.max(q.d.boss ? p.slow * 0.4 : p.slow, q.slowT > 0 ? q.slow : 0); q.slowT = 2.2; }
        if (p.burn && !(q.el === 'fire' && p.el !== 'alchemy')) { q.burn = p.burn * (p.dmg / 11); q.burnT = 2.5; q.burnEl = p.el; q.burnBy = p.from; }
      }
    } else if (e && !e.dead) {
      this.hurt(e, p.dmg, p.type, p.from, p.el);
      if (p.slow && !e.d.siege && !(p.el && matchup(p.el, e.el) < 0)) { e.slow = Math.max(e.d.boss ? p.slow * 0.3 : p.slow, e.slowT > 0 ? e.slow : 0); e.slowT = 1.1; }
    }
    this.emit('hit', { k: p.k, x, z, y: e?.d.fly ? 2.6 : 0.8, r: p.splash, from: p.from, el: p.el });
  }

  // ------------------------------------------------------------ main step
  step(dt, input = { x: 0, z: 0 }) {
    this.time += dt;
    if (!this.over) this.stepWaves(dt);
    this.stepHero(dt, this.over ? { x: 0, z: 0 } : input);
    this.stepParty(dt);
    this.stepEconomy(dt);
    this.stepEnemies(dt);
    this.stepSquads(dt);
    this.stepTowers(dt);
    this.stepShots(dt);
    for (const g of this.gates) {
      if (!g.live) continue;
      g.hit += dt;
      if (g.breach) { // the hole is patched once that side has been quiet for a while
        const b = g.breach, near = this.enemies.some((e) => !e.d.fly && hyp(e.x - b.x, e.z - b.z) < 9);
        b.fix = near ? 0 : b.fix + dt;
        if (b.fix > 8) { g.breach = null; this.emit('breachFix', { x: b.x, z: b.z }); }
      }
      if (g.broken) {
        const near = this.enemies.some((e) => !e.d.fly && hyp(e.x - g.x, e.z - g.z) < 9);
        g.fix = near ? 0 : (g.fix || 0) + dt;
        if (g.fix > 8) { g.broken = false; g.hp = g.maxHp * 0.5; g.fix = 0; this.emit('gateFix', { gate: g, x: g.x, z: g.z }); }
      } else if (g.hit > 4 && g.hp < g.maxHp) g.hp = Math.min(g.maxHp, g.hp + g.maxHp * 0.035 * dt);
    }
    if (this.hall.hit > 0) this.hall.hit -= dt;
    this.enemies = this.enemies.filter((e) => !e.dead);
    for (const h of this.hatch.splice(0)) for (let i = 0; i < h.n; i++) this.spawn(h.type, h.road, Math.max(0, h.s - i * 0.5), i % 3);
    this.soldiers = this.soldiers.filter((s) => !s.dead);
    this.party = this.party.filter((s) => !s.dead);
    if (!this.over) {
      if (this.hall.hp <= 0) { this.hall.hp = 0; this.over = 'lose'; this.emit('lose'); }
      else if (this.quiet && this.wave >= this.waveTotal - 1 && !this.enemies.length && this.wave >= 0) { this.over = 'win'; this.emit('win', { stars: this.stars() }); }
      this.hintT -= dt;
      if (this.hintT <= 0) { this.hintT = 0.35; this.hint = this.findHint(); }
    } else this.hint = null;
  }
  stars() { const f = this.hall.hp / this.hall.maxHp; return f > 0.95 ? 3 : f > 0.5 ? 2 : 1; }

  stepWaves(dt) {
    if (this.quiet) {
      if (this.wave + 1 >= this.waveTotal) return;
      this.waveT -= dt;
      if (!this.enemies.length && this.wave >= 0) this.waveT = Math.min(this.waveT, TUNE.clearGap); // field is clear, don't make the player wait
      if (this.waveT <= 0) this.startWave();
    } else {
      if (this.enemies.length < TUNE.maxFoes) this.qt += dt;
      while (this.queue.length && this.queue[0].t <= this.qt) { const q = this.queue.shift(); this.spawn(q.type, q.road, 0, q.type === 'grunt' ? 0 : Math.floor(this.rand() * 3)); }
      if (!this.queue.length) { this.quiet = true; this.waveT = TUNE.waveGap + Math.min(9, this.wave * 0.8); }
    }
  }

  stepHero(dt, input) {
    const h = this.hero;
    h.flash = Math.max(0, (h.flash || 0) - dt * 6); h.atk = Math.max(0, h.atk - dt * 5);
    if (h.down > 0) {
      h.down -= dt; h.vx = h.vz = 0;
      if (h.down <= 0) { h.hp = h.maxHp; [h.x, h.z] = this.layout.fx([2.4, 4]); h.down = 0; this.emit('heroUp', { x: h.x, z: h.z }); }
      return;
    }
    h.hurtT += dt;
    if (h.hurtT > 3.5) h.hp = Math.min(h.maxHp, h.hp + 14 * dt);
    let l = hyp(input.x, input.z);
    const sp = 7.2 * this.mod.hero, k = l > 1 ? 1 / l : 1;
    const tx = input.x * k * sp, tz = input.z * k * sp, ease = 1 - Math.exp(-dt * 14);
    h.vx += (tx - h.vx) * ease; h.vz += (tz - h.vz) * ease;
    h.x += h.vx * dt; h.z += h.vz * dt;
    this.pushOut(h);
    const moving = hyp(h.vx, h.vz) > 0.6;
    h.moving = moving;
    // vault over fences: walls stop raiders, not you
    h.hop += (this.fenceHop(h.x, h.z) - h.hop) * (1 - Math.exp(-dt * 22));
    // weapon
    const w = this.weapon;
    h.cd -= dt;
    const tgt = this.target(h.x, h.z, w.range, { hero: true });
    if (tgt) {
      h.face = Math.atan2(tgt.x - h.x, tgt.z - h.z);
      if (h.cd <= 0) {
        h.cd = w.cd; h.atk = 1;
        const dmg = w.dmg * w.mul * (1 + 0.4 * this.smith), used = [tgt];
        this.fire(w, h.x, 1.2 + h.hop, h.z, tgt, dmg, 'hero');
        for (let i = 1; i < (w.count || 1); i++) {
          const nx = this.target(h.x, h.z, w.range, { skip: used, hero: true }) || tgt;
          used.push(nx); this.fire(w, h.x, 1.2 + h.hop, h.z, nx, dmg, 'hero');
        }
      }
    } else if (moving) h.face = Math.atan2(h.vx, h.vz);
    h.run = moving ? Math.atan2(h.vx, h.vz) : h.face;
  }

  fenceHop(x, z) {
    let near = 9;
    for (const w of this.layout.walls) {
      if (!this.rings[w.ring]) continue;
      const ax = w.a[0], az = w.a[1], bx = w.b[0] - ax, bz = w.b[1] - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz)));
      near = Math.min(near, hyp(x - ax - bx * t, z - az - bz * t));
    }
    let hop = near < 1.1 ? Math.cos((near / 1.1) * Math.PI * 0.5) * (this.wallTier > 0 ? 1.75 : 1.1) : 0;
    for (const q of this.layout.ridges) { const d = lineDist(x, z, q.pts) / (q.r + 0.7); if (d < 1) hop = Math.max(hop, 1.95 * Math.sqrt(1 - d * d)); } // up and over the rocks
    const w = this.layout.water;
    if (!hop && w) { const d = w.road.nearest(x, z).d; if (d < w.w && !this.roads.some((r) => r.nearest(x, z).d < 2.1)) return -0.42 * Math.min(1, (w.w - d) * 1.6); } // wading, unless there is a bridge
    return hop;
  }

  pushOut(h) {
    const c = [];
    c.push([0, 0, 2.5]);
    for (const m of this.mines) c.push([m.x, m.z, m.mega ? 2.7 : 1.6]);
    for (const k of this.camps) c.push([k.x, k.z, 1.7]);
    if (this.muster.on) c.push([...this.layout.spots.tent, 0.8]);
    if (this.smith) c.push([this.layout.spots.smith[0], this.layout.spots.smith[1], 1.6]);
    for (const k of this.layout.cliffs) c.push([k.x, k.z, k.r]);
    for (const k of this.homes) if (k.up) c.push([k.x, k.z, 1.4]);
    c.push(...this.blocks);
    for (const [x, z, r] of c) {
      const dx = h.x - x, dz = h.z - z, d = hyp(dx, dz), R = r + 0.4;
      if (d < R) { const q = Math.min(R - d, 0.3) / (d || 1); h.x += (dx || 0.1) * q; h.z += (dz || 0.1) * q; }
    }
    const lim = 47, d = hyp(h.x, h.z);
    if (d > lim) { h.x *= lim / d; h.z *= lim / d; }
  }

  stepEconomy(dt) {
    const h = this.hero, up = h.down <= 0;
    // loose coins
    const reach = 2.5 * (1 + (this.mod.hero - 1) * 2.5);
    if (this.coins.length) {
      this.coins = this.coins.filter((c) => {
        c.t += dt;
        if (up && c.t > 0.35 && hyp(c.x - h.x, c.z - h.z) < reach) { h.coins += c.v; this.stats.coins += c.v; this.emit('coin', { x: c.x, z: c.z, v: c.v }); return false; }
        return true;
      });
    }
    // mines fill the pile
    const p = this.pile;
    if (!this.over) for (const m of this.mines) {
      m.acc += m.rate * this.mod.mine * dt;
      while (m.acc >= 1) { m.acc -= 1; if (p.n < p.cap) { p.n++; this.emit('mine', { mine: m }); } }
    }
    if (up && p.on && p.n > 0 && hyp(p.x - h.x, p.z - h.z) < 1.9) {
      p.take = (p.take || 0) + Math.max(35, p.n * 2.2) * dt;
      const n = Math.min(p.n, Math.floor(p.take));
      if (n > 0) { p.take -= n; p.n -= n; h.coins += n; this.stats.coins += n; this.emit('collect', { x: p.x, z: p.z, v: n }); }
    } else p.take = 0;
    // pads
    if (!up || this.over) return;
    for (const pad of this.pads) {
      if (!pad.on || pad.good) continue; // tiles paid in goods belong to chapter 2
      if (Math.max(Math.abs(pad.x - h.x), Math.abs(pad.z - h.z)) < 1.45 && hyp(pad.x - h.x, pad.z - h.z) < 1.6) {
        pad.stand += dt;
        if (pad.wait) continue; // a fresh tile under the hero's feet stays shut until they step off once
        if (pad.still && h.moving) { pad.stand = 0; continue; } // walking across a choice never buys it
        if (pad.stand < (pad.still ? 0.3 : 0.16) || h.coins <= 0) continue;
        pad.flow = (pad.flow || 0) + Math.max(16, pad.cost * 1.25) * dt;
        const n = Math.min(h.coins, pad.cost - pad.paid, Math.floor(pad.flow));
        if (n > 0) {
          pad.flow -= n; pad.paid += n; h.coins -= n;
          this.emit('pay', { pad, n });
          if (pad.paid >= pad.cost) { this.complete(pad); break; }
        }
      } else { pad.stand = 0; pad.flow = 0; pad.wait = false; }
    }
  }

  stepEnemies(dt) {
    const h = this.hero, byRoad = this.roads.map(() => []);
    for (const e of this.enemies) if (!e.dead) byRoad[e.road].push(e);
    const solByRoad = this.roads.map(() => []);
    for (const s of this.soldiers) if (!s.dead && s.on) solByRoad[s.road].push(s);
    this.byRoad = byRoad;
    for (let r = 0; r < byRoad.length; r++) {
      const list = byRoad[r].sort((a, b) => b.s - a.s), road = this.roads[r];
      const tail = [Infinity, Infinity, Infinity], tr = [0, 0, 0];
      const khan = list.find((e) => e.d.skill === 'riders');
      // a hole in the wall makes its gate useless: raiders swing over to the hole and pour through
      const holes = this.gates.filter((g) => g.live && g.breach).map((g) => { const o = g.breach.on.find((q) => q.road === r), at = g.on.find((q) => q.road === r)?.s; return o && { off: o.off, a: Math.min(o.s, at), b: Math.max(o.s, at) }; }).filter(Boolean);
      const gates = this.gates.filter((g) => g.live && !g.broken && !g.breach).map((g) => ({ g, s: g.on.find((o) => o.road === r)?.s })).filter((o) => o.s !== undefined).sort((a, b) => a.s - b.s);
      for (const e of list) {
        const d = e.d;
        e.flash = Math.max(0, e.flash - dt * 7); e.atk = Math.max(0, e.atk - dt * 3.5); e.cd -= dt;
        if (e.burnT > 0) { e.burnT -= dt; this.hurt(e, e.burn * dt, 'burn', e.burnBy, e.burnEl); e.flash = Math.max(e.flash, 0.25); if (e.dead) continue; }
        if (e.slowT > 0) e.slowT -= dt; else e.slow = 0;
        if (d.regen && e.hp < e.maxHp) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * d.regen * dt);
        const slow = 1 - e.slow, end = road.len - 2.6;
        if (d.fuse) { this.stepBreaker(e, dt, road, holes, slow); continue; }
        const hole = d.fly ? null : holes.find((o) => e.s > o.a - 6.5 && e.s < o.b + 5);
        this.skills(e, dt, solByRoad[r]);
        // who is in the way?
        let hit = null, hd = d.reach + (d.boss ? 0.8 : 0.5);
        if (!d.fly && !d.siege) {
          for (const s of solByRoad[r]) {
            if (s.dead) continue;
            const q = hyp(s.x - e.x, s.z - e.z) - (d.r - 0.4);
            if (q < hd) { hd = q; hit = { k: 'sol', o: s }; }
          }
          for (const s of this.party) {
            if (s.dead) continue;
            const q = hyp(s.x - e.x, s.z - e.z) - (d.r - 0.4);
            if (q < hd) { hd = q; hit = { k: 'sol', o: s }; }
          }
          if (h.down <= 0) { const q = hyp(h.x - e.x, h.z - e.z) - (d.r - 0.4); if (q < hd && q < d.reach + 0.5) { hd = q; hit = { k: 'hero', o: h }; } }
        } else if (d.fly && h.down <= 0 && hyp(h.x - e.x, h.z - e.z) < 1.3) hit = { k: 'hero', o: h };
        const ng = d.fly ? null : gates.find((o) => o.s > e.s - 0.2);
        if (!hit && ng && ng.s - e.s <= Math.max(d.r + 0.75, d.ranged ? d.reach : 0)) hit = { k: 'gate', o: ng.g };
        if (!hit && e.s >= end - (d.ranged ? d.reach - 1 : 0.4)) hit = { k: 'hall', o: this.hall };
        e.moving = false;
        if (hit) {
          e.face = Math.atan2(hit.o.x - e.x, hit.o.z - e.z);
          if (e.cd <= 0) { e.cd = d.cd / Math.max(0.5, slow); e.atk = 1; this.strike(e, hit); }
        } else {
          // walk; don't walk through the one ahead in the same lane
          let v = e.spd * slow * dt * (khan && khan !== e ? 1.25 : 1);
          if (d.fly) { e.s += v; e.moving = true; }
          else {
            const room = (ln) => tail[ln] - tr[ln] - d.r - 0.12 - e.s;
            if (room(e.lane) < v) {
              let bl = e.lane, br = room(e.lane);
              for (let ln = 0; ln < 3; ln++) if (room(ln) > br + 0.4) { br = room(ln); bl = ln; }
              e.lane = bl;
            }
            const cap = ng ? ng.s - (d.r + 0.6) : Infinity;
            v = Math.min(v, Math.max(0, room(e.lane)), Math.max(0, cap - e.s));
            if (hole && e.s > hole.a - 2.4 && e.s < hole.b && Math.abs(e.off - hole.off) > 1) { v = 0; e.moving = true; } // line up with the hole first
            if (v > 0.0005) { e.s += v; e.moving = true; }
          }
          e.face = Math.atan2(e.dx, e.dz);
        }
        let lat = d.boss ? 0 : LANES[e.lane];
        if (hole) lat = this.swing(e.s, hole, lat);
        e.off += (lat - e.off) * Math.min(1, dt * (hole ? 6 : 3.5));
        if (e.moving) e.walk += dt * (4 + e.spd * slow * 2.3);
        this.place(e);
        if (!d.fly) { tail[e.lane] = Math.min(tail[e.lane], e.s); tr[e.lane] = d.r; if (d.r > 0.75) for (let ln = 0; ln < 3; ln++) if (Math.abs(LANES[ln] - LANES[e.lane]) < 1.2) { tail[ln] = Math.min(tail[ln], e.s); tr[ln] = d.r * 0.8; } }
      }
    }
  }

  storm(road) { // the signal everybody waited for: a storming party rushes the hole
    let left = TUNE.budget(this.L, this.wave) * (this.level.hard || 1) * 0.5, i = 0;
    while (left > 0 && i < 34) { const type = i % 5 === 4 ? 'brute' : i % 2 ? 'grunt' : 'runner'; this.spawn(type, road, Math.max(0, 8 - i * 0.7), i % 3).poor = true; left -= ENEMIES[type].threat; i++; }
  }
  // sideways position while passing a hole: out to it, through, and back to the road
  swing(s, o, lat) {
    const k = s < o.a - 2 ? (s - o.a + 6.5) / 4.5 : s > o.b + 0.6 ? 1 - (s - o.b - 0.6) / 4.4 : 1, w = Math.max(0, Math.min(1, k));
    return lat + (o.off + lat * 0.3 - lat) * w * w * (3 - 2 * w);
  }
  stepBreaker(e, dt, road, holes, slow) { // walks up to the marked wall, sets the bomb, lights it
    const d = e.d;
    if (!e.fuse && e.mark && this.nextWall(e) !== e.mark.gate) this.markWall(e); // somebody else was faster, or a new wall went up in his way
    else if (e.fuse && e.mark.gate.breach) this.markWall(e);
    const m = e.mark, stop = m ? m.s - 1.5 : road.len - 3;
    e.moving = e.s < stop;
    if (e.moving) {
      e.s = Math.min(stop, e.s + e.spd * slow * dt); e.walk += dt * (4 + e.spd * 2.3);
      const o = holes.find((q) => e.s > q.a - 6.5 && e.s < q.b + 5);
      e.off = o ? this.swing(e.s, o, 0) : m ? this.swing(e.s, { off: m.off, a: stop + 1, b: 1e9 }, 0) : 0;
    } else if (!m) { e.dead = true; this.hurtHall(e.dmg); this.blast(e.x, e.z, 3, e.dmg * 0.4, false); return; } // no wall left: straight to the hall
    else {
      if (!e.fuse) this.emit('fuse', { x: e.x, z: e.z });
      e.fuse += dt;
      if (e.fuse >= d.fuse) {
        e.dead = true; m.gate.breach = { x: m.x, z: m.z, on: m.hole.on, fix: 0 };
        this.blast(m.x, m.z, 3, e.dmg * 0.45, false); for (const t of this.towers) if (hyp(t.x - m.x, t.z - m.z) < 9) t.frozen = t.dazed = 10; // the bang knocks out the towers beside it
        this.emit('breach', { x: m.x, z: m.z, gate: m.gate }); this.storm(e.road); return;
      }
    }
    this.place(e);
    e.face = e.moving ? Math.atan2(e.dx, e.dz) : Math.atan2(m.x - e.x, m.z - e.z);
  }

  strike(e, hit) {
    const d = e.d;
    if (d.boom) { e.hp = 0; e.dead = true; this.stats.kills++; this.emit('kill', { x: e.x, z: e.z, kind: e.type, model: e.d.shift ? `${e.type}_${e.el}` : e.type, big: e.d.r > 0.75, el: e.el, dx: e.dx, dz: e.dz, face: e.face }); this.dropCoin(e.x, e.z, Math.ceil(d.coins / 2), e.x, e.z); if (hit.k === 'gate') this.hurtGate(hit.o, e.dmg); if (hit.k === 'hall') this.hurtHall(e.dmg * 0.5); this.blast(e.x, e.z, d.boom, e.dmg * 0.45, false); return; }
    if (d.ranged) {
      const o = hit.o;
      this.shots.push({ id: this.uid++, k: 'stone', enemy: true, x: e.x, y: 1, z: e.z, sx: e.x, sy: 1, sz: e.z, ex: o.x, ez: o.z, T: 0.3 + hyp(o.x - e.x, o.z - e.z) / 14, arc: 1.3, t: 0, dmg: e.dmg, hit, magic: e.type !== 'slinger' });
      return;
    }
    this.harm(hit, e.dmg);
    if (d.boss && hit.k === 'sol') { let n = 0; for (const s of [...this.soldiers, ...this.party]) if (s !== hit.o && n < 3 && hyp(s.x - e.x, s.z - e.z) < d.reach + 1) { n++; this.hurtSoldier(s, e.dmg * 0.7); } }
    this.emit('melee', { x: (e.x + hit.o.x) / 2, z: (e.z + hit.o.z) / 2, big: d.r > 0.75, k: hit.k });
  }
  harm(hit, dmg) {
    if (hit.k === 'sol') this.hurtSoldier(hit.o, dmg);
    else if (hit.k === 'hero') this.hurtHero(dmg);
    else if (hit.k === 'gate') this.hurtGate(hit.o, dmg);
    else this.hurtHall(dmg);
  }
  hurtHall(dmg) { this.hall.hp -= dmg; this.hall.hit = 1.2; this.emit('hallHit', {}); }

  skills(e, dt, sols) {
    const d = e.d;
    if (d.heal) {
      e.sk -= dt;
      if (e.sk <= 0) {
        e.sk = d.heal.cd; let n = 0;
        for (const o of this.enemies) if (o !== e && !o.dead && !o.d.boss && o.hp < o.maxHp && hyp(o.x - e.x, o.z - e.z) < d.heal.r) { o.hp = Math.min(o.maxHp, o.hp + o.maxHp * d.heal.frac + 4); n++; }
        if (n) this.emit('heal', { x: e.x, z: e.z, r: d.heal.r });
      }
    }
    const freeze = (r, dur) => {
      let best = null, bd = r;
      for (const t of this.towers) { const q = hyp(t.x - e.x, t.z - e.z); if (q < bd && t.frozen <= 0) { bd = q; best = t; } }
      if (best) { best.frozen = dur; this.emit('freeze', { x: best.x, z: best.z, fx: e.x, fz: e.z }); return true; }
      return false;
    };
    if (d.hex) { e.sk -= dt; if (e.sk <= 0) e.sk = freeze(d.hex.r, d.hex.dur) ? d.hex.cd : 0.5; }
    if (d.shift) { // the elemental bosses change what they are made of
      e.shiftT -= dt;
      if (e.shiftT <= 0) {
        e.shiftT = d.shift; const at = e.els.indexOf(e.el); e.el = e.els[(at + 1) % e.els.length]; e.burnT = 0;
        this.emit('shift', { x: e.x, z: e.z, el: e.el, foe: e });
        for (let i = 0; i < 3; i++) this.spawn(SMALL[e.el], e.road, Math.max(0, e.s - 2.4 - i * 0.9), i % 3);
      }
    }
    if (!d.boss || e.s < 6) return;
    e.sk -= dt;
    if (e.sk > 0) return;
    const summon = (type, n) => { for (let i = 0; i < n; i++) this.spawn(type, e.road, Math.max(0, e.s - 2.2 - i * 0.9), i % 3); this.emit('horn', { x: e.x, z: e.z }); };
    const slam = () => { this.emit('slam', { x: e.x, z: e.z, r: 4 }); for (const s of [...sols, ...this.party]) if (hyp(s.x - e.x, s.z - e.z) < 4) this.hurtSoldier(s, e.dmg * 1.1); if (hyp(this.hero.x - e.x, this.hero.z - e.z) < 4) this.hurtHero(e.dmg * 0.8); };
    if (d.skill === 'summon') { summon('grunt', 4); e.sk = 8; }
    else if (d.skill === 'riders') { summon('rider', 2); e.sk = 9; }
    else if (d.skill === 'shift') { slam(); e.sk = 9; }
    else if (d.skill === 'stomp') { slam(); e.sk = 7; }
    else if (d.skill === 'roar') { e.n = (e.n || 0) + 1; if (e.n % 2) summon('wolf', 3); else slam(); e.sk = 6; }
    else if (d.skill === 'archon') { e.n = (e.n || 0) + 1; if (e.n % 2) slam(); else for (let i = 0; i < 2; i++) freeze(15, 4); if (e.shield <= 0 && e.n % 4 === 0) { e.shield = e.maxShield * 0.5; this.emit('heal', { x: e.x, z: e.z, r: 2 }); } e.sk = 6; }
    else if (d.skill === 'slam') { slam(); if (e.shield <= 0) { e.shield = e.maxShield * 0.6; this.emit('heal', { x: e.x, z: e.z, r: 2 }); } e.sk = 7; }
    else { e.n = (e.n || 0) + 1; if (e.n % 3 === 1) slam(); else if (e.n % 3 === 2) summon(this.rand() < 0.5 ? 'shield' : 'rider', 3); else for (let i = 0; i < 3; i++) freeze(16, 5); e.sk = 5; }
  }

  // ------------------------------------------------------------ squads
  stepSquads(dt) {
    for (const c of this.camps) {
      c.t -= dt;
      if (c.t > 0 || this.over) continue;
      const mine = this.soldiers.filter((s) => s.camp === c).length;
      if (mine >= c.def.cap) { c.t = 0.4; continue; }
      c.t = c.def.every;
      // send the new recruit to the road that needs help most
      let road = c.roads[0], bs = -Infinity;
      for (const r of c.roads) {
        if (this.level.roadFrom[r] > this.wave + 1) continue;
        const foes = (this.byRoad?.[r] || []).reduce((a, e) => a + 1 + e.d.threat * 0.5, 0), pals = this.soldiers.filter((s) => s.road === r && s.camp === c).length;
        const v = foes * 0.35 - pals;
        if (v > bs) { bs = v; road = r; }
      }
      const R = this.roads[road], d = c.def;
      const core = this.gates.find((g) => (g.ring === 'front' || g.ring === 'back') && g.on.some((o) => o.road === road));
      const join = c.slot === 'C1' && core ? core.on.find((o) => o.road === road).s : R.nearest(c.x, c.z).s;
      const hp = d.hp * this.mod.troop;
      this.soldiers.push({ id: this.uid++, camp: c, d, road, s: join, on: false, join: { ...R.at(join) }, x: c.x, z: c.z, hp, maxHp: hp, dmg: d.dmg * this.mod.troop, cd: 0.2, atk: 0, flash: 0, face: 0, walk: this.rand() * 6, lane: this.rand() < 0.5 ? -0.95 : 0.95, off: 0, fresh: d.charge || 0, moving: true });
      this.emit('recruit', { x: c.x, z: c.z });
    }
    const lead = this.roads.map(() => ({ '-0.95': -1, '0.95': -1 }));
    const list = this.soldiers.sort((a, b) => a.s - b.s);
    for (const s of list) {
      const d = s.d, R = this.roads[s.road];
      s.flash = Math.max(0, s.flash - dt * 7); s.atk = Math.max(0, s.atk - dt * 4); s.cd -= dt;
      s.moving = false;
      if (!s.on) { // from the barracks door to the road
        const dx = s.join.x - s.x, dz = s.join.z - s.z, q = hyp(dx, dz), v = d.spd * dt;
        if (q <= v + 0.1) { s.on = true; s.off = 0; } else { s.x += (dx / q) * v; s.z += (dz / q) * v; s.face = Math.atan2(dx, dz); s.moving = true; s.walk += dt * 11; continue; }
      }
      const foes = this.byRoad?.[s.road] || [];
      let tgt = null, bd = Math.max(d.reach, 4.2);
      for (const e of foes) {
        if (e.dead || e.d.hero || (e.d.fly && !d.ranged)) continue;
        const q = hyp(e.x - s.x, e.z - s.z) - (e.d.r - 0.4);
        if (q < bd) { bd = q; tgt = e; }
      }
      const speed = d.spd * dt;
      if (tgt && bd <= d.reach + 0.25) {
        s.face = Math.atan2(tgt.x - s.x, tgt.z - s.z);
        if (s.cd <= 0) {
          s.cd = d.cd; s.atk = 1;
          if (d.ranged) this.fire({ shot: 'arrow' }, s.x, 1, s.z, tgt, s.dmg, 'squad');
          else { const k = s.fresh ? d.charge : 1; this.hurt(tgt, s.dmg * k, 'melee', 'squad'); this.emit('melee', { x: (s.x + tgt.x) / 2, z: (s.z + tgt.z) / 2, big: k > 1, k: 'foe' }); s.fresh = 0; }
        }
      } else {
        // hold line: far enough out to meet raiders early, never on top of their spawn
        const hold = R.len * (d.ranged ? 0.36 : 0.26), ln = String(s.lane), front = lead[s.road][ln];
        let want = tgt ? tgt.s : Math.max(hold, front >= 0 ? front + (d.model === 'cav' ? 1.7 : 0.95) : hold);
        const ds = want - s.s;
        if (Math.abs(ds) > 0.05) { const v = Math.sign(ds) * Math.min(Math.abs(ds), speed); s.s += v; s.moving = Math.abs(ds) > 0.1; if (d.charge && Math.abs(ds) > 4) s.fresh = d.charge; }
        const p = R.at(s.s, this._q || (this._q = {}));
        const dir = ds > 0.1 ? 1 : -1;
        s.face = Math.atan2(p.dx * dir, p.dz * dir);
      }
      s.off += (s.lane - s.off) * Math.min(1, dt * 3);
      const p = R.at(s.s, this._q || (this._q = {}));
      s.x += (p.x - p.dz * s.off - s.x) * Math.min(1, dt * 12); s.z += (p.z + p.dx * s.off - s.z) * Math.min(1, dt * 12);
      if (s.moving) s.walk += dt * (d.model === 'cav' ? 14 : 11);
      lead[s.road][String(s.lane)] = Math.max(lead[s.road][String(s.lane)], s.s);
      if (!tgt && s.hp < s.maxHp) s.hp = Math.min(s.maxHp, s.hp + s.maxHp * 0.03 * dt);
    }
  }

  // ------------------------------------------------------------ towers and shots
  stepTowers(dt) {
    for (const t of this.towers) {
      if (t.dazed > 0) t.dazed -= dt; // shown as smoke instead of ice
      if (t.frozen > 0) { t.frozen -= dt; continue; }
      if (this.idle(t)) continue;
      const d = t.def, height = 3.1;
      t.men.forEach((m, i) => {
        if (m.climb < 1) { m.climb = Math.min(1, m.climb + dt / 0.5); return; }
        m.cd -= dt; m.atk = Math.max(0, m.atk - dt * 5);
        if (m.cd > 0) return;
        const e = this.target(t.x, t.z, d.range, { far: true, noAir: d.noAir, fresh: !!d.slow, magic: d.el });
        if (!e) { m.cd = 0.12; return; }
        m.cd = d.cd * (0.94 + this.rand() * 0.12); m.atk = 1; m.face = Math.atan2(e.x - t.x, e.z - t.z);
        const a = (i / t.men.length) * 6.28, rr = t.men.length > 1 ? 0.6 : 0;
        this.fire(d, t.x + Math.sin(a) * rr, height, t.z + Math.cos(a) * rr, e, d.dmg * this.mod.tower, 'tower');
      });
    }
  }
  stepShots(dt) {
    for (const p of this.shots) {
      p.t += dt;
      if (p.k === 'bolt') {
        p.x += p.vx * dt; p.z += p.vz * dt; p.y = Math.max(0.8, p.y + p.vy * dt);
        for (const e of this.enemies) {
          if (e.dead || p.hits.has(e.id) || (e.d.hero && p.from !== 'hero') || hyp(e.x - p.x, e.z - p.z) > e.d.r + 0.55) continue;
          p.hits.add(e.id);
          this.hurt(e, p.dmg * Math.pow(0.86, p.hits.size - 1), 'pierce', p.from);
          this.emit('hit', { k: 'bolt', x: e.x, z: e.z, y: e.d.fly ? 2.6 : 0.8, r: 0, from: p.from });
        }
        if (p.t > p.life) p.done = true;
      } else if (p.T) {
        const q = Math.min(1, p.t / p.T);
        if (p.enemy && p.hit.o.x !== undefined && !p.hit.o.dead) { p.ex += (p.hit.o.x - p.ex) * Math.min(1, dt * 6); p.ez += (p.hit.o.z - p.ez) * Math.min(1, dt * 6); }
        p.x = p.sx + (p.ex - p.sx) * q; p.z = p.sz + (p.ez - p.sz) * q; p.y = p.sy + (0.6 - p.sy) * q + Math.sin(q * Math.PI) * p.arc;
        if (q >= 1) {
          p.done = true;
          if (p.enemy) { const o = p.hit; if (!(o.o.dead) && !(o.k === 'gate' && o.o.broken)) this.harm(o, p.dmg); this.emit('hit', { k: 'stone', x: p.x, z: p.z, y: 0.8, r: 0, from: 'enemy' }); } else this.land(p, p.x, p.z, null);
        }
      } else {
        if (p.tgt && !p.tgt.dead) { p.lx = p.tgt.x; p.lz = p.tgt.z; } else p.tgt = null;
        const dx = p.lx - p.x, dy = p.ly - p.y, dz = p.lz - p.z, q = Math.sqrt(dx * dx + dy * dy + dz * dz), v = p.spd * dt;
        if (q <= v + 0.25) { p.done = true; if (p.tgt || p.splash) this.land(p, p.lx, p.lz, p.tgt); } else { p.x += (dx / q) * v; p.y += (dy / q) * v; p.z += (dz / q) * v; p.dx = dx / q; p.dy = dy / q; p.dz = dz / q; }
      }
    }
    this.shots = this.shots.filter((p) => !p.done);
  }

  // ------------------------------------------------------------ guide arrow: what a sensible player does next
  findHint() {
    const h = this.hero;
    if (h.down > 0) return null;
    const br = this.enemies.filter((e) => e.mark && !e.dead).sort((a, b) => this.breakIn(a) - this.breakIn(b))[0];
    if (br) return { k: 'breaker', x: br.x, z: br.z }; // nobody else can stop him
    // a tower nobody works or walks to comes first, then the first tour of the camp and the archer posts
    const m = this.muster, idle = m.on && this.party.length && this.towers.find((t) => this.idle(t) && !this.sent(t));
    if (idle) return { k: 'post', x: idle.x, z: idle.z };
    if (m.on && !this.lent && !this.party.length && m.ready.length) return { k: 'recruit', x: m.x, z: m.z };
    if (!this.lent && this.party.length && this.led < 25) { const t = this.openPost(h.x, h.z); if (t) return { k: 'post', x: t.x, z: t.z }; }
    // at a wizard site the arrow only leads to the site. Which element to pick is up to the player.
    const calm = (p) => { const f = this.foesOf(this.sites.find((s) => s.id === p.act.site).road); return ![...(f.now || []), ...(f.next || [])].some((el) => matchup(p.el, el) < 0); };
    const pads = this.pads.filter((p) => p.on && (p.act.t !== 'mage' || (p.act.own && calm(p))));
    for (const s of this.sites) if (s.open && !s.el) { const q = this.pads.find((p) => p.act.site === s.id); if (q) pads.push({ x: s.x, z: s.z, cost: q.cost, paid: 0, prio: q.prio, site: s }); }
    pads.sort((a, b) => a.prio - b.prio);
    const can = pads.find((p) => p.cost - p.paid <= h.coins);
    if (can) return can.site ? { k: 'site', x: can.x, z: can.z } : { k: 'pad', x: can.x, z: can.z, pad: can };
    if (m.on && !this.party.length && m.ready.length >= 3) return { k: 'recruit', x: m.x, z: m.z };
    const next = pads[0], need = next ? next.cost - next.paid : Infinity;
    if (this.pile.n >= Math.min(25, Math.max(6, need - h.coins))) return { k: 'pile', x: this.pile.x, z: this.pile.z };
    let best = null, bd = Infinity;
    for (const c of this.coins) { const d = hyp(c.x - h.x, c.z - h.z) - c.v; if (d < bd) { bd = d; best = c; } }
    if (best && bd < 26) return { k: 'coin', x: best.x, z: best.z };
    let e = null; bd = Infinity;
    for (const q of this.enemies) { const left = this.roads[q.road].len - q.s; if (left < bd) { bd = left; e = q; } }
    if (e && bd < 34) return { k: 'foe', x: e.x, z: e.z };
    return null;
  }
}
