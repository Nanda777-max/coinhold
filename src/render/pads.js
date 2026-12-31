import { ELEMENTS, ICONS, beats } from '../elements.js';
// Paints the building pads: dark green tile, white corner brackets, icon, price, blue fill as you pay.
const I = { // icons on a 64 box
  tower: (x) => { x.fillRect(12, 18, 40, 8); x.fillRect(16, 26, 6, 32); x.fillRect(42, 26, 6, 32); x.fillRect(12, 8, 7, 10); x.fillRect(28, 8, 8, 10); x.fillRect(45, 8, 7, 10); x.save(); x.translate(32, 42); x.rotate(0.7); x.fillRect(-18, -2.5, 36, 5); x.rotate(-1.4); x.fillRect(-18, -2.5, 36, 5); x.restore(); },
  mine: (x) => { x.save(); x.translate(32, 32); x.rotate(0.78); x.fillRect(-3.5, -18, 7, 46); x.beginPath(); x.moveTo(-26, -8); x.quadraticCurveTo(0, -34, 26, -8); x.quadraticCurveTo(0, -20, -26, -8); x.fill(); x.restore(); },
  wall: (x) => { for (let i = 0; i < 4; i++) { const p = 6 + i * 13.5; x.beginPath(); x.moveTo(p, 18); x.lineTo(p + 5.5, 7); x.lineTo(p + 11, 18); x.lineTo(p + 11, 58); x.lineTo(p, 58); x.fill(); } x.fillRect(3, 30, 58, 6); },
  sword: (x) => { for (const s of [1, -1]) { x.save(); x.translate(32, 32); x.rotate(s * 0.78); x.fillRect(-3.5, -29, 7, 42); x.fillRect(-11, 12, 22, 5); x.fillRect(-3, 17, 6, 11); x.restore(); } },
  bow: (x) => { x.lineWidth = 6; x.beginPath(); x.arc(22, 32, 25, -1.2, 1.2); x.stroke(); x.lineWidth = 2.5; x.beginPath(); x.moveTo(31, 9); x.lineTo(31, 55); x.stroke(); x.fillRect(8, 30, 42, 4); x.beginPath(); x.moveTo(62, 32); x.lineTo(48, 24); x.lineTo(48, 40); x.fill(); },
  horse: (x) => { x.beginPath(); x.moveTo(14, 58); x.quadraticCurveTo(14, 22, 34, 12); x.lineTo(36, 4); x.lineTo(43, 13); x.quadraticCurveTo(54, 20, 57, 34); x.lineTo(48, 40); x.lineTo(38, 33); x.quadraticCurveTo(36, 46, 46, 58); x.fill(); },
  land: (x) => { x.fillRect(29, 12, 6, 40); x.fillRect(12, 29, 40, 6); for (const [a, b, r] of [[32, 4, 0], [32, 60, Math.PI], [4, 32, -Math.PI / 2], [60, 32, Math.PI / 2]]) { x.save(); x.translate(a, b); x.rotate(r); x.beginPath(); x.moveTo(0, 0); x.lineTo(10, 13); x.lineTo(-10, 13); x.fill(); x.restore(); } },
  recruit: (x) => { x.beginPath(); x.arc(24, 17, 12, 0, 7); x.fill(); x.beginPath(); x.moveTo(3, 60); x.quadraticCurveTo(3, 33, 24, 33); x.quadraticCurveTo(45, 33, 45, 60); x.fill(); x.fillRect(48, 8, 6, 22); x.fillRect(40, 16, 22, 6); },
  anvil: (x) => { x.beginPath(); x.moveTo(4, 18); x.lineTo(56, 18); x.lineTo(56, 26); x.quadraticCurveTo(42, 30, 40, 40); x.lineTo(50, 52); x.lineTo(14, 52); x.lineTo(24, 40); x.quadraticCurveTo(20, 30, 4, 18); x.fill(); },
  cannon: (x) => { x.save(); x.translate(30, 32); x.rotate(-0.4); x.fillRect(-22, -10, 46, 18); x.fillRect(22, -13, 9, 24); x.restore(); x.beginPath(); x.arc(22, 46, 12, 0, 7); x.fill(); },
  frost: (x) => { x.lineWidth = 5.5; for (let i = 0; i < 3; i++) { x.save(); x.translate(32, 32); x.rotate((i * Math.PI) / 3); x.beginPath(); x.moveTo(0, -28); x.lineTo(0, 28); for (const s of [1, -1]) { x.moveTo(-8, -24 * s); x.lineTo(0, -15 * s); x.lineTo(8, -24 * s); } x.stroke(); x.restore(); } },
  ballista: (x) => { x.lineWidth = 6; x.beginPath(); x.moveTo(6, 34); x.quadraticCurveTo(32, 6, 58, 34); x.stroke(); x.fillRect(29, 14, 6, 46); x.beginPath(); x.moveTo(32, 0); x.lineTo(42, 16); x.lineTo(22, 16); x.fill(); },
  stall: (x) => { x.fillRect(6, 34, 52, 8); x.fillRect(10, 42, 6, 18); x.fillRect(48, 42, 6, 18); for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(6 + i * 13, 8); x.lineTo(19 + i * 13, 8); x.lineTo(19 + i * 13, 20); x.arc(12.5 + i * 13, 20, 6.5, 0, Math.PI); x.fill(); } },
  saw: (x) => { x.beginPath(); for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.2832, r = i % 2 ? 21 : 29; x.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); } x.closePath(); x.moveTo(39, 32); x.arc(32, 32, 7, 0, 6.2832, true); x.fill('evenodd'); },
  bridge: (x) => { x.lineWidth = 6; x.beginPath(); x.moveTo(3, 44); x.quadraticCurveTo(32, 14, 61, 44); x.stroke(); x.lineWidth = 5; for (const [a, y] of [[14, 34], [26, 29], [38, 29], [50, 34]]) { x.beginPath(); x.moveTo(a, y - 16); x.lineTo(a, y); x.stroke(); } x.beginPath(); x.moveTo(6, 27); x.quadraticCurveTo(32, 0, 58, 27); x.stroke(); x.fillRect(4, 52, 56, 5); },
  rail: (x) => { x.lineWidth = 6; for (const [a, b] of [[20, 26], [44, 38]]) { x.beginPath(); x.moveTo(a - (a < 32 ? 8 : -8), 60); x.lineTo(b, 4); x.stroke(); } x.lineWidth = 5.5; for (const [y, w] of [[12, 11], [25, 15], [39, 19], [53, 23]]) { x.beginPath(); x.moveTo(32 - w, y); x.lineTo(32 + w, y); x.stroke(); } },
  spikes: (x) => { for (let i = 0; i < 4; i++) { const p = 3 + i * 15; x.beginPath(); x.moveTo(p, 48); x.lineTo(p + 6.5, 10); x.lineTo(p + 13, 48); x.fill(); } x.fillRect(2, 51, 60, 7); },
  axe: (x) => { x.save(); x.translate(32, 32); x.rotate(0.6); x.fillRect(-3.5, -26, 7, 56); x.beginPath(); x.moveTo(3, -24); x.quadraticCurveTo(24, -30, 28, -8); x.quadraticCurveTo(14, -12, 3, -6); x.fill(); x.restore(); },
  storm: (x) => { x.beginPath(); x.moveTo(38, 2); x.lineTo(12, 36); x.lineTo(28, 36); x.lineTo(22, 62); x.lineTo(52, 24); x.lineTo(35, 24); x.fill(); },
};
for (const [el, d] of Object.entries(ICONS)) I[el] = (x) => x.fill(new Path2D(d), 'evenodd');
export function drawIcon(ctx, name, x, y, size, color) { ctx.save(); ctx.translate(x - size / 2, y - size / 2); ctx.scale(size / 64, size / 64); ctx.fillStyle = ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; (I[name] || I.tower)(ctx); ctx.restore(); }

