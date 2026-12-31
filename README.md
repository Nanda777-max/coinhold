# Coinhold

A 3D castle defence game for the browser, played with one thumb or the keyboard. Walk the hero around, shoot raiders, stack their coins on your back, and stand on priced pads to build the hold.

## Play

    npm start

Then open http://localhost:5230. There is nothing to install and no build step.

- **Move:** drag anywhere, WASD or arrow keys. The hero shoots on their own.
- **Build:** stand on a pad to pay for it. Part payments are kept.
- **Recruit:** build the Recruit Camp, then stand in its circle. Up to five archers join you and shoot while you walk.
- **Lend:** stand still by an archer post to send your archers up, one at a time. Go back to the camp for more.
- **Man your towers:** archer posts come with an archer. Every other tower does nothing until one person is up there. Walk near it and a follower climbs up. If you have none with you, the camp sends a recruit, who needs time to walk there. The Standing orders upgrade in the armory makes the camp fill free places on archer posts too.
- **Pick your magic:** from level 5, elemental monsters arrive. Each road has a wizard site with a badge that says what that side sends now and next, with a countdown between waves. Every tile shows what its wizard beats, so match the tile to the badge. The right wizard does double damage. The wrong one heals the monster and makes it grow.
- **Change it in time:** when a side turns to another element, finish the last monsters of the old one, then stand on the tile that beats the new one. The tower keeps its level. Level 7 walks you through the first change.
- **Manual:** the book button or M shows what hurts and what feeds each element.
- **Wallbreakers:** on some levels a bomber heads for a marked wall. Only the hero's own shots can hurt them. If the bomb goes off, raiders walk in through the hole and nearby towers are knocked out for a while.
- **Pause:** Esc or P.
- **Music:** the note button or N turns it off and on. The choice is remembered.

### Chapter 2: The Works

Meant to open after level 6 (`WORKS_UNLOCK` in `src/works/data.js`, set to 0 while it is being tested). Four missions: First Market; Broken Bridge, where you saw planks, mend a bridge and chase thieves; Iron Line, where you cross that bridge, build a mine and a forge, lay rails and load a train; and Iron Giant, where you forge a cannon and shoot a giant with it. Mission 2 starts with the town you built in mission 1, with the goods you left on the stalls.

- **Chop:** stand next to a tree. It works during a raid too, as long as no enemy is near. You carry up to 12 goods besides your coins.
- **Bigger bag:** one bag holds all goods, in any mix. Winning mission 1 puts a bag for 16 in the armory, winning mission 2 one for 20 (`BAGS` in `src/works/data.js`).
- **Giant cannon:** in mission 4, Iron Giant, the cannon works forge three parts from 20 iron and 8 planks each. Only this cannon hurts the Giant. Stand behind it to fire; three shots bring the Giant down.
- **Late upgrades:** in missions 3 and 4 spare coins train archers and strengthen the hall, iron makes arrows that pierce plates, and wood builds road spikes that wear out. Armoured Ironhides shrug off plain arrows. Upgrades carry over from mission 3 to mission 4.
- **Rails:** a rail tile lays a track and a cart carries the goods. Rail Beetles break the crossing; mend it with 5 wood.
- **Sell:** put wood or meat on a stall and stand behind it. A hired seller serves for you.
- **Pay in wood:** tiles that show a log take wood instead of coins.
- **Raids:** the clock shows when the next one comes. Beaten beasts drop meat.
- **Bell:** after the first raid, ring it to start the next one early for extra coins.
- **Win:** sell 60 goods, then beat the last raid.

### Which magic beats what

| Monster | Double damage from | Healed by |
| --- | --- | --- |
| Fire | Water | Fire, Thorn |
| Water | Fire, Storm | Water |
| Thorn | Fire, Alchemy | Thorn, Water |
| Storm | Thorn, Alchemy | Storm |
| Alchemy | Water, Thorn | Alchemy, Fire |

Frost Towers count as water and Storm Spires as storm. Arrows, swords and cannonballs do half damage to elementals and never feed them.

## What is in it

- Six maps: a crossroads, a long bend behind a ridge, a village behind one straight wall, a river with bridges, twin gulches and a ring road with a single gate. Levels flip and turn them, and no two levels in a row share one.
- 18 levels in six lands, with a boss every third level, plus an endless siege that opens after level 3.
- 11 raider types, 11 elemental monsters, wallbreakers and 6 bosses, introduced a few at a time. Two of the bosses change element as they fight.
- Five element towers with three tiers each: Fire Wizard, Water Wizard, Thorn Druid, Storm Caller and Alchemist.
- Archer towers that branch into cannon, frost, ballista and storm towers.
- A recruit camp with three ranks of archers, who follow the hero or crew the archer posts.
- Swordsmen, archers and cavalry, each with upgrades.
- A second chapter about running a town: woodcutting, stalls, customers, hired sellers, a wood yard and raids by wolves, boars and a bear.
- Six hero weapons and seven permanent kingdom upgrades, bought with crowns.

Progress is saved in the browser's local storage.

## Code

| Path | Job |
| --- | --- |
| `src/data.js` | All numbers and names: raiders, towers, squads, weapons, levels, tuning |
| `src/elements.js` | Which magic beats or feeds which monster, and what each side sends |
| `src/maps.js` | The six maps: roads, walls, rocks, water and where everything can be built |
| `src/layout.js` | Turns a map into the roads, gates and pads of one level |
| `src/sim.js` | The game itself. No drawing, so it also runs in Node |
| `src/bot.js` | A simple player for the title screen and balance runs |
| `src/works/` | Chapter 2: its town, missions, prices, rules and test player |
| `src/render/` | Three.js models, pads and camera |
| `src/main.js` | Screens, HUD and the play loop |

    npm run stamp                     # after changing src/ or style.css: new file addresses, so no browser mixes two versions
    npm test                          # rules tests
    npm run balance -- 0.8 3 1 18     # bot skill, seeds, first level, last level
    sh test/bal.sh 0.8 3              # the same for every level at once
    node test/works-balance.mjs 12 1 3   # chapter 2: seeds, mission, bow level

Three.js is MIT licensed. Lilita One and Nunito use the SIL Open Font License. Licence texts sit beside the files.
