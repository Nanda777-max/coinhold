// Small kit for making low-poly models in code: stack coloured primitives, merge into one geometry.
import * as THREE from 'three';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(), C2 = new THREE.Color();
const cache = new Map();
const base = (key, make) => {
  if (!cache.has(key)) { const g = make(); cache.set(key, g.index ? g.toNonIndexed() : g); }
  return cache.get(key);
};

export function seeded(seed) { let a = seed >>> 0; return () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; }; }

export class Geo {
  constructor(seed = 1) { this.pos = []; this.col = []; this.anim = []; this.r = seeded(seed); this.a = null; }
  // everything added inside limb() swings around a pivot: swing while walking, hit while attacking
  limb(pivotY, pivotZ, swing, hit, fn) { const old = this.a; this.a = [pivotY, pivotZ, swing, hit]; fn(); this.a = old; return this; }
  add(geo, color, x = 0, y = 0, z = 0, o = {}) {
    E.set(o.rx || 0, o.ry || 0, o.rz || 0, o.order || 'YXZ');
    M.compose(P.set(x, y, z), Q.setFromEuler(E), S.set(o.sx ?? o.s ?? 1, o.sy ?? o.s ?? 1, o.sz ?? o.s ?? 1));
    const src = geo.attributes.position, lo = o.lo ?? 0.8, v = P, start = this.pos.length;
    let min = Infinity, max = -Infinity;
    const jit = o.jitter || 0, seen = jit ? new Map() : null;
    for (let i = 0; i < src.count; i++) {
      v.fromBufferAttribute(src, i);
      if (jit) { // same corner moves the same way on every face
        const k = [v.x, v.y, v.z].map((n) => Math.round(n * 1000)).join(); // rounded, so -0 and 0 are one corner
        if (!seen.has(k)) seen.set(k, [(this.r() - 0.5) * jit, (this.r() - 0.5) * jit, (this.r() - 0.5) * jit]);
        const j = seen.get(k); v.x += j[0]; v.y += j[1]; v.z += j[2];
      }
      v.applyMatrix4(M);
      this.pos.push(v.x, v.y, v.z);
      min = Math.min(min, v.y); max = Math.max(max, v.y);
    }
    C.set(color);
    if (o.vary) C.offsetHSL(0, 0, (this.r() - 0.5) * o.vary);
    if (o.top) C2.set(o.top);
    const a = this.a || [0, 0, 0, 0], h = max - min || 1;
    for (let i = start; i < this.pos.length; i += 9) {
      const p = this.pos;
      const ux = p[i + 3] - p[i], uy = p[i + 4] - p[i + 1], uz = p[i + 5] - p[i + 2], wx = p[i + 6] - p[i], wy = p[i + 7] - p[i + 1], wz = p[i + 8] - p[i + 2];
      const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, up = ny / (Math.hypot(nx, ny, nz) || 1);
      const c = o.top && up > 0.6 ? C2 : C;
      for (let k = 0; k < 3; k++) { const g = lo + (1 - lo) * ((p[i + k * 3 + 1] - min) / h); this.col.push(c.r * g, c.g * g, c.b * g); this.anim.push(a[0], a[1], a[2], a[3]); }
    }
    return this;
  }
  box(w, h, d, color, x, y, z, o = {}) { return this.add(base('box', () => new THREE.BoxGeometry(1, 1, 1)), color, x, y, z, { ...o, sx: w, sy: h, sz: d }); }
  cyl(rt, rb, h, color, x, y, z, o = {}) { const n = o.n || 8, k = Math.round((rt / rb) * 100) / 100; return this.add(base(`cyl${n}_${k}`, () => new THREE.CylinderGeometry(k, 1, 1, n)), color, x, y, z, { ...o, sx: rb, sy: h, sz: rb * (o.flat ?? 1) }); }
  cone(r, h, color, x, y, z, o = {}) { const n = o.n || 7; return this.add(base(`cone${n}`, () => new THREE.ConeGeometry(1, 1, n)), color, x, y, z, { ...o, sx: r, sy: h, sz: r * (o.flat ?? 1) }); }
  ball(r, color, x, y, z, o = {}) { const d = o.d ?? 1; return this.add(base(`ico${d}`, () => new THREE.IcosahedronGeometry(1, d)), color, x, y, z, { ...o, sx: r * (o.kx ?? 1), sy: r * (o.ky ?? 1), sz: r * (o.kz ?? 1) }); }
  dome(r, color, x, y, z, o = {}) { return this.add(base('dome', () => new THREE.SphereGeometry(1, 9, 4, 0, Math.PI * 2, 0, Math.PI * 0.55)), color, x, y, z, { ...o, sx: r * (o.kx ?? 1), sy: r * (o.ky ?? 1), sz: r * (o.kz ?? 1) }); }
  ring(r, t, color, x, y, z, o = {}) { const arc = o.arc ?? Math.PI * 2; return this.add(base(`tor${(t / r).toFixed(2)}_${arc.toFixed(2)}`, () => new THREE.TorusGeometry(1, t / r, 5, 14, arc)), color, x, y, z, { ...o, s: r }); }
  build(withAnim = false) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    if (withAnim) g.setAttribute('aAnim', new THREE.Float32BufferAttribute(this.anim, 4));
    g.computeVertexNormals();
    return g;
  }
}
