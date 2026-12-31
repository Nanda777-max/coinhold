// Ties everything together: screens, the play loop, HUD.
import { LEVELS, ENDLESS, ENDLESS_UNLOCK, PARTY_MAX, ENEMIES, WEAPONS, WEAPON_MAX, weaponCost, weaponMul, PERKS, PERK_MAX, perkCost, BIOMES, MAGES, TOWERS, reward, endlessReward } from './data.js';
import { Game } from './sim.js';
import { Bot } from './bot.js';
import { Works } from './works/works.js';
import { WorksBot } from './works/bot.js';
import { MISSIONS, LATER, GOODS, BAGS, WORKS, WORKS_UNLOCK } from './works/data.js';
import { drawGood, drawIcon } from './render/pads.js';
import { View } from './render/view.js';
import { makePortraits } from './render/portraits.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import * as Save from './save.js';
import { ELEMENTS, ORDER, ICONS, SMALL, BIG, matchup, beats, heals } from './elements.js';

const $ = (id) => document.getElementById(id);
const save = Save.load(), sound = new Sound();
sound.set(save.sound, save.music);
let view, input, pics = {}, game = null, bot = null, mode = 'menu', screen = 'menu', endT = 0, teach = 0, collected = false, shownCoins = 0, bannerT = 0, cards = [], cardT = 0, manualFrom = 'menu';

// ---------------------------------------------------------------- screens
function show(id) {
  screen = id;
  for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id;
  if (id === 'menu') drawMenu(); if (id === 'levels') drawLevels(); if (id === 'missions') drawMissions(); if (id === 'armory') drawArmory(); if (id === 'options') drawOptions($('optionList'));
}
const nextLevel = () => Math.min(LEVELS.length, Save.cleared(save) + 1);
const crowns = () => document.querySelectorAll('[data-crowns]').forEach((e) => (e.textContent = save.crowns));
const starRow = (n) => [1, 2, 3].map((i) => `<i class="star${i <= n ? ' on' : ''}"></i>`).join('');

const icon = (el, size = 16) => `<svg class="el" viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><path fill="${ELEMENTS[el].color}" fill-rule="evenodd" d="${ICONS[el]}"/></svg>`;
const BOMB = '<svg class="bomb" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="10" cy="15" r="8" fill="#1b1b22" stroke="#fff" stroke-width="1.6"/><path d="M14.5 9.5 17 7c1.5-2 3-2 4.5-.5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cx="21" cy="8" r="2.4" fill="#ffd84a"/></svg>';
const goodPic = {}; for (const k of Object.keys(GOODS)) { const c = document.createElement('canvas'); c.width = c.height = 64; drawGood(c.getContext('2d'), k, 32, 32, 56); goodPic[k] = c.toDataURL(); }
const iconPic = (icon, alt) => { const c = document.createElement('canvas'); c.width = c.height = 64; drawIcon(c.getContext('2d'), icon, 32, 32, 58, '#dfe6f5'); return `<img class="good" alt="${alt}" src="${c.toDataURL()}" width="22" height="22">`; }, railPic = iconPic('rail', 'Rails'), gunPic = iconPic('cannon', 'Cannon parts');
const good = (k, size = 22) => `<img class="good" alt="${GOODS[k].name}" src="${goodPic[k]}" width="${size}" height="${size}">`;
const pic = (key, alt = '', cls = '') => `<img${cls ? ` class="${cls}"` : ''} alt="${alt}" src="${pics[key] || ''}">`;

// ---------------------------------------------------------------- manual
function drawManual() {
  const level = manualFrom === 'menu' ? null : game.level, here = ORDER.filter((el) => level?.magic?.els.includes(el)), rest = ORDER.filter((el) => !here.includes(el));
  const chips = (list) => list.map((el) => `<span class="tag">${icon(el)}${ELEMENTS[el].name}</span>`).join('');
  const foe = (el) => {
    const e = ELEMENTS[el], met = LEVELS.find((l) => l.magic?.els.includes(el));
    return `<article class="foe" style="border-color:${e.color}"><div class="faces">${pic(SMALL[el], ENEMIES[SMALL[el]].name)}${pic(BIG[el], ENEMIES[BIG[el]].name, 'large')}</div><h4>${icon(el, 22)}${e.name}</h4>${met ? `<p class="met">First met on level ${met.id}</p>` : ''}<p class="hurt"><b>Hurt by</b>${chips(e.hurtBy)}</p><p class="fed"><b>Healed by</b>${chips(e.fedBy)}</p><p>${e.why}</p></article>`;
  };
  const group = (title, list) => list.length ? `${title ? `<h3>${title}</h3>` : ''}<div class="foes">${list.map(foe).join('')}</div>` : '';
  const row = (key, name, text) => `<div class="guide">${pic(key)}<div><b>${name}</b><p>${text}</p></div></div>`;
  const town = `<h3>Chapter 2: The Works</h3><ul class="rules">${['Stand next to a tree to chop it. You can carry ' + BAGS[save.works.bag].carry + ' goods at once, besides your coins. The armory sells bigger bags once you have won a mission. During a raid you can still chop, as long as no enemy is near.', 'Tiles that show a log are paid in wood, not coins.', 'Put goods on a stall and stand behind it to serve. A hired seller does this for you.', 'The bar over a customer shows how much patience is left.', 'Ten seconds before a raid the horn sounds. Customers go home and workers hide behind the hall.', 'The people camp never runs out. It trains a new person whenever fewer than ' + PARTY_MAX + ' are waiting there. Work places get the first ones.', 'The sawmill turns two wood into one plank. Bring the wood and take the planks yourself. One person works it.', 'The mine digs ore. The forge turns two ore into one iron. Each needs one person, who locks the door during a raid.', 'A rail tile lays a track between two buildings. A cart then carries the goods for you, except during a raid. It always leaves 12 wood at the yard, and the sawmill gets its wood before the stall.', 'A broken rail stops the cart. Stand next to it with ' + WORKS.mend + ' wood to mend it.', `The cannon works forge one part of the giant cannon from ${WORKS.cast.iron} iron and ${WORKS.cast.planks} planks. Bring both to the piles in front. A rail can bring the iron.`, 'Only the giant cannon hurts the Iron Giant. Stand behind it until the bar is full and it fires. Three shots bring the Giant down.', `Spend what is left over on the defence. Archer training makes towers and followers hit ${Math.round(WORKS.drill * 100)}% harder per level. A strong hall gives hall and gates ${Math.round(WORKS.hall * 100)}% more health per level and mends the damage.`, 'Ironhides wear plates that stop plain arrows. Iron arrows go through, and cannons and spikes ignore the plates.', `Road spikes hurt and slow ${WORKS.spikes.uses} beasts, then they are worn out and you can build new ones.`, 'What you train and strengthen in mission 3 stays for mission 4.', 'A Packrat steals goods and runs for the woods. Shoot it and it drops everything.', 'Reach the goal of the mission and one last, bigger raid comes. Beat it to finish.'].map((t) => `<li>${t}</li>`).join('')}</ul><div class="foes">${['wolf', 'boar', 'ironhide', 'packrat', 'beetle', 'bear', 'giant'].map((k) => row(k, ENEMIES[k].name, ENEMIES[k].tip)).join('')}</div>`;
  $('manualList').innerHTML = (level?.town ? town : '') + (here.length ? group('On this level', here) + group('Elsewhere', rest) : group('', ORDER))
    + `<h3>Towers</h3><div class="foes">${ORDER.map((el) => row('mage_' + el, `${icon(el)} ${MAGES[el].name}`, MAGES[el].text)).join('')}</div>`
    + `<ul class="rules">${['Frost Towers count as water. Storm Spires count as storm.', 'Arrows, swords and cannonballs do half damage to elementals.', 'Right magic does double damage. Wrong magic heals the monster and makes it grow.', 'Every tower except an archer post needs one person to work it. Walk near it and a follower goes up. If you have none, the camp sends one.'].map((t) => `<li>${t}</li>`).join('')}</ul>`
    + `<div class="foes">${row('breaker', 'Wallbreaker', 'Only your own shots hurt him. Get to the marked wall before his bomb goes off. A hole lets raiders walk past the gate.')}</div>` + (level?.town ? '' : town);
}
function openManual() {
  manualFrom = mode === 'play' ? 'play' : mode === 'paused' ? 'paused' : 'menu';
  if (manualFrom === 'play') pause(true);
  drawManual(); show('manual'); $('manualList').scrollTop = 0;
}
function closeManual() { if (manualFrom === 'play') pause(false); else show(manualFrom); }

