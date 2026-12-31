// Renders each character once to a small picture for cards and menus.
import * as THREE from 'three';
import { Geo } from './geo.js';
import { UNITS, heroModel, towerBody, towerHead, TOWER_TOP, BUILD } from './models.js';
import { WEAPONS } from '../data.js';
export function makePortraits() {
  const out = {}; let r;
  try { r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); } catch { return out; }
  r.setSize(168, 168); r.setPixelRatio(1);
  const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 60), mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const shot = (key, fill, yaw = 0.45) => {
    const scene = new THREE.Scene(); scene.add(new THREE.HemisphereLight('#ffffff', '#a89aa8', 2)); const l = new THREE.DirectionalLight('#fff3dc', 2.4); l.position.set(-3, 6, 5); scene.add(l);
    const g = new Geo(7); fill(g); const m = new THREE.Mesh(g.build(), mat); m.rotation.y = yaw; scene.add(m);
    const b = new THREE.Box3().setFromObject(m), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()), d = Math.max(s.x, s.y, s.z * 0.8) * 2.75;
    cam.position.set(c.x, c.y + d * 0.42, c.z + d * 0.9); cam.lookAt(c); r.render(scene, cam); out[key] = r.domElement.toDataURL(); m.geometry.dispose();
  };
  for (const k of Object.keys(UNITS)) if (!['tower', 'archer', 'miner'].includes(k) && !/^archon_|^chimera_|^folk|^seller|^smelter|^hero_/.test(k)) shot(k, UNITS[k]);
  for (const k of Object.keys(WEAPONS)) shot('w_' + k, (g) => heroModel(g, k), 0.7);
  for (const k of ['archer3', 'cannon3', 'frost3', 'ballista3', 'storm3']) shot(k, (g) => { towerBody(g, k); const n = g.pos.length; towerHead(g, k); for (let i = n + 1; i < g.pos.length; i += 3) g.pos[i] += TOWER_TOP; });
  shot('hall', BUILD.hall); shot('mega', (g) => BUILD.mine(g, true));
  mat.dispose(); r.dispose(); r.forceContextLoss?.();
  return out;
}
