// Plays chapter 2 by following the guide arrow, so a balance run also tests the arrow.
// skill 0..1: how much of the calm the player spends doing something useful, and how fast they react.
export class WorksBot {
  constructor(skill = 1, seed = 5) { this.skill = skill; this.n = seed; this.t = 0; this.rest = 0; this.goal = null; this.key = ''; }
  rand() { this.n = (this.n * 16807) % 2147483647; return this.n / 2147483647; }
  think(g) {
    const h = g.hero;
    if (g.enemies.length || !g.quiet || g.waveT < 5) {
      if (h.hp < 40) return { x: 0.5, z: 4.5 };
      if (g.armed && g.titan) return g.cannon.stand;
      const live = g.enemies.filter((q) => !q.dead), left = (q) => g.roads[q.road].len - q.s, e = live.find((q) => q.bag && Math.hypot(q.x - h.x, q.z - h.z) < 18) || live.sort((a, b) => left(a) - left(b))[0]; if (!e) return { x: 1.6, z: -6 };
      const d = Math.hypot(e.x - h.x, e.z - h.z) || 1, want = g.weapon.range * 0.75;
      return { x: e.x + ((h.x - e.x) / d) * want, z: e.z + ((h.z - e.z) / d) * want };
    }
    const a = g.findHint() || { k: 'idle', x: 2, z: -5 }, key = a.k + (a.pad?.id || '');
    if (key !== this.key) { this.key = key; if (this.rand() > this.skill) this.rest = 1 + this.rand() * 3 * (1.3 - this.skill); } // dithers before something new
    return a;
  }
  input(g, dt) {
    this.t -= dt; this.rest -= dt;
    if (this.t <= 0 || !this.goal) { this.goal = this.think(g); this.t = 0.18 + (1 - this.skill) * 0.5; }
    if (this.rest > 0 && g.quiet && g.waveT > 5) return { x: 0, z: 0 };
    const dx = this.goal.x - g.hero.x, dz = this.goal.z - g.hero.z, d = Math.hypot(dx, dz);
    if (d < 0.35) return { x: 0, z: 0 };
    // caught on a building: walk around it for a moment
    this.held = Math.hypot(g.hero.vx, g.hero.vz) > 3 && Math.hypot(g.hero.x - this.px, g.hero.z - this.pz) < 1.5 * dt ? (this.held || 0) + dt : 0; this.px = g.hero.x; this.pz = g.hero.z;
    if (this.held > 0.25) { this.dodge = 0.5; this.held = 0; } this.dodge = (this.dodge || 0) - dt;
    return this.dodge > 0 ? { x: -dz / d, z: dx / d } : { x: dx / d, z: dz / d };
  }
}
