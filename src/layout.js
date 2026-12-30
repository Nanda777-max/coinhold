// Turns a level description into geometry: roads, wall rings, gates and building spots.
// lanes are roads no enemy uses (chapter 2: the way customers come).
import { MAPS } from './maps.js';

const PIVOT = 3; // on maps that swing, control points further out than this turn with the level's bend

function catmull(pts, step = 0.25) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 0.2));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((a) => 0.5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t3)));
    }
  }
  out.push(pts[pts.length - 1]);
  // resample to even spacing so distance along the road is a plain array index
  const res = [out[0]];
  let acc = 0;
  for (let i = 1; i < out.length; i++) {
    let [ax, az] = out[i - 1];
    const [bx, bz] = out[i];
    let d = Math.hypot(bx - ax, bz - az);
    while (acc + d >= step) {
      const t = (step - acc) / d;
      ax += (bx - ax) * t; az += (bz - az) * t;
      res.push([ax, az]);
      d = Math.hypot(bx - ax, bz - az);
      acc = 0;
    }
    acc += d;
  }
  return res;
}
// how far x,z is from a line of points
export function lineDist(x, z, pts) {
  let near = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], bx = pts[i + 1][0] - ax, bz = pts[i + 1][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz)));
    near = Math.min(near, Math.hypot(x - ax - bx * t, z - az - bz * t));
  }
  return near;
}

export class Road {
  constructor(id, pts) {
    this.id = id; this.step = 0.25;
    this.pts = catmull(pts, this.step);
    this.len = (this.pts.length - 1) * this.step;
  }
  at(s, out = {}) {
    const f = Math.max(0, Math.min(this.pts.length - 1.001, s / this.step));
    const i = Math.floor(f), t = f - i, a = this.pts[i], b = this.pts[i + 1];
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    out.x = a[0] + dx * t; out.z = a[1] + dz * t; out.dx = dx / l; out.dz = dz / l;
    return out;
  }
  nearest(x, z) {
    let best = 0, bd = Infinity;
    for (let i = 0; i < this.pts.length; i++) {
      const d = (this.pts[i][0] - x) ** 2 + (this.pts[i][1] - z) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
    return { s: best * this.step, d: Math.sqrt(bd) };
  }
}

function cross(a, b, c, d) {
  const r0 = b[0] - a[0], r1 = b[1] - a[1], s0 = d[0] - c[0], s1 = d[1] - c[1];
  const den = r0 * s1 - r1 * s0;
  if (Math.abs(den) < 1e-9) return null;
  const t = ((c[0] - a[0]) * s1 - (c[1] - a[1]) * s0) / den, u = ((c[0] - a[0]) * r1 - (c[1] - a[1]) * r0) / den;
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? { t, u, x: a[0] + r0 * t, z: a[1] + r1 * t } : null;
}

export const GATE_W = 3.9;

export function buildLayout(level) {
  const map = level.town || MAPS[level.map || 'cross'], m = level.mirror || 1, turn = level.turn || 0;
  const fx = ([x, z]) => { x *= m; for (let i = 0; i < turn; i++) [x, z] = [-z || 0, x]; return [x, z]; }; // flip, then quarter turns
  const line = (l) => l.map(fx);
  const roads = level.roads.map((r, idx) => {
    const base = map.roads[r], piv = base[PIVOT];
    const a = map.swing ? ((level.bend || 0) * (r % 2 ? -1 : 1) * Math.PI) / 180 : 0;
    const pts = base.map((p, i) => {
      if (i >= PIVOT) return p;
      const dx = p[0] - piv[0], dz = p[1] - piv[1], k = a * (PIVOT - i) * 0.6;
      return [piv[0] + dx * Math.cos(k) - dz * Math.sin(k), piv[1] + dx * Math.sin(k) + dz * Math.cos(k)];
    });
    const road = new Road(idx, line(pts));
    road.kind = r;
    return road;
  });
  const slots = {};
  for (const [id, s] of Object.entries(map.slots)) {
    if (!level.roads.includes(s.road)) continue;
    const [x, z] = fx([s.x, s.z]);
    slots[id] = { id, x, z, up: fx(s.up), fan: fx(s.fan), road: s.road };
  }

  const gates = [], walls = [];
  for (const [ring, lines] of Object.entries(map.rings)) {
    for (const pts of lines.map(line)) {
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const cuts = [];
        for (const road of roads) {
          for (let k = 0; k < road.pts.length - 1; k++) {
            const c = cross(a, b, road.pts[k], road.pts[k + 1]);
            if (!c) continue;
            const s = (k + c.u) * road.step;
            let g = cuts.find((q) => Math.hypot(q.x - c.x, q.z - c.z) < 2.5);
            if (!g) {
              g = { id: gates.length, ring, x: c.x, z: c.z, ang: Math.atan2(b[1] - a[1], b[0] - a[0]), t: c.t, on: [] };
              gates.push(g); cuts.push(g);
            }
            if (!g.on.some((o) => o.road === road.id)) g.on.push({ road: road.id, s });
          }
        }
        cuts.sort((p, q) => p.t - q.t);
        let from = 0;
        const half = GATE_W / 2 / L;
        const piece = (t0, t1) => {
          if ((t1 - t0) * L > 0.3) walls.push({ ring, a: [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0], b: [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1] });
        };
        for (const g of cuts) { piece(from, g.t - half); from = g.t + half; }
        piece(from, 1);
      }
    }
  }

