// Models only chapter 2 uses: beasts, townsfolk, stalls and the wood yard. Characters face +z and stand on y = 0.
import { UNITS, heroModel, legs, armR, armL, plankRoof, SKIN, DARK, WOOD, WOOD2, WOODL, IRON, GOLD, BLUE, RED, WHITE } from './models.js';

const four = (g, w, l, h, c, k = 1) => { for (const [x, z, s] of [[-w, l, 1], [w, l, -1], [-w, -l, -1], [w, -l, 1]]) g.limb(h, z, 0.8 * s, 0, () => g.box(0.15 * k, h, 0.17 * k, c, x, h / 2, z)); };
const eyes = (g, x, y, z, c = '#ffe27a', s = 0.07) => { g.box(s, s * 0.8, 0.04, c, -x, y, z, { lo: 1 }); g.box(s, s * 0.8, 0.04, c, x, y, z, { lo: 1 }); };

const LOOKS = [['#d9713a', '#5b3b2c', '#f0c36a'], ['#7a55c7', '#e8d8b4', '#f4f1f5'], ['#2f9e5b', '#c98a2f', '#f7dfe0'], ['#d64f7a', '#3a2a2c', '#9fd8ff']]; // tunic, hair or hat, apron
function folk(g, i) {
  const [tunic, hair, apron] = LOOKS[i];
  legs(g, '#6b4a3a', 0.12, 0.3);
  g.cyl(0.22, i % 2 ? 0.42 : 0.33, 0.56, tunic, 0, 0.58, 0, { lo: 0.65 }); g.box(0.3, 0.36, 0.06, apron, 0, 0.52, 0.31, { rx: -0.15 });
  g.ball(0.26, SKIN, 0, 1.03, 0.04); g.dome(0.29, hair, 0, 1.05, -0.03, { ky: 1.05 }); eyes(g, 0.1, 1.03, 0.28, DARK, 0.06);
  if (i === 0) { g.cyl(0.42, 0.42, 0.06, hair, 0, 1.14, -0.02); g.cyl(0.2, 0.24, 0.2, hair, 0, 1.25, -0.02); } // straw hat
  else if (i === 1) g.ball(0.15, hair, 0, 1.3, -0.2, { d: 0 });
  else if (i === 2) g.box(0.5, 0.14, 0.34, hair, 0, 1.24, 0.02, { top: '#e0a94a' });
  armR(g, () => g.box(0.12, 0.12, 0.36, tunic, 0.3, 0.72, 0.12)); armL(g, () => g.box(0.12, 0.12, 0.36, tunic, -0.3, 0.72, 0.12));
}
const axe = (g, x, y, z, k = 1) => { g.cyl(0.04 * k, 0.045 * k, 1.05 * k, WOODL, x, y, z, { rx: 0.5 }); g.box(0.08 * k, 0.26 * k, 0.4 * k, '#d7dbe6', x, y + 0.42 * k, z + 0.36 * k, { rx: 0.5, top: '#fff' }); };

