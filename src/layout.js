// Turns a level description into geometry: roads, wall rings, gates and building spots.
// Units are metres-ish. Hall sits at 0,0. +x is screen right, +z is towards the viewer.

const ROADS = [
  [[52, -8], [41, -5], [30, 0], [19.5, 5.5], [14.5, 8.6], [10, 9.6], [7, 7], [3.6, 3.6], [1.7, 1.7]],
  [[-8, 52], [-5, 41], [0, 30], [5.5, 19.5], [8.6, 14.5], [9.6, 10], [7, 7], [3.6, 3.6], [1.7, 1.7]],
  [[-46, 42], [-35, 34], [-24.5, 25.5], [-15.6, 17], [-11, 11.4], [-7, 7], [-3.6, 3.6], [-1.7, 1.7]],
  [[40, -46], [31, -34], [21, -23.5], [12.6, -14.2], [9.4, -9.8], [7, -7], [3.6, -3.6], [1.7, -1.7]],
];
const PIVOT = [3, 3, 3, 3]; // control points further out than this swing with the level's bend

const RINGS = {
  front:  [[[14, 0], [0, 14]]],
  back:   [[[0, 14], [-14, 0], [0, -14], [14, 0]]],
  bailey: [[[14, 0], [24, 10], [10, 24], [0, 14]]],
  expand: [[[14, 0], [16, -10], [8, -18], [-3, -23]], [[0, 14], [-10, 20], [-20.5, 14], [-25, 4]]],
};

// Towers: where they stand, where their upgrade pads go (up), the side the branch pads fan out to (fan)
export const SLOTS = {
  T1:  { x: 10.6, z: 3.4,   up: [12.9, 5.0],   fan: [0.7, -0.7],  road: 0 },
  T2:  { x: 3.4,  z: 10.6,  up: [5.0, 12.9],   fan: [-0.7, 0.7],  road: 0 },
  T3:  { x: 22.4, z: 10.2,  up: [19.2, 11.6],  fan: [-0.7, 0.7],  road: 0 },
  T4:  { x: 10.2, z: 22.4,  up: [11.6, 19.2],  fan: [0.7, -0.7],  road: 1 },
  T5:  { x: 16.9, z: 2.6,   up: [19.4, -0.4],  fan: [0.7, 0.7],   road: 0 },
  T6:  { x: 2.6,  z: 16.9,  up: [-0.4, 19.4],  fan: [0.7, 0.7],   road: 1 },
  T7:  { x: -10.6, z: 3.4,  up: [-13.2, 5.2],  fan: [-0.7, -0.7], road: 2 },
  T8:  { x: -3.4, z: 10.6,  up: [-5.4, 13.2],  fan: [0.7, 0.7],   road: 2 },
  T9:  { x: 10.6, z: -3.4,  up: [12.8, -5.6],  fan: [0.7, 0.7],   road: 3 },
  T10: { x: 3.4,  z: -10.6, up: [5.0, -13.2],  fan: [-0.7, -0.7], road: 3 },
};
export const SPOTS = {
  M1: [-6.8, -2.8], M2: [-2.8, -6.8], pile: [-3.9, -3.9],
  mega: [-13.6, -9.8],
  recruit: [-6.9, 2.2], recruitUp: [-5.2, -0.2], tent: [-8.5, 1.2],
  walls: [0.6, -10.4],
  B1: [0, 7.7], B1up: [0, 4.6], B2: [7.7, 0], B2up: [4.6, 0],
  range: [12.8, 12.8], rangeUp: [15.6, 15.6],
  expand: [-10.4, -0.6],
  smith: [-5.2, -16.4], smithUp: [-1.4, -16.8],
  stable: [-17.6, 1.2], stableUp: [-17.6, -3],
};
// Wizard sites: one beside each road, a tower in the middle and room for five choice pads around it.
const SITES = [{ at: [23.7, -3.6], rot: 30 }, { at: [-3.6, 23.7], rot: 60 }, { at: [-16.9, 9.7], rot: 0 }, { at: [18.1, -12], rot: 330 }];
export const CLIFFS = [[-30, 5, 5], [-30, -4, 5.5], [-27, -13, 6], [-22, -21, 6], [-14, -28, 6], [-5, -31, 5.5]];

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
  const m = level.mirror || 1;
  const fx = (p) => [p[0] * m, p[1]];
  const roads = level.roads.map((r, idx) => {
    const base = ROADS[r], piv = base[PIVOT[r]];
    const a = ((level.bend || 0) * (r % 2 ? -1 : 1) * Math.PI) / 180;
    const pts = base.map((p, i) => {
      if (i >= PIVOT[r]) return p;
      const dx = p[0] - piv[0], dz = p[1] - piv[1], k = a * (PIVOT[r] - i) * 0.6;
      return [piv[0] + dx * Math.cos(k) - dz * Math.sin(k), piv[1] + dx * Math.sin(k) + dz * Math.cos(k)];
    }).map(fx);
    const road = new Road(idx, pts);
    road.kind = r;
    return road;
  });

  const gates = [], walls = [];
  for (const [ring, lines] of Object.entries(RINGS)) {
    for (const line0 of lines) {
      const line = line0.map(fx);
      for (let i = 0; i < line.length - 1; i++) {
        const a = line[i], b = line[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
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
        if (level.roads.some((r) => Object.values(SLOTS).some((s) => s.road === r && Math.hypot(s.x * m - x, s.z - z) < 2.6))) continue;
        const on = g.on.map(({ road, s }) => { const n = roads[road].nearest(x, z), p = roads[road].at(n.s, {}); return { road, s: n.s, off: (z - p.z) * p.dx - (x - p.x) * p.dz, skew: Math.abs(n.s - s) }; });
        g.holes.push({ x, z, on, cost: far + on.reduce((a, o) => a + o.skew * 2, 0) });
      }
    }
    g.holes.sort((a, b) => a.cost - b.cost);
    // best spot, plus the best one on the other side of the gate
    const [p] = g.holes, q = p && g.holes.find((o) => (o.x - g.x) * (p.x - g.x) + (o.z - g.z) * (p.z - g.z) < 0);
    g.holes = [p, q].filter(Boolean);
  }

  const slots = {};
  for (const [id, s] of Object.entries(SLOTS)) {
    if (!level.roads.includes(s.road)) continue;
    slots[id] = { id, x: s.x * m, z: s.z, up: fx(s.up), fan: fx(s.fan), road: s.road };
  }
  const sites = !level.magic ? [] : level.roads.map((r, road) => {
    const { at, rot } = SITES[r], ring = [0, 1, 2, 3, 4].map((i) => { const a = ((rot + i * 72) * Math.PI) / 180; return [at[0] + Math.cos(a) * 3.1, at[1] + Math.sin(a) * 3.1]; });
    ring.sort((a, b) => b[1] - a[1]); // the camera looks north, so tiles in front of the tower come first
    return { id: 'E' + r, road, kind: r, x: at[0] * m, z: at[1], ring: ring.map(fx) };
  });
  const spots = Object.fromEntries(Object.entries(SPOTS).map(([k, v]) => [k, fx(v)]));
  const cliffs = CLIFFS.map(([x, z, r]) => ({ x: x * m, z, r }));
  return { mirror: m, roads, gates, walls, slots, sites, spots, cliffs, hall: { x: 0, z: 0, r: 2.3 } };
}