function drawMenu() {
  crowns(); const n = nextLevel(), all = Save.cleared(save) >= LEVELS.length;
  $('pic1').src = pics.w_bow || ''; $('pic2').src = pics.logger || '';
  const open = worksOpen(), m = nextMission(), won = save.works.stars[m.n], sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  $('text1').innerHTML = `${n > 1 && !all ? `Next: ${LEVELS[n - 1].name}.` : 'Hold the castle, wave after wave.'}<span class="stat"><i class="star on"></i>${LEVELS.reduce((a, l) => a + (save.stars[l.id] || 0), 0)}/${LEVELS.length * 3}</span>`;
  $('text2').innerHTML = open ? `Run a town. Sell goods between raids.<span class="stat"><i class="star on"></i>${sum(save.works.stars)}/${(MISSIONS.length + LATER.length) * 3}</span>` : `Run a town. Sell goods between raids.<span class="stat">Clear level ${WORKS_UNLOCK} to open</span>`;
  $('works').classList.toggle('locked', !open); $('play2').disabled = !open; $('play2').textContent = won ? 'Play again' : `Mission ${m.n}`;
  $('play').textContent = n === 1 ? 'Play' : all ? 'Endless siege' : `Level ${n}`;
  $('menuSub').textContent = all ? 'Every land is free. For now.' : 'Carry the coins. Build the hold. Break the siege.';
}
function drawLevels() {
  const top = nextLevel(); $('starN').textContent = `${LEVELS.reduce((a, l) => a + (save.stars[l.id] || 0), 0)}/${LEVELS.length * 3}`;
  $('levelList').innerHTML = Object.keys(BIOMES).map((b) => `<div class="land ${b}" style="background:${BIOMES[b].grass}"><h3>${BIOMES[b].name}</h3><div class="row">${LEVELS.filter((l) => l.biome === b).map((l) => `<button class="level${l.boss ? ' boss' : ''}${l.id === top ? ' next' : ''}" data-level="${l.id}" ${l.id > top ? 'disabled' : ''}><em>${l.id}</em>${l.name}<span>${starRow(save.stars[l.id] || 0)}</span>${l.magic || l.breakers ? `<span class="els">${(l.magic?.els || []).map((el) => icon(el, 14)).join('')}${l.breakers ? BOMB : ''}</span>` : ''}</button>`).join('')}</div></div>`).join('')
    + `<div class="land" style="background:#d9cfe6"><h3>Endless siege</h3><div class="row" style="grid-template-columns:1fr"><button class="level" data-level="99" ${Save.cleared(save) < ENDLESS_UNLOCK ? 'disabled' : ''}>${Save.cleared(save) < ENDLESS_UNLOCK ? `Clear level ${ENDLESS_UNLOCK} to open` : save.best ? `Best: wave ${save.best}` : 'No last wave. How long can you hold?'}</button></div></div>`;
}
const worksOpen = () => Save.cleared(save) >= WORKS_UNLOCK;
const nextMission = () => MISSIONS.find((m) => !save.works.stars[m.n]) || MISSIONS[MISSIONS.length - 1];
function drawMissions() {
  const all = [...MISSIONS, ...LATER], open = worksOpen(); $('starW').textContent = `${Object.values(save.works.stars).reduce((a, b) => a + b, 0)}/${all.length * 3}`;
  $('missionList').innerHTML = (open ? '' : `<p class="note">Clear level ${WORKS_UNLOCK} of chapter 1 to open this chapter.</p>`) + all.map((m) => {
    const built = !!m.id, can = built && open && (m.n === 1 || save.works.stars[m.n - 1] || !WORKS_UNLOCK); // while the chapter is tested every built mission is open
    return `<button class="mission ${m.season.toLowerCase()}" ${built ? `data-level="${m.id}"` : ''} ${can ? '' : 'disabled'}><em>${m.n}</em><span><b>${m.name}</b>${m.text}</span><span class="side"><small>${m.season}</small>${built ? `<span>${starRow(save.works.stars[m.n] || 0)}</span>` : 'Coming later'}</span></button>`;
  }).join('') + '<p class="note">One star for winning, one for keeping the hall above 95%, one for a goal of the mission: no customer gives up waiting, or no Packrat gets away with goods.</p>';
}
function drawArmory() {
  crowns(); const done = Save.cleared(save);
  $('weaponList').innerHTML = Object.entries(WEAPONS).map(([k, w]) => {
    const lvl = save.weapons[k] || 0, open = done >= w.unlock, cost = weaponCost(lvl || 1), dmg = Math.round(w.dmg * weaponMul(lvl || 1) * (w.count || 1));
    const acts = !open ? `<span>Clear level ${w.unlock}</span>` : [save.weapon === k ? '<span>Equipped</span>' : `<button data-equip="${k}">Equip</button>`, lvl < WEAPON_MAX ? `<button class="crowns" data-forge="${k}" ${save.crowns < cost ? 'disabled' : ''} aria-label="Upgrade ${w.name} for ${cost} crowns"><span>Upgrade</span>${cost}</button>` : '<span>Max</span>'].join('');
    return `<div class="item${save.weapon === k ? ' on' : ''}${open ? '' : ' locked'}"><img alt="" src="${pics['w_' + k] || ''}"><div><b>${w.name}</b><p>${w.text} ${dmg} damage${open && lvl < WEAPON_MAX ? `, ${Math.round(w.dmg * weaponMul((lvl || 1) + 1) * (w.count || 1))} after an upgrade` : ''}.</p></div><div class="acts">${acts}</div></div>`;
  }).join('');
  const bag = save.works.bag, next = BAGS[bag + 1], ready = next && save.works.stars[next.after];
  $('bagList').innerHTML = `<div class="item perk"><div><b>Bigger bag</b><p>You carry ${BAGS[bag].carry} goods at once, in any mix.${next ? ` Next: ${next.carry}.` : ''}</p><div class="pips">${BAGS.slice(1).map((_, i) => `<i class="${i < bag ? 'on' : ''}"></i>`).join('')}</div></div>${!next ? '<span>Max</span>' : !ready ? `<span>Win mission ${next.after}</span>` : `<button class="crowns" data-bag="${bag + 1}" ${save.crowns < next.cost ? 'disabled' : ''} aria-label="Buy a bag for ${next.carry} goods for ${next.cost} crowns"><span>Upgrade</span>${next.cost}</button>`}</div>`;
  $('perkList').innerHTML = Object.entries(PERKS).map(([k, p]) => {
    const n = save.perks[k] || 0, cost = perkCost(n);
    return `<div class="item perk"><div><b>${p.name}</b><p>${n && n < PERK_MAX ? "Next: " : ""}${p.text(Math.min(PERK_MAX, n + (n < PERK_MAX ? 1 : 0)))}</p><div class="pips">${Array.from({ length: PERK_MAX }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div></div>${n < PERK_MAX ? `<button class="crowns" data-perk="${k}" ${save.crowns < cost ? 'disabled' : ''} aria-label="Buy ${p.name} for ${cost} crowns"><span>Upgrade</span>${cost}</button>` : '<span>Max</span>'}</div>`;
  }).join('');
}
const OPTS = { sound: 'Sound effects', music: 'Music', guide: 'Guide arrows', calm: 'No screen shake' };
function drawOptions(box) { box.innerHTML = Object.entries(OPTS).map(([k, n]) => `<button class="toggle" data-opt="${k}" aria-pressed="${!!save[k]}">${n}</button>`).join(''); }
function applyOptions() { sound.set(save.sound, save.music); view.guide = save.guide; view.calm = save.calm; $('tune').setAttribute('aria-pressed', !!save.music); }

