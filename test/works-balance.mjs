// How long a chapter 2 mission takes and how it ends: node test/works-balance.mjs [seeds] [mission] [weapon level] [log] [skill] [bag 0-2]
import { Works } from '../src/works/works.js';
import { WorksBot } from '../src/works/bot.js';
import { MISSIONS } from '../src/works/data.js';
const [seeds = 12, n = 1, lvl = 3, log, only, bag = 0] = process.argv.slice(2), level = MISSIONS[n - 1];
const mm = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
for (const skill of only ? [+only] : [0.35, 0.6, 0.9]) {
  const rows = [];
  for (let s = 1; s <= seeds; s++) {
    const g = new Works({ level, seed: s, meta: { weapon: 'bow', weapons: { bow: +lvl }, perks: { tower: 2, gate: 2, troop: 1 }, works: { bag: +bag } } }), b = new WorksBot(skill, s * 31), at = {};
    while (!g.over && g.time < 720) { g.step(1 / 30, b.input(g, 1 / 30)); for (const e of g.events) { if (e.type === 'build') at[e.pad.id] = mm(g.time); if (e.type === 'goal') at.goal = mm(g.time); if (e.type === 'raid') at['raid' + e.n] = mm(g.time); } g.events.length = 0; }
    rows.push({ win: g.over === 'win', t: g.time, raids: g.wave + 1, hall: g.hall.hp / g.hall.maxHp, stars: g.over === 'win' ? g.stars() : 0, angry: g.angry, sold: g.sold, coins: g.hero.coins, loot: g.loot.length });
    if (log && s <= 2) console.log(skill, s, JSON.stringify(at));
  }
  const av = (k) => rows.reduce((a, r) => a + +r[k], 0) / rows.length;
  console.log(`skill ${skill}  wins ${rows.filter((r) => r.win).length}/${seeds}  time ${mm(av('t'))}  raids ${av('raids').toFixed(1)}  hall ${(av('hall') * 100).toFixed(0)}%  stars ${av('stars').toFixed(1)}  angry ${av('angry').toFixed(1)}  coins left ${av('coins').toFixed(0)}`);
}