// the thing a tile asks for when it is not coins
export function drawGood(x, good, at, y, s) {
  x.save(); x.translate(at, y); x.scale(s / 40, s / 40);
  if (good === 'wood') { x.rotate(-0.35); x.fillStyle = '#7a4426'; x.fillRect(-20, -9, 36, 20); x.fillStyle = '#b87344'; x.fillRect(-20, -11, 36, 18); for (const [r, c] of [[10, '#7a4426'], [8.5, '#f0cf9c'], [4, '#c98f5a']]) { x.fillStyle = c; x.beginPath(); x.ellipse(16, -1, r * 0.7, r, 0, 0, 7); x.fill(); } }
  else if (good === 'planks') { x.rotate(-0.35); for (const [dy, c] of [[4, '#a86f35'], [-7, '#c98b48']]) { x.fillStyle = c; x.fillRect(-21, dy, 42, 10); x.fillStyle = dy > 0 ? '#e9b873' : '#ffe0a6'; x.fillRect(-21, dy - 1, 42, 7); x.fillStyle = '#a86f35'; for (const px of [-15, 13]) x.fillRect(px, dy + 1, 3, 3); } }
  else if (good === 'ore') { for (const [c, k] of [['#4f4252', 1], ['#8a7885', 0.84]]) { x.fillStyle = c; x.beginPath(); for (const [a, b] of [[-20, 6], [-14, -11], [2, -17], [17, -9], [20, 7], [7, 16], [-12, 15]]) x.lineTo(a * k, b * k - (k < 1 ? 1 : 0)); x.closePath(); x.fill(); } x.fillStyle = '#f0a05a'; for (const [a, b, r] of [[-6, -5, 4.5], [8, 1, 5], [-5, 8, 3.5]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); } }
  else if (good === 'iron') { for (const [dx, dy] of [[-9, 7], [9, 7], [0, -6]]) { x.fillStyle = '#5b6680'; x.beginPath(); x.moveTo(dx - 13, dy + 7); x.lineTo(dx - 8, dy - 6); x.lineTo(dx + 8, dy - 6); x.lineTo(dx + 13, dy + 7); x.fill(); x.fillStyle = '#e3e9f5'; x.fillRect(dx - 8, dy - 6, 16, 5); x.fillStyle = '#a3aec4'; x.fillRect(dx - 9, dy, 18, 5); } }
  else { x.rotate(0.5); x.fillStyle = '#fff'; x.fillRect(-22, -4, 18, 8); x.beginPath(); x.arc(-22, -4, 5, 0, 7); x.arc(-22, 4, 5, 0, 7); x.fill(); x.fillStyle = '#8d2a22'; x.beginPath(); x.ellipse(6, 1, 17, 14, 0, 0, 7); x.fill(); x.fillStyle = '#e0584a'; x.beginPath(); x.ellipse(6, -1, 16, 12, 0, 0, 7); x.fill(); x.fillStyle = '#ffb9ab'; x.beginPath(); x.ellipse(11, -5, 6, 3.5, 0.4, 0, 7); x.fill(); }
  x.restore();
}

