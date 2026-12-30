import { matchup } from './elements.js';
// A simple computer player. Plays the title-screen demo and is used to balance levels.
// skill 0..1: lower skill reacts slower and picks worse things to buy.
export class Bot {
  constructor(skill = 1, seed = 5) { this.skill = skill; this.crew = null; this.t = 0; this.goal = null; this.n = seed; }
  rand() { this.n = (this.n * 16807) % 2147483647; return this.n / 2147483647; }
  think(g) {
    const h = g.hero, D = (o) => Math.hypot(o.x - h.x, o.z - h.z);
    const br = this.skill > 0.5 && !this.lazy && g.enemies.filter((e) => e.mark && !e.dead).sort((a, b) => g.breakIn(a) - g.breakIn(b))[0];
    if (br && h.hp > 30 && g.breakIn(br) < D(br.mark) / 6.5 + 8.5) { const m = br.mark, d = D(br) || 1, want = g.weapon.range * 0.75; return D(br) > g.weapon.range && br.s < m.s - 14 ? m : { x: br.x + ((h.x - br.x) / d) * want, z: br.z + ((h.z - br.z) / d) * want }; } // only the hero can stop a wallbreaker: leave in time to meet him at the wall
    const magic = new Set(g.sites.map((s) => this.magic(g, s)));
    const pads = g.pads.filter((p) => p.on && (p.act.t !== 'mage' || magic.has(p))).sort((a, b) => a.prio - b.prio);
    const ready = pads.filter((p) => p.cost - p.paid <= h.coins);
    if (h.hp < 45) { const [x, z] = g.layout.fx([0, -4.5]); return { x, z }; }
    // towers without anyone to work them are useless, so those come before anything else, unless the camp has sent someone
    const empty = g.party.length && g.towers.find((t) => g.idle(t) && !g.sent(t)); if (empty) return empty;
    if (ready.length) return this.rand() < this.skill ? ready[0] : ready[Math.floor(this.rand() * ready.length)];
    // fetch archers from the camp, lend them to a post with room, keep the last band along
    if (this.skill > 0.5 && g.muster.on) {
      const post = g.openPost(h.x, h.z), n = g.party.length, wait = g.muster.ready.length;
      if (this.crew === 'fetch' && (n >= 5 || !wait)) this.crew = null;
      if (this.crew === 'lend' && (!n || !post)) this.crew = null;
      if (!this.crew && n <= 1 && wait >= 4) this.crew = 'fetch';
      if (!this.crew && n >= 4 && post && wait >= 3) this.crew = 'lend';
      if (this.crew) return this.crew === 'fetch' ? g.muster : post;
    }
    const need = pads[0] ? pads[0].cost - pads[0].paid - h.coins : 30;
    if (g.pile.n >= Math.min(40, Math.max(8, need))) return g.pile;
    // coins, but not ones sitting under a crowd
    let best = null, bs = Infinity;
    for (const c of g.coins) {
      const crowd = g.enemies.reduce((a, e) => a + (Math.hypot(e.x - c.x, e.z - c.z) < 5 ? 1 : 0), 0);
      const s = D(c) - c.v * 1.5 + crowd * 4;
      if (s < bs) { bs = s; best = c; }
    }
    if (best && bs < 22) return best;
    let e = null, bl = Infinity;
    for (const q of g.enemies) { const left = g.roads[q.road].len - q.s; if (left < bl) { bl = left; e = q; } }
    if (e) {
      const d = D(e) || 1, want = g.weapon.range * 0.8;
      return { x: e.x + ((h.x - e.x) / d) * want, z: e.z + ((h.z - e.z) / d) * want };
    }
    return pads[0] || { x: 5, z: 5 };
  }
  // reads what is coming down a site's road and picks the tower for it; a poor player often guesses
  magic(g, s) {
    const mine = g.pads.filter((p) => p.on && p.act.site === s.id); if (!mine.length) return null;
    const f = g.foesOf(s.road), foes = f.next || f.now || [];
    if (!foes.length) return null;
    const worth = (el) => foes.reduce((a, q, i) => a + matchup(el, q) * (i ? 0.7 : 1), 0) + (el === s.el ? 0.1 : 0);
    const key = s.id + s.n + foes.join();
    if (this.guess?.[key] === undefined) (this.guess ||= {})[key] = this.wrong ? 2 : this.rand() < this.skill ? 1 : 0;
    const all = [...new Set([...mine.map((p) => p.el), ...(s.el ? [s.el] : [])])].sort((a, b) => worth(b) - worth(a));
    const el = this.guess[key] === 2 ? all[all.length - 1] : this.guess[key] ? all[0] : all[Math.floor(((s.n * 7 + s.kind) % 5) * all.length / 5)];
    return mine.find((p) => p.el === el) || null;
  }
  input(g, dt) {
    this.t -= dt;
    if (this.t <= 0 || !this.goal) { this.goal = this.think(g); this.t = 0.18 + (1 - this.skill) * 0.9; }
    const dx = this.goal.x - g.hero.x, dz = this.goal.z - g.hero.z, d = Math.hypot(dx, dz);
    return d < 0.35 ? { x: 0, z: 0 } : { x: dx / d, z: dz / d };
  }
}