Object.assign(UNITS, {
  wolf(g) {
    const C = '#79809a', D = '#565c75', L = '#b9c0d4';
    four(g, 0.17, 0.36, 0.38, D);
    g.ball(0.3, C, 0, 0.58, -0.05, { kz: 1.9, ky: 0.95, lo: 0.6, top: L }); g.ball(0.33, D, 0, 0.66, 0.3, { d: 0, kz: 0.9, top: L }); // body and ruff
    g.box(0.36, 0.32, 0.36, C, 0, 0.86, 0.62, { top: L }); g.box(0.2, 0.16, 0.3, L, 0, 0.78, 0.9); g.box(0.1, 0.08, 0.05, DARK, 0, 0.84, 1.06);
    for (const s of [-1, 1]) g.cone(0.09, 0.24, D, s * 0.13, 1.12, 0.54, { n: 4 });
    eyes(g, 0.11, 0.93, 0.81); g.cone(0.13, 0.62, D, 0, 0.76, -0.78, { rx: -2.2, n: 5 });
  },
  boar(g) {
    const C = '#7a4a35', D = '#4d2d26', L = '#a36a49';
    four(g, 0.3, 0.45, 0.4, D, 1.3);
    g.ball(0.56, C, 0, 0.82, -0.1, { kz: 1.45, ky: 0.92, lo: 0.6, top: L }); g.box(0.16, 0.34, 1.3, D, 0, 1.3, -0.08, { rx: 0.08 });
    g.ball(0.4, C, 0, 0.8, 0.8, { kz: 1.05, top: L }); g.box(0.32, 0.26, 0.26, '#d99a93', 0, 0.68, 1.22); g.box(0.07, 0.09, 0.03, DARK, -0.08, 0.68, 1.36); g.box(0.07, 0.09, 0.03, DARK, 0.08, 0.68, 1.36);
    for (const s of [-1, 1]) { g.cone(0.08, 0.42, WHITE, s * 0.24, 0.78, 1.2, { rx: 0.5, rz: -s * 0.3 }); g.cone(0.11, 0.22, D, s * 0.27, 1.16, 0.7, { n: 4, rz: -s * 0.4 }); }
    eyes(g, 0.2, 0.95, 1.14, '#ffd04a', 0.08); g.cyl(0.03, 0.03, 0.34, D, 0, 0.98, -0.98, { rx: -0.8 });
  },
  packrat(g) {
    const C = '#a9764c', D = '#6d4632', L = '#e2c39a';
    legs(g, D, 0.12, 0.26); g.ball(0.33, C, 0, 0.52, -0.02, { ky: 1.1, lo: 0.6, top: '#c08d5e' }); g.ball(0.22, L, 0, 0.5, 0.19, { d: 0 });
    g.ball(0.26, C, 0, 0.98, 0.1, { top: '#c08d5e' }); g.cone(0.17, 0.36, L, 0, 0.92, 0.4, { rx: Math.PI / 2, n: 6 }); g.ball(0.06, '#e8788a', 0, 0.93, 0.6, { d: 0 });
    for (const s of [-1, 1]) { g.cyl(0.18, 0.18, 0.05, C, s * 0.23, 1.22, 0.02, { rx: Math.PI / 2, n: 8 }); g.cyl(0.11, 0.11, 0.06, '#f0a9a9', s * 0.23, 1.22, 0.03, { rx: Math.PI / 2, n: 8, lo: 1 }); }
    g.box(0.5, 0.12, 0.3, '#33293f', 0, 1.03, 0.2); eyes(g, 0.11, 1.03, 0.36, '#ffe27a', 0.08); // a thief's mask
    g.ball(0.26, '#8f6b48', 0, 0.62, -0.42, { ky: 1.15, jitter: 0.05, lo: 0.6, top: '#b08a5f' }); g.box(0.16, 0.08, 0.16, RED, 0, 0.94, -0.4); // sack
    g.cone(0.05, 0.8, '#e8a9a0', 0.14, 0.3, -0.72, { rx: -1.9, n: 5 });
    armR(g, () => g.box(0.1, 0.1, 0.3, C, 0.29, 0.66, 0.14)); armL(g, () => g.box(0.1, 0.1, 0.3, C, -0.29, 0.66, 0.14));
  },
  beetle(g) {
    const C = '#7a3f2c', D = '#3a2630', L = '#c8693a';
    for (const z of [-0.42, 0, 0.42]) for (const s of [-1, 1]) g.limb(0.4, z, 0.5 * s * (z ? 1 : -1), 0, () => { g.box(0.5, 0.1, 0.12, D, s * 0.62, 0.42, z, { rz: -s * 0.35 }); g.box(0.1, 0.42, 0.1, D, s * 0.86, 0.2, z); });
    g.ball(0.66, C, 0, 0.66, -0.12, { kz: 1.25, ky: 0.8, lo: 0.6, top: L }); g.box(0.06, 0.12, 1.3, D, 0, 1.14, -0.14, { rx: 0.03 }); // shell, split down the middle
    for (const s of [-1, 1]) for (const z of [-0.5, 0.05]) g.ball(0.13, '#ffb04a', s * 0.33, 1.02, z, { d: 0, ky: 0.5 });
    g.ball(0.4, D, 0, 0.56, 0.74, { top: '#5c3f4c' }); eyes(g, 0.2, 0.72, 1.06, '#ffd04a', 0.11);
    g.limb(0.5, 0.9, 0, -0.5, () => { for (const s of [-1, 1]) { g.box(0.12, 0.12, 0.5, '#b9c0d4', s * 0.26, 0.42, 1.22, { ry: s * 0.25, top: '#fff' }); g.box(0.1, 0.1, 0.32, '#b9c0d4', s * 0.18, 0.42, 1.52, { ry: -s * 0.7, top: '#fff' }); } });
    for (const s of [-1, 1]) g.cyl(0.025, 0.025, 0.6, D, s * 0.2, 1.05, 0.95, { rx: 0.7, rz: -s * 0.4 });
  },
  ironhide(g) { // a boar in riveted plates
    const P = '#7c879f', T = '#c9d2e2', D = '#454d63'; UNITS.boar(g);
    for (const [z, r] of [[-0.62, 0.56], [-0.12, 0.63], [0.38, 0.55]]) g.cyl(r, r, 0.42, P, 0, 0.92, z, { rx: Math.PI / 2, n: 10, lo: 0.6, top: T });
    for (const s of [-1, 1]) for (const z of [-0.6, -0.1, 0.4]) g.ball(0.07, GOLD, s * 0.45, 1.3, z, { d: 0 });
    g.box(0.5, 0.34, 0.5, P, 0, 1.08, 0.86, { rx: 0.35, top: T }); g.cone(0.13, 0.5, D, 0, 1.36, 1.02, { rx: 0.7, n: 5 }); for (const z of [-0.6, -0.1, 0.4]) g.cone(0.1, 0.34, D, 0, 1.66, z, { n: 4 });
  },
  giant(g) { // old armour with a furnace inside, snow on its shoulders
    const C = '#6f778d', D = '#3b4053', L = '#b4bdd0', F = '#ff8a2a', S = '#f4faff';
    for (const s of [-1, 1]) g.limb(2.1, 0, 0.45 * s, 0, () => { g.box(0.78, 1.5, 0.82, C, s * 0.66, 1.25, 0, { lo: 0.65, top: L }); g.ball(0.45, D, s * 0.66, 1.5, 0.2, { d: 0, top: L }); g.box(1.0, 0.5, 1.35, D, s * 0.66, 0.25, 0.14, { top: L }); });
    g.box(2.0, 0.55, 1.2, D, 0, 2.15, 0, { top: L }); g.ball(1.35, C, 0, 3.25, 0, { d: 1, kx: 1.15, ky: 0.95, kz: 0.88, lo: 0.6, top: L });
    g.box(1.1, 0.9, 0.24, D, 0, 3.0, 1.08); g.box(0.84, 0.64, 0.1, F, 0, 3.0, 1.2, { lo: 1, top: '#ffd04a' }); for (const x of [-0.24, 0, 0.24]) g.box(0.08, 0.7, 0.08, D, x, 3.0, 1.27);
    for (const s of [-1, 1]) {
      g.ball(0.74, D, s * 1.62, 4.0, 0, { d: 1, top: S }); g.cyl(0.17, 0.22, 1.3, D, s * 0.55, 4.35, -0.85, { rx: -0.25, top: '#1d2030' }); for (const y of [2.4, 3.9]) g.ball(0.09, GOLD, s * 0.8, y, 0.98, { d: 0 });
      g.limb(3.9, 0, -0.35 * s, s > 0 ? -1.7 : -1.1, () => { g.box(0.62, 1.4, 0.68, C, s * 1.82, 3.05, 0.1, { lo: 0.65, top: L }); g.box(0.76, 0.3, 0.82, GOLD, s * 1.84, 2.45, 0.16); g.ball(0.62, D, s * 1.86, 1.95, 0.24, { d: 1, top: L }); });
    }
    g.box(1.0, 0.86, 0.95, C, 0, 4.7, 0.2, { lo: 0.7, top: S }); g.box(0.78, 0.16, 0.1, '#ffc24a', 0, 4.78, 0.69, { lo: 1, top: '#fff0b0' }); g.box(0.14, 0.42, 0.12, D, 0, 4.5, 0.7); g.box(0.2, 0.34, 1.0, RED, 0, 5.26, 0.16, { top: '#ff8f7a' });
  },
  smelter(g) {
    legs(g, DARK, 0.13, 0.34);
    g.cyl(0.26, 0.37, 0.52, '#7c8499', 0, 0.6, 0, { lo: 0.65 }); g.box(0.46, 0.6, 0.06, '#6b4636', 0, 0.54, 0.33, { rx: -0.16 });
    g.ball(0.27, SKIN, 0, 1.06, 0.05); g.box(0.4, 0.26, 0.16, '#3a2a2c', 0, 0.94, 0.24); g.dome(0.3, '#3a2a2c', 0, 1.1, -0.02);
    g.limb(0.8, 0, 0.35, -1.6, () => { g.box(0.15, 0.15, 0.4, SKIN, 0.34, 0.76, 0.16); g.cyl(0.04, 0.04, 0.7, WOODL, 0.34, 0.98, 0.36, { rx: 0.5 }); g.box(0.24, 0.22, 0.4, IRON, 0.34, 1.26, 0.52, { rx: 0.5, top: '#a5abc2' }); }); armL(g, () => g.box(0.15, 0.15, 0.38, SKIN, -0.34, 0.74, 0.12));
  },
  bear(g) {
    const C = '#6b4632', D = '#472e24', L = '#94654a';
    four(g, 0.58, 0.85, 0.75, D, 2.7);
    g.ball(1.02, C, 0, 1.45, -0.2, { kz: 1.45, ky: 0.95, lo: 0.6, top: L }); g.ball(0.72, D, 0, 1.95, 0.5, { d: 0, top: L });
    g.limb(1.7, 0.8, 0, -0.5, () => {
      g.ball(0.62, C, 0, 1.85, 1.35, { top: L }); g.box(0.52, 0.4, 0.55, L, 0, 1.68, 1.92); g.box(0.24, 0.16, 0.1, DARK, 0, 1.83, 2.2);
      for (const s of [-1, 1]) { g.ball(0.2, D, s * 0.44, 2.38, 1.2); g.cone(0.07, 0.24, WHITE, s * 0.17, 1.45, 2.12, { rx: Math.PI }); }
      eyes(g, 0.26, 1.98, 1.93, '#ff5a3a', 0.13);
    });
    g.ring(0.74, 0.11, RED, 0, 1.8, 0.92, { rx: 0.35 }); g.ball(0.15, GOLD, 0, 1.12, 1.35); g.ball(0.24, D, 0, 1.6, -1.65);
  },
  logger(g) {
    legs(g, '#4a5a86', 0.13, 0.34);
    g.cyl(0.25, 0.35, 0.5, '#c5432f', 0, 0.6, 0, { lo: 0.65 }); g.box(0.09, 0.52, 0.05, '#4a5a86', -0.13, 0.62, 0.31, { rx: -0.2 }); g.box(0.09, 0.52, 0.05, '#4a5a86', 0.13, 0.62, 0.31, { rx: -0.2 });
    g.ball(0.27, SKIN, 0, 1.06, 0.05); g.box(0.36, 0.2, 0.14, '#8d4a2d', 0, 0.95, 0.26); g.dome(0.3, '#2f7d5c', 0, 1.1, 0, { ky: 1.1, top: '#3fa074' });
    g.limb(0.8, 0, 0.35, -1.6, () => { g.box(0.13, 0.13, 0.4, '#c5432f', 0.32, 0.76, 0.16); axe(g, 0.32, 1.0, 0.42, 0.85); }); armL(g, () => g.box(0.13, 0.13, 0.38, '#c5432f', -0.32, 0.74, 0.12));
  },
  seller(g) {
    legs(g, DARK, 0.12, 0.32);
    g.cyl(0.24, 0.34, 0.54, BLUE, 0, 0.6, 0, { lo: 0.65 }); g.box(0.42, 0.52, 0.06, WHITE, 0, 0.54, 0.31, { rx: -0.16 });
    g.ball(0.27, SKIN, 0, 1.05, 0.05); g.box(0.26, 0.06, 0.06, '#5b3b2c', 0, 0.99, 0.31); g.cyl(0.3, 0.24, 0.24, WHITE, 0, 1.32, 0); g.cyl(0.25, 0.25, 0.09, RED, 0, 1.2, 0);
    armR(g, () => g.box(0.12, 0.12, 0.42, BLUE, 0.31, 0.78, 0.2), -1.1); armL(g, () => g.box(0.12, 0.12, 0.42, BLUE, -0.31, 0.78, 0.2));
  },
  hero_axe(g) { heroModel(g, 'axe'); },
  ...Object.fromEntries(LOOKS.map((_, i) => ['folk' + i, (g) => folk(g, i)])),
});

