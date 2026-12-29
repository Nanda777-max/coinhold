// One floating thumb-stick anywhere on the field, plus WASD / arrow keys.
export class Input {
  constructor(field, stick, knob) {
    this.x = this.z = 0; this.keys = new Set(); this.id = null; this.used = false;
    const R = 56;
    const move = (e) => {
      let dx = e.clientX - this.ox, dy = e.clientY - this.oy; const d = Math.hypot(dx, dy);
      if (d > R * 1.5) { this.ox += (dx / d) * (d - R * 1.5); this.oy += (dy / d) * (d - R * 1.5); place(); } // the base trails a long drag
      const k = d > R ? R / d : 1; dx *= k; dy *= k;
      knob.style.transform = `translate(${dx}px,${dy}px)`;
      const m = Math.hypot(dx, dy) / R; this.sx = m < 0.14 ? 0 : dx / R; this.sz = m < 0.14 ? 0 : dy / R; if (m > 0.3) this.used = true;
    };
    const place = () => { stick.style.left = this.ox + 'px'; stick.style.top = this.oy + 'px'; };
    field.addEventListener('pointerdown', (e) => { if (this.id !== null) return; this.id = e.pointerId; try { field.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ } this.ox = e.clientX; this.oy = e.clientY; place(); stick.classList.add('on'); knob.style.transform = ''; this.sx = this.sz = 0; });
    field.addEventListener('pointermove', (e) => { if (e.pointerId === this.id) move(e); });
    const up = (e) => { if (e.pointerId === this.id) this.release(); };
    field.addEventListener('pointerup', up); field.addEventListener('pointercancel', up); field.addEventListener('lostpointercapture', up);
    field.addEventListener('contextmenu', (e) => e.preventDefault());
    this.stick = stick; this.sx = this.sz = 0;
    const K = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
    addEventListener('keydown', (e) => { if (K[e.code] && this.live) { this.keys.add(K[e.code]); this.used = true; e.preventDefault(); } });
    addEventListener('keyup', (e) => K[e.code] && this.keys.delete(K[e.code]));
    addEventListener('blur', () => { this.keys.clear(); this.release(); });
  }
  release() { this.id = null; this.sx = this.sz = 0; this.stick.classList.remove('on'); }
  read() {
    const k = this.keys, kx = (k.has('r') ? 1 : 0) - (k.has('l') ? 1 : 0), kz = (k.has('d') ? 1 : 0) - (k.has('u') ? 1 : 0);
    return kx || kz ? { x: kx, z: kz } : { x: this.sx, z: this.sz };
  }
}
