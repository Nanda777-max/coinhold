// Plays the campaign with a computer player and prints how each level went.
// node test/balance.mjs [skill] [seeds] [first] [last]   (WRONG=1: always picks the worst wizard; LAZY=1: ignores wallbreakers; LOG=1: build times)
import { LEVELS, ENDLESS, WEAPONS, PERKS, PERK_MAX, WEAPON_MAX, weaponCost, perkCost, reward } from '../src/data.js';
import { Game } from '../src/sim.js';
import { Bot } from '../src/bot.js';
const [skill = 0.8, seeds = 3, first = 1, last = LEVELS.length + 1] = process.argv.slice(2).map(Number);
const meta = { weapon: 'bow', weapons: { bow: 1 }, perks: {} };
let crowns = 0;
const order = ['tower', 'gate', 'chest', 'troop', 'mine', 'hero'];
function shop(l) { // spend crowns the way a normal player would
  const best = Object.keys(WEAPONS).filter((k) => WEAPONS[k].unlock < l).pop();
  if (!meta.weapons[best]) meta.weapons[best] = 1;
  meta.weapon = best;
  for (let i = 0, stuck = 0; stuck < 7; i++) {
    const k = order[i % 7];
    if (!k) { const c = weaponCost(meta.weapons[best]); if (meta.weapons[best] < WEAPON_MAX && c <= crowns) { crowns -= c; meta.weapons[best]++; stuck = 0; } else stuck++; continue; }
    const c = perkCost(meta.perks[k] || 0);
    if ((meta.perks[k] || 0) < PERK_MAX && c <= crowns) { crowns -= c; meta.perks[k] = (meta.perks[k] || 0) + 1; stuck = 0; } else stuck++;
  }
}
for (const level of [...LEVELS, ENDLESS].slice(0, last)) {
  shop(level.endless ? LEVELS.length + 1 : level.id);
  if ((level.endless ? LEVELS.length + 1 : level.id) >= first) {
    const out = [];
    for (let s = 1; s <= seeds; s++) {
      const g = new Game({ level, meta, seed: s }), bot = new Bot(skill, s); bot.wrong = !!process.env.WRONG; bot.lazy = !!process.env.LAZY; let br = 0, holes = 0;
      let peak = 0, carry = 0; const t0 = Date.now(), log = {};
      while (!g.over && g.time < (level.endless ? 900 : 1200) && Date.now() - t0 < 25000) { g.step(1 / 30, bot.input(g, 1 / 30)); for (const e of g.events) if (e.type === 'breaker') br++; else if (e.type === 'breach') holes++; else if (e.type === 'build' && !log[e.pad.id]) log[e.pad.id] = Math.round(g.time); g.events.length = 0; peak = Math.max(peak, g.enemies.length + g.soldiers.length); carry = Math.max(carry, g.hero.coins); }
      out.push(`${g.over || 'time'} ${'*'.repeat(g.over === 'win' ? g.stars() : 0)} w${g.wave + 1} ${Math.round(g.time)}s hall${Math.round((g.hall.hp / g.hall.maxHp) * 100)}% built ${g.stats.built}/${g.pads.filter((p) => !p.excl || p.gone).length} coins${g.stats.coins} units${peak} lent${g.lent} holes${holes}/${br} fed${Math.round(g.stats.fed)} ${g.sites.map((q) => (q.el || '-')[0] + q.tier + '/' + q.n).join(' ')} ${Date.now() - t0}ms`);
      if (process.env.LOG && s === 1) console.log(JSON.stringify(log));
    }
    console.log(`L${level.id} ${meta.weapon}${meta.weapons[meta.weapon]} ${JSON.stringify(meta.perks)}\n   ` + out.join('\n   '));
  }
  if (!level.endless) crowns += reward(level.id, 2, true);
}