export const TOWN = {
  log(g) { g.cyl(0.13, 0.13, 0.86, '#a5673f', 0, 0, 0, { rz: Math.PI / 2, n: 7, lo: 0.75, top: '#bd7c4e' }); for (const s of [-1, 1]) g.cyl(0.115, 0.115, 0.02, '#f0cf9c', s * 0.435, 0, 0, { rz: Math.PI / 2, n: 7, lo: 1 }); },
  planks(g) { g.box(0.92, 0.1, 0.24, '#e2ae6c', 0, -0.05, 0, { vary: 0.08, lo: 0.7, top: '#f6d398' }); g.box(0.88, 0.1, 0.24, '#d59d5b', 0.02, 0.06, 0.02, { vary: 0.08, lo: 0.75, top: '#ffe0a6' }); },
  ore(g) { g.ball(0.2, '#7d6a78', 0, 0, 0, { d: 0, kx: 1.3, jitter: 0.25, lo: 0.65, top: '#a08c98' }); g.ball(0.09, '#e08a4a', 0.12, 0.09, 0.06, { d: 0, lo: 1 }); g.ball(0.08, '#f0a860', -0.13, 0.08, -0.04, { d: 0, lo: 1 }); },
  iron(g) { g.box(0.72, 0.17, 0.25, '#8d97ae', 0, 0, 0, { lo: 0.65, top: '#e3e9f5' }); g.box(0.5, 0.05, 0.13, '#b9c3d8', 0, 0.1, 0, { top: '#fff' }); },
  meat(g) { g.ball(0.2, '#c8453c', 0.06, 0, 0, { kx: 1.25, jitter: 0.03, lo: 0.7, top: '#e5695a' }); g.cyl(0.05, 0.05, 0.28, WHITE, -0.28, 0.02, 0, { rz: Math.PI / 2, n: 6 }); g.ball(0.075, WHITE, -0.42, 0.06, 0, { d: 0 }); g.ball(0.075, WHITE, -0.42, -0.03, 0, { d: 0 }); g.ball(0.09, '#ffd9cf', 0.24, 0.06, 0.03, { d: 0 }); },
  tree(g, leaf = '#4e9e3c', top = '#8fd158') { // the ones to chop: a thick pale trunk under a round crown, unlike the firs around the map
    g.cyl(0.2, 0.3, 1.5, '#b3764a', 0, 0.75, 0, { n: 7, lo: 0.65 }); g.box(0.62, 0.1, 0.62, '#8a5433', 0, 0.05, 0, { ry: 0.6 });
    for (const [x, y, z, r] of [[0, 1.95, 0, 0.88], [-0.42, 1.62, 0.18, 0.56], [0.44, 1.7, -0.1, 0.58], [0.05, 2.55, -0.05, 0.56]]) g.ball(r, leaf, x, y, z, { jitter: 0.12, lo: 0.6, top });
  },
  stump(g) { g.cyl(0.27, 0.34, 0.34, '#b3764a', 0, 0.17, 0, { n: 7, lo: 0.65, top: '#f0cf9c' }); g.box(0.66, 0.08, 0.66, '#8a5433', 0, 0.04, 0, { ry: 0.6 }); },
  stall(g, good) { // the cloth hangs on the customers' side, so nothing hides whoever stands behind the counter
    const c = { wood: '#2f9e5b', meat: '#d6402f', planks: '#e8962e', iron: '#4d6a92' }[good];
    for (const x of [-1.35, 1.35]) for (const z of [-0.38, 0.38]) g.box(0.16, 0.95, 0.16, WOOD2, x, 0.47, z);
    for (let i = 0; i < 4; i++) g.box(3.1, 0.13, 0.27, WOOD, 0, 0.98, -0.42 + i * 0.28, { vary: 0.1, top: i % 2 ? WOODL : '#c18e72' });
    for (let i = 0; i < 8; i++) g.box(0.38, 0.62, 0.06, i % 2 ? WHITE : c, -1.33 + i * 0.38, 0.66, 0.56, { lo: 0.85 });
    for (const s of [-1, 1]) { g.box(0.12, 2.1, 0.12, WOOD2, s * 1.62, 1.05, 0.42); g.ball(0.12, GOLD, s * 1.62, 2.16, 0.42); g.box(0.05, 0.34, 0.5, s > 0 ? c : WHITE, s * 1.62, 1.86, 0.7, { lo: 0.9 }); }
    g.box(0.5, 0.4, 0.5, WOOD, 1.15, 0.2, -0.95, { top: WOODL }); g.cyl(0.22, 0.24, 0.42, WOOD2, -1.3, 0.21, -0.9, { top: WOODL });
  },
  yard(g) {
    for (const x of [-1.35, 1.35]) for (const z of [-1, 1]) g.box(0.2, 1.4, 0.2, WOOD2, x, 0.7, z);
    g.box(2.7, 1.0, 0.12, WOOD, 0, 0.5, -1.0, { top: WOODL }); plankRoof(g, 3.5, 2.9, 1.35, 0.95);
    for (let i = 0; i < 3; i++) g.cyl(0.16, 0.16, 1.7, '#a5673f', -0.6 + i * 0.36, 0.18, -0.35, { rx: Math.PI / 2, n: 7, top: '#bd7c4e' });
    g.cyl(0.32, 0.36, 0.42, '#b3764a', 1.0, 0.21, 1.7, { n: 8, top: '#f0cf9c' }); axe(g, 1.0, 0.72, 1.6, 0.8);
    for (const s of [-1, 1]) { g.box(0.09, 0.7, 0.09, WOOD2, -0.9 + s * 0.5, 0.3, 1.6, { rz: 0.5 }); g.box(0.09, 0.7, 0.09, WOOD2, -0.9 + s * 0.5, 0.3, 1.6, { rz: -0.5 }); } g.cyl(0.15, 0.15, 1.4, '#a5673f', -0.9, 0.58, 1.6, { rz: Math.PI / 2, n: 7 });
  },
  saw(g) { // an open shed; whoever works it stands on the near side
    for (const x of [-1.75, 1.75]) for (const z of [-1.1, 0.7]) g.box(0.2, 1.9, 0.2, WOOD2, x, 0.95, z);
    const roof = g.pos.length; plankRoof(g, 4.3, 1.9, 1.85, 0.8); for (let i = roof; i < g.pos.length; i += 3) g.pos[i + 2] -= 0.75;
    g.box(3.3, 0.16, 1.0, WOOD, 0, 0.72, 0.1, { top: '#c18e72' }); for (const x of [-1.4, 1.4]) for (const z of [-0.25, 0.45]) g.box(0.16, 0.7, 0.16, WOOD2, x, 0.35, z);
    g.cyl(0.15, 0.15, 1.2, '#a5673f', -1.0, 0.95, 0.1, { rz: Math.PI / 2, n: 7, top: '#bd7c4e' }); g.box(1.0, 0.1, 0.26, '#e2ae6c', 1.05, 0.86, 0.1, { top: '#ffe0a6' });
    g.cone(0.55, 0.3, '#f3cd8c', 0.3, 0.12, 0.95, { n: 8 }); g.box(0.36, 0.3, 0.3, IRON, 0.25, 0.4, 0.1);
  },
  blade(g) { g.cyl(0.52, 0.52, 0.06, '#cfd6e4', 0, 0, 0, { rx: Math.PI / 2, n: 14, lo: 0.85, top: '#fff' }); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; g.box(0.16, 0.12, 0.05, '#eef2f8', Math.cos(a) * 0.53, Math.sin(a) * 0.53, 0, { rz: a + 0.6 }); } g.cyl(0.14, 0.14, 0.1, '#7c8499', 0, 0, 0, { rx: Math.PI / 2, n: 8 }); },
  rack(g) { g.box(2.1, 0.08, 1.2, '#6f4538', 0, 0.05, 0, { top: '#8a5a45' }); for (const s of [-1, 1]) for (const z of [-0.4, 0.4]) g.box(0.1, 1.3, 0.1, WOOD2, s * 1.02, 0.65, z); },
  mine(g) {
    for (const [x, y, z, r] of [[0, 1.5, -1.1, 2.0], [-1.9, 0.8, -0.3, 1.2], [1.9, 0.9, -0.4, 1.3], [0.5, 2.9, -1.5, 1.0], [-1.1, 2.2, -1.4, 1.0], [2.4, 0.4, 0.9, 0.6]]) g.ball(r, '#77677f', x, y, z, { d: 0, jitter: 0.3, lo: 0.6, top: '#a697ab', ry: x * 3 });
    for (const [x, y, z] of [[-1.5, 1.7, 0.45], [1.75, 1.6, 0.55], [0.95, 2.6, 0.1], [-0.4, 3.0, -0.3], [2.5, 0.8, 1.2]]) g.ball(0.24, '#e08a4a', x, y, z, { d: 0, jitter: 0.15, lo: 0.9, top: '#ffb870' });
    g.box(1.5, 1.5, 0.3, '#2c2230', 0, 0.75, 0.55, { lo: 1 });
    for (const s of [-1, 1]) g.box(0.26, 1.7, 0.3, WOOD2, s * 0.85, 0.85, 0.85); g.box(2.2, 0.26, 0.36, WOOD, 0, 1.75, 0.85, { top: WOODL });
    g.box(0.1, 0.5, 0.1, WOOD2, 1.35, 1.0, 1.1); g.ball(0.14, '#ffd04a', 1.35, 1.32, 1.1, { lo: 1 }); // lamp
  },
  forge(g) {
    g.box(3.0, 0.2, 2.6, '#8f8794', 0, 0.1, 0, { top: '#b3aab8' });
    g.cyl(0.85, 1.15, 2.0, '#8f7f8c', -0.55, 1.1, -0.35, { n: 9, lo: 0.6, top: '#c2b4bf' }); g.cyl(0.42, 0.55, 1.7, '#75677a', -0.55, 2.8, -0.35, { n: 8, lo: 0.7, top: '#3a3036' }); g.cyl(0.56, 0.5, 0.2, '#a597a8', -0.55, 3.6, -0.35, { n: 8 });
    g.box(0.9, 0.8, 0.3, '#3a2430', -0.55, 0.75, 0.62); g.box(0.66, 0.56, 0.1, '#ff9a3a', -0.55, 0.7, 0.76, { lo: 1, top: '#ffd04a' }); g.box(1.1, 0.16, 0.4, '#a597a8', -0.55, 1.2, 0.68);
    g.box(0.5, 0.4, 0.5, WOOD2, 0.95, 0.4, 0.6); g.box(0.95, 0.24, 0.34, IRON, 0.95, 0.74, 0.6, { top: '#a5abc2' });
    for (const x of [0.4, 1.4]) g.box(0.16, 1.9, 0.16, WOOD2, x, 1.05, -1.0); for (let i = 0; i < 4; i++) g.box(1.5, 0.09, 0.44, WOOD, 0.95, 2.0 - i * 0.1, -1.1 + i * 0.4, { rx: 0.22, vary: 0.1, top: i % 2 ? WOODL : '#a8725c' });
  },
  spikes(g) { // one row of sharpened stakes across the road, leaning towards the raiders (-z)
    g.box(3.3, 0.14, 0.16, WOOD2, 0, 0.1, 0.1, { top: WOOD }); for (let i = 0; i < 7; i++) g.cone(0.13, 0.95, i % 2 ? WOOD : WOODL, -1.44 + i * 0.48, 0.42, -0.08, { rx: -0.6, n: 5, top: '#f0cf9c' });
  },
  target(g) { // archery target
    for (const s of [-1, 1]) g.box(0.08, 1.2, 0.08, WOOD2, s * 0.22, 0.6, -0.1, { rx: 0.15 }); for (const [r, c, z] of [[0.42, WHITE, 0], [0.31, RED, 0.05], [0.16, GOLD, 0.1]]) g.cyl(r, r, 0.1, c, 0, 1.05, z, { rx: Math.PI / 2, n: 12, lo: 1 });
  },
  quiver(g) { // barrel of iron arrows
    g.cyl(0.3, 0.26, 0.7, WOOD, 0, 0.35, 0, { n: 10, lo: 0.65, top: WOOD2 }); g.cyl(0.32, 0.32, 0.08, IRON, 0, 0.5, 0, { n: 10 }); for (let i = 0; i < 6; i++) { const a = i * 1.05, x = Math.cos(a) * 0.15, z = Math.sin(a) * 0.15; g.cyl(0.02, 0.02, 0.7, WOODL, x, 0.95, z, { rz: -x * 0.8, rx: z * 0.8 }); g.cone(0.07, 0.2, '#c9d2e2', x * 1.7, 1.36, z * 1.7, { n: 4 }); }
  },
  pier1(g) { for (const x of [-3, 3]) for (const z of [-2.3, 2.3]) g.box(0.8, 1.3, 0.8, '#857a8c', x, 0.65, z, { lo: 0.65, top: '#c4bccb' }); },
  pier2(g) { for (const x of [-3, 3]) for (const z of [-2.3, 2.3]) { g.box(0.62, 0.8, 0.62, '#8f8794', x, 1.7, z, { lo: 0.7, top: '#d6cfdc' }); g.box(0.92, 0.14, 0.92, '#75697c', x, 1.32, z); } },
  pier3(g) { for (const x of [-3, 3]) for (const z of [-2.3, 2.3]) { g.box(0.76, 0.16, 0.76, GOLD, x, 2.16, z); g.cone(0.32, 0.6, GOLD, x, 2.5, z, { n: 4 }); } },
  works(g) { // the cannon works, door to the south
    g.box(4.0, 0.2, 3.4, '#8f8794', 0, 0.1, 0, { top: '#c4bccb' });
    for (const s of [-1, 1]) g.box(0.5, 2.3, 2.6, '#857a8c', s * 1.55, 1.3, -0.1, { lo: 0.65, top: '#c2b4bf' }); g.box(3.4, 2.3, 0.5, '#75697c', 0, 1.3, -1.3, { lo: 0.65 });
    g.box(2.5, 1.7, 0.2, '#2c2230', 0, 1.05, -0.9); g.ball(0.7, '#ff9a3a', 0, 0.75, -0.7, { d: 0, lo: 1, top: '#ffd04a' }); g.box(1.5, 0.5, 0.7, '#5b4a5e', 0, 0.45, -0.1, { top: '#8d7f92' });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) g.box(4.3, 0.14, 0.72, '#4d5a78', 0, 3.32 - i * 0.3, -0.1 + s * (0.32 + i * 0.56), { rx: s * 0.5, vary: 0.08, top: '#f4faff' });
    for (const [x, h] of [[-1.35, 1.9], [1.35, 1.4]]) { g.cyl(0.32, 0.42, h, '#75677a', x, 2.8 + h / 2, -0.9, { n: 8, lo: 0.7, top: '#3a3036' }); g.cyl(0.42, 0.38, 0.18, '#a597a8', x, 2.8 + h, -0.9, { n: 8 }); }
    g.box(0.18, 3.1, 0.18, WOOD2, 2.1, 1.55, 1.3); g.box(0.16, 0.16, 1.9, WOOD, 2.1, 3.05, 0.75, { top: WOODL }); g.cyl(0.03, 0.03, 1.1, DARK, 2.1, 2.45, 0.1); g.cyl(0.3, 0.24, 0.42, IRON, 2.1, 1.75, 0.1, { top: '#ffb04a' }); // crane with a ladle
  },
  battery(g) { // round stone base the cannon turns on
    g.cyl(2.0, 2.2, 0.42, '#8f8794', 0, 0.21, 0, { n: 12, lo: 0.65, top: '#c4bccb' }); g.cyl(1.45, 1.5, 0.14, '#5b4a5e', 0, 0.48, 0, { n: 12, top: '#8d7f92' }); g.cyl(0.36, 0.4, 0.2, GOLD, 0, 0.6, 0, { n: 8 });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + 0.52; g.cyl(0.16, 0.2, 0.7, '#75697c', Math.sin(a) * 1.85, 0.7, Math.cos(a) * 1.85, { n: 6, top: '#f4faff' }); }
  },
  part1(g) { // carriage
    for (const s of [-1, 1]) { g.cyl(0.78, 0.78, 0.2, WOOD2, s * 0.86, 0.98, 0.3, { rz: Math.PI / 2, n: 12, top: WOODL }); g.cyl(0.26, 0.26, 0.28, GOLD, s * 0.9, 0.98, 0.3, { rz: Math.PI / 2, n: 8 }); g.box(0.24, 0.62, 2.3, WOOD, s * 0.55, 1.2, -0.2, { rx: 0.16, top: WOODL }); }
    g.box(1.3, 0.2, 0.3, IRON, 0, 1.0, 0.3); g.box(1.2, 0.2, 0.34, WOOD2, 0, 0.92, -1.15);
  },
  part2(g) { // barrel, nose up and to +z
    g.cyl(0.42, 0.58, 2.9, '#4a5068', 0, 2.0, 0.55, { rx: Math.PI / 2 - 0.3, n: 12, lo: 0.65, top: '#1d2030' }); for (const [y, z, r] of [[1.72, -0.35, 0.64], [2.05, 0.7, 0.56]]) g.cyl(r, r, 0.2, IRON, 0, y, z, { rx: Math.PI / 2 - 0.3, n: 12 });
  },
  part3(g) { // breech and golden muzzle
    g.ball(0.66, '#4a5068', 0, 1.55, -0.95, { d: 1, lo: 0.65, top: '#8d97ae' }); g.ball(0.2, GOLD, 0, 1.42, -1.62, { d: 0 }); g.cyl(0.6, 0.54, 0.34, GOLD, 0, 2.42, 1.86, { rx: Math.PI / 2 - 0.3, n: 12, top: '#1d2030' }); g.cyl(0.68, 0.68, 0.16, GOLD, 0, 1.62, -0.68, { rx: Math.PI / 2 - 0.3, n: 12 }); g.cyl(0.05, 0.05, 0.4, '#ffe9b0', 0, 2.3, -0.9);
  },
  shot(g) { g.ball(0.36, '#33384c', 0, 0, 0, { d: 1, lo: 0.6, top: '#8d97ae' }); },
  station(g) { // flat, so whoever loads the train can stand on it
    for (let i = 0; i < 9; i++) g.box(1.9, 0.1, 0.56, WOOD, 0, 0.05, -2.4 + i * 0.6, { vary: 0.1, top: i % 2 ? WOODL : '#c18e72' });
    g.box(0.12, 2.3, 0.12, WOOD2, -0.8, 1.15, 2.5); g.box(0.9, 0.42, 0.08, '#2f63e0', -0.5, 2.1, 2.52, { lo: 0.9 }); g.box(0.6, 0.08, 0.09, WHITE, -0.5, 2.1, 2.54, { lo: 1 });
    g.box(0.12, 2.6, 0.12, IRON, 0.75, 1.3, 2.7); g.ball(0.17, '#6df06d', 0.75, 2.6, 2.7, { lo: 1 }); g.box(0.4, 0.42, 0.4, WOOD, -0.7, 0.3, -2.3, { top: WOODL });
  },
  cart(g) {
    for (const x of [-0.42, 0.42]) for (const z of [-0.42, 0.42]) g.cyl(0.19, 0.19, 0.1, '#4a4f63', x, 0.2, z, { rz: Math.PI / 2, n: 8, top: '#7c8499' });
    g.box(0.95, 0.12, 1.35, IRON, 0, 0.36, 0); for (const s of [-1, 1]) { g.box(0.09, 0.4, 1.4, WOOD2, s * 0.5, 0.58, 0, { top: WOODL }); g.box(1.0, 0.4, 0.09, WOOD, 0, 0.58, s * 0.68, { top: WOODL }); }
  },
  loco(g) { // its nose points to -z, the way it comes in
    for (const x of [-0.5, 0.5]) { for (const z of [-0.85, 0, 0.85]) g.cyl(0.32, 0.32, 0.12, '#33293f', x, 0.32, z, { rz: Math.PI / 2, n: 10, top: '#7c8499' }); g.box(0.06, 0.08, 1.9, '#b9c0d4', x * 1.16, 0.34, 0); }
    g.box(1.1, 0.24, 2.7, '#3a3036', 0, 0.62, 0); g.cyl(0.5, 0.5, 1.6, '#c5432f', 0, 1.15, -0.45, { rx: Math.PI / 2, n: 10, lo: 0.7 }); g.cyl(0.52, 0.52, 0.14, GOLD, 0, 1.15, -1.22, { rx: Math.PI / 2, n: 10 }); g.cyl(0.4, 0.4, 0.1, '#33293f', 0, 1.15, -1.3, { rx: Math.PI / 2, n: 10 });
    g.cyl(0.2, 0.15, 0.6, '#33293f', 0, 1.85, -0.85); g.cyl(0.28, 0.2, 0.16, GOLD, 0, 2.18, -0.85); g.ball(0.2, GOLD, 0, 1.66, -0.2);
    g.box(1.15, 1.1, 0.95, '#a3141f', 0, 1.28, 0.82); g.box(0.9, 0.4, 0.98, '#ffe9b0', 0, 1.5, 0.82, { lo: 1 }); g.box(1.18, 0.4, 0.5, '#ffe9b0', 0, 1.5, 0.82, { lo: 1 }); g.box(1.4, 0.14, 1.25, '#33293f', 0, 1.92, 0.82, { top: '#5c4a5e' });
    for (let i = 0; i < 4; i++) g.box(0.9 - i * 0.18, 0.08, 0.12, '#b9c0d4', 0, 0.2 + i * 0.07, -1.45 - i * 0.03);
  },
  wagon(g) {
    for (const x of [-0.5, 0.5]) for (const z of [-0.8, 0.8]) g.cyl(0.25, 0.25, 0.12, '#33293f', x, 0.25, z, { rz: Math.PI / 2, n: 9, top: '#7c8499' });
    g.box(1.2, 0.18, 2.6, '#3a3036', 0, 0.52, 0, { top: WOOD }); for (const s of [-1, 1]) { g.box(0.1, 0.34, 2.6, '#2f63e0', s * 0.6, 0.74, 0, { top: '#6f97f0' }); g.box(1.2, 0.34, 0.1, '#2f63e0', 0, 0.74, s * 1.28, { top: '#6f97f0' }); } g.box(0.14, 0.1, 0.5, '#33293f', 0, 0.5, -1.5);
  },
  track(g, road, from, to, wet) { // sleepers and two rails. wet(x, z): over the river it stands on a bridge
    const p = {}, n = Math.max(1, Math.round((to - from) / 0.55)), d = (to - from) / n;
    for (let i = 0; i < n; i++) {
      road.at(from + (i + 0.5) * d, p); const ry = Math.atan2(p.dx, p.dz), over = wet(p.x, p.z);
      g.box(1.25, 0.09, 0.24, WOOD2, p.x, 0.09, p.z, { ry, vary: 0.12, top: WOOD });
      for (const s of [-0.38, 0.38]) g.box(0.09, 0.11, d + 0.03, '#7c8499', p.x + p.dz * s, 0.18, p.z - p.dx * s, { ry, top: '#e3e9f5' });
      if (over) { g.box(1.7, 0.1, d + 0.02, WOOD, p.x, 0.01, p.z, { ry, top: WOODL }); if (i % 3 === 0) for (const s of [-0.85, 0.85]) g.cyl(0.13, 0.15, 0.7, WOOD2, p.x + p.dz * s, 0.12, p.z - p.dx * s, { n: 6 }); }
    }
  },
  plan(g, road) { const p = {}; for (let s = 0.4; s < road.len; s += 1.1) { road.at(s, p); g.box(0.16, 0.03, 0.5, '#fff6df', p.x, 0.07, p.z, { ry: Math.atan2(p.dx, p.dz), lo: 1 }); } }, // where a track will lie
  torn(g) { // the crossing after a beetle, along z
    for (const [x, z, a, b] of [[-0.45, -0.75, 0.5, 0.35], [0.5, -0.6, -0.7, 0.6], [-0.6, 0.65, -0.4, -0.5], [0.35, 0.8, 0.9, -0.3]]) g.box(0.09, 0.11, 0.8, '#7c8499', x, 0.3, z, { ry: a, rx: b, top: '#e3e9f5' });
    for (const [x, z, a] of [[0.1, 0, 0.7], [-0.7, 0.15, 1.9], [0.75, 0.25, -0.5], [0.2, -0.9, 0.2]]) g.box(1.0, 0.09, 0.24, WOOD2, x, 0.12, z, { ry: a, vary: 0.12, top: WOOD });
    g.ball(0.7, '#a07c55', 0, -0.35, 0, { d: 0, jitter: 0.2 });
  },
  crossing(g) { // red and white cross beside the road, where the beetles bite
    g.box(0.14, 1.7, 0.14, WHITE, 0, 0.85, 0); for (const s of [-1, 1]) { g.box(1.3, 0.24, 0.08, WHITE, 0, 1.65, 0.06, { rz: s * 0.6, lo: 1 }); g.box(0.4, 0.25, 0.09, RED, 0.36, 1.65 + s * 0.25, 0.065, { rz: s * 0.6, lo: 1 }); g.box(0.4, 0.25, 0.09, RED, -0.36, 1.65 - s * 0.25, 0.065, { rz: s * 0.6, lo: 1 }); }
  },
  frame(g) { for (const s of [-1, 1]) { g.box(0.16, 1.9, 0.16, WOOD2, s * 0.62, 0.95, 0); g.box(0.12, 0.12, 0.9, WOOD2, s * 0.62, 0.08, 0); } g.box(1.6, 0.16, 0.2, WOOD, 0, 1.9, 0, { top: WOODL }); plankRoof(g, 1.9, 0.9, 1.95, 0.42); },
  bell(g) { g.cyl(0.05, 0.05, 0.16, IRON, 0, -0.08, 0); g.cyl(0.16, 0.36, 0.5, GOLD, 0, -0.4, 0, { n: 10, lo: 0.65 }); g.cyl(0.4, 0.4, 0.09, '#e88f12', 0, -0.66, 0, { n: 10 }); g.ball(0.1, DARK, 0, -0.74, 0); },
  arch(g) {
    for (const s of [-1, 1]) { g.box(0.42, 2.7, 0.42, WOOD2, s * 2.1, 1.35, 0, { lo: 0.7 }); g.box(0.6, 0.3, 0.6, '#a79eb4', s * 2.1, 0.15, 0, { top: '#cdc4d6' }); g.ball(0.2, GOLD, s * 2.1, 2.85, 0); }
    g.box(4.7, 0.22, 0.3, WOOD, 0, 2.5, 0, { top: WOODL });
    for (let i = 0; i < 9; i++) g.cone(0.2, 0.46, ['#2f9e5b', WHITE, '#d6402f', GOLD][i % 4], -1.6 + i * 0.4, 2.16, 0.18, { rx: Math.PI, n: 4, flat: 0.3, lo: 0.9 });
  },
  broken(g) { // what is left of the bridge
    for (const s of [-1, 1]) for (const z of [-1.3, 1.3]) { g.box(0.26, 1.2, 0.26, WOOD2, s * 2.5, 0.5, z, { rz: s * z * 0.1 }); }
    for (let i = 0; i < 3; i++) for (const s of [-1, 1]) g.box(0.4, 0.12, 2.5 - i * 0.6, WOOD, s * (2.5 - i * 0.45), 0.24 - i * 0.05, (i % 2 ? 0.3 : -0.2) * s, { vary: 0.1, ry: 0.06 * i * s, top: WOODL });
    g.box(1.5, 0.1, 0.34, WOODL, 0.3, 0.07, 1.6, { ry: 0.9 }); g.box(1.2, 0.1, 0.34, WOOD, -0.5, 0.07, -1.2, { ry: -0.6 });
  },
};