// ---------------------------------------------------------------- starting and ending a level
const settle = () => { view.fx.length = view.lumps.length = view.fly.length = 0; view.beams.forEach((b) => (b.t = 0.99)); view.pops.forEach((p) => (p.t = 1)); view.shake = 0; }; // skip the effects of what is already built
function demo() { // the title screen shows a real battle, fast-forwarded to a grown base
  const level = LEVELS[[2, 4, 7, 10][Math.floor(Save.cleared(save) / 3) % 4]];
  game = new Game({ level, seed: 3, meta: { weapon: save.weapon, weapons: save.weapons, perks: { tower: 5, gate: 8, mine: 6, chest: 4, troop: 5 } } }); bot = new Bot(1);
  view.load(game);
  for (let i = 0; i < 30 * 115 && !game.over; i++) { game.step(1 / 30, bot.input(game, 1 / 30)); for (const e of game.events) if (['build', 'pad', 'padGone', 'walls', 'home'].includes(e.type)) view.event(e); game.events.length = 0; }
  settle(); view.orbit = true; view.look.set(5, 0, 5); view.dist = 38;
  mode = 'menu';
}
function play(id) {
  const level = id === 99 ? ENDLESS : id > 100 ? MISSIONS[id - 101] : LEVELS[id - 1];
  game = new (level.town ? Works : Game)({ level, seed: (Date.now() % 100000) + 1, meta: save }); bot = null;
  view.orbit = false; view.load(game); view.dist = 40;
  if (level.start) { for (const e of game.events.splice(0)) view.event(e); settle(); } // the town carried over from the mission before
  mode = 'play'; endT = 0; teach = level.id === 1 && !save.stars[1] ? 1 : 0; collected = false; shownCoins = game.hero.coins; cards = []; cardT = 0; $('card').hidden = true; input.used = false;
  clearMarks(); $('book').hidden = !(level.magic || level.breakers || level.town); $('goal').hidden = $('bag').hidden = !level.town; $('callT').textContent = level.town ? 'Ring the bell' : 'Call next wave';
  if (level.town) { play.stall ||= $('goalPic').innerHTML; $('goalPic').innerHTML = level.goal.planks ? good('planks') : level.goal.parts ? gunPic : play.stall; $('goal').title = level.goal.planks ? 'Planks brought to the bridge' : level.goal.iron ? 'Rails joined, then iron on the train' : level.goal.parts ? 'Cannon parts forged' : 'Goods sold'; townHud.pic = ''; }
  show('none'); $('hud').hidden = false; $('teach').hidden = true; input.live = true;
  banner(level.name, level.news, 3.4);
}
function begin(id) { // chapter 2 first shows what the mission asks for; the town waits until the player starts
  play(id); if (!game.isTown) return;
  const l = game.level; mode = 'brief'; input.live = false; input.release(); $('hud').hidden = true; $('banner').classList.remove('on');
  $('briefN').textContent = `Mission ${l.n}`; $('briefTitle').textContent = l.name;
  $('briefList').innerHTML = [`<b>Your mission</b>${l.task}`, '<b>Hold the hall</b>Raids keep coming until the mission is done.', `<b>Finish it</b>${l.end || 'Then one last raid comes. Beat it to win.'}`].map((t) => `<li><span>${t}</span></li>`).join('');
  show('brief'); $('begin').focus({ preventScroll: true });
}
function start() { mode = 'play'; input.live = true; $('hud').hidden = false; show('none'); banner(game.level.name, game.level.news, 3.4); }
function pause(on) {
  if (on && mode !== 'play') return;
  mode = on ? 'paused' : 'play'; input.live = !on; input.release();
  if (on) { $('pauseInfo').textContent = game.isTown ? `${game.level.name}. ${game.level.goal.iron && game.joined < 3 ? `${game.joined} of 3 rails joined` : `${game.got} of ${game.goal} ${game.level.goal.sell ? 'goods sold' : game.level.goal.planks ? 'planks brought' : game.level.goal.parts ? 'cannon parts forged' : 'iron loaded'}`}. ${game.met ? 'Beat the last raid to win' : 'When that is done, beat one last raid to win'}.` : `${game.level.name}. ${game.level.endless ? `Wave ${game.wave + 1}` : `Wave ${Math.max(1, game.wave + 1)} of ${game.waveTotal}`}. ${game.stats.kills} raiders beaten.`; drawOptions($('pauseOptions')); show('paused'); } else show('none');
}
function leave(to) { $('hud').hidden = true; $('teach').hidden = true; $('card').hidden = true; clearMarks(); $('banner').classList.remove('on'); demo(); show(to); }
function finishTown() {
  const l = game.level, W = save.works, won = game.over === 'win', marks = game.marks(), stars = won ? game.stars() : 0, before = W.stars[l.n] || 0, gain = reward(l.worth, Math.max(0, stars - before), won);
  if (won) { W.stars[l.n] = Math.max(before, stars); if (!before) W.towns[l.n + 1] = game.snapshot(); else if (W.towns[l.n + 1]) W.towns[l.n + 1].stock ??= game.snapshot().stock; } // a replay never changes the town the next mission starts from, but it fills the stalls of a town saved before stalls were kept
  $('endStars').innerHTML = starRow(stars); $('endTitle').textContent = won ? l.won : 'The hall has fallen';
  const missed = [marks.hall ? '' : 'Keep the hall above 95% health', marks.folk === false ? `${marks.hall ? 'Serve' : 'serve'} customers before they give up` : '', marks.rats === false ? `${marks.hall ? 'Let' : 'let'} no Packrat escape with your goods` : ''].filter(Boolean).join(' and ');
  $('endText').textContent = !won ? TOWN_TIPS[Math.floor(Math.random() * TOWN_TIPS.length)] : missed ? `${missed} for three stars.` : l.star === 'rats' ? 'Nothing stolen, and not a scratch on the hall.' : 'Every customer served, and not a scratch on the hall.';
  if (won && !before && BAGS.some((b) => b.after === l.n)) $('endText').textContent += ' A bigger bag is now in the armory.';
  if (won && !before && !MISSIONS[l.n]) $('endText').textContent += ' You finished chapter 2.';
  const m = $('endMain'); delete m.dataset.level; delete m.dataset.leave; const next = MISSIONS[l.n]; if (won && next) { m.textContent = `Mission ${next.n}`; m.dataset.level = next.id; } else if (won) { m.textContent = 'Missions'; m.dataset.leave = 'missions'; } else { m.textContent = 'Try again'; m.dataset.level = l.id; }
  return gain;
}
function finish() {
  if (game.isTown) {
    const gain = finishTown(); save.crowns += gain; save.seen = [...game.seen]; Save.store(save); $('endGain').textContent = `+${gain}`; $('endAgain').hidden = game.over !== 'win';
    $('hud').hidden = $('card').hidden = $('teach').hidden = true; clearMarks(); mode = 'end'; input.live = false; show('end'); return;
  }
  delete $('endMain').dataset.leave;
  const l = game.level, won = game.over === 'win', stars = won ? game.stars() : 0, before = save.stars[l.id] || 0;
  let gain;
  if (l.endless) { gain = endlessReward(game.wave); save.best = Math.max(save.best, game.wave + 1); } else { gain = reward(l.id, Math.max(0, stars - before), won); if (won) save.stars[l.id] = Math.max(before, stars); }
  save.crowns += gain; save.seen = [...game.seen]; Save.store(save);
  $('hud').hidden = true; $('card').hidden = true; $('teach').hidden = true; clearMarks(); mode = 'end'; input.live = false;
  $('endStars').innerHTML = l.endless ? '' : starRow(stars);
  $('endTitle').textContent = won ? (l.id === LEVELS.length ? 'The siege is broken' : 'Hold secured') : l.endless ? `Wave ${game.wave + 1}` : 'The hall has fallen';
  const news = won && l.id < LEVELS.length ? Object.values(WEAPONS).find((w) => w.unlock === l.id) : null;
  $('endText').textContent = won ? (news && !before ? `${news.name} is now in the armory.` : stars < 3 ? 'Keep the hall above 95% health for three stars.' : 'Not a scratch on the hall.') : l.endless ? `Best: wave ${save.best}. ${game.stats.kills} raiders beaten.` : TIPS[Math.floor(Math.random() * TIPS.length)];
  $('endGain').textContent = `+${gain}`;
  const m = $('endMain'); if (won && l.id < LEVELS.length) { m.textContent = `Level ${l.id + 1}`; m.dataset.level = l.id + 1; } else { m.textContent = won ? 'Endless siege' : 'Try again'; m.dataset.level = won ? 99 : l.id; }
  $('endAgain').hidden = !won; show('end');
}
const TOWN_TIPS = ['Build two archer posts before the first raid.', 'Spend crowns in the armory before trying again.', 'Fight in front of the north gate. Your shots count as much as a tower.', 'The palisade costs only wood. Build it early.', 'Meat sells for more than wood. Pick it up after each raid.', 'Planks sell for more than wood. Sell a few when you need coins for a tower.', 'Sell what is in your bag before you fetch wood for the rails.', 'Train archers and forge iron arrows before the last raid. Ironhides laugh at plain arrows.', 'Arrows bounce off the Iron Giant. Stand behind the giant cannon until it fires.'];
const TIPS = ['Mines first: coins now mean towers later.', 'Spend crowns in the armory before trying again.', 'Fight beside your gate. Your shots count as much as a tower.', 'Upgrade walls early. A broken gate lets everyone through.', 'Cannons and swords break shields and rams. Arrows do not.', 'Half-paid pads remember your coins. Come back and finish them.'];

