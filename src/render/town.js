// Everything chapter 2 adds to the picture. View calls load once, event for each game event and frame before it flushes.
import * as THREE from 'three';
import { Geo, seeded } from './geo.js';
import { TOWN } from './town-models.js';
import { bridge } from './models.js';

const UP = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), e = new THREE.Euler(), rot = (x, y, z) => q.setFromEuler(e.set(x, y, z, 'YXZ'));
const FLAT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
const W1 = [1, 1, 1], H = { wood: 0.25, meat: 0.27, planks: 0.23 }; // height of one layer

export class TownView {
  constructor(view, Bits) { this.v = view; this.g = view.g; this.Bits = Bits; this.fly = []; this.swing = 0; this.spots = {}; }
  free(x, z) { // where the wild trees may grow: not in town, not in the forest and not around the market road
    const F = this.g.level.town.forest;
    return !(x > -19 && x < 12.4 && z > -13 && z < 19.5) && !(x > F.x[0] - 2.4 && x < 9 && z > F.z[0] - 2.4 && z < F.z[1] + 3);
  }
  load() {
    const { v, g } = this, B = v.B, F = g.level.town.forest, C = g.level.town.counters;
    const bits = (fn, max) => { const geo = new Geo(3); fn(geo); return new this.Bits(v.scene, geo.build(), v.mat.clone(), max, { shadow: true }); };
    this.goods = { wood: bits(TOWN.log, 300), meat: bits(TOWN.meat, 220), planks: bits(TOWN.planks, 220) };
    this.treeB = bits(TOWN.tree, 40); this.stumpB = bits(TOWN.stump, 40);
    const patch = (x0, z0, x1, z1, y, color, r = 2.5) => {
      const s = new THREE.Shape(), w = (x1 - x0) / 2, h = (z1 - z0) / 2; s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h);
      const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 6), new THREE.MeshLambertMaterial({ color })); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true; v.scene.add(m);
    };
    const xs = Object.values(C).map((c) => c[0]), z = C.wood[1], x0 = Math.min(...xs) - 2.7, x1 = Math.max(...xs) + 3.6;
    patch(x0 - 0.2, z - 3.6, x1 + 0.2, 16.5, 0.017, B.roadEdge); patch(x0, z - 3.4, x1, 16.3, 0.03, B.road);
    patch(F.x[0] - 2, F.z[0] - 2, F.x[1] + 1.6, F.z[1] + 1.8, 0.006, '#3f9a74', 4);
    const put = (fn, x, zz, ry = 0) => { const geo = new Geo(Math.round(Math.abs(x * 13 + zz * 7)) + 1); fn(geo); const m = v.mesh(geo, x, zz); m.rotation.y = ry; return m; };
    put(TOWN.arch, -0.8, 17); this.ruin = put(TOWN.broken, 14.6, 0.2);
    this.span = null; this.laid = -1; this.deck = null;
    if (g.bridge) { const road = g.roads[1], W = g.layout.water; for (let s = 0; s <= road.len; s += 0.25) { const p = road.at(s, {}); if (W.road.nearest(p.x, p.z).d < W.w + 0.7) this.span = [this.span ? this.span[0] : s, s]; } }
    const [bx, bz] = g.layout.spots.bell; put(TOWN.frame, bx, bz); this.bell = put(TOWN.bell, bx, bz); this.bell.position.y = 1.85;
    // spring flowers
    const r = seeded(12), fl = new Geo(4), hues = ['#ffd1e3', '#fff3b0', '#ffffff', '#c9b6ff'];
    for (let i = 0; i < 260; i++) { const x = (r() - 0.5) * 90, zz = (r() - 0.5) * 80; if (Math.hypot(x, zz) < 6 || [...g.roads, ...g.layout.lanes].some((k) => k.nearest(x, zz).d < 2.3) || (x > x0 && x < x1 && zz > z - 4 && zz < 17) || g.layout.water.road.nearest(x, zz).d < 2.8) continue; fl.ball(0.11, hues[i % 4], x, 0.16, zz, { d: 0, lo: 1 }); fl.box(0.03, 0.16, 0.03, '#2b9476', x, 0.07, zz); }
    v.mesh(fl, 0, 0).castShadow = false;
  }
  event(ev) {
    const { v, g } = this;
    if (ev.type === 'build') {
      const a = ev.act, put = (fn, x, z, r) => { const geo = new Geo(Math.round(Math.abs(x * 13 + z * 7)) + 5); fn(geo); const m = v.mesh(geo, x, z); v.pops.push({ o: m, t: 0 }); v.beam(x, z, r); v.puff(x, z, 10, r); return m; };
      if (a.t === 'counter') { const c = g.counters[a.good]; put((geo) => TOWN.stall(geo, a.good), c.x, c.z, 1.8); this.spots[a.good] = v.spot(c.stand.x, c.stand.z); }
      else if (a.t === 'saw') {
        put(TOWN.saw, ev.x, ev.z, 2.2); const geo = new Geo(8); TOWN.blade(geo); this.blade = v.mesh(geo, ev.x + 0.25, ev.z + 0.1); this.blade.position.y = 0.95;
        for (const p of [g.mill.in, g.mill.out]) put(TOWN.rack, p.x, p.z, 1.2); this.spots.in = v.spot(g.mill.in.x, g.mill.in.z); this.spots.out = v.spot(g.mill.out.x, g.mill.out.z);
      } else if (a.t === 'bridge') { this.ruin.visible = false; const p = g.roads[1].at(this.span[0], {}), q2 = g.roads[1].at(this.span[1], {}); v.beam((p.x + q2.x) / 2, 0, 2.6); v.puff((p.x + q2.x) / 2, 0, 16, 2.6); }
      else if (a.t === 'yard') { const p = g.yard.pile; put(TOWN.yard, ev.x, ev.z, 2); put(TOWN.rack, p.x, p.z, 1.2); this.spots.yard = v.spot(p.x, p.z); }
    } else if (ev.type === 'haul') { for (let i = 0; i < Math.min(4, ev.n); i++) this.fly.push({ good: ev.good, a: ev.from || this.pack(), b: ev.to, t: -i * 0.05, T: 0.28 }); }
    else if (ev.type === 'chop') { v.debris(ev.x, 0.7, ev.z + 0.3, [0.85, 0.6, 0.32], ev.down ? 9 : 3, 3.4, 0.16); v.debris(ev.x, 2.1, ev.z, [0.25, 0.55, 0.16], ev.down ? 12 : 2, 2.6, 0.2, 7); if (ev.down) v.puff(ev.x, ev.z, 7, 0.9); }
    else if (ev.type === 'saw') v.debris(ev.x + 0.5, 1, ev.z - 1.6, [0.95, 0.78, 0.45], 4, 2.6, 0.12);
    else if (ev.type === 'steal') { v.puff(ev.x, ev.z, 6, 0.7); v.spark(ev.x, 1.2, ev.z, [1, 0.25, 0.1], 0.6, 3.4, 0.4, 'ring'); }
    else if (ev.type === 'escape') v.puff(ev.x, ev.z, 8, 0.9);
    else if (ev.type === 'sale') v.spark(ev.x, 1.4, ev.z, [1, 0.6, 0.15], 0.6, 3, 0.35);
    else if (ev.type === 'huff') { v.puff(ev.x, ev.z, 5, 0.5, 1.4); v.spark(ev.x, 1.6, ev.z, [0.9, 0.1, 0.1], 0.5, 2, 0.4, 'ring'); }
    else if (ev.type === 'alarm' || ev.type === 'bonus') this.swing = 1;
    else if (ev.type === 'goal') for (const c of Object.values(g.counters)) v.beam(c.x, c.z, 1.8);
  }
  pack() { const h = this.g.hero; return [h.x - Math.sin(h.face), 0.7 + h.hop + (this.g.load >> 1) * 0.25, h.z - Math.cos(h.face)]; }
  item(good, x, y, z, yaw, s = 1) { this.goods[good].put(x, y, z, rot(0, yaw, 0), s, s, s, ...W1); }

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
    if (g.mill) {
      const m = g.mill; for (const [p, k] of [[m.in, 'wood'], [m.out, 'planks']]) for (let i = 0; i < p.n; i++) this.item(k, p.x - 0.72 + (i % 6) * 0.29, 0.22 + Math.floor(i / 6) * H[k], p.z, Math.PI / 2, 1.05);
      this.turn = (this.turn || 0) + dt * (m.busy > 0 ? 22 : 0); this.blade.rotation.z = -this.turn; this.spots.in.visible = h.goods.wood > 0; this.spots.out.visible = m.out.n > 0 && g.room > 0;
      for (const f of m.men) v.need('logger').push(f.x, f.hop + (f.moving ? Math.abs(Math.sin(f.walk)) * 0.07 : 0), f.z, f.face, 1, f.walk, f.moving ? 1 : 0, f.atk);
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
