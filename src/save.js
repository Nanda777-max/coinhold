// Progress lives in this browser only. Everything still works if storage is blocked.
import { WEAPONS, PERKS } from './data.js';
import { BAGS } from './works/data.js';
const KEY = 'coinhold.v1';
const fresh = () => ({ stars: {}, crowns: 0, weapon: 'bow', weapons: { bow: 1 }, perks: {}, seen: [], best: 0, sound: true, music: true, guide: true, calm: false, band: false, magic: false, crew: false, swap: false, works: { stars: {}, towns: {}, bag: 0 } }); // towns[n]: the town mission n starts from, bag: which of BAGS
export function load() {
  const base = fresh();
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || '{}');
    const out = { ...base, ...s };
    out.weapons = Object.fromEntries(Object.entries(out.weapons || {}).filter(([k]) => WEAPONS[k])); out.weapons.bow ||= 1;
    out.perks = Object.fromEntries(Object.entries(out.perks || {}).filter(([k]) => PERKS[k]));
    if (!out.weapons[out.weapon]) out.weapon = 'bow';
    out.works = { ...base.works, ...out.works }; const old = out.works.town; delete out.works.town; if (old) out.works.towns[old.from + 1] ??= old;
    if (!BAGS[out.works.bag]) out.works.bag = 0;
    return out;
  } catch { return base; }
}
export function store(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode: play on without saving */ } }
export const cleared = (s) => Math.max(0, ...Object.keys(s.stars).map(Number).filter((n) => n < 90 && s.stars[n] > 0));