// ---------------------------------------------------------------- messages
function banner(text, sub = '', secs = 2, boss = false) { const b = $('banner'); b.textContent = text; if (sub) { const s = document.createElement('small'); s.textContent = sub; b.append(s); } b.classList.toggle('boss', boss); b.classList.add('on'); bannerT = secs; }
function onEvent(e) {
  view.event(e);
  if (mode === 'menu') return;
  if (!['saw', 'forge', 'dig', 'cast'].includes(e.type) || Math.hypot(e.x - game.hero.x, e.z - game.hero.z) < 13) sound.event(e); // machines are only heard close by
  if (e.type === 'wave') { const last = e.n === e.total; banner(e.boss ? ENEMIES[e.boss].name : last ? 'Final wave' : `Wave ${e.n}`, e.opened.length ? 'A new road is under attack' : e.boss ? ENEMIES[e.boss].tip : '', e.boss ? 3 : 1.7, !!e.boss); }
  else if (e.type === 'alarm') banner(e.final ? 'The last raid' : 'Raid in 10 seconds', `From the ${e.sides.join(' and the ')}. Customers go home.`, 2.6, true);
  else if (e.type === 'steal') banner('Packrat!', `It took ${e.n} ${GOODS[e.good].name.toLowerCase()}. Shoot it before it gets away.`, 2.6, true);
  else if (e.type === 'escape') banner('The Packrat got away', `${e.n} ${GOODS[e.good].name.toLowerCase()} lost.`, 2, true);
  else if (e.type === 'raid') banner(e.boss ? (e.bosses > 1 ? 'Two Great Bears' : ENEMIES[e.boss].name) : e.final ? 'The last raid' : `Raid ${e.n}`, e.boss ? ENEMIES[e.boss].tip : '', e.boss ? 3 : 1.7, !!e.boss);
  else if (e.type === 'part') { if (e.n < WORKS.cast.parts) banner(`Cannon part ${e.n} of ${WORKS.cast.parts}`, ['The carriage is on its base.', 'The barrel is in place.'][e.n - 1], 2.2); else if (!game.cannon) banner('All parts forged', 'Now build the cannon base.', 2.6); }
  else if (e.type === 'crack') banner(e.left ? 'Direct hit' : 'The Giant falls', e.left ? `${e.left} more. It walks faster now.` : '', 1.8);
  else if (e.type === 'gnaw') banner('Beetle on the rails', 'Shoot it at the crossing, in the east.', 2.4, true);
  else if (e.type === 'railBreak') banner('Rails broken', `Bring ${WORKS.mend} wood to the crossing. The cart waits there.`, 3, true);
  else if (e.type === 'spikesGone') banner('Spikes worn out', `${e.road ? 'East' : 'North'} road. ${game.pads.find((p) => p.act.t === 'spikes').cost} wood builds new ones.`, 2.4);
  else if (e.type === 'build' && game.time > 1 && e.act?.t === 'drill') banner('Archers trained', `Towers and followers now hit ${Math.round(e.act.level * WORKS.drill * 100)}% harder.`, 2);
  else if (e.type === 'build' && game.time > 1 && e.act?.t === 'tips') banner('Iron arrows', e.act.level < 3 ? 'They bite deeper into iron plates.' : 'They go straight through iron plates.', 2);
  else if (e.type === 'build' && game.time > 1 && e.act?.t === 'hall') banner('Stronger hall', `${Math.round(e.act.level * WORKS.hall * 100)}% more health for hall and gates. All damage is mended.`, 2.2);
  else if (e.type === 'railFix') banner('Rails mended', '', 1.4);
  else if (e.type === 'joined') banner('All rails joined', 'A train is coming to the station.', 2.8);
  else if (e.type === 'train') banner('The train is here', `Load ${game.goal} iron.`, 2.4);
  else if (e.type === 'calm') banner('Raid beaten', 'Pick up the meat and the coins.', 2.2);
  else if (e.type === 'goal') banner(game.level.met, `One last raid is coming${game.sides.length > 1 ? `, from the ${game.sides.join(' and the ')}` : ''}. Beat it to win.`, 3.4);
  else if (e.type === 'newEnemy' && !ENEMIES[e.enemy].boss) cards.push(e.enemy);
  else if (e.type === 'gateBreak') banner('Gate down!', '', 1.4, true);
  else if (e.type === 'breaker') banner('Wallbreaker', 'Only you can stop him. Run to the marked wall.', 3, true);
  else if (e.type === 'breach') banner('Wall breached', 'Raiders are pouring through the hole.', 2, true);
  else if (e.type === 'breakerDown') banner('Wall saved', '', 1.4);
  else if (e.type === 'shift') banner(`${ELEMENTS[e.el].name} form`, 'Its weakness has changed.', 1.6, true);
  else if (e.type === 'heroDown') banner('You are down', e.lost ? `Dropped ${e.lost} coins. Back in a moment.` : 'Back in a moment.', 2.6, true);
  else if (e.type === 'collect') collected = true;
  else if (e.type === 'build' && e.act.t === 'towerUp') banner(e.pad.label, '', 1.2);
}
function bandLesson() { // shown once, on whichever level the first recruit camp is built
  const g = game, b = bandLesson; if (save.band || !g.muster.on) return '';
  const step = g.lent ? 3 : g.party.length ? 2 : 1; if (b.step !== step || b.g !== g) { b.step = step; b.g = g; b.t = g.time; }
  const spent = g.time - b.t;
  if (spent > [0, 60, 25, 6][step]) { if (step > 1) { save.band = true; Save.store(save); teach = 0; } return ''; }
  return ['', 'Stand in the camp to pick up archers', 'They shoot as you walk. Stand still by an archer post to lend them', `Come back to the camp for more. Up to ${PARTY_MAX} can follow you`][step];
}
function towerLesson() { // wizard sites first, then towers with nobody to work them
  const g = game, m = towerLesson; if (m.g !== g) { m.g = g; m.a = m.b = null; }
  const done = (k) => { save[k] = true; Save.store(save); };
  m.book = false;
  if (!save.magic) {
    const site = g.sites.find((q) => q.open && (g.foesOf(q.road).next || g.foesOf(q.road).now));
    if (g.towers.some((t) => t.site) || (m.a !== null && g.time - m.a > 40)) done('magic');
    else if (site) { const f = g.foesOf(site.road); m.a ??= g.time; m.book = true; return `${ELEMENTS[(f.next || f.now)[0]].name} monsters are coming on one side. Stand on the tile that beats ${ELEMENTS[(f.next || f.now)[0]].name}`; }
  }
  if (!save.crew) {
    const idle = g.towers.some((t) => g.idle(t));
    if (m.b !== null && (!idle || g.time - m.b > 40)) done('crew');
    else if (idle) { m.b ??= g.time; return `This tower needs one person. ${!g.muster.on ? 'Build the recruit camp to get people' : g.walkers.some((f) => f.to) ? 'One is walking over from the camp' : 'Walk near it with a follower, or wait for one from the camp'}`; }
  }
  return '';
}
function changeLesson() { // shown once: the first time a side turns to something its tower does not beat
  const g = game, m = changeLesson; if (m.g !== g) { m.g = g; m.site = null; m.over = false; }
  m.on = false; if (save.swap || m.over) return '';
  if (!m.site) {
    const turn = (s) => { const was = g.sidesAt(g.wave)[s.road], next = g.sidesAt(g.wave + 1)[s.road]; return s.el && was && next && was.join() !== next.join() && matchup(s.el, next[0]) <= 0 ? [was[0], next[0]] : null; };
    const s = g.sites.find(turn); if (!s) return '';
    m.site = s; [m.from, m.to] = turn(s); m.ask = m.done = null;
  }
  const name = (el) => ELEMENTS[el].name;
  if (matchup(m.site.el, m.to) > 0) { // changed
    m.done ??= g.time; if (g.time - m.done > 6) { m.over = save.swap = true; Save.store(save); return ''; }
    return `Done. The tower beats ${name(m.to)} now, and it kept its level`;
  }
  m.on = true;
  if (m.ask === null && g.foesOf(m.site.road).now?.includes(m.from)) return `${name(m.to)} comes next at the glowing badge. Beat the last ${name(m.from)} monsters there first`;
  m.ask ??= g.time; if (g.time - m.ask > 45) { m.over = true; m.on = false; return ''; } // not learned yet, so it comes back in the next game
  const tile = g.pads.find((p) => p.act.site === m.site.id && matchup(p.el, m.to) > 0);
  return `Now go to the glowing badge. Stand on the tile that beats ${name(m.to)}${tile ? `. It costs ${tile.cost} coins` : ''}`;
}
function townLesson() { // chapter 2, shown until each step has been done once
  const g = game, m = townLesson, W = save.works; if (!g.isTown) return ''; if (m.g !== g) { m.g = g; m.meat = m.yard = null; }
  const learnt = (k) => { W[k] = true; Save.store(save); return ''; };
  if (!W.basics) {
    if (g.done.has('T1')) return learnt('basics');
    if (!g.quiet) return '';
    const cost = g.pads.find((p) => p.id === 'WC').cost;
    if (!g.counters.wood) return g.hero.goods.wood < cost ? `Stand next to a tree to chop wood. You need ${cost}` : 'Carry the wood to the glowing tile';
    if (!g.sold) return g.hero.goods.wood || g.counters.wood.stock ? 'Stand behind your stall to serve customers' : 'Customers are coming. Chop more wood for them';
    return 'Pick up the coins. Build an Archer Post before the raid';
  }
  if (!W.meat && g.done.has('raid') && g.quiet) {
    m.meat ??= g.time; if (g.counters.meat || g.time - m.meat > 40) return learnt('meat');
    return 'Beasts drop meat. Pay wood for a meat stall to sell it';
  }
  if (!W.yard && g.yard) {
    m.yard ??= g.time; if (g.yard.men.length && g.yard.pile.n > 2 || g.time - m.yard > 40) return learnt('yard');
    return g.yard.men.length ? 'Your woodcutter fills the pile. Take wood from it' : 'The wood yard needs one person. Walk near it with a follower';
  }
  if (!W.late && g.calm && g.pads.some((p) => p.act.t === 'drill')) {
    if (g.drill || g.strong || g.tips) return learnt('late');
    if (g.pads.some((p) => p.on && p.act.t === 'drill') && (g.hero.coins >= 130 || (g.met && g.hero.coins >= 60))) return 'Spare coins? Train your archers. The tile lies behind the meat stall';
  }
  if (g.level.goal.iron && !W.iron && g.quiet) {
    const cut = g.links.iron?.cut, tile = (id) => g.pads.find((p) => p.id === id), left = (id) => tile(id).cost - tile(id).paid, G = g.hero.goods;
    if (g.met) return learnt('iron');
    if (cut) return `A beetle broke the rails. Bring ${WORKS.mend - cut.fix} wood to the crossing`;
    if (!g.mine) return `Cross the bridge and build the mine. It costs ${left('MN')} wood`;
    if (!g.forge) return `Build the forge next to it. It costs ${left('FG')} planks`;
    if (g.joined < 3) { const n = g.joined; return n ? `${n} of 3 rails joined. Next: ${['R1', 'R2', 'R3'].map(tile).find((p) => !p.gone).label.toLowerCase()}` : 'Lay the three rails. Each costs 24 wood. Trees also grow on this side'; }
    if (g.train.st !== 'wait') return 'The train is coming to the station, east of the plank stall';
    return G.iron ? 'Stand by the train to load the iron' : g.dock.n ? 'Take iron from the pile at the station' : 'The cart brings iron from the forge';
  }
  if (g.level.goal.parts) {
    const c = g.cast, G = g.hero.goods, K = WORKS.cast;
    if (g.armed && g.titan) return g.cannon.manned ? 'Hold still. The fuse burns' : Math.hypot(g.cannon.stand.x - g.hero.x, g.cannon.stand.z - g.hero.z) < 2.2 ? (g.cannon.near ? 'Stay here. The cannon is loading' : 'Stay here. The Giant is coming') : 'Arrows bounce off the Giant. Stand behind the giant cannon';
    if (!g.quiet || W.giant) return '';
    if (g.met) return 'Repair and upgrade. Then wait by the giant cannon, outside the north gate';
    if (!c) { const p = g.pads.find((q) => q.id === 'CW'); return `Build the cannon works, outside the north gate. It costs ${p.cost - p.paid} planks`; }
    if (c.parts > 1) { W.giant = true; Save.store(save); return ''; }
    if (c.t !== null) return 'The works forge a part of the cannon. Fetch iron and planks for the next one';
    if ((G.iron && g.lacks('iron') > 0 || G.planks && g.lacks('planks') > 0) && g.findHint()?.k === 'cast') return 'Carry it to the piles in front of the cannon works';
    return `One part takes ${K.iron} iron and ${K.planks} planks. Iron lies at the forge and the station`;
  }
  if (g.level.goal.planks && !W.saw && g.quiet) {
    const m1 = g.mill, br = g.bridge, sm = g.pads.find((p) => p.id === 'SM');
    if (br.paid >= 8 || g.met) return learnt('saw');
    if (!m1) return `Build the sawmill. It costs ${sm.cost - sm.paid} wood from your yard`;
    if (g.hero.goods.planks) return 'Carry the planks to the broken bridge, on the right';
    if (m1.out.n >= 4) return 'Take the finished planks';
    if (!m1.men.length) return 'The sawmill needs one person. One comes from the camp';
    return m1.in.n < 2 ? 'Bring wood to the sawmill. Two wood make one plank' : 'The sawmill is cutting. Bring more wood';
  }
  return '';
}
function lesson() {
  const g = game, el = $('teach'); let s = townLesson(); if (!s && (teach === 0 || teach === 5)) s = bandLesson();
  $('book').classList.remove('pulse');
  if (s) { el.hidden = false; if (el.textContent !== s) el.textContent = s; lesson.t = g.time; return; }
  if (!teach && (s = towerLesson() || changeLesson())) { el.hidden = false; if (el.textContent !== s) el.textContent = s; $('book').classList.toggle('pulse', towerLesson.book); return; }
  if (!teach) { el.hidden = true; return; }
  if (teach === 1) { s = matchMedia('(pointer: coarse)').matches ? 'Drag anywhere to walk' : 'Walk with WASD, arrow keys, or drag'; if (input.used) teach = 2; }
  else if (teach === 2) { s = 'You shoot on your own. Grab the coins!'; if (g.hero.coins >= 7 || g.done.has('T1')) teach = 3; }
  else if (teach === 3) { s = 'Stand on the pad to pay for it'; if (g.done.has('T1')) teach = 4; }
  else if (teach === 4) { s = g.done.has('M1') ? 'The mine digs coins. Pick up the pile!' : 'Build the mine for steady coins'; if (collected) { teach = 5; lesson.t = game.time; } }
  else if (teach === 5) { s = 'Follow the arrows. Hold every wave!'; if (g.time - lesson.t > 5) teach = 0; }
  el.hidden = !teach; if (el.textContent !== s) el.textContent = s;
}

