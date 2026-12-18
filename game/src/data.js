// TIDEFLIP data: 24 two-faced cards, 18 arenas in 3 cups, upgrades, captains.
// Every card has a Sun face and a Moon face. The tide flips all of them at once,
// so a card is really two cards sharing one slot in your hand.

export const ABILITIES = {
  none:    { icon: '◆', label: 'Plain',       text: 'No trick. Just honest power.' },
  shield:  { icon: '⛨', label: 'Shield',      text: 'Shield: absorbs the first hit each turn.' },
  splash:  { icon: '≋', label: 'Splash',      text: 'Splash: also deals 1 to enemy cards in neighbouring lanes.' },
  draw:    { icon: '✦', label: 'Draw',        text: 'Draw: draw a card when played.' },
  heal:    { icon: '✚', label: 'Heal',        text: 'Heal: restore 3 life to your hero when played.' },
  flip:    { icon: '⇋', label: 'Flip foe',    text: 'Flip foe: flips every enemy card in this lane.' },
  tide:    { icon: '〜', label: 'Tide charge', text: 'Tide charge: advance the tide meter by 1.' },
  pierce:  { icon: '➤', label: 'Pierce',      text: 'Pierce: overflow damage to the hero is doubled.' },
  rally:   { icon: '⚑', label: 'Rally',       text: 'Rally: your other cards in this lane gain +1 power.' },
  drain:   { icon: '♥', label: 'Drain',       text: 'Drain: heal your hero for the damage this deals to the hero.' },
  thorns:  { icon: '✿', label: 'Thorns',      text: 'Thorns: attackers take 2 damage back.' },
  surge:   { icon: '⚡', label: 'Surge',       text: 'Surge: gain +1 energy when played.' },
};

// lean: which face the card "wants" to be. rarity: common / rare / epic / legendary.
// sun/moon: [name, cost, power, ability]
const C = (id, lean, rarity, glyph, hue, sun, moon) => ({
  id, lean, rarity, glyph, hue,
  sun:  { name: sun[0],  cost: sun[1],  power: sun[2],  ability: sun[3] },
  moon: { name: moon[0], cost: moon[1], power: moon[2], ability: moon[3] },
});

export const CARDS = [
  // ---- 12 Sun-leaning cards: bright faces hit hard, moon faces scheme ----
  C('dawnknight','sun','common','♞',38,  ['Dawn Knight',2,3,'shield'],   ['Dusk Squire',1,2,'draw']),
  C('solarfox','sun','common','♜',24,    ['Solar Fox',1,2,'surge'],      ['Ember Cub',2,3,'splash']),
  C('sunarcher','sun','common','♝',46,   ['Sun Archer',3,4,'pierce'],    ['Shade Archer',2,2,'flip']),
  C('goldturtle','sun','rare','♟',50,    ['Gold Turtle',3,2,'shield'],   ['Pearl Turtle',4,5,'heal']),
  C('flarewitch','sun','rare','♛',14,    ['Flare Witch',4,6,'splash'],   ['Ash Witch',3,3,'tide']),
  C('lionbanner','sun','rare','♚',42,    ['Lion Banner',4,4,'rally'],    ['Cub Banner',2,2,'rally']),
  C('phoenix','sun','epic','✺',18,       ['Phoenix Reborn',6,8,'splash'],['Phoenix Egg',2,1,'heal']),
  C('sungolem','sun','epic','♜',34,      ['Sun Golem',5,7,'shield'],     ['Cooling Golem',3,4,'thorns']),
  C('dawnherald','sun','common','☀',52,  ['Dawn Herald',2,2,'tide'],     ['Night Herald',2,3,'tide']),
  C('marigold','sun','common','✿',44,    ['Marigold Dryad',2,3,'heal'],  ['Nightshade Dryad',3,4,'thorns']),
  C('comet','sun','rare','☄',28,         ['Comet Rider',3,5,'pierce'],   ['Meteor Pupil',4,4,'draw']),
  C('solqueen','sun','legendary','♛',48, ['Sol, Tide Queen',6,9,'rally'],['Sol, Eclipsed',5,6,'flip']),
  // ---- 12 Moon-leaning cards: moon faces are the monsters, sun faces are bait ----
  C('moonsquid','moon','common','♟',222, ['Pale Squid',1,1,'draw'],      ['Moon Squid',3,5,'splash']),
  C('owl','moon','common','♞',258,       ['Day Owl',2,2,'none'],         ['Night Owl',2,4,'draw']),
  C('tidewolf','moon','common','♜',210,  ['Shore Wolf',2,3,'none'],      ['Tide Wolf',3,5,'drain']),
  C('ghostship','moon','rare','⚓',196,   ['Drift Hulk',4,4,'thorns'],    ['Ghost Ship',5,7,'splash']),
  C('lunamoth','moon','common','✦',276,  ['Dust Moth',1,2,'surge'],      ['Luna Moth',3,4,'heal']),
  C('kraken','moon','epic','♟',188,      ['Sleeping Kraken',3,3,'shield'],['Waking Kraken',6,9,'splash']),
  C('vampire','moon','rare','♛',330,     ['Pale Count',3,3,'drain'],     ['Moon Count',4,6,'drain']),
  C('starwitch','moon','rare','★',262,   ['Star Pupil',2,2,'tide'],      ['Star Witch',4,6,'flip']),
  C('deepwhale','moon','epic','≋',204,   ['Surface Whale',4,5,'heal'],   ['Deep Whale',5,8,'shield']),
  C('moonfox','moon','common','♝',240,   ['Mist Fox',2,2,'flip'],        ['Moon Fox',3,4,'pierce']),
  C('eclipse','moon','legendary','☾',282,['Half Eclipse',4,5,'tide'],    ['Total Eclipse',6,10,'flip']),
  C('tidepriest','moon','rare','☾',230,  ['Tide Acolyte',2,2,'heal'],    ['Tide Priest',3,4,'tide']),
];