export function drawPad(c, p) {
  const x = c.getContext('2d'), S = 256, m = 26, w = S - m * 2, f = p.paid / p.cost;
  x.clearRect(0, 0, S, S);
  const el = ELEMENTS[p.el]; // element tiles wear their own colours
  x.fillStyle = el ? el.dark : 'rgba(16,58,50,.93)'; x.fillRect(m, m, w, w);
  if (f > 0) { x.fillStyle = el ? 'rgba(255,255,255,.34)' : p.good ? '#a5673f' : '#2563f0'; x.fillRect(m, m + w * (1 - f), w, w * f); }
  x.strokeStyle = el ? el.color : '#fff'; x.lineWidth = 11; const k = 48, a = m - 8, b = S - m + 8;
  x.beginPath(); for (const [px, py, sx, sy] of [[a, a, 1, 1], [b, a, -1, 1], [a, b, 1, -1], [b, b, -1, -1]]) { x.moveTo(px + sx * k, py); x.lineTo(px, py); x.lineTo(px, py + sy * k); } x.stroke();
  // the tile itself is turned 45 degrees on the ground, so turn the text most of the way back (all the way where there is a line to read)
  x.save(); x.translate(S / 2, S / 2); x.rotate(el ? Math.PI / 4 : 0.5);
  const left = String(p.cost - p.paid); x.textAlign = 'center'; x.textBaseline = 'middle';
  if (el) { // reads top to bottom: this wizard, beats these, for this price
    drawIcon(x, p.icon, 0, -76, 62, el.color);
    const foes = beats(p.el), size = 62, word = 100, all = word + foes.length * (size + 2); let at = -all / 2;
    x.font = '42px "Lilita One", sans-serif'; x.fillStyle = '#fff'; x.fillText('beats', at + word / 2 - 4, -3); at += word;
    for (const f of foes) { drawIcon(x, f, at + size / 2, -8, size, ELEMENTS[f].color); at += size + 2; }
    x.translate(-4, 32); x.scale(0.86, 0.86);
  } else drawIcon(x, p.icon, 0, -42, 58, '#dff3ea');
  x.font = `${left.length > 2 ? 74 : 88}px "Lilita One", sans-serif`;
  const tw = x.measureText(left).width, cx = -20; x.lineWidth = 10; x.strokeStyle = 'rgba(8,30,28,.85)'; x.lineJoin = 'round'; x.strokeText(left, cx, 36); x.fillStyle = '#fff'; x.fillText(left, cx, 36);
  const ox = cx + tw / 2 + 24; if (p.good) { drawGood(x, p.good, ox + 6, 36, 56); x.restore(); return; }
  x.fillStyle = '#b8660c'; x.beginPath(); x.arc(ox, 38, 21, 0, 7); x.fill(); x.fillStyle = '#ffb62e'; x.beginPath(); x.arc(ox, 35, 20, 0, 7); x.fill(); x.fillStyle = '#e88f12'; x.fillRect(ox - 4, 24, 8, 22);
  x.restore();
}