// ---------------------------------------------------------------- HUD
const pool = (box, tag, n) => { while (box.children.length < n) box.append(document.createElement(tag)); for (let i = 0; i < box.children.length; i++) box.children[i].hidden = i >= n; return box.children; };
const clearMarks = () => { for (const [id, tag] of [['labels', 'b'], ['posts', 'b'], ['alerts', 'i'], ['omens', 'span'], ['wants', 'span'], ['threats', 'span']]) pool($(id), tag, 0); $('book').classList.remove('pulse'); };
const P = {}, TOP = 142; let hudT = 0, low = 44; // badges stay below the HUD and the call button, and above the message box
const inside = (x, w) => (w + 16 > view.w ? view.w / 2 : Math.max(w / 2 + 8, Math.min(view.w - w / 2 - 8, x))); // keeps a label of width w on the screen
const magicLines = (p) => { // what a tower's magic does, in words
  const el = p.el || (game.level.magic && TOWERS[p.act.kind]?.el); if (!el) return '';
  const list = (els) => els.map((k) => `${icon(k, 18)}${ELEMENTS[k].name}`).join(' ');
  return `<small class="beats"><em>Beats</em>${list(beats(el))}</small><small class="heals"><em>Heals</em>${list(heals(el))}</small>`;
};
function hud(dt) {
  const g = game, h = g.hero, c = $('coinN');
  const d = h.coins - shownCoins; if (d) { const st = Math.sign(d) * Math.max(1, Math.ceil(Math.abs(d) * Math.min(1, dt * 14))); shownCoins += Math.abs(st) > Math.abs(d) ? d : st; c.textContent = shownCoins; c.className = d > 0 ? 'up' : 'down'; } else if (c.className) c.className = ''; if (c.textContent !== String(shownCoins)) c.textContent = shownCoins;
  // names over nearby pads
  const near = g.pads.filter((p) => p.on && Math.hypot(p.x - h.x, p.z - h.z) < 5).sort((a, b) => Math.hypot(a.x - h.x, a.z - h.z) - Math.hypot(b.x - h.x, b.z - h.z)).slice(0, 1), ls = pool($('labels'), 'b', near.length);
  near.forEach((p, i) => { view.project(p.x, 0.1, p.z + 1.9, P); const w = P.on; ls[i].hidden = !w; if (!w) return; const key = `${g.L} ${p.id}`; if (ls[i].dataset.id !== key) { ls[i].dataset.id = key; ls[i].innerHTML = p.label + magicLines(p); ls[i].w = ls[i].offsetWidth; } ls[i].style.transform = `translate(${inside(P.x, ls[i].w)}px,${P.y}px) translate(-50%,0)`; });
  // towers with nobody to work them, how many archers each post holds, and how many wait at the camp
  const room = g.towers.filter((t) => g.idle(t)).map((t) => g.sent(t) ? [t.x, 5.3, t.z, 'Person coming'] : [t.x, 5.3, t.z, 'Needs 1 person', 'need']);
  for (const j of g.jobs || []) if (!j.men.length) room.push([j.x, 3.4, j.z - 1.6, g.sent(j) ? 'Person coming' : 'Needs 1 person', g.sent(j) ? '' : 'need']); else if (g.party.length && g.seats(j)) room.push([j.x, 3.4, j.z - 1.6, `${j.men.length}/${j.max}`]);
  const cut = g.links?.iron?.cut; if (cut) room.push([cut.x, 1.9, cut.z, `Needs ${WORKS.mend - cut.fix} wood`, 'need']);
  if (g.cast && !g.met && Math.hypot(g.cast.drop.x - h.x, g.cast.drop.z - h.z) < 11) for (const [k, x] of [['iron', -1.5], ['planks', 1.5]]) if (g.got + (g.cast.t === null ? 0 : 1) < g.goal) room.push([g.cast.drop.x + x, 2.2, g.cast.drop.z, `${GOODS[k].name} ${g.cast[k]}/${WORKS.cast[k]}`]);
  if (g.armed && g.titan && !g.cannon.manned) { const c = g.cannon; room.push([c.stand.x, 1.4, c.stand.z + 1.6, c.cool > 0 || c.ball ? 'Loading' : c.near ? 'Stand here to fire' : 'Wait here for the Giant', 'need']); }
  if (g.party.length) for (const t of g.towers) if (!g.needsCrew(t) && g.seats(t) > 0) room.push([t.x, 5.3, t.z, `${t.men.length}/${t.def.seats}`]);
  if (g.party.length < PARTY_MAX && g.muster.ready.length) room.push([g.muster.x, 2.2, g.muster.z, `${g.muster.ready.length} ready`]);
  const ps = pool($('posts'), 'b', room.length);
  room.forEach(([x, y, z, text, cls = ''], i) => { view.project(x, y, z, P); ps[i].hidden = !P.on; if (ps[i].className !== cls) ps[i].className = cls; if (ps[i].textContent !== text) ps[i].textContent = text; ps[i].style.transform = `translate(${P.x}px,${P.y}px) translate(-50%,-50%)`; });
  // red markers at the screen edge for gates in trouble
  const hot = g.gates.filter((q) => q.live && (q.hit < 2 && !q.broken || q.broken && (q.fix || 0) < 0.1)).concat(g.hall.hit > 0 ? [{ x: 0, z: 0 }] : [], g.links?.iron?.cut || [], g.crossing && g.enemies.some((e) => e.gnaw) ? [g.crossing] : [], g.armed && g.titan ? [g.cannon] : []).filter((q) => { view.project(q.x, 0.5, q.z, P); return !P.on; }), as = pool($('alerts'), 'i', hot.length);
  hot.forEach((q, i) => { view.project(q.x, 0.5, q.z, P); const a = Math.atan2(-P.ny * view.h, P.nx * view.w), mx = view.w / 2 - 44, my = view.h / 2 - 44, k = Math.min(mx / Math.abs(Math.cos(a) || 1e-6), my / Math.abs(Math.sin(a) || 1e-6)); as[i].style.transform = `translate(${view.w / 2 + Math.cos(a) * k}px,${view.h / 2 + Math.sin(a) * k}px) rotate(${a}rad)`; });
  omens(); threats(); if (g.isTown) wants();
  hudT -= dt; if (hudT > 0) return; hudT = 0.12;
  low = $('teach').hidden ? 44 : view.h - $('teach').offsetTop + 28;
  $('hallN').textContent = `${Math.max(0, Math.ceil((g.hall.hp / g.hall.maxHp) * 100))}%`;
  $('party').hidden = !g.muster.on; $('partyN').textContent = `${g.party.length}/${PARTY_MAX}`; $('party').classList.toggle('full', g.party.length === PARTY_MAX);
  if (g.isTown) { townHud(g); return; }
  const w = $('wave'), of = g.level.endless ? '' : ` of ${g.waveTotal}`; w.classList.toggle('rest', g.quiet && !g.enemies.length);
  if (g.quiet && g.wave + 1 < g.waveTotal && !g.enemies.length) { $('waveN').textContent = g.wave < 0 ? 'Get ready' : `Wave ${g.wave + 2} in ${Math.max(1, Math.ceil(g.waveT))}`; $('waveFill').style.width = `${Math.min(100, (g.waveT / 7) * 100)}%`; }
  else { const left = g.enemies.length + g.queue.length; hud.max = g.wave !== hud.w ? left : Math.max(hud.max, left); hud.w = g.wave; $('waveN').textContent = `Wave ${g.wave + 1}${of}`; $('waveFill').style.width = `${(left / Math.max(1, hud.max)) * 100}%`; }
  const skip = g.canSkip(); $('call').hidden = !skip; if (skip) $('callN').textContent = `+${Math.max(1, Math.round(g.waveT * (1 + g.L * 0.25)))}`;
}

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function townHud(g) { // the raid clock, the goal and the goods on the hero's back
  const soon = g.quiet && g.waveT <= WORKS.horn, left = g.enemies.length + g.queue.length, span = g.met ? g.lastT : g.wave < 0 ? WORKS.first : WORKS.calm;
  $('wave').classList.toggle('rest', g.quiet && !soon);
  if (g.quiet && !g.over) { const s = Math.max(1, Math.ceil(g.waveT)); $('waveN').textContent = soon ? `Raid in ${s}` : `${g.met ? 'Last raid' : 'Raid'} from ${g.from.join(' + ')} ${clock(s)}`; $('waveFill').style.width = `${Math.min(100, (soon ? g.waveT / WORKS.horn : g.waveT / span) * 100)}%`; }
  else { hud.max = g.wave !== hud.w ? left : Math.max(hud.max, left); hud.w = g.wave; $('waveN').textContent = `${g.closing ? 'Last raid' : `Raid ${g.wave + 1}`}: ${left} left`; $('waveFill').style.width = `${(left / Math.max(1, hud.max)) * 100}%`; }
  const laying = g.level.goal.iron && g.joined < 3; if (g.level.goal.iron && townHud.pic !== String(laying)) { townHud.pic = String(laying); $('goalPic').innerHTML = laying ? railPic : good('iron'); }
  $('goalN').textContent = laying ? `${g.joined}/3` : `${g.got}/${g.goal}`; $('goal').classList.toggle('full', g.met);
  const G = g.hero.goods, key = Object.values(G).join(); if ($('bag').dataset.key !== key) { $('bag').dataset.key = key; const some = Object.keys(G).filter((k) => G[k]); $('bag').innerHTML = some.map((k) => `${good(k)}<b>${G[k]}</b>`).join('') + (g.room <= 0 ? '<b class="max">Full</b>' : ''); $('bag').hidden = !some.length; }
  const skip = g.canSkip(); $('call').hidden = !skip; if (skip) $('callN').textContent = `+${g.bonus()}`;
}
function wants() { // what the first customer in each line asks for
  const list = Object.values(game.counters).filter((c) => c.q[0]?.st === 'wait').map((c) => c.q[0]), box = pool($('wants'), 'span', list.length);
  list.forEach((f, i) => { const el = box[i], key = f.good + f.want; if (el.dataset.key !== key) { el.dataset.key = key; el.innerHTML = `<b>${f.want}</b>${good(f.good, 26)}`; } view.project(f.x, 2.2, f.z, P); el.hidden = !P.on; el.style.transform = `translate(${P.x}px,${P.y}px) translate(-50%,-100%)`; });
}