export const cardById = (id) => CARDS.find((c) => c.id === id);

// ---- 18 arenas, 3 cups. twist changes the match rules, not just the numbers. ----
const A = (name, captain, glyph, hue, flavor, twist, p) => ({ name, captain, glyph, hue, flavor, twist, ...p });

export const CUPS = [
  { id: 'copper', name: 'Copper Cup', icon: '♟', hue: 24,  blurb: 'Shallow water. Learn when the tide turns.' },
  { id: 'silver', name: 'Silver Cup', icon: '♞', hue: 210, blurb: 'The tide runs faster here. So do the captains.' },
  { id: 'gold',   name: 'Gold Cup',   icon: '♛', hue: 46,  blurb: 'Champions of both faces. Bring your best timing.' },
];

export const ARENAS = [
  // Copper Cup
  A('Pebble Cove','Captain Brine','⚓',196,'A retired ferryman who still rows at dawn.','Standard tide: flips every 3 turns.',{cup:0,oppLife:24,flipEvery:3,startTide:0,skill:1,bias:'sun'}),
  A('Gullmarket','Madame Gull','✦',44,'She sells umbrellas and second chances.','You start with +1 energy crystal.',{cup:0,oppLife:26,flipEvery:3,startTide:0,skill:1,bias:'sun',bonusEnergy:1}),
  A('Lantern Pier','Old Lantern','☀',38,'He lights the pier for ships that never came.','Tide starts at 2 — the first flip comes fast!',{cup:0,oppLife:26,flipEvery:3,startTide:2,skill:1,bias:'mix'}),
  A('Crabgrass Flat','Sergeant Crab','♟',12,'Sideways is a valid strategy, he insists.','Enemy cards start with Shield.',{cup:0,oppLife:28,flipEvery:3,startTide:0,skill:2,bias:'sun',enemyShield:true}),
  A('Minnow School','Teacher Minnow','≋',188,'Her whole class duels as one.','Captain starts with 2 extra cards.',{cup:0,oppLife:28,flipEvery:3,startTide:1,skill:2,bias:'mix',enemyDraw:2}),
  A('Copper Final','Baron Copper','♜',24,'The cup is his. He polishes it nightly.','CUP FINAL — captain life 34, flips every 3.',{cup:0,oppLife:34,flipEvery:3,startTide:0,skill:2,bias:'mix',final:true}),
  // Silver Cup
  A('Moonlit Reef','Sister Reef','☾',262,'She prays to the moon and invoices the sun.','Moon-leaning deck. Watch the night faces!',{cup:1,oppLife:30,flipEvery:3,startTide:0,skill:2,bias:'moon'}),
  A('Quicktide Bay','Captain Quick','⚡',200,'Never still. Neither is the water.','Fast tide: flips every 2 turns!',{cup:1,oppLife:30,flipEvery:2,startTide:0,skill:2,bias:'mix'}),
  A('Poison Lagoon','Doctor Venom','✿',130,'The water here bites back.','Poison tide: both heroes take 1 when it flips.',{cup:1,oppLife:30,flipEvery:3,startTide:0,skill:3,bias:'moon',poison:true}),
  A('Mirror Shoals','The Twins','⇋',286,'Two captains, one shadow, zero mercy.','Captain holds 2 manual Flip charges.',{cup:1,oppLife:32,flipEvery:3,startTide:1,skill:3,bias:'mix',enemyFlips:2}),
  A('Stormbreak','Admiral Gale','☄',216,'She duels standing on the mast.','Storm: a random card takes 2 each flip.',{cup:1,oppLife:32,flipEvery:3,startTide:0,skill:3,bias:'sun',storm:true}),
  A('Silver Final','Duchess Silver','♛',220,'Elegant. Precise. Always on the right face.','CUP FINAL — flips every 2, captain life 38.',{cup:1,oppLife:38,flipEvery:2,startTide:0,skill:3,bias:'mix',final:true}),
  // Gold Cup
  A('Eclipse Court','Judge Umbra','☾',282,'Court is in session whenever the sky darkens.','Starts eclipsed: every card begins Moon-face.',{cup:2,oppLife:34,flipEvery:3,startTide:0,skill:3,bias:'moon',startMoon:true}),
  A('Golden Docks','King Midas Jr.','♚',48,'Everything he touches gets +1 power.','Enemy cards have +1 power.',{cup:2,oppLife:34,flipEvery:3,startTide:0,skill:3,bias:'sun',enemyPower:1}),
  A('Abyssal Trench','The Deep One','♟',188,'It does not flip. It waits.','Deep tide: flips every 4, but captain life 42.',{cup:2,oppLife:42,flipEvery:4,startTide:0,skill:4,bias:'moon'}),
  A('Solar Throne','Empress Solara','☀',40,'The sun does not set on her arena.','Sun faces +1 power for both sides.',{cup:2,oppLife:36,flipEvery:3,startTide:1,skill:4,bias:'sun',sunPower:1}),
  A('Tidebreaker','Captain Breaker','⚓',10,'He broke the tide once. It remembers.','Poison tide + fast flips every 2!',{cup:2,oppLife:36,flipEvery:2,startTide:0,skill:4,bias:'mix',poison:true}),
  A('Grand Tide Final','Sol & Luna','♛',300,'The two queens duel as one. So must you.','GRAND FINAL — life 45, flips every 2, 2 enemy flips.',{cup:2,oppLife:45,flipEvery:2,startTide:0,skill:5,bias:'mix',enemyFlips:2,final:true}),
];

