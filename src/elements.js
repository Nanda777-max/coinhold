// Which magic beats which monster. The game rules, the manual and the bot all read this one table.
export const ELEMENTS = {
  fire:    { name: 'Fire',    color: '#ff7a2e', dark: '#6b2412', hurtBy: ['water'],            fedBy: ['fire', 'thorn'],   why: 'Water puts it out. Fire and dry thorns are fuel.' },
  water:   { name: 'Water',   color: '#38a9ff', dark: '#123f77', hurtBy: ['fire', 'storm'],    fedBy: ['water'],           why: 'Fire boils it away. Lightning runs right through it.' },
  thorn:   { name: 'Thorn',   color: '#63c94b', dark: '#1f5222', hurtBy: ['fire', 'alchemy'],  fedBy: ['thorn', 'water'],  why: 'Fire burns it. Acid withers it. Water makes it grow.' },
  storm:   { name: 'Storm',   color: '#ffd84a', dark: '#5e4a12', hurtBy: ['thorn', 'alchemy'], fedBy: ['storm'],           why: 'Roots ground it. Alchemy breaks the charge.' },
  alchemy: { name: 'Alchemy', color: '#c06bff', dark: '#46206e', hurtBy: ['water', 'thorn'],   fedBy: ['alchemy', 'fire'], why: 'Water thins it. Roots drink it up. Heat makes it boil over.' },
};
export const ORDER = Object.keys(ELEMENTS);
export const STRONG = 2;  // right magic
export const PLAIN = 0.5;   // arrows, swords, cannonballs and the hero's weapon
export const FEED = 0.6;    // share of the damage that turns into health when the magic is wrong
export const FAT = 2;       // a fed monster can reach this many times its normal health

// Icons on a 64 box, used on the ground tiles, over the wizard sites and in the manual. Drawn with the even-odd rule.
export const ICONS = {
  fire: 'M34 2C36 16 53 23 53 41 53 54 44 62 32 62 20 62 11 54 11 42 11 32 17 26 20 17 24 20 27 24 28 29 34 22 36 12 34 2ZM32 56C38 56 42 52 42 47 42 40 36 38 32 31 30 38 22 40 22 47 22 52 26 56 32 56Z',
  water: 'M32 2C40 17 53 27 53 42A21 20 0 0 1 11 42C11 27 24 17 32 2ZM19 41C19 49 24 54 31 55L31 50C27 49 24 46 24 41Z',
  thorn: 'M6 60C8 48 12 40 18 33 10 18 26 4 60 4 62 36 46 52 28 46L38 28 23 41C17 46 14 52 12 61Z',
  storm: 'M39 1 10 37H27L20 63 54 25H36Z',
  alchemy: 'M22 3H42V10H39V24L55 51C59 58 55 62 49 62H15C9 62 5 58 9 51L25 24V10H22ZM24 40A4 4 0 1 0 24 48 4 4 0 1 0 24 40ZM39 44A5 5 0 1 0 39 54 5 5 0 1 0 39 44Z',
};

// 1 = strong, 0 = nothing special, -1 = feeds the monster
export function matchup(magic, foe) {
  const e = ELEMENTS[foe];
  if (!e || !magic) return 0;
  return e.hurtBy.includes(magic) ? 1 : e.fedBy.includes(magic) ? -1 : 0;
}

export const beats = (magic) => ORDER.filter((foe) => matchup(magic, foe) > 0);
export const heals = (magic) => ORDER.filter((foe) => matchup(magic, foe) < 0);

export const SMALL = { fire: 'cinder', water: 'drip', thorn: 'sprig', storm: 'wisp', alchemy: 'ooze' };
export const BIG = { fire: 'magma', water: 'tide', thorn: 'bramble', storm: 'thunder', alchemy: 'vat' };

// What comes down each road in wave w: null, or a list of one or two elements.
// magic: { from, els, only, hold, mix, at } - see the levels in data.js
export function sides(level, w, spin = 0) {
  const m = level.magic, none = level.roads.map(() => null);
  if (!m || w < m.from || w >= level.waves) return none;
  const els = known(level, w), turn = m.hold ? Math.floor((w - m.from) / m.hold) : 0;
  return level.roads.map((_, i) => {
    if (level.roadFrom[i] > w || (m.only && !m.only.includes(i))) return null;
    const k = i + turn + spin, out = [els[k % els.length]];
    if (m.mix !== undefined && w >= m.mix && els.length > 2) out.push(els[(k + 2) % els.length]);
    return out;
  });
}
const known = (level, w) => { const m = level.magic; return m.at ? m.els.filter((_, i) => m.at[i] <= Math.max(w, m.from)) : m.els; };
// Which towers a wizard site offers by wave w
export const choices = (level, w) => level.magic?.towers || known(level, w);