// Badges that follow a spot on the field, or wait at the screen edge pointing to it. `lift` puts an on-screen badge above the spot.
function pin(el, x, y, z, lift) {
  view.project(x, y, z, P);
  if (el.classList.toggle('edge', !P.on) !== el.edge) { el.edge = !P.on; el.w = 0; } // badges at the edge are shorter on phones
  if (!el.w) el.w = el.offsetWidth;
  if (P.on) { const up = lift ? 34 : 0; el.style.transform = `translate(${inside(P.x, el.w)}px,${Math.max(TOP, Math.min(view.h - low, P.y - up))}px) translate(-50%,-50%)`; return; }
  const a = Math.atan2(-P.ny * view.h, P.nx * view.w), cos = Math.cos(a), sin = Math.sin(a), cx = view.w / 2, cy = view.h / 2, hw = (el.w || 60) / 2;
  const mx = cx - hw - 16, my = sin < 0 ? cy - TOP : cy - low;
  const k = Math.min(mx / Math.abs(cos || 1e-6), my / Math.abs(sin || 1e-6));
  el.style.transform = `translate(${cx + cos * k}px,${cy + sin * k}px) translate(-50%,-50%)`;
  el.style.setProperty('--a', `${a}rad`); el.style.setProperty('--d', `${Math.min(hw / Math.abs(cos || 1e-6), 20 / Math.abs(sin || 1e-6)) + 3}px`);
}
function omens() { // what each side is sending now and next, with the seconds left between waves
  const g = game, list = [], secs = g.quiet && g.wave + 1 < g.waveTotal ? Math.max(1, Math.ceil(g.waveT)) : 0;
  for (const s of g.sites) { if (!s.open) continue; const f = g.foesOf(s.road); if (f.now || f.next) list.push([s, f]); }
  const box = pool($('omens'), 'span', list.length);
  list.forEach(([s, { now, next }], i) => {
    const el = box[i], change = next && now?.join() !== next.join(), main = change ? next : now, key = `${now || ''}>${change ? next : ''}`;
    if (el.dataset.key !== key) {
      el.dataset.key = key; el.w = 0; el.style.borderColor = ELEMENTS[main[0]].color;
      const part = (word, els) => `<em>${word}</em>${els.map((k) => icon(k, 24)).join('')}`;
      el.innerHTML = (now ? `<i class="${change ? 'now' : ''}">${part('Now', now)}${change ? '<s></s>' : ''}</i>` : '') + (change ? part('Next', next) + '<b></b>' : '') + '<u></u>';
      el.secs = null;
    }
    if (change && el.secs !== secs) { if (!el.secs !== !secs) el.w = 0; el.secs = secs; el.querySelector('b').textContent = secs || ''; }
    el.classList.toggle('look', !!changeLesson.on && changeLesson.site === s);
    pin(el, s.x, g.towers.some((t) => t.slot === s.id) ? 5.6 : 2.2, s.z, true);
  });
}
function threats() { // wallbreakers and the seconds left before the wall blows
  const g = game, list = g.enemies.filter((e) => e.type === 'breaker' && !e.dead), box = pool($('threats'), 'span', list.length);
  list.forEach((e, i) => {
    const el = box[i], secs = e.mark ? Math.ceil(g.breakIn(e)) : '!';
    if (el.dataset.secs !== String(secs)) { el.dataset.secs = secs; el.w = 0; el.innerHTML = `${BOMB}<b>${secs}</b><u></u>`; el.classList.toggle('hot', secs < 6); }
    pin(el, e.x, 3, e.z, false);
  });
}