  // where a wallbreaker can blow a hole: a stretch of wall close to each gate, clear of the towers
  for (const g of gates) {
    g.holes = [];
    for (const w of walls) {
      if (w.ring !== g.ring) continue;
      const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]);
      for (let t = 1.3; t <= L - 1.3; t += 0.4) {
        const x = w.a[0] + ((w.b[0] - w.a[0]) * t) / L, z = w.a[1] + ((w.b[1] - w.a[1]) * t) / L, far = Math.hypot(x - g.x, z - g.z);
        if (far < GATE_W / 2 + 1.5 || far > 8) continue;
        if (gates.some((q) => q !== g && Math.hypot(q.x - x, q.z - z) < GATE_W / 2 + 1.2)) continue;
        if (Object.values(slots).some((s) => Math.hypot(s.x - x, s.z - z) < 2.6)) continue;
        const on = g.on.map(({ road, s }) => { const n = roads[road].nearest(x, z), p = roads[road].at(n.s, {}); return { road, s: n.s, off: (z - p.z) * p.dx - (x - p.x) * p.dz, skew: Math.abs(n.s - s) }; });
        g.holes.push({ x, z, on, cost: far + on.reduce((a, o) => a + o.skew * 2, 0) });
      }
    }
    g.holes.sort((a, b) => a.cost - b.cost);
    // best spot, plus the best one on the other side of the gate
    const [p] = g.holes, q = p && g.holes.find((o) => (o.x - g.x) * (p.x - g.x) + (o.z - g.z) * (p.z - g.z) < 0);
    g.holes = [p, q].filter(Boolean);
  }

  const sites = !level.magic ? [] : level.roads.map((r, road) => {
    const { at, rot } = map.sites[r], [x, z] = fx(at), ring = [0, 1, 2, 3, 4].map((i) => { const a = ((rot + i * 72) * Math.PI) / 180; return fx([at[0] + Math.cos(a) * 3.1, at[1] + Math.sin(a) * 3.1]); });
    ring.sort((a, b) => b[1] - a[1]); // the camera looks north, so tiles in front of the tower come first
    return { id: 'E' + r, road, kind: r, x, z, ring };
  });
  const spots = Object.fromEntries(Object.entries(map.spots).map(([k, v]) => [k, fx(v)]));
  const cliffs = map.cliffs.map(([cx, cz, r]) => { const [x, z] = fx([cx, cz]); return { x, z, r }; });
  const ridges = (map.ridges || []).map((q) => ({ r: q.r, pts: line(q.pts) }));
  const water = map.water ? { w: map.water.w, road: new Road(-1, line(map.water.pts)) } : null;
  return { fx, roads, gates, walls, slots, sites, spots, cliffs, ridges, water, homes: (map.homes || []).map(fx), lanes: (map.lanes || []).map((p, i) => new Road(-50 - i, line(p))), paths: (map.paths || []).map((p, i) => new Road(-2 - i, line(p))), hall: { x: 0, z: 0, r: 2.3 } };
}
