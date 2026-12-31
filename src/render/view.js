// Draws a Game. Reads its state every frame and reacts to its events.
import * as THREE from 'three';
import { Geo, seeded } from './geo.js';
import { UNITS, BUILD, heroModel, treeModel, towerBody, towerHead, wallPiece, wallRubble, gateLeaf, gatePost, cliff, ridge, bridge, homePlot, TOWER_TOP } from './models.js';
import { drawPad } from './pads.js';
import { BIOMES } from '../data.js';
import { ELEMENTS } from '../elements.js';
import { GATE_W, lineDist } from '../layout.js';
import { TownView } from './town.js';

const PITCH = (53 * Math.PI) / 180, FOV = 32;
const mat = new THREE.Matrix4(), quat = new THREE.Quaternion(), eul = new THREE.Euler(0, 0, 0, 'YXZ'), vec = new THREE.Vector3(), scl = new THREE.Vector3(), col = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0), FWD = new THREE.Vector3(0, 0, 1);
const camQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-PITCH, 0, 0));

// ---------------------------------------------------------------- materials
const lambert = () => new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
function unitMaterial() {
  const m = lambert();
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aAnim;\nattribute vec4 iAnim;\nvarying float vTint;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float ang = aAnim.z * sin(iAnim.x) * iAnim.y + aAnim.w * iAnim.z;
        vec3 pv = vec3(0.0, aAnim.x, aAnim.y), q0 = transformed - pv;
        float sa = sin(ang), ca = cos(ang);
        transformed = vec3(q0.x, q0.y * ca - q0.z * sa, q0.y * sa + q0.z * ca) + pv;
        vTint = iAnim.w;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vTint;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        if (vTint < 0.0) { float g = dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(g * 0.8 + 0.1), min(1.0, -vTint)); }`)
      .replace('#include <opaque_fragment>', 'outgoingLight = mix(outgoingLight, vec3(1.0), clamp(vTint, 0.0, 1.0) * 0.75);\n#include <opaque_fragment>');
  };
  return m;
}

class Batch { // many copies of one character
  constructor(scene, geo, material, max) {
    this.max = max; this.n = 0;
    this.anim = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('iAnim', this.anim);
    this.mesh = new THREE.InstancedMesh(geo, material, max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.castShadow = true; this.mesh.frustumCulled = false; this.mesh.count = 0;
    scene.add(this.mesh);
  }
  push(x, y, z, yaw, s, phase = 0, amp = 0, atk = 0, tint = 0, pitch = 0, roll = 0) {
    if (this.n >= this.max) return;
    eul.set(pitch, yaw, roll);
    mat.compose(vec.set(x, y, z), quat.setFromEuler(eul), typeof s === 'number' ? scl.setScalar(s) : scl.copy(s));
    mat.toArray(this.mesh.instanceMatrix.array, this.n * 16);
    const a = this.anim.array, i = this.n * 4;
    a[i] = phase; a[i + 1] = amp; a[i + 2] = atk; a[i + 3] = tint;
    this.n++;
  }
  flush() {
    this.mesh.count = this.n;
    if (this.n) { this.mesh.instanceMatrix.needsUpdate = true; this.anim.needsUpdate = true; }
    this.n = 0;
  }
}

class Bits { // plain instanced shapes with a colour each: coins, arrows, sparks, bars
  constructor(scene, geo, material, max, o = {}) {
    this.max = max; this.n = 0;
    this.mesh = new THREE.InstancedMesh(geo, material, max);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.setColorAt(0, col.set('#fff')); this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false; this.mesh.count = 0;
    this.mesh.castShadow = !!o.shadow; this.mesh.renderOrder = o.order || 0;
    scene.add(this.mesh);
  }
  put(x, y, z, q, sx, sy, sz, r, g, b) {
    if (this.n >= this.max) return;
    mat.compose(vec.set(x, y, z), q, scl.set(sx, sy, sz));
    mat.toArray(this.mesh.instanceMatrix.array, this.n * 16);
    const c = this.mesh.instanceColor.array, i = this.n * 3; c[i] = r; c[i + 1] = g; c[i + 2] = b;
    this.n++;
  }
  flush() { this.mesh.count = this.n; if (this.n) { this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true; } this.n = 0; }
}

function canvasTex(size, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const glowTex = () => canvasTex(64, (x, s) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, s, s); });
const starTex = () => canvasTex(128, (x) => { // the icy burst the towers make on impact
  x.translate(64, 64); const g = x.createRadialGradient(0, 0, 0, 0, 0, 60); g.addColorStop(0, '#fff'); g.addColorStop(0.5, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g;
  for (let i = 0; i < 9; i++) { x.rotate((Math.PI * 2) / 9); const l = i % 2 ? 60 : 42; x.beginPath(); x.moveTo(-7, 0); x.lineTo(0, -l); x.lineTo(7, 0); x.fill(); }
  x.beginPath(); x.arc(0, 0, 15, 0, 7); x.fill();
});
const ringTex = () => canvasTex(128, (x) => { x.strokeStyle = '#fff'; x.lineWidth = 9; x.beginPath(); x.arc(64, 64, 54, 0, 7); x.stroke(); x.globalAlpha = 0.25; x.fillStyle = '#fff'; x.fill(); });
const spotTex = () => canvasTex(256, (x) => { // the circle to stand in: recruit camp and archer posts with room
  x.fillStyle = 'rgba(37,99,240,.34)'; x.beginPath(); x.arc(128, 128, 116, 0, 7); x.fill();
  x.strokeStyle = '#fff'; x.lineWidth = 9; x.setLineDash([42, 24.3]); x.beginPath(); x.arc(128, 128, 118, 0, 6.2832); x.stroke();
});
const beamTex = () => canvasTex(64, (x, s) => { const g = x.createLinearGradient(0, 0, 0, s); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.95)'); x.fillStyle = g; x.fillRect(0, 0, s, s); });

const aimTex = () => canvasTex(256, (x) => { // the red and white crosshair on a wall a wallbreaker has picked
  const arc = (r, w, c) => { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.arc(128, 128, r, 0, 6.2832); x.stroke(); };
  x.fillStyle = 'rgba(224,38,47,.28)'; x.beginPath(); x.arc(128, 128, 112, 0, 6.2832); x.fill();
  arc(112, 26, '#fff'); arc(112, 14, '#e0262f'); arc(58, 22, '#fff'); arc(58, 11, '#e0262f');
  for (const [w, len, c] of [[30, 78, '#fff'], [16, 72, '#e0262f']]) { x.fillStyle = c; for (let i = 0; i < 4; i++) { x.save(); x.translate(128, 128); x.rotate((i * Math.PI) / 2); x.fillRect(-w / 2, -125 + (78 - len) / 2, w, len); x.restore(); } }
});
const FLAT = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);

const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
const COL = { violet: lin('#c9b6ff'), ice: lin('#9fd8ff'), fire: lin('#ff9a3a'), gold: lin('#ffc94a'), hero: lin('#ffe9a8'), white: [1, 1, 1], smoke: lin('#d9d3dc'), wood: lin('#a06a50'), rock: lin('#a79eb4'), red: lin('#e0262f'), green: lin('#7bf08a'), dark: lin('#2b2433'), blue: lin('#4f93ff') };

for (const [k, e] of Object.entries(ELEMENTS)) COL['el_' + k] = lin(e.color);
const elCol = (el) => COL['el_' + el];
// little signs that pop over a monster: it is being fed, or this magic really hurts it
const signTex = (up) => canvasTex(128, (x) => {
  x.lineJoin = 'round'; x.translate(64, 64);
  if (up) { x.beginPath(); for (const y of [-6, 30]) { x.moveTo(-40, y + 18); x.lineTo(0, y - 22); x.lineTo(40, y + 18); } x.lineCap = 'round'; x.lineWidth = 34; x.strokeStyle = '#0c3b16'; x.stroke(); x.lineWidth = 19; x.strokeStyle = '#6dff63'; x.stroke(); return; }
  x.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, r = i % 2 ? 26 : 56; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.lineWidth = 12; x.strokeStyle = '#7a2a00'; x.stroke(); x.fillStyle = '#ffd23e'; x.fill();
  x.font = '46px "Lilita One", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 9; x.strokeStyle = '#7a2a00'; x.strokeText('x2', 0, 3); x.fillStyle = '#fff'; x.fillText('x2', 0, 3);
});

export class View {
  constructor(canvas) {
    this.canvas = canvas;
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    this.cam = new THREE.PerspectiveCamera(FOV, 1, 1, 260); this.cam.quaternion.copy(camQ);
    this.look = new THREE.Vector3(); this.shake = 0; this.dist = 28; this.dprCap = 2; this.slow = 0;
    this.unitMat = unitMaterial(); this.mat = lambert();
    this.tex = { glow: glowTex(), star: starTex(), ring: ringTex(), beam: beamTex(), spot: spotTex(), up: signTex(true), hit: signTex(false), aim: aimTex() };
    this.guide = true; this.orbit = false; this.t = 0;
    this.resize();
  }
  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight;
    this.w = w; this.h = h;
    this.r.setPixelRatio(Math.min(devicePixelRatio || 1, this.dprCap)); this.r.setSize(w, h, false);
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
  }

  // ------------------------------------------------------------ scene setup
  load(game) {
    this.unload();
    this.g = game;
    const biome = game.level.biome, B = this.B = game.level.look || BIOMES[biome], scene = this.scene = new THREE.Scene();
    scene.background = new THREE.Color(B.fog); scene.fog = new THREE.Fog(B.fog, 60, 130);
    scene.add(new THREE.HemisphereLight('#ffffff', '#c9b4bd', 2.05));
    const sun = this.sun = new THREE.DirectionalLight(B.sun, 1.75); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = sc.bottom = -44; sc.right = sc.top = 44; sc.near = 10; sc.far = 130; sun.shadow.normalBias = 0.05; sun.shadow.bias = -0.0004;
    scene.add(sun, sun.target); this.sunAt = null;

    this.flow = null; this.town = game.isTown ? new TownView(this, Bits) : null;
    this.makeGround(biome); this.makeDecor(biome);
    this.batches = {};
    const cap = { grunt: 170, sword: 90, knight: 60, bow: 90, archer: 60, cav: 30, runner: 90, miner: 16, tower: 60, cinder: 80, drip: 80, sprig: 80, wisp: 80, ooze: 80, blob: 120 };
    this.need = (k) => this.batches[k] || (this.batches[k] = (() => { const g = new Geo(7); UNITS[k](g); return new Batch(scene, g.build(true), this.unitMat, cap[k] || 60); })());
    const hg = new Geo(3); heroModel(hg, game.weapon.id); this.heroB = new Batch(scene, hg.build(true), this.unitMat, 1); this.batches.hero = this.heroB;

    const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false };
    const coin = new THREE.CylinderGeometry(0.29, 0.29, 0.09, 12);
    this.coinB = new Bits(scene, coin, new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#7a3d00', emissiveIntensity: 0.55, flatShading: true }), 1400, { shadow: true });
    const plane = new THREE.PlaneGeometry(1, 1);
    this.glowB = new Bits(scene, plane, new THREE.MeshBasicMaterial({ map: this.tex.glow, ...add }), 460, { order: 5 });
    this.starB = new Bits(scene, plane, new THREE.MeshBasicMaterial({ map: this.tex.star, ...add }), 200, { order: 5 });
    this.ringB = new Bits(scene, plane, new THREE.MeshBasicMaterial({ map: this.tex.ring, ...add }), 80, { order: 4 });
    this.barB = new Bits(scene, plane, new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false }), 400, { order: 20 });
    const sign = (map) => new Bits(scene, plane, new THREE.MeshBasicMaterial({ map, transparent: true, depthTest: false, depthWrite: false, fog: false }), 60, { order: 21 });
    this.upB = sign(this.tex.up); this.hitB = sign(this.tex.hit);
    this.flowB = new Bits(scene, plane, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.45, depthWrite: false }), 80);
    this.aimB = new Bits(scene, plane, new THREE.MeshBasicMaterial({ map: this.tex.aim, transparent: true, depthWrite: false, depthTest: true, fog: false }), 8, { order: 3 });
    this.streakB = new Bits(scene, new THREE.OctahedronGeometry(0.5, 0), new THREE.MeshBasicMaterial({ ...add }), 400, { order: 5 });
    this.lumpB = new Bits(scene, new THREE.IcosahedronGeometry(0.5, 0), new THREE.MeshLambertMaterial({ flatShading: true }), 700, { shadow: true });
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.26, 0, -0.2, 0, 0, 0.3, 0.26, 0, -0.2], 3)); tri.setIndex([0, 1, 2]);
    this.arrowB = new Bits(scene, tri, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -4 }), 120, { order: 1 });
    this.markB = new Bits(scene, new THREE.ConeGeometry(0.42, 0.8, 4), new THREE.MeshLambertMaterial({ flatShading: true, emissive: '#1d8f2c', emissiveIntensity: 0.7 }), 2);
    this.fx = []; this.lumps = []; this.fly = []; this.corpses = []; this.zaps = []; this.pops = []; this.sway = []; this.beams = [];
    this.pads = new Map(); this.towers = new Map(); this.static = [];
    this.wallG = {}; this.gateG = new Map(); this.minePulse = new Map(); this.plots = new Map();
    const hall = new Geo(11); BUILD.hall(hall); this.hallM = this.mesh(hall, 0, 0);
    this.board = this.mesh(new Geo(4).box(2.5, 0.12, 2.5, '#6f4538', 0, 0.06, 0, { top: '#8a5a45' }).box(2.2, 0.06, 2.2, '#5d3a30', 0, 0.13, 0), game.pile.x, game.pile.z); this.board.visible = game.pile.on; this.board.rotation.y = Math.PI / 4;
    this.spotMat = new THREE.MeshBasicMaterial({ map: this.tex.spot, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 });
    this.campM = this.campSpot = null;
    this.buildWalls(true);
    for (const p of game.pads) if (p.on) this.addPad(p);
    this.town?.load();
    this.look.set(game.hero.x, 0, game.hero.z);
    this.weather = biome === 'snow' ? 70 : biome === 'autumn' || biome === 'ember' ? 26 : 0;
    const wr = seeded(3); this.flakes = Array.from({ length: this.weather }, () => [wr() * 60, wr() * 16, wr() * 50, wr() * 6]);
  }
  unload() {
    if (!this.scene) return;
    this.scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.material && o.material !== this.mat && o.material !== this.unitMat) { if (o.material.map && !Object.values(this.tex).includes(o.material.map)) o.material.map.dispose(); o.material.dispose(); } });
    this.sun.shadow.map?.dispose();
    this.scene = null;
  }
  spot(x, z, parent) { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), this.spotMat); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.075, z); m.renderOrder = 1; (parent || this.scene).add(m); return m; }
  mesh(geo, x, z, parent) {
    const m = new THREE.Mesh(geo.build(), this.mat); m.position.set(x, 0, z); m.castShadow = m.receiveShadow = true;
    (parent || this.scene).add(m); return m;
  }

  makeGround(biome) {
    const B = this.B, r = seeded(17), G = this.g;
    const tex = canvasTex(512, (x, s) => {
      x.fillStyle = B.grass; x.fillRect(0, 0, s, s);
      for (let i = 0; i < 150; i++) { // soft mottling, wrapped so it tiles
        const px = r() * s, py = r() * s, rad = 8 + r() * 34; x.globalAlpha = 0.1 + r() * 0.16; x.fillStyle = B.blotch;
        for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) { x.beginPath(); x.ellipse(px + ox, py + oy, rad, rad * (0.4 + r() * 0.1), 0.4, 0, 7); x.fill(); }
      }
    });
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(16, 16); tex.anisotropy = 4;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshLambertMaterial({ map: tex })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; this.scene.add(ground);
    const ribbon = (road, half, y, color, seed, glow) => {
      const q = seeded(seed), pos = [], idx = [], n = road.pts.length;
      const wob = (o) => { let v = 0; return (i) => { if (i % 2 === 0) v = (q() - 0.5) * 0.3; return half + v + Math.sin(i * 0.16 + o) * 0.1; }; };
      const L = wob(0), R = wob(2);
      for (let i = 0; i < n; i++) { const p = road.at(i * road.step), l = L(i), rr = R(i); pos.push(p.x - p.dz * l, y, p.z + p.dx * l, p.x + p.dz * rr, y, p.z - p.dx * rr); if (i) { const a = i * 2; idx.push(a - 2, a, a - 1, a - 1, a, a + 1); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
      const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide, emissive: glow ? color : '#000000', emissiveIntensity: glow || 0 })); m.receiveShadow = true; this.scene.add(m);
    };
    const blob = (x, z, rad, y, color, seed) => {
      const q = seeded(seed), s = new THREE.Shape(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * 6.283, k = i === 40 ? 0 : i, w = rad * (1 + Math.sin(k * 1.9 + seed) * 0.04 + (i % 40 ? (q() - 0.5) * 0.07 : 0)); i ? s.lineTo(Math.cos(a) * w, Math.sin(a) * w) : s.moveTo(w, 0); }
      const m = new THREE.Mesh(new THREE.ShapeGeometry(s), new THREE.MeshLambertMaterial({ color })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; this.scene.add(m);
    };
    const W = G.layout.water;
    if (W) { ribbon(W.road, W.w + 0.75, 0.008, B.roadEdge, 51); ribbon(W.road, W.w + 0.2, 0.012, B.foam, 52, 0.25); ribbon(W.road, W.w - 0.12, 0.016, B.water, 53, 0.12); }
    G.layout.paths.forEach((p, i) => { ribbon(p, 0.85, 0.014, B.roadEdge, 61 + i); for (const [x, z] of [p.pts[0], p.pts[p.pts.length - 1]]) blob(x, z, 0.95, 0.015, B.roadEdge, 71 + i); });
    [...G.roads, ...G.layout.lanes].forEach((road, i) => { ribbon(road, 1.92, 0.02, B.roadEdge, 31 + i); ribbon(road, 1.72, 0.045, B.road, 31 + i); });
    blob(0, 0, 4.15, 0.021, B.roadEdge, 5); blob(0, 0, 3.95, 0.046, B.road, 5);
  }

  makeDecor(biome) {
    const g = this.g, B = this.B, r = seeded(g.level.id * 91 + 5), lay = g.layout;
    const rock = new Geo(9); for (const c of lay.cliffs) { const one = new Geo(Math.round(c.x * 7 + c.z * 13) + 999); cliff(one, B, c.r); for (let i = 0; i < one.pos.length; i += 3) { rock.pos.push(one.pos[i] + c.x, one.pos[i + 1], one.pos[i + 2] + c.z); } rock.col.push(...one.col); }
    const rm = this.mesh(rock, 0, 0); rm.name = 'cliffs';
    if (lay.ridges.length) { const q = new Geo(g.level.id + 70); for (const e of lay.ridges) ridge(q, B, e.pts, e.r); this.mesh(q, 0, 0).name = 'ridges'; }
    if (lay.water) { // planks and rails wherever a road crosses the river
      const q = new Geo(33), W = lay.water;
      for (const road of g.roads) { let from = null; for (let s = 0; s <= road.len; s += 0.25) { const p = road.at(s, {}), wet = W.road.nearest(p.x, p.z).d < W.w + 0.7; if (wet && from === null) from = s; else if (!wet && from !== null) { bridge(q, road, from, s); from = null; } } }
      if (q.pos.length && !g.bridge) this.mesh(q, 0, 0).name = 'bridges'; // in chapter 2 the bridge is built plank by plank, see town.js
      const fr = seeded(8); this.flow = Array.from({ length: 70 }, () => [fr() * W.road.len, (fr() * 2 - 1) * (W.w - 0.6), 0.7 + fr() * 0.8]);
    }
    this.homes = g.homes.map((h, i) => { const q = new Geo(i + 80); homePlot(q); return this.mesh(q, h.x, h.z); });
    const free = (x, z, pad) => {
      if (this.town && !this.town.free(x, z)) return false;
      if (lay.water && lay.water.road.nearest(x, z).d < lay.water.w + 1 + pad) return false;
      if (lay.ridges.some((q) => lineDist(x, z, q.pts) < q.r + 0.8 + pad)) return false;
      if (g.homes.some((h) => Math.hypot(h.x - x, h.z - z) < 2.4 + pad) || lay.paths.some((q) => q.nearest(x, z).d < 1.2 + pad)) return false;
      if (lay.cliffs.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + 1)) return false;
      if (Math.hypot(x, z) < 6) return false;
      if ([...g.roads, ...lay.lanes].some((q) => q.nearest(x, z).d < 2.4 + pad)) return false;
      if (g.pads.some((p) => Math.hypot(p.x - x, p.z - z) < 2.6 + pad)) return false;
      if (g.sites.some((s) => Math.hypot(s.x - x, s.z - z) < 5 + pad)) return false;
      if (Math.hypot(lay.spots.pile[0] - x, lay.spots.pile[1] - z) < 3) return false;
      return !lay.walls.some((w) => { const ax = w.a[0], az = w.a[1], bx = w.b[0] - ax, bz = w.b[1] - az, t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz))); return Math.hypot(x - ax - bx * t, z - az - bz * t) < 1.1 + pad; });
    };
    const inst = (geo, list) => { const im = new THREE.InstancedMesh(geo.build(), this.mat, list.length); list.forEach(([x, z, s, a], i) => { mat.compose(vec.set(x, 0, z), quat.setFromAxisAngle(UP, a), scl.set(s, s * (0.9 + (i % 5) * 0.06), s)); im.setMatrixAt(i, mat); }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; this.scene.add(im); };
    const trees = [];
    for (let i = 0; i < 1500 && trees.length < 300; i++) {
      const a = r() * 6.283, d = 10 + Math.pow(r(), 0.7) * 56, x = Math.cos(a) * d, z = Math.sin(a) * d;
      const n = d > 30 ? 2 + Math.floor(r() * 3) : 1 + Math.floor(r() * 2);
      for (let k = 0; k < n; k++) { const tx = x + (r() - 0.5) * 2.6, tz = z + (r() - 0.5) * 2.2; if (free(tx, tz, 0.6)) trees.push([tx, tz, 0.72 + r() * 0.4, r() * 6]); }
    }
    const tg = new Geo(21); treeModel(tg, B, biome); inst(tg, trees);
    const rocks = []; for (let i = 0; i < 200 && rocks.length < 45; i++) { const a = r() * 6.283, d = 9 + r() * 48, x = Math.cos(a) * d, z = Math.sin(a) * d; if (free(x, z, 0)) rocks.push([x, z, 0.5 + r() * 0.7, r() * 6]); }
    inst(new Geo(5).ball(0.5, B.rock, 0, 0.2, 0, { d: 0, ky: 0.7, kx: 1.3, jitter: 0.15, top: B.rockTop }), rocks);
    const tufts = []; for (let i = 0; i < 420; i++) { const x = (r() - 0.5) * 100, z = (r() - 0.5) * 100; if (free(x, z, -0.6)) tufts.push([x, z, 0.6 + r() * 0.7, r() * 6]); }
    const t = new Geo(6); for (const [x, a] of [[-0.12, 0.35], [0, 0], [0.12, -0.35]]) t.cone(0.06, 0.34, B.blotch, x, 0.14, 0, { rz: a, n: 3, lo: 0.85 }); inst(t, tufts);
  }

  // ------------------------------------------------------------ buildings
  buildWalls(first) {
    const g = this.g, gaps = Object.values(g.layout.slots).filter((s) => g.done.has(s.id) || g.pads.some((p) => p.id === s.id && p.on)).concat(this.town?.gaps() || []), gk = gaps.map((s) => s.id).join();
    for (const ring of Object.keys(g.rings)) {
      const live = g.rings[ring], old = this.wallG[ring];
      const holes = g.gates.filter((q) => q.live && q.breach && q.ring === ring).map((q) => ({ x: q.breach.x, z: q.breach.z, hole: true })), key = live ? g.wallTier + gk + holes.map((q) => `|${q.x},${q.z}`).join('') : -1;
      if (old && old.key === key) continue;
      if (old?.m) { this.scene.remove(old.m); old.m.geometry.dispose(); }
      let m = null;
      if (live) { const geo = new Geo(ring.length * 31 + 7); for (const w of g.layout.walls) if (w.ring === ring) wallPiece(geo, w.a, w.b, g.wallTier, [...gaps, ...holes]); for (const q of holes) wallRubble(geo, q.x, q.z, g.wallTier); m = this.mesh(geo, 0, 0); if (!first && old?.tier !== g.wallTier) this.pops.push({ o: m, t: 0, rise: true }); }
      this.wallG[ring] = { m, key, tier: live ? g.wallTier : -1 };
    }
    for (const gate of g.gates) {
      const old = this.gateG.get(gate.id), key = gate.live ? g.wallTier : -1;
      if (old && old.key === key) continue;
      if (old?.o) { this.scene.remove(old.o); old.o.traverse((q) => q.geometry?.dispose()); }
      let rec = { key };
      if (gate.live) {
        const o = new THREE.Group(); o.position.set(gate.x, 0, gate.z); o.rotation.y = -gate.ang; this.scene.add(o);
        const w = GATE_W / 2 - 0.15, leaves = [];
        for (const s of [-1, 1]) {
          const pg = new Geo(3); gatePost(pg, g.wallTier); const p = this.mesh(pg, (s * GATE_W) / 2, 0, o); p.position.z = 0;
          const lg = new Geo(5 + s); gateLeaf(lg, w, g.wallTier); const l = this.mesh(lg, (s * GATE_W) / 2, 0, o); if (s > 0) l.scale.x = 1; l.rotation.y = s > 0 ? Math.PI : 0; leaves.push([l, s]);
        }
        rec = { key, o, leaves, open: 0, fall: 0 }; if (!first) this.pops.push({ o, t: 0, rise: true });
      }
      this.gateG.set(gate.id, rec);
    }
  }
  setTower(t) {
    const old = this.towers.get(t.slot); if (old) { this.scene.remove(old.o); old.o.traverse((q) => q.geometry?.dispose()); }
    const o = new THREE.Group(); o.position.set(t.x, 0, t.z); this.scene.add(o);
    const b = new Geo(t.slot.length * 17 + 3); towerBody(b, t.kind); const body = this.mesh(b, 0, 0, o); body.rotation.y = Math.PI / 4;
    let head = null; if (t.def.base !== 'archer' && t.def.base !== 'mage') { const h = new Geo(5); towerHead(h, t.kind); head = this.mesh(h, 0, 0, o); head.position.y = TOWER_TOP; }
    const ice = new THREE.Mesh(new THREE.IcosahedronGeometry(1.9, 0), new THREE.MeshLambertMaterial({ color: '#bfeaff', transparent: true, opacity: 0.62, flatShading: true, emissive: '#3a86c0', emissiveIntensity: 0.4 })); ice.position.y = 2.2; ice.scale.y = 1.35; ice.visible = false; o.add(ice);
    const spot = this.spot(0, 0, o); spot.visible = false;
    this.towers.set(t.slot, { o, head, ice, spot, t }); this.pops.push({ o, t: 0 });
  }
  addPad(p) {
    if (this.pads.has(p.id)) return;
    if (p.act.t === 'mage' && !this.plots.has(p.act.site)) this.addPlot(p.act.site);
    const c = document.createElement('canvas'); c.width = c.height = 256; drawPad(c, p);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const size = p.act.t === 'mage' ? 2.9 : 2.5; // element tiles have more to say
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.rotation.set(-Math.PI / 2, 0, Math.PI / 4); m.position.set(p.x, 0.07, p.z); m.renderOrder = 2; this.scene.add(m);
    this.pads.set(p.id, { m, c, tex, p, paid: p.paid, in: 0 });
  }
  addPlot(id) { // the empty stone ring a wizard tower will rise from
    const s = this.g.sites.find((q) => q.id === id), q = new Geo(s.kind + 60);
    q.cyl(1.45, 1.6, 0.18, '#9a8fae', 0, 0.09, 0, { n: 12, top: '#c3b9d3' }); q.cyl(1.05, 1.05, 0.2, '#6d6284', 0, 0.1, 0, { n: 12, top: '#574c70' });
    for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; q.box(0.34, 0.5, 0.24, '#b3a8c6', Math.cos(a) * 1.35, 0.3, Math.sin(a) * 1.35, { ry: -a, top: '#ded6ea' }); }
    const o = this.mesh(q, s.x, s.z); this.plots.set(id, o); this.pops.push({ o, t: 0 }); this.beam(s.x, s.z, 1.6);
  }
  dropPad(id) { const q = this.pads.get(id); if (!q) return; this.scene.remove(q.m); q.m.geometry.dispose(); q.tex.dispose(); q.m.material.dispose(); this.pads.delete(id); }

  // ------------------------------------------------------------ effects
  spark(x, y, z, c, s0, s1, life, kind = 'glow') { if (this.fx.length < 240) this.fx.push({ x, y, z, c, s0, s1, life, t: 0, kind, a: Math.random() * 6 }); }
  debris(x, y, z, c, n, sp = 4, size = 0.25, grav = 16) { for (let i = 0; i < n && this.lumps.length < 420; i++) { const a = Math.random() * 6.28, v = sp * (0.4 + Math.random() * 0.7); this.lumps.push({ x, y, z, vx: Math.cos(a) * v, vy: 2 + Math.random() * sp, vz: Math.sin(a) * v, c, s: size * (0.6 + Math.random() * 0.8), t: 0, life: 0.5 + Math.random() * 0.4, grav, a }); } }
  puff(x, z, n = 6, r = 1, y = 0.3) { for (let i = 0; i < n && this.lumps.length < 420; i++) { const a = (i / n) * 6.28 + Math.random(); this.lumps.push({ x: x + Math.cos(a) * r * 0.5, y, z: z + Math.sin(a) * r * 0.5, vx: Math.cos(a) * 1.7 * r, vy: 0.9, vz: Math.sin(a) * 1.7 * r, c: COL.smoke, s: 0.5 + Math.random() * 0.4, t: 0, life: 0.55, grav: 0, a }); } }
  coinFly(a, to, T = 0.35, delay = 0, arc = 2.2) { if (this.fly.length < 220) this.fly.push({ x: a[0], y: a[1], z: a[2], to, T, t: -delay, arc }); }
  heroBack() { const h = this.g.hero, n = Math.min(150, h.coins); return [h.x, 0.6 + h.hop + n * 0.1, h.z]; }

  event(e) {
    const g = this.g, h = g.hero; this.town?.event(e);
    switch (e.type) {
      case 'pad': this.addPad(e.pad); if (e.pad.act.t === 'tower') this.buildWalls(); break;
      case 'home': { const i = g.homes.indexOf(e.home), old = this.homes[i], q = new Geo(i + 90); BUILD.home(q, i); this.scene.remove(old); old.geometry.dispose(); const m = this.homes[i] = this.mesh(q, e.home.x, e.home.z); m.rotation.y = [0.3, -0.4, 0.1, -0.2][i % 4]; this.pops.push({ o: m, t: 0 }); this.puff(e.home.x, e.home.z, 10, 1.3); break; }
      case 'padGone': this.dropPad(e.pad.id); break;
      case 'walls': this.buildWalls(); break;
      case 'breaker': this.spark(e.x, 0.12, e.z, COL.red, 1, 7, 0.9, 'ring'); this.beam(e.x, e.z, 1.4); break;
      case 'fuse': for (let i = 0; i < 7; i++) this.spark(e.x + (Math.random() - 0.5), 1.4 + Math.random(), e.z + (Math.random() - 0.5), COL.fire, 0.7, 0.1, 0.35, 'star'); break;
      case 'breach': this.buildWalls(); this.debris(e.x, 0.9, e.z, g.wallTier === 3 ? COL.rock : COL.wood, 34, 8, 0.42); this.puff(e.x, e.z, 16, 2); this.shake = Math.max(this.shake, 0.7); break;
      case 'breachFix': this.buildWalls(); this.puff(e.x, e.z, 10, 1.5); this.beam(e.x, e.z, 1.6); break;
      case 'breakerDown': this.spark(e.x, 0.12, e.z, COL.gold, 1, 7, 0.6, 'ring'); this.shake = Math.max(this.shake, 0.25); break;
      case 'pay': if (!e.pad.good) for (let i = 0; i < Math.min(4, e.n); i++) this.coinFly(this.heroBack(), [e.pad.x + (Math.random() - 0.5), 0.2, e.pad.z + (Math.random() - 0.5)], 0.28, i * 0.03, 1.2); break;
      case 'coin': this.coinFly([e.x, 0.3, e.z], null, 0.26); break;
      case 'collect': for (let i = 0; i < Math.min(5, e.v); i++) this.coinFly([e.x + (Math.random() - 0.5), 0.4 + g.pile.n * 0.03, e.z + (Math.random() - 0.5)], null, 0.3, i * 0.03); break;
      case 'mine': this.minePulse.set(e.mine.n, 1); this.coinFly([e.mine.x, e.mine.mega ? 1.6 : 1, e.mine.z], [g.pile.x, 0.3 + (Math.min(200, g.pile.n) / 4) * 0.1, g.pile.z], 0.5, 0, 2.4); break;
      case 'build': this.onBuild(e); break;
      case 'kill': {
        const big = e.big, v = big ? 2 : 4.5, a = Math.atan2(-e.dx, -e.dz) + (Math.random() - 0.5) * 1.4;
        if (this.corpses.length < 70) this.corpses.push({ k: e.model, x: e.x, y: e.kind === 'glider' ? 2.3 : 0.1, z: e.z, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: big ? 3 : 5.5, yaw: e.face, pitch: 0, vp: big ? -3 : -7, t: 0 });
        if (e.el) { this.debris(e.x, 0.7, e.z, elCol(e.el), big ? 16 : 6, big ? 6 : 4, big ? 0.34 : 0.22); this.spark(e.x, 0.8, e.z, elCol(e.el), 0.6, big ? 5 : 2.4, 0.26); }
        this.spark(e.x, 0.8, e.z, COL.white, 0.5, big ? 4 : 1.8, 0.18); if (big) { this.puff(e.x, e.z, 12, 1.8); this.shake = Math.max(this.shake, 0.25); }
        break;
      }
      case 'soldierDown': if (this.corpses.length < 70) this.corpses.push({ k: e.model, x: e.x, y: 0.1, z: e.z, vx: 0, vz: 0, vy: 3, yaw: e.face, pitch: 0, vp: -6, t: 0 }); break;
      case 'hit': {
        const c = e.el ? elCol(e.el) : e.k === 'fire' ? COL.fire : e.k === 'orb' ? COL.ice : e.k === 'stone' ? COL.rock : e.from === 'hero' ? COL.hero : COL.violet;
        if (e.k === 'ball') break;
        this.spark(e.x, e.y, e.z, c, 0.9, e.r ? e.r * 1.9 : 2.0, 0.2, 'star'); this.spark(e.x, e.y, e.z, e.el ? c : e.from === 'hero' ? COL.gold : COL.blue, 0.8, e.r ? e.r * 2.2 : 1.9, 0.24);
        if (e.r) { this.spark(e.x, 0.12, e.z, c, 0.5, e.r * 2, 0.32, 'ring'); this.debris(e.x, 0.5, e.z, c, 5, 3.5, 0.2); }
        break;
      }
      case 'boom': this.spark(e.x, 0.8, e.z, COL.fire, 1, e.r * 2.6, 0.28); this.spark(e.x, 0.9, e.z, COL.white, 0.6, e.r * 1.5, 0.14, 'star'); this.spark(e.x, 0.12, e.z, COL.gold, 0.6, e.r * 2.1, 0.35, 'ring'); this.puff(e.x, e.z, 9, e.r * 0.7); this.debris(e.x, 0.4, e.z, COL.dark, 7, 6, 0.22); this.shake = Math.max(this.shake, 0.3); break;
      case 'melee': this.spark(e.x, 0.8, e.z, COL.white, 0.3, e.big ? 1.8 : 0.9, 0.12, 'star'); if (e.big && e.k === 'gate') { this.debris(e.x, 0.8, e.z, COL.wood, 5, 4, 0.2); this.shake = Math.max(this.shake, 0.12); } break;
      case 'block': this.spark(e.x, 0.9, e.z, COL.white, 0.3, 1, 0.12, 'star'); break;
      case 'shieldBreak': this.debris(e.x, 0.9, e.z, COL.rock, 7, 4, 0.24); break;
      case 'gateBreak': this.debris(e.x, 0.9, e.z, COL.wood, 26, 7, 0.36); this.puff(e.x, e.z, 14, 1.8); this.shake = 0.5; break;
      case 'gateFix': this.puff(e.x, e.z, 10, 1.5); this.beam(e.x, e.z, 1.6); break;
      case 'feed': this.spark(e.x, e.y, e.z, COL.green, 1.0, 1.35, 0.7, 'up'); this.spark(e.x, 0.12, e.z, elCol(e.el), 0.5, 2.4, 0.35, 'ring'); break;
      case 'weak': this.spark(e.x + 0.3, e.y, e.z, COL.gold, 0.9, 1.15, 0.5, 'hit'); break;
      case 'shift': this.spark(e.x, 1.6, e.z, elCol(e.el), 1, 9, 0.6); this.spark(e.x, 0.12, e.z, elCol(e.el), 1, 9, 0.7, 'ring'); this.debris(e.x, 1.8, e.z, elCol(e.el), 20, 7, 0.34); this.shake = Math.max(this.shake, 0.3); break;
      case 'omen': this.beam(e.x, e.z, 1.7); break;
      case 'zap': this.zaps.push({ pts: e.pts, t: 0, seed: Math.random() * 99, c: e.el ? [1, 0.82, 0.28] : null }); for (const p of e.pts.slice(1)) this.spark(p[0], p[1], p[2], COL.ice, 0.7, 2, 0.2, 'star'); break;
      case 'freeze': this.zaps.push({ pts: [[e.fx, 1.6, e.fz], [e.x, 3, e.z]], t: 0, seed: 4 }); this.spark(e.x, 2.6, e.z, COL.ice, 1, 5, 0.4); break;
      case 'heal': this.spark(e.x, 0.12, e.z, COL.green, 0.5, e.r * 2, 0.5, 'ring'); break;
      case 'slam': this.spark(e.x, 0.12, e.z, COL.red, 0.5, e.r * 2.1, 0.45, 'ring'); this.puff(e.x, e.z, 16, e.r * 0.8); this.debris(e.x, 0.3, e.z, COL.rock, 14, 7, 0.3); this.shake = 0.5; break;
      case 'horn': this.spark(e.x, 1.5, e.z, COL.red, 1, 8, 0.5, 'ring'); break;
      case 'heroDown': this.puff(e.x, e.z, 12, 1.2); this.corpses.push({ k: 'hero', x: e.x, y: 0.1, z: e.z, vx: 0, vz: 0, vy: 4, yaw: h.face, pitch: 0, vp: -5, t: 0 }); this.shake = 0.4; break;
      case 'heroUp': this.beam(e.x, e.z, 1.2); break;
      case 'join': this.spark(h.x, 0.12, h.z, COL.blue, 0.6, 3.4, 0.35, 'ring'); break;
      case 'lend': this.spark(e.x, 0.12, e.z, COL.gold, 1, 4.6, 0.4, 'ring'); this.spark(e.x, 3.4, e.z, COL.gold, 0.6, 2.8, 0.4); break;
      case 'recruit': this.puff(e.x, e.z + 1.4, 3, 0.5); break;
      case 'hallHit': this.shake = Math.max(this.shake, 0.18); this.debris(0, 1.4, 1.2, COL.wood, 3, 4, 0.22); break;
      case 'lose': this.puff(0, 0, 30, 3.5); this.debris(0, 1.5, 0, COL.wood, 40, 9, 0.45); this.hallM.scale.set(1, 0.35, 1); this.hallM.rotation.z = 0.08; this.shake = 0.8; break;
      case 'win': for (let i = 0; i < 60; i++) this.debris((Math.random() - 0.5) * 8, 4 + Math.random() * 3, (Math.random() - 0.5) * 8, [COL.gold, COL.blue, COL.red, COL.white][i % 4], 1, 6, 0.28, 6); break;
    }
  }
  beam(x, z, r) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.18, r, 5, 20, 1, true), new THREE.MeshBasicMaterial({ map: this.tex.beam, color: '#ffd84a', transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false })); m.position.set(x, 2.5, z); m.renderOrder = 6; this.scene.add(m); this.beams.push({ m, t: 0 }); this.spark(x, 0.15, z, COL.gold, 1, r * 3.4, 0.6, 'ring'); for (let i = 0; i < 9; i++) this.debris(x + (Math.random() - 0.5) * r * 2, 0.3, z + (Math.random() - 0.5) * r * 2, COL.gold, 1, 3, 0.13, 3); }
  onBuild(e) {
    const g = this.g, a = e.act, sp = g.layout.spots;
    this.dropPad(e.pad.id);
    const put = (fn, x, z, r) => { const q = new Geo(Math.round(x * 13 + z * 7) + 400); fn(q); const m = this.mesh(q, x, z); this.pops.push({ o: m, t: 0 }); this.beam(x, z, r); this.puff(x, z, 10, r * 0.8); return m; };
    if (a.t === 'tower' || a.t === 'towerUp' || a.t === 'mage') { const t = g.towers.find((q) => q.slot === (a.slot || a.site)); if (a.t === 'mage') { this.plots.get(a.site).visible = false; this.spark(t.x, 0.15, t.z, elCol(a.el), 1, 7, 0.7, 'ring'); this.debris(t.x, 1, t.z, elCol(a.el), 18, 6, 0.26); } this.setTower(t); this.beam(t.x, t.z, 1.7); this.puff(t.x, t.z, 10, 1.3); }
    else if (a.t === 'mine' || a.t === 'mega') { const m = g.mines[g.mines.length - 1]; put((q) => BUILD.mine(q, m.mega), m.x, m.z, m.mega ? 3 : 1.9); if (!this.board.visible) { this.board.visible = true; this.pops.push({ o: this.board, t: 0 }); } }
    else if (a.t === 'camp') { const c = g.camps.find((q) => q.slot === a.slot); c.view = put((q) => BUILD[c.kind](q), c.x, c.z, 2); }
    else if (a.t === 'campUp') { const c = g.camps.find((q) => q.slot === a.slot); this.beam(c.x, c.z, 2); this.pops.push({ o: c.view, t: 0 }); const f = new Geo(2); for (let i = 1; i < c.tier; i++) { const x = i === 1 ? -1.2 : 1.2; f.box(0.1, 1.3, 0.1, '#7a4c3c', x, 2.5, 0.9); f.box(0.05, 0.42, 0.65, i > 1 ? '#ffb62e' : '#2f63e0', x, 2.95, 1.24); } this.mesh(f, 0, 0, c.view); }
    else if (a.t === 'recruit') {
      const [x, z] = sp.tent;
      if (a.tier === 1) { this.campM = put((q) => BUILD.recruit(q), x, z, 1.5); this.campSpot = this.spot(g.muster.x, g.muster.z); this.pops.push({ o: this.campSpot, t: 0 }); }
      else { this.beam(x, z, 1.5); this.pops.push({ o: this.campM, t: 0 }); const f = new Geo(2), s = a.tier === 2 ? -1.25 : 1.25; f.box(0.1, 2, 0.1, '#7a4c3c', s, 1, -0.5); f.box(0.05, 0.5, 0.75, a.tier === 2 ? '#2f63e0' : '#ffb62e', s, 1.75, -0.12); this.mesh(f, 0, 0, this.campM); for (const q of g.party) this.beam(q.x, q.z, 0.6); }
    }
    else if (a.t === 'smith') { if (a.tier === 1) this.smithM = put((q) => BUILD.smith(q), sp.smith[0], sp.smith[1], 1.9); else { this.beam(...sp.smith, 1.9); this.pops.push({ o: this.smithM, t: 0 }); } this.beam(g.hero.x, g.hero.z, 0.9); }
    else { this.beam(e.x, e.z, 1.5); this.shake = Math.max(this.shake, 0.15); }
  }

  // ------------------------------------------------------------ every frame
  frame(dt, { idle = false } = {}) {
    if (!this.scene) return;
    const g = this.g, h = g.hero, t = (this.t += dt);
    // camera pulls back as the base grows, like the ad does
    const stage = g.level.view || g.rings.expand ? 41 : g.rings.bailey ? 38 : 33, half = Math.tan((FOV * Math.PI) / 360);
    let want = stage; const wide = this.cam.aspect; want = Math.max(want, (wide < 1 ? 21 : 28) / (2 * half * wide));
    if (idle) want *= 1.06;
    this.dist += (want - this.dist) * Math.min(1, dt * 1.6);
    let lean = 0; // while the Giant walks the camera looks further north, so its head stays in the picture
    if (!idle && g.armed && g.titan) lean = 1; this.lean = (this.lean || 0) + (lean - (this.lean || 0)) * Math.min(1, dt * 2);
    const [ix, iz] = g.layout.fx([6, 5]), tx = idle ? ix + Math.sin(t * 0.09) * 5 : h.x + h.vx * 0.16, tz = idle ? iz + Math.cos(t * 0.11) * 3 : h.z + h.vz * 0.16 - this.lean * (this.cam.aspect < 1 ? 10 : 6.5);
    const k = 1 - Math.exp(-dt * (idle ? 1.2 : 7)); this.look.x += (tx - this.look.x) * k; this.look.z += (tz - this.look.z) * k;
    this.shake = Math.max(0, this.shake - dt * 1.6); const sh = this.calm ? 0 : this.shake * this.shake * 1.4;
    this.cam.position.set(this.look.x + (Math.random() - 0.5) * sh, Math.sin(PITCH) * this.dist, this.look.z + Math.cos(PITCH) * this.dist + (Math.random() - 0.5) * sh);
    this.scene.fog.near = this.dist + 18; this.scene.fog.far = this.dist + 85;
    const qx = Math.round(this.look.x / 4) * 4, qz = Math.round(this.look.z / 4) * 4, key = qx * 1000 + qz;
    if (this.sunAt !== key) { this.sunAt = key; this.sun.target.position.set(qx, 0, qz - 3); this.sun.position.set(qx - 27, 60, qz - 12); this.sun.target.updateMatrixWorld(); }

    this.drawUnits(dt, t); this.drawCoins(dt, t); this.drawShots(dt); this.drawFx(dt, t); this.drawBars(); this.drawGuide(t); this.drawRiver(dt); this.town?.frame(dt, t); this.animate(dt, t);
    for (const b of Object.values(this.batches)) b.flush();
    for (const b of [this.coinB, this.glowB, this.starB, this.ringB, this.barB, this.upB, this.hitB, this.streakB, this.lumpB, this.arrowB, this.markB, this.aimB, this.flowB]) b.flush();
    this.r.render(this.scene, this.cam);
  }

  drawUnits(dt, t) {
    const g = this.g, h = g.hero;
    if (h.down <= 0) (h.tree ? this.need('hero_axe') : this.heroB).push(h.x, h.hop + (h.moving ? Math.abs(Math.sin(t * 11)) * 0.09 : 0), h.z, h.face, 1.12, t * 11, h.moving ? 1 : 0, h.atk, h.flash || 0);
    for (const e of g.enemies) {
      const fly = e.d.fly, bob = e.moving ? Math.abs(Math.sin(e.walk)) * 0.07 : 0, tint = e.flash > 0.02 ? e.flash : e.slowT > 0 ? 0.22 : 0;
      const fat = 1.06 * (1 + 0.42 * Math.max(0, Math.min(1, e.hp / e.maxHp - 1))); e.fat = (e.fat || 1.06) + (fat - (e.fat || 1.06)) * Math.min(1, dt * 8); // fed monsters swell
      if (e.el) { const c = elCol(e.el), k = e.d.r * (e.d.boss ? 3.6 : 3) * (e.fat / 1.06), a = (0.22 + Math.sin(t * 6 + e.id) * 0.05) * (e.d.boss ? 0.45 : 1); this.glowB.put(e.x, e.d.r * 1.3, e.z, camQ, k, k, 1, c[0] * a, c[1] * a, c[2] * a); if (Math.random() < 0.05) this.spark(e.x + (Math.random() - 0.5) * e.d.r, e.d.r * 1.6 + Math.random() * 0.5, e.z, c, 0.35, 0.05, 0.4); }
      this.need(e.d.shift ? `${e.type}_${e.el}` : e.type).push(e.x, fly ? 2.1 + Math.sin(t * 2.4 + e.id) * 0.18 : bob + (e.hop || 0), e.z, e.face, e.fat, fly ? t * 9 + e.id : e.walk, e.moving ? 1 : 0, e.atk, tint, 0, e.moving && !fly ? Math.sin(e.walk) * 0.05 : 0);
      if (e.type === 'shield' && e.shield > 0) this.need('tower').push(e.x, bob, e.z, e.face, 1.06, 0, 0, 0, tint);
      if (e.burnT > 0 && Math.random() < 0.25) this.spark(e.x + (Math.random() - 0.5) * 0.5, 0.9 + Math.random() * 0.6, e.z, COL.fire, 0.5, 0.1, 0.3);
      if (e.d.boss && e.d.shield && e.shield > 0) this.spark(e.x, 1.7, e.z, COL.ice, 4.2, 4.2, 0.03);
      if (e.type === 'breaker') this.drawBreaker(e, dt, t, bob);
    }
    for (const s of g.soldiers) this.need(s.d.model).push(s.x, s.moving ? Math.abs(Math.sin(s.walk)) * 0.07 : 0, s.z, s.face, 1, s.walk, s.moving ? 1 : 0, s.atk, s.flash);
    for (const s of [...g.party, ...g.muster.ready, ...g.walkers]) this.need('bow').push(s.x, s.hop + (s.moving ? Math.abs(Math.sin(s.walk)) * 0.07 : 0), s.z, s.face, 1 + (g.muster.tier - 1) * 0.06, s.walk, s.moving ? 1 : 0, s.atk, s.flash);
    const room = 0.8 + Math.sin(t * 4) * 0.2; this.spotMat.opacity = room;
    if (this.campSpot) this.campSpot.visible = g.muster.ready.length > 0 && g.party.length < 5;
    for (const w of g.towers) {
      const rec = this.towers.get(w.slot); if (!rec) continue;
      const pop = rec.o.scale.y;
      if (rec.spot) rec.spot.visible = !this.orbit && g.party.length > 0 && g.seats(w) > 0;
      const mage = w.def.base === 'mage', crew = g.needsCrew(w), first = w.men[0], dazed = w.dazed > 0, frost = w.frozen > 0 && !dazed ? 0.35 : 0;
      if (crew && w.lent) { // one of the band works it: a caster on wizard towers, a gunner beside the machine on the rest
        const c = first.climb ?? 1, tx = w.x + (mage ? 0 : -0.8), tz = w.z + (mage ? 0 : 0.62);
        if (c < 1) this.need('bow').push(first.fx + (tx - first.fx) * c, TOWER_TOP * c + Math.sin(c * Math.PI) * 1.3, first.fz + (tz - first.fz) * c, first.face, 0.98);
        else if (mage) w.men.forEach((m, i) => { const a = (i / w.men.length) * 6.28 + 0.5, r = w.men.length > 1 ? 0.55 : 0; this.need('mage_' + w.def.el).push(w.x + Math.sin(a) * r, (TOWER_TOP + 0.02) * pop, w.z + Math.cos(a) * r, m.face, 1.04, 0, 0, m.atk, frost); });
        else this.need('bow').push(tx, (TOWER_TOP + 0.02) * pop, tz, first.face, 0.9, 0, 0, first.atk, frost);
      }
      if (w.def.base === 'archer') w.men.forEach((m, i) => { const a = (i / w.men.length) * 6.28, r = w.men.length > 1 ? 0.62 : 0, c = m.climb ?? 1; let x = w.x + Math.sin(a) * r, y = (TOWER_TOP + 0.02) * pop, z = w.z + Math.cos(a) * r; if (c < 1) { x = m.fx + (x - m.fx) * c; z = m.fz + (z - m.fz) * c; y = y * c + Math.sin(c * Math.PI) * 1.3; } this.need('archer').push(x, y, z, m.face, 0.98, 0, 0, m.atk, frost); });
      else if (rec.head) { const m = w.men[0]; let d = m.face - rec.head.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); if (w.def.base !== 'storm' && w.def.base !== 'frost') rec.head.rotation.y += d * Math.min(1, dt * 12); else if (!g.idle(w)) rec.head.rotation.y += dt * 0.8; rec.head.scale.setScalar(1 + m.atk * 0.12); rec.head.position.z = 0; }
      rec.ice.visible = w.frozen > 0 && !dazed; if (rec.ice.visible) rec.ice.scale.set(1, 1.35, 1).multiplyScalar(Math.min(1, w.frozen * 3));
      if (dazed && Math.random() < dt * 9 && this.lumps.length < 420) { // knocked out by the blast: it smoulders
        this.lumps.push({ x: w.x + (Math.random() - 0.5) * 1.2, y: TOWER_TOP + 0.6, z: w.z + (Math.random() - 0.5) * 1.2, vx: (Math.random() - 0.5) * 0.8, vy: 1.6, vz: (Math.random() - 0.5) * 0.8, c: COL.dark, s: 0.45 + Math.random() * 0.45, t: 0, life: 1, grav: 0, a: Math.random() * 6 });
        if (Math.random() < 0.3) this.spark(w.x + (Math.random() - 0.5), TOWER_TOP + 0.8, w.z + (Math.random() - 0.5), COL.smoke, 0.5, 0.1, 0.25, 'star');
      }
    }
    g.mines.forEach((m, i) => { for (const s of m.mega ? [-1, 0, 1] : [-1, 1]) this.need('miner').push(m.x + s * (m.mega ? 2.2 : 1.5) + (s === 0 ? 0.4 : 0), 0, m.z + (m.mega ? 2.1 : 1.35), s * -0.8 + Math.PI * 0.95, 0.82, 0, 0, Math.max(0, Math.sin(t * 6 + i * 2 + s)) * 1.0); });
    this.corpses = this.corpses.filter((c) => {
      c.t += dt; c.x += c.vx * dt; c.z += c.vz * dt; c.y += c.vy * dt; c.vy -= 18 * dt; c.pitch += c.vp * dt;
      if (c.y < 0.22) { c.y = 0.22; c.vy = c.vy < -4 ? -c.vy * 0.3 : 0; c.vx *= 0.86; c.vz *= 0.86; if (!c.vy) { const lie = -Math.PI / 2; c.pitch += (lie - c.pitch) * Math.min(1, dt * 14); c.vp = 0; } }
      c.pitch = Math.max(c.pitch, -Math.PI * 1.4);
      const s = c.t > 1.7 ? Math.max(0, 1 - (c.t - 1.7) * 2.5) : 1;
      if (s <= 0) return false;
      (c.k === 'hero' ? this.heroB : this.need(c.k)).push(c.x, c.y, c.z, c.yaw, s, 0, 0, 0, -Math.min(1, c.t * 6), c.pitch);
      return true;
    });
  }

  drawBreaker(e, dt, t, bob) { // fuse sparks, the gold ring that says he is yours to shoot, and the mark on the wall
    const lit = e.fuse > 0, k = lit ? Math.min(1, e.fuse / e.d.fuse) : 0; e.blink = (e.blink || 0) + dt * (lit ? 3 + 9 * k : 0);
    const on = e.blink % 1 < 0.5;
    this.ringB.put(e.x, 0.11, e.z, FLAT, 2.1, 2.1, 2.1, 0.95, 0.6, 0.08);
    if (Math.random() < dt * (lit ? 50 : 9)) this.spark(e.x + 0.1 + (Math.random() - 0.5) * (lit ? 0.7 : 0.25), 2.5 * e.fat / 1.06 + bob + Math.random() * 0.25, e.z + (Math.random() - 0.5) * (lit ? 0.7 : 0.25), Math.random() < 0.5 ? COL.fire : COL.gold, lit ? 0.7 : 0.45, 0.08, 0.28, 'star');
    if (lit && on) { const s = 2 + k * 1.2; this.glowB.put(e.x, 1.9 + Math.sin(PITCH) * 0.7, e.z + Math.cos(PITCH) * 0.7, camQ, s, s, 1, 1, 0.05, 0.03); }
    if (e.mark && !(lit && !on)) { const s = 3.6 * (1 + Math.sin(t * 6) * 0.07); this.aimB.put(e.mark.x, 0.13, e.mark.z, FLAT, s, s, 1, 1, 1, 1); }
  }

  drawCoins(dt, t) {
    const g = this.g, h = g.hero, B = this.coinB, flat = quat.identity().clone(), q = new THREE.Quaternion(), e = new THREE.Euler();
    const shade = (i) => (i % 2 ? [1, 0.4, 0.02] : [1, 0.52, 0.05]);
    for (const c of g.coins) {
      let x = c.x, z = c.z, y = 0.1; const k = Math.min(1, c.t / 0.42);
      if (k < 1) { x = c.fx + (c.x - c.fx) * k; z = c.fz + (c.z - c.fz) * k; y = 0.1 + Math.sin(k * Math.PI) * 1.5; }
      q.setFromEuler(e.set(k < 1 ? k * 9 : 0.22, t * 1.6 + c.id, 0)); const s = 1 + Math.min(0.7, c.v * 0.06);
      B.put(x, y + 0.05 + Math.sin(t * 3 + c.id) * 0.04, z, q, s, s, s, 1, 0.5, 0.05);
    }
    // the tower of coins on the hero's back; it lags behind when running
    const n = Math.min(150, h.coins), sway = this.sway;
    if (h.down <= 0) {
      const tx = -h.vx * 0.0011, tz = -h.vz * 0.0011;
      this.sx = (this.sx || 0) + (tx - (this.sx || 0)) * Math.min(1, dt * 6); this.sz = (this.sz || 0) + (tz - (this.sz || 0)) * Math.min(1, dt * 6);
      const run = h.face, bx = h.x - Math.sin(run) * 0.52, bz = h.z - Math.cos(run) * 0.52;
      for (let i = 0; i < n; i++) { const p = Math.pow(i, 1.35), w = Math.sin(t * 3 + i * 0.06) * i * 0.0012; const c = shade(i); B.put(bx + this.sx * p + w, 0.55 + h.hop + i * 0.1, bz + this.sz * p, flat, 1, 1, 1, c[0], c[1], c[2]); }
    }
    // the pile by the mines, four neat columns
    const p = g.pile, m = Math.min(240, p.n);
    for (let i = 0; i < m; i++) { const c = shade(i >> 2), a = (i & 1 ? 0.36 : -0.36), b = (i & 2 ? 0.36 : -0.36), s = 1.2; B.put(p.x + (a - b) * 0.78, 0.2 + (i >> 2) * 0.115, p.z + (a + b) * 0.78, flat, s, s, s, c[0], c[1], c[2]); }
    this.fly = this.fly.filter((f) => {
      f.t += dt; if (f.t < 0) return true;
      const k = Math.min(1, f.t / f.T), to = f.to || this.heroBack(), ty = f.to ? to[1] : Math.min(to[1], 4);
      B.put(f.x + (to[0] - f.x) * k, f.y + (ty - f.y) * k + Math.sin(k * Math.PI) * f.arc, f.z + (to[2] - f.z) * k, q.setFromEuler(e.set(k * 8, k * 5, 0)), 1, 1, 1, 1, 0.52, 0.06);
      return k < 1;
    });
  }

  drawShots(dt) {
    const g = this.g;
    for (const p of g.shots) {
      if (p.k === 'ember' || p.k === 'wave' || p.k === 'flask') {
        const c = elCol(p.el), s = p.k === 'flask' ? 0.44 : 0.5; this.lumpB.put(p.x, p.y, p.z, quat.setFromAxisAngle(UP, p.t * 11), s, s, s, c[0], c[1], c[2]); this.glowB.put(p.x, p.y, p.z, camQ, 2, 2, 2, c[0] * 0.7, c[1] * 0.7, c[2] * 0.7);
        if (Math.random() < 0.6) this.spark(p.x, p.y, p.z, c, 0.8, 0.1, 0.3); continue;
      }
      if (p.k === 'ball' || p.k === 'stone' || p.k === 'orb') {
        const c = p.k === 'ball' ? COL.dark : p.k === 'orb' ? COL.ice : p.magic ? COL.green : COL.rock, s = p.k === 'ball' ? 0.62 : p.k === 'orb' ? 0.6 : 0.34;
        this.lumpB.put(p.x, p.y, p.z, quat.setFromAxisAngle(UP, p.t * 9), s, s, s, c[0], c[1], c[2]);
        if (p.k === 'orb') this.glowB.put(p.x, p.y, p.z, camQ, 2, 2, 2, 0.25, 0.5, 0.8); else if (Math.random() < 0.4 && p.k === 'ball') this.spark(p.x, p.y, p.z, COL.smoke, 0.5, 0.9, 0.25);
        continue;
      }
      let dx = p.vx ?? p.dx ?? 0, dy = p.vy ?? p.dy ?? 0, dz = p.vz ?? p.dz ?? 1;
      vec.set(dx, dy, dz).normalize(); quat.setFromUnitVectors(FWD, vec); const q = quat.clone();
      const bolt = p.k === 'bolt', c = p.el ? elCol(p.el) : p.k === 'fire' ? COL.fire : p.from === 'hero' ? COL.hero : p.from === 'squad' ? COL.ice : COL.violet, L = bolt ? 3.4 : 2.3, w = bolt ? 0.26 : 0.17;
      this.streakB.put(p.x - vec.x * 0, p.y, p.z, q, w, w, L, c[0], c[1], c[2]); this.streakB.put(p.x, p.y, p.z, q, w * 0.45, w * 0.45, L * 0.8, 1, 1, 1);
    }
    this.zaps = this.zaps.filter((z) => {
      z.t += dt; if (z.t > 0.16) return false;
      const f = 1 - z.t / 0.16;
      for (let i = 0; i < z.pts.length - 1; i++) {
        const a = z.pts[i], b = z.pts[i + 1], n = 5; let px = a[0], py = a[1], pz = a[2];
        for (let k = 1; k <= n; k++) {
          const u = k / n, j = k === n ? 0 : 0.55; const x = a[0] + (b[0] - a[0]) * u + (Math.random() - 0.5) * j, y = a[1] + (b[1] - a[1]) * u + (Math.random() - 0.5) * j, zz = a[2] + (b[2] - a[2]) * u + (Math.random() - 0.5) * j;
          const v = new THREE.Vector3(x - px, y - py, zz - pz), L = v.length() || 0.01; v.divideScalar(L); quat.setFromUnitVectors(FWD, v);
          this.streakB.put((x + px) / 2, (y + py) / 2, (zz + pz) / 2, quat.clone(), 0.22 * f, 0.22 * f, L * 1.35, ...(z.c || [0.55, 0.8, 1])); px = x; py = y; pz = zz;
        }
      }
      return true;
    });
  }

  drawFx(dt, t) {
    const flat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2), roll = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
    this.fx = this.fx.filter((f) => {
      const k = f.t / f.life, s = f.s0 + (f.s1 - f.s0) * (1 - (1 - k) * (1 - k)), a = 1 - k * k, B = f.kind === 'ring' ? this.ringB : f.kind === 'star' ? this.starB : this.glowB;
      if (f.kind === 'up' || f.kind === 'hit') { const q = Math.min(1, k * 5) * (k > 0.75 ? (1 - k) * 4 : 1) * f.s1; (f.kind === 'up' ? this.upB : this.hitB).put(f.x, f.y + k * (f.kind === 'up' ? 1.1 : 0.5), f.z, camQ, q, q, 1, 1, 1, 1); f.t += dt; return f.t < f.life; }
      if (f.kind === 'ring') B.put(f.x, f.y, f.z, flat, s, s, s, f.c[0] * a, f.c[1] * a, f.c[2] * a);
      else B.put(f.x, f.y, f.z, roll.setFromAxisAngle(Z, f.a).premultiply(camQ), s, s, s, f.c[0] * a, f.c[1] * a, f.c[2] * a);
      f.t += dt; return f.t < f.life;
    });
    this.lumps = this.lumps.filter((p) => {
      p.t += dt; if (p.t > p.life) return false;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy -= p.grav * dt; if (p.y < 0.1) { p.y = 0.1; p.vy *= -0.3; p.vx *= 0.8; p.vz *= 0.8; } if (!p.grav) { p.vx *= 0.95; p.vz *= 0.95; }
      const s = p.s * (1 - Math.pow(p.t / p.life, 3)); this.lumpB.put(p.x, p.y, p.z, quat.setFromAxisAngle(UP, p.a + p.t * 5), s, s, s, p.c[0], p.c[1], p.c[2]); return true;
    });
    for (const f of this.flakes) { const s = this.weather > 40 ? 0.13 : 0.2, c = this.weather > 40 ? COL.white : COL.fire; const x = ((((f[0] + t * 1.2 - this.look.x) % 60) + 60) % 60) - 30 + this.look.x, y = (((f[1] - t * (this.weather > 40 ? 1.7 : 1.1)) % 16) + 16) % 16, z = ((((f[2] - this.look.z) % 50) + 50) % 50) - 28 + this.look.z; this.lumpB.put(x + Math.sin(t + f[3]) * 0.6, y, z, quat.setFromAxisAngle(UP, t + f[3]), s, s * 0.6, s, c[0], c[1], c[2]); }
  }

  bar(x, y, z, w, frac, c, h = 0.24) {
    const B = this.barB; B.put(x, y, z, camQ, w + 0.14, h + 0.14, 1, 0.012, 0.02, 0.03); B.put(x, y, z, camQ, w, h, 1, 0.05, 0.07, 0.07);
    const f = Math.max(0, Math.min(1, frac)); if (f > 0) B.put(x - (w * (1 - f)) / 2, y, z, camQ, w * f, h, 1, c[0], c[1], c[2]);
  }
  drawBars() {
    const g = this.g, ok = (f) => (f > 0.55 ? [0.09, 0.62, 0.1] : f > 0.28 ? [0.9, 0.5, 0.04] : [0.8, 0.03, 0.04]);
    for (const q of g.gates) if (q.live && !q.broken && (q.hp < q.maxHp - 0.5 || q.hit < 3)) { const f = q.hp / q.maxHp; this.bar(q.x, 2.9, q.z, 3.1, f, ok(f), 0.28); }
    for (const e of g.enemies) {
      if (e.d.boss) { const y = e.d.bar || e.type === 'khan' || e.type === 'archon' ? 4.9 : 4.4; this.bar(e.x, e.d.iron ? e.d.bar : y, e.z, 3.6, e.hp / e.maxHp, [0.8, 0.03, 0.04], 0.34); if (e.d.iron) for (const s of [-0.6, 0.6]) this.barB.put(e.x + s, e.d.bar, e.z, camQ, 0.09, 0.4, 1, 0.012, 0.02, 0.03); /* one third for each shot */ if (e.maxShield) this.bar(e.x, y + 0.5, e.z, 3.6, e.shield / e.maxShield, [0.2, 0.6, 1], 0.16); } else if (e.hp > e.maxHp * 1.05) this.bar(e.x, e.d.r * 2.9 * (e.fat || 1) + 0.6, e.z, 1.3, e.hp / e.maxHp - 1, [0.1, 0.75, 0.12], 0.16); // green: extra health from the wrong magic
      else if (e.hp < e.maxHp && e.d.r > 0.58) this.bar(e.x, e.d.fly ? 3.7 : e.type === 'ram' ? 3.6 : 2.6, e.z, 1.3, e.hp / e.maxHp, [0.8, 0.03, 0.04], 0.14);
    }
    const h = g.hero; if (h.down <= 0 && h.hp < h.maxHp - 1) this.bar(h.x, 0.35, h.z + 0.95, 1.5, h.hp / h.maxHp, ok(h.hp / h.maxHp), 0.16);
    if (g.hall.hp < g.hall.maxHp) { const f = g.hall.hp / g.hall.maxHp; this.bar(0, 6.1, 0, 4, f, ok(f), 0.34); }
  }

  drawRiver(dt) { // light streaks drifting downstream
    if (!this.flow) return;
    const R = this.g.layout.water.road, p = {}, tilt = new THREE.Quaternion(), c = lin(this.B.foam);
    for (const f of this.flow) {
      f[0] = (f[0] + f[2] * 1.5 * dt) % R.len; R.at(f[0], p);
      tilt.setFromAxisAngle(UP, Math.atan2(-p.dz, p.dx)).multiply(FLAT);
      this.flowB.put(p.x - p.dz * f[1], 0.019, p.z + p.dx * f[1], tilt, 1.5 * f[2], 0.13, 1, c[0], c[1], c[2]);
    }
  }

  drawGuide(t) {
    const g = this.g, h = g.hero, flat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
    if (h.down <= 0) this.ringB.put(h.x, 0.1, h.z, flat, 1.9, 1.9, 1.9, 0.55, 0.62, 0.7);
    const q = this.guide && !this.orbit ? g.hint : null; if (!q || h.down > 0) return;
    const dx = q.x - h.x, dz = q.z - h.z, d = Math.hypot(dx, dz); if (d < 1.6) return;
    const yaw = new THREE.Quaternion().setFromAxisAngle(UP, Math.atan2(dx, dz)), step = 0.72, n = Math.min(40, Math.floor((d - 1.6) / step)), off = (t * 2.4) % step, red = q.k === 'breaker';
    for (let i = 0; i <= n; i++) { const r = 1.05 + i * step + off; if (r > d - 0.7) break; const x = h.x + (dx / d) * r, z = h.z + (dz / d) * r; this.arrowB.put(x, 0.1, z, yaw, 1.35, 1, 1.35, ...(red ? [0.2, 0.005, 0.005] : [0.01, 0.06, 0.2])); this.arrowB.put(x, 0.115, z, yaw, 0.95, 1, 0.95, ...(red ? [1, 0.05, 0.04] : [0.05, 0.45, 1])); }
    if (q.k !== 'foe' && !red) { const y = (q.k === 'post' ? 5.2 : q.k === 'tree' ? 3.6 : q.k === 'pile' ? 2.4 + (Math.min(240, g.pile.n) / 4) * 0.115 : 1.7) + Math.sin(t * 6) * 0.25; this.markB.put(q.x, y, q.z, new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI, t * 2, 0)), 1, 1, 1, 0.2, 0.95, 0.25); }
  }

  animate(dt, t) {
    const g = this.g, h = g.hero;
    this.pops = this.pops.filter((p) => {
      p.t += dt * 2.6; const k = Math.min(1, p.t), s = k >= 1 ? 1 : 1 + Math.pow(2, -9 * k) * Math.sin((k * 8 - 0.75) * 2.09) * 1;
      if (p.rise) p.o.scale.set(1, Math.max(0.02, s), 1); else p.o.scale.set(0.55 + 0.45 * s, Math.max(0.02, s), 0.55 + 0.45 * s);
      return k < 1;
    });
    this.beams = this.beams.filter((b) => { b.t += dt * 1.5; const k = b.t; b.m.scale.set(0.8 + k * 0.35, 1 + k * 0.25, 0.8 + k * 0.35); b.m.material.opacity = Math.max(0, 0.75 * (1 - k)); if (k < 1) return true; this.scene.remove(b.m); b.m.geometry.dispose(); b.m.material.dispose(); return false; });
    for (const gate of g.gates) {
      const r = this.gateG.get(gate.id); if (!r?.o) continue;
      const near = (h.down <= 0 && Math.hypot(h.x - gate.x, h.z - gate.z) < 3.2) || g.soldiers.some((s) => Math.abs(s.x - gate.x) < 2.2 && Math.abs(s.z - gate.z) < 2.2 && s.moving);
      r.open += ((near ? 1 : 0) - r.open) * Math.min(1, dt * 7); r.fall += ((gate.broken ? 1 : 0) - r.fall) * Math.min(1, dt * 9);
      const jolt = gate.hit < 0.2 ? Math.sin(gate.hit * 60) * 0.06 : 0;
      for (const [l, s] of r.leaves) { l.rotation.set((s > 0 ? -1 : 1) * r.fall * 1.5, (s > 0 ? Math.PI : 0) + s * r.open * 1.75, 0); l.position.z = jolt; l.position.y = r.fall * 0.05; }
    }
    for (const [id, p] of this.pads) {
      p.in = Math.min(1, p.in + dt * 4);
      if (p.paid !== p.p.paid) { p.paid = p.p.paid; drawPad(p.c, p.p); p.tex.needsUpdate = true; }
      const can = p.p.cost - p.p.paid <= (p.p.good ? h.goods[p.p.good] : h.coins), on = Math.hypot(p.p.x - h.x, p.p.z - h.z) < 1.6;
      const s = p.in * (on ? 1.1 : 1 + (can ? Math.sin(t * 5) * 0.035 : 0)); p.m.scale.set(s, s, 1); p.m.material.opacity = can || on ? 1 : 0.86;
    }
    if (g.hall.hit > 0 && !g.over) this.hallM.rotation.z = Math.sin(t * 50) * 0.012 * g.hall.hit; else if (!g.over) this.hallM.rotation.z = 0;
  }

  project(x, y, z, out = {}) { vec.set(x, y, z).project(this.cam); out.x = ((vec.x + 1) / 2) * this.w; out.y = ((1 - vec.y) / 2) * this.h; out.on = vec.x > -0.97 && vec.x < 0.97 && vec.y > -0.95 && vec.y < 0.95; out.nx = vec.x; out.ny = vec.y; return out; }
}