// ---------------------------------------------------------------- loop
let last = 0, lag = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const gap = (now - last) / 1000 || 0.016, real = Math.min(0.1, gap); last = now;
  if (document.hidden) return;
  tick(real);
  // lower the resolution if this device can't keep up
  if (gap < 0.2) lag = lag * 0.97 + gap * 0.03; if (lag > 0.026 && view.dprCap > 1 && now - (frame.at || 0) > 4000) { frame.at = now; view.dprCap = Math.max(1, view.dprCap - 0.5); view.resize(); }
}
function tick(real) {
  if (mode === 'paused') { view.r.render(view.scene, view.cam); return; }
  if (mode === 'brief') { view.frame(real); return; }
  const n = Math.max(1, Math.ceil(real / 0.034)), dt = real / n;
  for (let i = 0; i < n; i++) { game.step(dt, bot ? bot.input(game, dt) : input.read()); const ev = game.events.splice(0); for (const e of ev) onEvent(e); }
  if (mode === 'menu' && game.over) demo();
  view.frame(real, { idle: mode === 'menu' });
  sound.tick(mode === 'play' && game.enemies.length > 0);
  if (mode === 'play') {
    hud(real); lesson();
    if (game.over) { endT += real; if (endT > 2.1) finish(); }
    if (cardT > 0) { cardT -= real; if (cardT <= 0) $('card').hidden = true; } else if (cards.length) { const k = cards.shift(); $('cardImg').src = pics[k] || ''; $('cardName').textContent = ENEMIES[k].name; $('cardTip').textContent = ENEMIES[k].tip; $('card').hidden = false; cardT = 4.5; }
  }
  if (bannerT > 0) { bannerT -= real; if (bannerT <= 0) $('banner').classList.remove('on'); }
}