export const UPGRADES = [
  { id: 'flip',   icon: '⇋', name: 'Extra Flip Charge', text: '+1 manual Flip charge every match. Flip on YOUR schedule.' },
  { id: 'life',   icon: '♥', name: 'Tideheart',         text: '+4 hero life at the start of every match.' },
  { id: 'sun',    icon: '☀', name: 'Solar Edge',        text: 'Your Sun faces deal +1 power.' },
  { id: 'moon',   icon: '☾', name: 'Lunar Edge',        text: 'Your Moon faces deal +1 power.' },
  { id: 'energy', icon: '⚡', name: 'Surge Crystal',     text: 'Start each match with +1 energy crystal.' },
  { id: 'draw',   icon: '✦', name: 'Wide Hand',         text: 'Draw 1 extra card at the start of every match.' },
  { id: 'shield', icon: '⛨', name: 'Aegis Start',       text: 'Your first card each match enters with Shield.' },
  { id: 'heal',   icon: '✚', name: 'Tide Blessing',     text: 'Heal 2 life whenever the tide flips.' },
];

export const MODES = [
  { id: 'campaign', icon: '♛', name: 'CAMPAIGN',    text: '18 arenas · 3 cups' },
  { id: 'quick',    icon: '⚡', name: 'QUICK DUEL',  text: 'One random captain' },
  { id: 'daily',    icon: '☀', name: 'DAILY TIDE',  text: 'Seeded duel of the day' },
  { id: 'endless',  icon: '≋', name: 'ENDLESS LADDER', text: 'Climb until you sink' },
];
