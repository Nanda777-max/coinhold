// Everything chapter 2 adds to the picture. View calls load once, event for each game event and frame before it flushes.
import * as THREE from 'three';
import { Geo, seeded } from './geo.js';
import { TOWN } from './town-models.js';
import { bridge } from './models.js';
import { lineDist } from '../layout.js';
import { WORKS } from '../works/data.js';

const UP = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), e = new THREE.Euler(), rot = (x, y, z) => q.setFromEuler(e.set(x, y, z, 'YXZ'));
const FLAT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
const W1 = [1, 1, 1], H = { wood: 0.25, meat: 0.27, planks: 0.23, ore: 0.26, iron: 0.2 }; // height of one layer

export class TownView {
  constructor(view, Bits) { this.v = view; this.g = view.g; this.Bits = Bits; this.fly = []; this.swing = 0; this.spots = {}; this.carts = {}; this.laying = []; }
  free(x, z) { // where the wild trees may grow: not in town, not in the forest and not around the market road
    const g = this.g, F = g.level.town.forest, N = g.level.town.grove, S = g.layout.spots;
    if (N && x > N.x[0] - 2 && x < N.x[1] + 2 && z > N.z[0] - 2 && z < N.z[1] + 2) return false;
    if (Object.values(g.rails || {}).some((r) => r.nearest(x, z).d < 2)) return false;
    if (N && [S.mineOut, S.miner, S.forgeIn, S.forgeOut, S.smelter].some((p) => Math.hypot(p[0] - x, p[1] - z) < 3)) return false;
    if (S.cannon && [S.cannon, S.gunner, S.cast, S.castIn].some((p) => Math.hypot(p[0] - x, p[1] - z) < 5)) return false;
    return !(x > -19 && x < 12.4 && z > -13 && z < 19.5) && !(x > F.x[0] - 2.4 && x < 9 && z > F.z[0] - 2.4 && z < F.z[1] + 3);
  }
  load() {
    const { v, g } = this, B = v.B, F = g.level.town.forest, C = g.level.town.counters;
    const bits = (fn, max) => { const geo = new Geo(3); fn(geo); return new this.Bits(v.scene, geo.build(), v.mat.clone(), max, { shadow: true }); };
    this.goods = { wood: bits(TOWN.log, 300), meat: bits(TOWN.meat, 220), planks: bits(TOWN.planks, 220), ore: bits(TOWN.ore, 120), iron: bits(TOWN.iron, 240) };
    this.treeB = bits((geo) => TOWN.tree(geo, ...(B.leaf || [])), 40); this.stumpB = bits(TOWN.stump, 40);
    const patch = (x0, z0, x1, z1, y, color, r = 2.5) => {
      const s = new THREE.Shape(), w = (x1 - x0) / 2, h = (z1 - z0) / 2; s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h);
      const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 6), new THREE.MeshLambertMaterial({ color })); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true; v.scene.add(m);
    };
    const xs = Object.values(C).map((c) => c[0]), z = C.wood[1], x0 = Math.max(-16.5, Math.min(...xs) - 2.7), x1 = Math.max(...xs) + 3.6;
    patch(x0 - 0.2, z - 3.6, x1 + 0.2, 16.5, 0.017, B.roadEdge); patch(x0, z - 3.4, x1, 16.3, 0.03, B.road);
    patch(F.x[0] - 2, F.z[0] - 2, F.x[1] + 1.6, F.z[1] + 1.8, 0.006, B.forest || '#3f9a74', 4);
    const N = g.level.town.grove; if (N) patch(N.x[0] - 1.6, N.z[0] - 1.6, N.x[1] + 1.6, N.z[1] + 1.8, 0.006, B.forest, 3);
    const yard = g.layout.spots.cannon; if (yard) { patch(2.7, -22.6, 13.9, -13, 0.012, B.roadEdge, 3); patch(2.9, -22.4, 13.7, -13.2, 0.02, B.road, 3); }
    const put = (fn, x, zz, ry = 0) => { const geo = new Geo(Math.round(Math.abs(x * 13 + zz * 7)) + 1); fn(geo); const m = v.mesh(geo, x, zz); m.rotation.y = ry; return m; };
    put(TOWN.arch, -0.8, 17); this.ruin = put(TOWN.broken, 14.6, 0.2);
    this.span = null; this.laid = -1; this.deck = null;
    if (g.bridge) { const road = g.roads[1], W = g.layout.water; for (let s = 0; s <= road.len; s += 0.25) { const p = road.at(s, {}); if (W.road.nearest(p.x, p.z).d < W.w + 0.7) this.span = [this.span ? this.span[0] : s, s]; } }
    const [bx, bz] = g.layout.spots.bell; put(TOWN.frame, bx, bz); this.bell = put(TOWN.bell, bx, bz); this.bell.position.y = 1.85;
    this.lines = {}; for (const [k, road] of Object.entries(g.rails)) { const geo = new Geo(5); TOWN.plan(geo, road); const m = v.mesh(geo, 0, 0); m.castShadow = false; m.visible = false; this.lines[k] = m; }
    this.torn = null; if (g.crossing) { const c = g.crossing; put(TOWN.crossing, c.x + 1.7, c.z + 2.6); put(TOWN.crossing, c.x - 1.7, c.z - 2.4); }
    // spring flowers
    const r = seeded(12), fl = new Geo(4), hues = ['#ffd1e3', '#fff3b0', '#ffffff', '#c9b6ff'];
    for (let i = 0; i < (B.name === 'Winter' ? 0 : 260); i++) { const x = (r() - 0.5) * 90, zz = (r() - 0.5) * 80; if (Math.hypot(x, zz) < 6 || [...g.roads, ...g.layout.lanes].some((k) => k.nearest(x, zz).d < 2.3) || (x > x0 && x < x1 && zz > z - 4 && zz < 17) || g.layout.water.road.nearest(x, zz).d < 2.8 || Object.values(g.rails).some((k) => k.nearest(x, zz).d < 1)) continue; fl.ball(0.11, hues[i % 4], x, 0.16, zz, { d: 0, lo: 1 }); fl.box(0.03, 0.16, 0.03, '#2b9476', x, 0.07, zz); }
    if (fl.pos.length) v.mesh(fl, 0, 0).castShadow = false;
  }
  event(ev) {
    const { v, g } = this;
    if (ev.type === 'build') {
      const a = ev.act, put = (fn, x, z, r) => { const geo = new Geo(Math.round(Math.abs(x * 13 + z * 7)) + 5); fn(geo); const m = v.mesh(geo, x, z); v.pops.push({ o: m, t: 0 }); v.beam(x, z, r); v.puff(x, z, 10, r); return m; };
      if (a.t === 'counter') { const c = g.counters[a.good]; put((geo) => TOWN.stall(geo, a.good), c.x, c.z, 1.8); this.spots[a.good] = v.spot(c.stand.x, c.stand.z); }
      else if (a.t === 'saw') {
        put(TOWN.saw, ev.x, ev.z, 2.2); const geo = new Geo(8); TOWN.blade(geo); this.blade = v.mesh(geo, ev.x + 0.25, ev.z + 0.1); this.blade.position.y = 0.95;
        this.racks(g.mill, put);
      } else if (a.t === 'mineOre') { put(TOWN.mine, ev.x, ev.z, 2.6); this.racks(g.mine, put); }
      else if (a.t === 'forge') { put(TOWN.forge, ev.x, ev.z, 2.4); this.racks(g.forge, put); }
      else if (a.t === 'cast') { put(TOWN.works, ev.x, ev.z, 2.6); const d = g.cast.drop; for (const s of [-0.95, 0.95]) put(TOWN.rack, d.x + s, d.z, 1.1); this.spots.cast = v.spot(d.x, d.z); }
      else if (a.t === 'cannon') { put(TOWN.battery, ev.x, ev.z, 2.6); this.spots.gun = v.spot(g.cannon.stand.x, g.cannon.stand.z); }
      else if (a.t === 'drill') put(TOWN.target, ev.x - 1.5 + (a.level - 1) * 0.75, ev.z + 1.7, 0.8);
      else if (a.t === 'tips') put(TOWN.quiver, ev.x - 0.8 + (a.level - 1) * 0.8, ev.z + 1.7, 0.8);
      else if (a.t === 'hall') put(TOWN['pier' + a.level], 0, 0, 3);
      else if (a.t === 'spikes') this.stakes(a.road, true);
      else if (a.t === 'rail') this.lay(a.link, put); else if (a.t === 'bridge') { this.ruin.visible = false; const p = g.roads[1].at(this.span[0], {}), q2 = g.roads[1].at(this.span[1], {}); v.beam((p.x + q2.x) / 2, 0, 2.6); v.puff((p.x + q2.x) / 2, 0, 16, 2.6); }
      else if (a.t === 'yard') { const p = g.yard.pile; put(TOWN.yard, ev.x, ev.z, 2); put(TOWN.rack, p.x, p.z, 1.2); this.spots.yard = v.spot(p.x, p.z); }
    } else if (ev.type === 'haul') { for (let i = 0; i < Math.min(4, ev.n); i++) this.fly.push({ good: ev.good, a: ev.from || this.pack(), b: ev.to, t: -i * 0.05, T: 0.28 }); }
    else if (ev.type === 'chop') { v.debris(ev.x, 0.7, ev.z + 0.3, [0.85, 0.6, 0.32], ev.down ? 9 : 3, 3.4, 0.16); v.debris(ev.x, 2.1, ev.z, [0.25, 0.55, 0.16], ev.down ? 12 : 2, 2.6, 0.2, 7); if (ev.down) v.puff(ev.x, ev.z, 7, 0.9); }
    else if (ev.type === 'forge') { v.debris(ev.x - 0.4, 0.9, ev.z - 1.4, [1, 0.6, 0.15], 4, 3, 0.1); v.puff(ev.x - 0.6, ev.z - 2.9, 2, 0.5, 3.7); }
    else if (ev.type === 'prick') v.debris(ev.x, 0.4, ev.z, [0.85, 0.6, 0.32], 3, 3, 0.13);
    else if (ev.type === 'spikesGone') { const w = g.roads[ev.road].at(g.roads[ev.road].len - WORKS.spikes.from - 2, {}); v.debris(w.x, 0.5, w.z, [0.7, 0.45, 0.25], 14, 5, 0.22); v.puff(w.x, w.z, 8, 1.6); this.stakes(ev.road, false); }
    else if (ev.type === 'cast') { v.debris(ev.x, 0.9, ev.z - 2.4, [1, 0.6, 0.15], 6, 4, 0.12); v.puff(ev.x - 1.3, ev.z - 3.5, 2, 0.6, 4.8); }
    else if (ev.type === 'part') { v.beam(ev.fx, ev.fz, 2); v.beam(ev.x, ev.z, 2.6); v.puff(ev.x, ev.z, 14, 2.2); v.spark(ev.x, 2.2, ev.z, [1, 0.7, 0.2], 1, 5, 0.6, 'star'); }
    else if (ev.type === 'cannonFire') { const s = Math.sin(ev.face), c = Math.cos(ev.face), x = ev.x + s * 2.6, z = ev.z + c * 2.6; v.puff(x, z, 18, 1.4, 2.4); v.spark(x, 2.6, z, [1, 0.6, 0.15], 1.6, 6, 0.3, 'star'); v.debris(x, 2.6, z, [1, 0.6, 0.15], 14, 8, 0.18); v.shake = Math.max(v.shake, 0.7); }
    else if (ev.type === 'crack') { v.debris(ev.x, 3, ev.z, [0.45, 0.48, 0.58], 30, 9, 0.34); v.debris(ev.x, 3, ev.z, [1, 0.55, 0.12], 12, 7, 0.2); v.puff(ev.x, ev.z, 16, 2.4); v.spark(ev.x, 3, ev.z, [1, 0.8, 0.4], 1.5, 9, 0.45, 'ring'); v.shake = Math.max(v.shake, 0.9); }
    else if (ev.type === 'dig') v.debris(ev.x, 0.8, ev.z - 1, [0.4, 0.33, 0.42], 4, 3, 0.16);
    else if (ev.type === 'chew') { v.debris(ev.x, 0.4, ev.z, [0.6, 0.65, 0.75], 5, 4, 0.13); v.spark(ev.x, 0.5, ev.z, [1, 0.7, 0.2], 0.4, 1.8, 0.16, 'star'); }
    else if (ev.type === 'railBreak') { this.piece.visible = false; this.torn.visible = true; v.debris(ev.x, 0.5, ev.z, [0.55, 0.4, 0.28], 22, 7, 0.3); v.puff(ev.x, ev.z, 12, 1.5); v.shake = Math.max(v.shake, 0.4); }
    else if (ev.type === 'railFix') { this.piece.visible = true; this.torn.visible = false; v.beam(ev.x, ev.z, 1.5); v.puff(ev.x, ev.z, 9, 1.2); }
    else if (ev.type === 'saw') v.debris(ev.x + 0.5, 1, ev.z - 1.6, [0.95, 0.78, 0.45], 4, 2.6, 0.12);
    else if (ev.type === 'steal') { v.puff(ev.x, ev.z, 6, 0.7); v.spark(ev.x, 1.2, ev.z, [1, 0.25, 0.1], 0.6, 3.4, 0.4, 'ring'); }
    else if (ev.type === 'escape') v.puff(ev.x, ev.z, 8, 0.9);
    else if (ev.type === 'sale') v.spark(ev.x, 1.4, ev.z, [1, 0.6, 0.15], 0.6, 3, 0.35);
    else if (ev.type === 'huff') { v.puff(ev.x, ev.z, 5, 0.5, 1.4); v.spark(ev.x, 1.6, ev.z, [0.9, 0.1, 0.1], 0.5, 2, 0.4, 'ring'); }
    else if (ev.type === 'alarm' || ev.type === 'bonus') this.swing = 1;
    else if (ev.type === 'goal') for (const c of Object.values(g.counters)) v.beam(c.x, c.z, 1.8);
  }
  racks(m, put) { for (const [p, k] of [[m.in, 'in'], [m.out, 'out']]) if (p) { put(TOWN.rack, p.x, p.z, 1.2); this.spots[m.job + k] = this.v.spot(p.x, p.z); } }
  gaps() { // where a railway goes through the palisade
    const g = this.g, out = [];
    for (const k of Object.keys(g.links)) for (const [x, z] of g.rails[k].pts) if (!out.some((q) => Math.hypot(q.x - x, q.z - z) < 2) && g.layout.walls.some((w) => lineDist(x, z, [w.a, w.b]) < 0.15)) out.push({ id: k, x, z });
    return out;
  }
  lay(k, put) {
    const { v, g } = this, road = g.rails[k], wet = (x, z) => g.layout.water.road.nearest(x, z).d < g.layout.water.w + 0.6, seg = (a, b) => { const geo = new Geo(17); TOWN.track(geo, road, a, b, wet); const m = v.mesh(geo, 0, 0); m.visible = false; return m; };
    this.lines[k].visible = false;
    const cut = k === 'iron' && g.crossing ? road.nearest(g.crossing.x, g.crossing.z).s : null, n = Math.ceil(road.len / 2.2), at = [];
    for (let i = 0; i <= n; i++) at.push((road.len * i) / n); if (cut !== null) { at.push(cut - 1.1, cut + 1.1); at.sort((a, b) => a - b); }
    let i = 0; for (let j = 1; j < at.length; j++) {
      let [a, b] = [at[j - 1], at[j]]; if (b - a < 0.05) continue; const mid = (a + b) / 2, p = road.at(mid, {}), m = seg(a, b); this.laying.push({ m, x: p.x, z: p.z, t: 0.12 + i++ * 0.09 });
      if (cut !== null && Math.abs(mid - cut) < 1.1) (this.pieces ||= []).push(m);
    }
    if (k === 'iron') {
      put(TOWN.rack, g.dock.x, g.dock.z, 1.2); this.spots.dock = v.spot(g.dock.x, g.dock.z);
      const list = this.pieces; this.piece = { get visible() { return list[0].visible; }, set visible(on) { for (const m of list) m.visible = on; } };
      const geo = new Geo(31), c = g.crossing, p = road.at(cut, {}); TOWN.torn(geo); this.torn = v.mesh(geo, c.x, c.z); this.torn.rotation.y = Math.atan2(p.dx, p.dz); this.torn.visible = false;
    }
    if (k === 'train') { put(TOWN.station, 7.25, 13.2, 2); this.spots.load = v.spot(...g.layout.spots.load); }
    if (g.links[k].cart) { const geo = new Geo(12); TOWN.cart(geo); this.carts[k] = v.mesh(geo, ...road.pts[0]); v.pops.push({ o: this.carts[k], t: 0 }); }
    v.buildWalls();
  }
  pack() { const h = this.g.hero; return [h.x - Math.sin(h.face), 0.7 + h.hop + (this.g.load >> 1) * 0.25, h.z - Math.cos(h.face)]; }
  item(good, x, y, z, yaw, s = 1) { this.goods[good].put(x, y, z, rot(0, yaw, 0), s, s, s, ...W1); }

  rails(dt, t) { // tracks being laid, carts, the train
    const { v, g } = this;
    for (const p of g.pads) if (p.act.t === 'rail') this.lines[p.act.link].visible = p.on;
    this.laying = this.laying.filter((q) => { if ((q.t -= dt) > 0) return true; q.m.visible = !(g.links.iron?.cut && this.pieces?.includes(q.m)); v.puff(q.x, q.z, 3, 0.6); return false; });
    const P = {};
    for (const [k, m] of Object.entries(this.carts)) {
      const c = g.links[k].cart, road = g.rails[k]; road.at(c.s, P); m.position.set(P.x, 0.2 + (c.v ? Math.abs(Math.sin(c.s * 5)) * 0.03 : 0), P.z); m.rotation.y = Math.atan2(P.dx, P.dz);
      for (let i = 0; i < c.n; i++) { const a = (i % 4) * 0.3 - 0.45; this.item(g.links[k].def.good, P.x + P.dx * a, 0.72 + (i >> 2) * 0.22, P.z + P.dz * a, m.rotation.y + Math.PI / 2 - Math.PI / 2, 0.85); }
      if (g.links[k].cut) v.ringB.put(P.x, 0.12, P.z, FLAT, 2, 2, 1, 0.9, 0.12, 0.05);
    }
    const cut = g.links.iron?.cut; if (cut) { const s = 3 + Math.sin(t * 6) * 0.3; v.ringB.put(cut.x, 0.14, cut.z, FLAT, s, s, 1, 0.95, 0.15, 0.05); }
    if (this.spots.load) this.spots.load.visible = g.train?.st === 'wait' && !g.met;
    const T = g.train; if (!T) return;
    if (!this.train) { const one = (fn) => { const geo = new Geo(23); fn(geo); return v.mesh(geo, 0, 0); }; this.train = [one(TOWN.loco), one(TOWN.wagon)]; }
    const road = g.rails.train;
    [1.5, 4.5].forEach((d, i) => {
      const m = this.train[i], s = T.s + d; m.visible = s < road.len - 0.5; road.at(s, P); m.position.set(P.x, 0.2, P.z); m.rotation.y = Math.atan2(P.dx, P.dz);
      if (i && m.visible) for (let k = 0; k < g.loaded; k++) { const a = (k % 5) * 0.46 - 0.92, b = Math.floor(k / 5) % 2 ? 0.28 : -0.28; this.item('iron', P.x + P.dx * a + P.dz * b, 0.92 + Math.floor(k / 10) * 0.2, P.z + P.dz * a - P.dx * b, m.rotation.y, 0.9); }
    });
    this.steam = (this.steam || 0) - dt; if (this.steam <= 0 && this.train[0].visible) { this.steam = T.st === 'wait' ? 0.9 : 0.16; road.at(T.s + 0.65, P); v.puff(P.x, P.z, 1, 0.4, 2.6); }
  }

  stakes(road, on) { // five rows; they fall one by one as the spikes wear out
    const { v, g } = this, K = WORKS.spikes, r = g.roads[road]; this.rows ||= {};
    if (!this.rows[road]) this.rows[road] = [0, 1, 2, 3, 4].map((i) => { const p = r.at(r.len - K.to + 0.4 + i * (K.to - K.from - 0.8) / 4, {}), geo = new Geo(31 + i); TOWN.spikes(geo); const m = v.mesh(geo, p.x, p.z); m.rotation.y = Math.atan2(p.dx, p.dz); return m; });
    for (const m of this.rows[road]) { m.visible = on; if (on) v.pops.push({ o: m, t: 0 }); }
  }
  works(dt, t) { // the cannon works and the giant cannon
    const { v, g } = this, k = g.cast, c = g.cannon;
    if (k) {
      const heap = (good, x, n) => { for (let i = 0; i < n; i++) this.item(good, x - 0.72 + (i % 6) * 0.29, 0.22 + Math.floor(i / 6) * H[good], k.drop.z, Math.PI / 2, 1.05); };
      heap('iron', k.drop.x - 0.95, k.iron); heap('planks', k.drop.x + 0.95, k.planks); this.spots.cast.visible = ['iron', 'planks'].some((q) => g.hero.goods[q] > 0 && g.lacks(q) > 0);
      for (const f of k.men) if (!f.hid) v.need('smelter').push(f.x, f.hop + (f.moving ? Math.abs(Math.sin(f.walk)) * 0.07 : 0), f.z, f.face, 1, f.walk, f.moving ? 1 : 0, f.atk);
      if (k.t !== null) v.bar(k.x, 4.6, k.z - 1.5, 2.4, k.t / WORKS.cast.every, [1, 0.45, 0.05], 0.26);
    }
    if (!c) return;
    const one = (fn) => { const geo = new Geo(29); fn(geo); return v.mesh(geo, c.x, c.z); };
    this.gun ||= []; while (this.gun.length < k?.parts) { const m = one(TOWN['part' + (this.gun.length + 1)]); this.gun.push(m); v.pops.push({ o: m, t: 0 }); }
    for (const m of this.gun) { const b = c.kick * 0.7; m.rotation.y = c.face; m.position.set(c.x - Math.sin(c.face) * b, 0.35, c.z - Math.cos(c.face) * b); }
    this.balls ||= [0, 1, 2].map(() => one(TOWN.shot)); const left = (k?.parts || 0) - c.shots; this.balls.forEach((m, i) => { m.visible = i < left; m.position.set(c.x + 2.5, i < 2 ? 0.36 : 0.9, c.z + (i < 2 ? i * 0.74 - 0.37 : 0) + 0.6); });
    this.flying ||= one(TOWN.shot); this.flying.visible = !!c.ball;
    if (c.ball) { const b = c.ball, q = Math.min(1, b.t / b.T); this.flying.position.set(b.x + (b.e.x - b.x) * q, 2.7 + q * 0.5 + Math.sin(q * Math.PI) * 1.6, b.z + (b.e.z - b.z) * q); v.spark(this.flying.position.x, this.flying.position.y, this.flying.position.z, [1, 0.6, 0.2], 0.5, 0.1, 0.25); }
    const ready = g.armed && !!g.titan; this.spots.gun.visible = ready;
    if (ready) {
      const s = 2.6 + Math.sin(t * 7) * 0.3; v.ringB.put(c.stand.x, 0.14, c.stand.z, FLAT, s, s, 1, 1, 0.6, 0.1);
      if (c.fuse > 0) v.bar(c.x, 4.4, c.z, 2.8, c.fuse / WORKS.cannon.fuse, [1, 0.45, 0.05], 0.32);
      if (c.manned && Math.random() < 0.6) v.spark(c.x - Math.sin(c.face) * 0.9, 2.8, c.z - Math.cos(c.face) * 0.9, [1, 0.7, 0.2], 0.5, 0.1, 0.25, 'star');
    }
    const e = g.titan; if (e && Math.random() < dt * 7) for (const s of [-1, 1]) v.puff(e.x + Math.cos(e.face) * 0.55 * s - Math.sin(e.face) * 0.9, e.z - Math.sin(e.face) * 0.55 * s - Math.cos(e.face) * 0.9, 1, 0.3, 5.2);
  }

  frame(dt, t) {
    const { v, g } = this, h = g.hero;
    // the forest
    for (const k of g.trees) {
      if (k.n <= 0) { this.stumpB.put(k.x, 0, k.z, q.setFromAxisAngle(UP, k.turn), 1, 1, 1, ...W1); k.grow = 0; continue; }
      k.grow = Math.min(1, (k.grow ?? 1) + dt * 1.6); const s = k.size * (k.grow < 1 ? k.grow * (2 - k.grow) : 1), shake = k.hit < 0.3 ? Math.sin(k.hit * 45) * 0.09 * (1 - k.hit / 0.3) : 0;
      this.treeB.put(k.x, 0, k.z, rot(0, k.turn, shake), s, s, s, ...W1);
      if (k === h.tree) v.ringB.put(k.x, 0.1, k.z, FLAT, 2.2, 2.2, 2.2, 0.5, 0.7, 0.2);
    }
    // what the hero carries: behind the coins, two to a layer
    if (h.down <= 0) {
      let i = 0; const s = Math.sin(h.face), c = Math.cos(h.face);
      for (const good of Object.keys(this.goods)) for (let n = 0; n < h.goods[good]; n++, i++) { const d = 0.92 + (i & 1) * 0.27, y = 0.5 + h.hop + (i >> 1) * 0.25; this.item(good, h.x - s * d, y, h.z - c * d, h.face); }
    }
    for (const l of g.loot) { const k = Math.min(1, l.t / 0.4); this.item(l.good, l.fx + (l.x - l.fx) * k, 0.24 + Math.sin(k * Math.PI) * 1.3 + (k === 1 ? Math.sin(t * 3 + l.id) * 0.05 : 0), l.fz + (l.z - l.fz) * k, l.id, 1.35); }
    for (const c of Object.values(g.counters)) {
      const flat = c.good !== 'meat', wide = flat ? 0.29 : 0.52, per = flat ? 9 : 5;
      for (let i = 0; i < c.stock; i++) { const a = i % per; if (flat) this.item(c.good, c.x - 1.16 + a * wide, 1.18 + Math.floor(i / per) * H[c.good], c.z - 0.02, Math.PI / 2); else this.item('meat', c.x - 1.04 + a * wide, 1.2 + Math.floor(i / per / 2) * H.meat, c.z - 0.24 + (Math.floor(i / per) % 2) * 0.46, 0.4); }
      if (c.seller) v.need('seller').push(c.x + 1, 0, c.z - 1.05, 0, 1, 0, 0, c.seller.atk);
      if (this.spots[c.good]) this.spots[c.good].visible = h.goods[c.good] > 0 || (!c.seller && c.q.length > 0 && c.stock > 0);
    }
    if (g.yard) {
      const p = g.yard.pile; for (let i = 0; i < p.n; i++) this.item('wood', p.x - 0.72 + (i % 6) * 0.29, 0.22 + Math.floor(i / 6) * H.wood, p.z, Math.PI / 2, 1.05);
      this.spots.yard.visible = p.n > 0 && g.room > 0;
      for (const f of g.yard.men) { v.need('logger').push(f.x, f.hop + (f.moving ? Math.abs(Math.sin(f.walk)) * 0.07 : 0), f.z, f.face, 1, f.walk, f.moving ? 1 : 0, f.atk); for (let i = 0; i < f.load; i++) this.item('wood', f.x - Math.sin(f.face) * 0.36, 0.72 + f.hop + i * 0.22, f.z - Math.cos(f.face) * 0.36, f.face, 0.9); }
    }
    const heap = (p, k) => { for (let i = 0; i < p.n; i++) this.item(k, p.x - 0.72 + (i % 6) * 0.29, 0.22 + Math.floor(i / 6) * H[k], p.z, Math.PI / 2, 1.05); };
    if (g.mill) { this.turn = (this.turn || 0) + dt * (g.mill.busy > 0 ? 22 : 0); this.blade.rotation.z = -this.turn; }
    if (g.dock) { heap(g.dock, 'iron'); this.spots.dock.visible = g.dock.n > 0 && g.room > 0; }
    this.rails(dt, t); this.works(dt, t);
    for (const s of Object.values(g.spikes)) this.rows?.[s.road]?.forEach((m, i) => { m.visible = i >= 5 - Math.ceil((s.n / WORKS.spikes.uses) * 5); });
    for (const m of g.machines) {
      if (m.in) { heap(m.in, m.use); this.spots[m.job + 'in'].visible = h.goods[m.use] > 0; }
      heap(m.out, m.make); this.spots[m.job + 'out'].visible = m.out.n > 0 && g.room > 0;
      for (const f of m.men) if (!f.hid) v.need({ dig: 'miner', forge: 'smelter' }[m.job] || 'logger').push(f.x, f.hop + (f.moving ? Math.abs(Math.sin(f.walk)) * 0.07 : 0), f.z, f.face, 1, f.walk, f.moving ? 1 : 0, f.atk);
    }
    if (this.span) { // the bridge grows with every plank brought
      const n = Math.floor((g.bridged ? 1 : g.bridge.paid / g.bridge.cost) * 12);
      if (n !== this.laid) {
        this.laid = n; if (this.deck) { v.scene.remove(this.deck); this.deck.geometry.dispose(); this.deck = null; }
        if (n > 0) { const [a, b] = this.span, geo = new Geo(33); bridge(geo, g.roads[1], b - ((b - a) * n) / 12, b); this.deck = v.mesh(geo, 0, 0); }
      }
    }
    for (const e of g.enemies) if (e.bag) { // what a thief drags away
      for (let i = 0; i < e.bag.n; i++) this.item(e.bag.good, e.x - Math.sin(e.face) * 0.5, 1.05 + e.hop + i * 0.2, e.z - Math.cos(e.face) * 0.5, e.face, 0.8);
      v.ringB.put(e.x, 0.12, e.z, FLAT, 2.4 + Math.sin(t * 9) * 0.3, 2.4 + Math.sin(t * 9) * 0.3, 1, 0.9, 0.12, 0.05);
    }
    for (const f of g.folk) {
      v.need('folk' + f.look).push(f.x, f.moving ? Math.abs(Math.sin(f.walk)) * 0.07 : 0, f.z, f.face, 1, f.walk, f.moving ? 1 : 0, 0, f.cross ? -0.35 : 0);
      for (let i = 0; i < Math.min(4, f.got); i++) this.item(f.good, f.x + Math.sin(f.face) * 0.42, 0.62 + i * 0.22, f.z + Math.cos(f.face) * 0.42, f.face, 0.85);
      if (f.st === 'wait' && f.left < 25) v.bar(f.x, 1.75, f.z, 0.9, f.left / 25, f.left < 10 ? [0.8, 0.03, 0.04] : [0.9, 0.5, 0.04], 0.13); // patience running out
    }
    this.fly = this.fly.filter((f) => {
      f.t += dt; if (f.t < 0) return true; const k = Math.min(1, f.t / f.T), b = f.b || this.pack();
      this.item(f.good, f.a[0] + (b[0] - f.a[0]) * k, f.a[1] + (b[1] - f.a[1]) * k + Math.sin(k * Math.PI) * 1.2, f.a[2] + (b[2] - f.a[2]) * k, k * 6); return k < 1;
    });
    this.swing = Math.max(0, this.swing - dt * 0.35); this.bell.rotation.z = Math.sin(t * 13) * 0.75 * this.swing;
    for (const b of [this.treeB, this.stumpB, ...Object.values(this.goods)]) b.flush();
  }
}