// ---------------------------------------------------------------- buttons
function clicks(e) {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const d = b.dataset; sound.start();
  if (d.forge || d.perk) {
    const cost = d.forge ? weaponCost(save.weapons[d.forge] || 1) : perkCost(save.perks[d.perk] || 0);
    if (save.crowns < cost) return sound.event({ type: 'no' });
    save.crowns -= cost; if (d.forge) save.weapons[d.forge] = (save.weapons[d.forge] || 1) + 1; else save.perks[d.perk] = (save.perks[d.perk] || 0) + 1;
    Save.store(save); sound.event({ type: 'buy' }); drawArmory(); return;
  }
  if (d.bag) {
    const next = BAGS[+d.bag]; if (+d.bag !== save.works.bag + 1 || !save.works.stars[next.after] || save.crowns < next.cost) return sound.event({ type: 'no' });
    save.crowns -= next.cost; save.works.bag++; Save.store(save); sound.event({ type: 'buy' }); drawArmory(); return;
  }
  sound.event({ type: 'click' });
  if (d.equip) { save.weapon = d.equip; save.weapons[d.equip] ||= 1; Save.store(save); drawArmory(); }
  else if (d.opt) { save[d.opt] = !save[d.opt]; Save.store(save); applyOptions(); b.setAttribute('aria-pressed', save[d.opt]); }
  else if (d.leave) leave(d.leave);
  else if (d.level) begin(+d.level);
  else if (d.go) show(d.go);
  else if ('manual' in d) openManual();
  else if (b.id === 'manualBack') closeManual();
  else if (b.id === 'play') play(Save.cleared(save) >= LEVELS.length ? 99 : nextLevel());
  else if (b.id === 'play2') begin(nextMission().id);
  else if (b.id === 'begin') start(); else if (b.id === 'pause') pause(true); else if (b.id === 'resume') pause(false);
  else if (b.id === 'restart' || b.id === 'endAgain') begin(game.level.id);
  else if (b.id === 'quit' || b.id === 'endMenu' || b.id === 'endArmory') leave(b.id === 'endArmory' ? 'armory' : 'menu');
  else if (b.id === 'call') game.skipWait();
  b.blur();
}

async function boot() {
  try {
    await Promise.race([Promise.all([document.fonts.load('40px "Lilita One"'), document.fonts.load('16px Nunito')]), new Promise((r) => setTimeout(r, 2500))]);
    pics = makePortraits();
    view = new View($('field')); input = new Input($('field'), $('stick'), $('knob')); applyOptions();
    demo(); show('menu');
  } catch (err) {
    console.error(err); $('bootText').textContent = 'This browser could not start 3D graphics. Try a newer browser, or turn on hardware acceleration.'; return;
  }
  document.addEventListener('click', clicks);
  addEventListener('pointerdown', () => sound.start(), { capture: true });
  addEventListener('resize', () => view.resize());
  addEventListener('keydown', (e) => { sound.start();
    if (e.code === 'KeyN' && mode === 'play' && !e.repeat) { $('tune').click(); return; }
    if (screen === 'manual') { if (['Escape', 'KeyP', 'KeyM'].includes(e.code) && !e.repeat) closeManual(); return; }
    if (e.code === 'KeyM' && !e.repeat && mode === 'play') return openManual();
    if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) { if (mode === 'play') pause(true); else if (mode === 'paused') pause(false); else if (mode === 'brief') leave('missions'); else if (['levels', 'missions', 'armory', 'options'].includes(screen)) show('menu'); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mode === 'play') pause(true); sound.c?.suspend(); } else sound.c?.resume(); });
  $('boot').classList.add('done'); setTimeout(() => $('boot').remove(), 500);
  requestAnimationFrame(frame);
  if (['localhost', '127.0.0.1'].includes(location.hostname)) window.coinhold = { get game() { return game; }, view, save, play, tick, setBot: (s = 1) => (bot = game.isTown ? new WorksBot(s) : new Bot(s)), get mode() { return mode; } }; // for testing
}
boot();
