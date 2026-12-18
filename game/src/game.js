// TIDEFLIP rules engine + AI. Pure state transitions (no DOM), so shot scenes and
// headless playtests can drive the exact same rules the player sees.
import { ARENAS, CARDS, cardById } from './data.js';

let uidSeq = 1;

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(rng, arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildDeck(rng, bias) {
  // 24-card deck: every card once, biased decks swap in extra copies of their lean.
  let ids = CARDS.map((c) => c.id);
  if (bias === 'sun' || bias === 'moon') {
    const lean = CARDS.filter((c) => c.lean === bias).map((c) => c.id);
    const other = CARDS.filter((c) => c.lean !== bias).map((c) => c.id);
    ids = [...lean, ...lean.slice(0, 6), ...other.slice(0, 6)];
  }
  return shuffle(rng, ids);
}

export function faceData(inst) {
  const card = cardById(inst.cardId);
  return { card, face: card[inst.face], other: card[inst.face === 'sun' ? 'moon' : 'sun'] };
}

export function powerOf(state, inst, side) {
  const { face } = faceData(inst);
  let p = face.power + (inst.bonus || 0);
  if (side === 'player') {
    if (inst.face === 'sun') p += state.upgrades.sun || 0;
    if (inst.face === 'moon') p += state.upgrades.moon || 0;
  } else {
    p += state.arena.enemyPower || 0;
  }
  if (inst.face === 'sun' && state.arena.sunPower) p += state.arena.sunPower;
  return Math.max(0, p);
}

function newInst(state, cardId) {
  const card = cardById(cardId);
  const face = state.tideFace;
  return { uid: uidSeq++, cardId, face, hp: card[face].power, shieldUp: card[face].ability === 'shield', bonus: 0 };
}

export function createMatch({ mode = 'campaign', arenaIdx = 0, seed = 1, upgrades = {}, endlessLevel = 1 } = {}) {
  const rng = makeRng(seed);
  let arena = { ...ARENAS[arenaIdx % ARENAS.length] };
  if (mode === 'endless') {
    arena = { ...arena, name: `Ladder Rung ${endlessLevel}`, oppLife: 24 + endlessLevel * 3,
      skill: Math.min(5, 1 + Math.floor(endlessLevel / 2)),
      flipEvery: endlessLevel >= 4 ? 2 : 3,
      twist: `Endless rung ${endlessLevel}: captain life ${24 + endlessLevel * 3}.` };
  }
  if (mode === 'daily') arena = { ...arena, name: `Daily Tide · ${arena.name}` };

  const state = {
    mode, arenaIdx, arena, seed, rng, upgrades, endlessLevel,
    turn: 1, phase: 'player', over: null,
    tideFace: arena.startMoon ? 'moon' : 'sun',
    tide: arena.startTide || 0, flipEvery: arena.flipEvery || 3,
    player: { life: 30 + 4 * (upgrades.life || 0), maxLife: 30 + 4 * (upgrades.life || 0),
      energy: 3 + (arena.bonusEnergy || 0) + (upgrades.energy || 0),
      maxEnergy: 3 + (arena.bonusEnergy || 0) + (upgrades.energy || 0),
      flips: 2 + (upgrades.flip || 0), hand: [], deck: [], fatigue: 0 },
    enemy: { life: arena.oppLife, maxLife: arena.oppLife, energy: 3, maxEnergy: 3,
      flips: arena.enemyFlips ?? 1, hand: [], deck: [], fatigue: 0 },
    lanes: [0, 1, 2].map(() => ({ player: [], enemy: [] })),
    log: [], banner: '', selected: -1, laneCursor: 1,
    stats: { played: 0, flips: 0, tideFlips: 0, damage: 0, kills: 0, lost: 0, turns: 1 },
    firstCardShield: !!(upgrades.shield),
  };
  state.player.deck = buildDeck(rng, 'mix');
  state.enemy.deck = buildDeck(rng, arena.bias || 'mix');
  drawCards(state, 'player', 5 + (upgrades.draw || 0));
  drawCards(state, 'enemy', 5 + (arena.enemyDraw || 0));
  log(state, `⚔ ${arena.captain} awaits at ${arena.name}. ${arena.twist}`);
  log(state, state.tideFace === 'sun' ? '☀ The tide is SUN-side. Cards show their Sun faces.' : '☾ Eclipsed start! Cards show their Moon faces.');
  log(state, 'Cards attack starting the turn after they are played — play the weak face, flip into the strong one!');
  state.banner = 'YOUR TURN';
  return state;
}

export function log(state, msg) {
  state.log.push(msg);
  if (state.log.length > 40) state.log.splice(0, state.log.length - 40);
}

export function drawCards(state, side, n) {
  const p = state[side];
  for (let i = 0; i < n; i++) {
    if (p.deck.length === 0) {
      p.fatigue += 1;
      p.life -= 2;
      log(state, `${side === 'player' ? 'You' : state.arena.captain} draw from an empty deck — fatigue −2 life!`);
      checkOver(state);
      continue;
    }
    if (p.hand.length >= 8) { log(state, `${side === 'player' ? 'Your' : 'Enemy'} hand is full — a card washes away.`); p.deck.pop(); continue; }
    p.hand.push(newInst(state, p.deck.pop()));
  }
}

function flipInst(state, inst) {
  const card = cardById(inst.cardId);
  const oldPower = card[inst.face].power;
  inst.face = inst.face === 'sun' ? 'moon' : 'sun';
  const newPower = card[inst.face].power;
  inst.hp = Math.max(1, inst.hp + (newPower - oldPower));
  if (card[inst.face].ability === 'shield') inst.shieldUp = true;
}

export function flipAll(state, reason) {
  state.tideFace = state.tideFace === 'sun' ? 'moon' : 'sun';
  for (const side of ['player', 'enemy']) {
    for (const inst of state[side].hand) flipInst(state, inst);
  }
  for (const lane of state.lanes) {
    for (const inst of [...lane.player, ...lane.enemy]) flipInst(state, inst);
  }
  state.stats.flips += 1;
  const icon = state.tideFace === 'sun' ? '☀' : '☾';
  log(state, `${icon} TIDEFLIP! ${reason} Every card turns to its ${state.tideFace === 'sun' ? 'Sun' : 'Moon'} face!`);
  if (state.arena.poison) {
    state.player.life -= 1; state.enemy.life -= 1;
    log(state, '✿ Poison tide: both heroes take 1.');
  }
  if (state.arena.storm) {
    const all = state.lanes.flatMap((l) => [...l.player.map((i) => [i, 'player']), ...l.enemy.map((i) => [i, 'enemy'])]);
    if (all.length) {
      const [inst] = all[Math.floor(state.rng() * all.length)];
      damageCard(state, inst, 2, 'storm');
      log(state, `☄ Storm strikes ${faceData(inst).face.name} for 2!`);
    }
  }
  if (state.upgrades.heal) {
    state.player.life = Math.min(state.player.maxLife, state.player.life + 2 * state.upgrades.heal);
  }
  cleanup(state);
  checkOver(state);
}

export function manualFlip(state, side = 'player') {
  const p = state[side];
  if (state.over || p.flips <= 0) return false;
  p.flips -= 1;
  // Manual flip turns only your own hand + your board cards — your timing weapon.
  for (const inst of p.hand) flipInst(state, inst);
  for (const lane of state.lanes) for (const inst of lane[side]) flipInst(state, inst);
  state.stats.flips += 1;
  log(state, side === 'player'
    ? `⇋ You spend a Flip charge — your cards turn over! (${p.flips} left)`
    : `⇋ ${state.arena.captain} flips their own cards!`);
  return true;
}

function damageCard(state, inst, amount, source) {
  if (amount <= 0) return 0;
  if (inst.shieldUp && source !== 'storm') {
    inst.shieldUp = false;
    log(state, `⛨ ${faceData(inst).face.name}'s shield absorbs the hit!`);
    return 0;
  }
  inst.hp -= amount;
  return amount;
}

function cleanup(state) {
  for (const lane of state.lanes) {
    for (const side of ['player', 'enemy']) {
      const dead = lane[side].filter((i) => i.hp <= 0);
      for (const d of dead) {
        log(state, `✝ ${faceData(d).face.name} sinks beneath the tide.`);
        if (side === 'enemy') state.stats.kills += 1; else state.stats.lost += 1;
      }
      lane[side] = lane[side].filter((i) => i.hp > 0);
    }
  }
}

function checkOver(state) {
  if (state.over) return;
  if (state.enemy.life <= 0 && state.player.life > 0) state.over = 'win';
  else if (state.player.life <= 0 && state.enemy.life > 0) state.over = 'loss';
  else if (state.player.life <= 0 && state.enemy.life <= 0) state.over = state.player.life >= state.enemy.life ? 'win' : 'loss';
  if (state.over) {
    state.phase = 'over';
    log(state, state.over === 'win' ? '♛ Victory! The tide is yours.' : '☾ Defeat. The tide takes this one.');
  }
}

export function canPlay(state, handIdx, laneIdx) {
  if (state.over || state.phase !== 'player') return false;
  const inst = state.player.hand[handIdx];
  if (!inst) return false;
  if (faceData(inst).face.cost > state.player.energy) return false;
  if (state.lanes[laneIdx].player.length >= 3) return false;
  return true;
}

export function playCard(state, side, handIdx, laneIdx) {
  const p = state[side];
  const inst = p.hand[handIdx];
  if (!inst) return false;
  const { face } = faceData(inst);
  if (face.cost > p.energy || state.lanes[laneIdx][side].length >= 3) return false;
  p.energy -= face.cost;
  p.hand.splice(handIdx, 1);
  inst.hp = face.power;
  inst.shieldUp = face.ability === 'shield' || (side === 'player' && state.firstCardShield);
  if (side === 'player') { state.firstCardShield = false; state.stats.played += 1; }
  inst.sick = true; // summoning sickness: a card attacks starting next turn, so flip timing matters
  state.lanes[laneIdx][side].push(inst);
  const who = side === 'player' ? 'You play' : `${state.arena.captain} plays`;
  log(state, `${inst.face === 'sun' ? '☀' : '☾'} ${who} ${face.name} (⚔${powerOf(state, inst, side)}) in lane ${laneIdx + 1}.`);

  // On-play abilities
  const foe = side === 'player' ? 'enemy' : 'player';
  switch (face.ability) {
    case 'draw': drawCards(state, side, 1); log(state, `✦ ${face.name} draws a card.`); break;
    case 'heal':
      p.life = Math.min(p.maxLife, p.life + 3);
      log(state, `✚ ${face.name} heals ${side === 'player' ? 'you' : 'the captain'} for 3.`); break;
    case 'flip':
      for (const e of state.lanes[laneIdx][foe]) flipInst(state, e);
      if (state.lanes[laneIdx][foe].length) log(state, `⇋ ${face.name} flips the enemy cards in lane ${laneIdx + 1}!`);
      break;
    case 'tide':
      state.tide += 1;
      log(state, `〜 ${face.name} charges the tide (${Math.min(state.tide, state.flipEvery)}/${state.flipEvery}).`);
      if (state.tide >= state.flipEvery) { state.tide = 0; state.stats.tideFlips += 1; flipAll(state, 'The meter crests early!'); }
      break;
    case 'rally':
      for (const a of state.lanes[laneIdx][side]) if (a !== inst) a.bonus += 1;
      log(state, `⚑ ${face.name} rallies its lane (+1 power).`); break;
    case 'surge': p.energy += 1; log(state, `⚡ ${face.name} surges: +1 energy.`); break;
    default: break;
  }
  cleanup(state);
  checkOver(state);
  return true;
}

function attackPhase(state, side) {
  const foe = side === 'player' ? 'enemy' : 'player';
  for (let li = 0; li < 3; li++) {
    for (const inst of [...state.lanes[li][side]]) {
      if (state.over) return;
      if (inst.hp <= 0 || inst.sick) continue;
      const { face } = faceData(inst);
      let dmg = powerOf(state, inst, side);
      if (dmg <= 0) continue;
      // Splash first: neighbouring lanes' front cards take 1.
      if (face.ability === 'splash') {
        for (const adj of [li - 1, li + 1]) {
          const target = state.lanes[adj]?.[foe][0];
          if (target) { damageCard(state, target, 1, 'splash'); log(state, `≋ ${face.name} splashes ${faceData(target).face.name} for 1.`); }
        }
        cleanup(state);
      }
      // Main hit walks through the lane's defenders, overflow reaches the hero.
      let guard = 0;
      while (dmg > 0 && guard++ < 6) {
        const target = state.lanes[li][foe][0];
        if (!target) {
          let heroDmg = face.ability === 'pierce' ? dmg * 2 : dmg;
          state[foe].life -= heroDmg;
          if (side === 'player') state.stats.damage += heroDmg;
          log(state, `➤ ${face.name} strikes ${foe === 'enemy' ? state.arena.captain : 'you'} for ${heroDmg}! (${Math.max(0, state[foe].life)} life left)`);
          if (face.ability === 'drain') {
            state[side].life = Math.min(state[side].maxLife, state[side].life + heroDmg);
            log(state, `♥ ${face.name} drains ${heroDmg} life back.`);
          }
          dmg = 0;
        } else {
          const before = target.hp;
          const dealt = damageCard(state, target, dmg, 'attack');
          if (dealt > 0) log(state, `⚔ ${face.name} hits ${faceData(target).face.name} for ${dealt}.`);
          if (faceData(target).face.ability === 'thorns' && dealt > 0) {
            damageCard(state, inst, 2, 'thorns');
            log(state, `✿ Thorns bite ${face.name} for 2.`);
          }
          dmg = dealt === 0 ? 0 : Math.max(0, dmg - before);
          cleanup(state);
          if (target.hp > 0) dmg = 0;
        }
      }
      cleanup(state);
      checkOver(state);
    }
  }
}

function clearSickness(state, side) {
  for (const lane of state.lanes) for (const inst of lane[side]) inst.sick = false;
}

function advanceTide(state) {
  state.tide += 1;
  if (state.tide >= state.flipEvery) {
    state.tide = 0;
    state.stats.tideFlips += 1;
    flipAll(state, 'The tide meter crests!');
    return true;
  }
  log(state, `〜 Tide rises: ${state.tide}/${state.flipEvery}. ${state.flipEvery - state.tide === 1 ? 'It flips NEXT turn — plan your faces!' : ''}`);
  return false;
}

function aiTakeTurn(state) {
  const ai = state.enemy;
  // Flip if it clearly improves hand + board power.
  if (ai.flips > 0) {
    const mine = [...ai.hand, ...state.lanes.flatMap((l) => l.enemy)];
    const now = mine.reduce((s, i) => s + powerOf(state, i, 'enemy'), 0);
    const flipped = mine.reduce((s, i) => {
      const c = cardById(i.cardId);
      return s + c[i.face === 'sun' ? 'moon' : 'sun'].power;
    }, 0);
    if (flipped >= now + 3) manualFlip(state, 'enemy');
  }
  let guard = 0;
  while (guard++ < 8 && !state.over) {
    const options = ai.hand
      .map((inst, idx) => ({ inst, idx, face: faceData(inst).face }))
      .filter((o) => o.face.cost <= ai.energy)
      .sort((a, b) => (b.face.power / Math.max(1, b.face.cost)) - (a.face.power / Math.max(1, a.face.cost)) || b.face.power - a.face.power);
    if (!options.length) break;
    const pick = state.arena.skill >= 3 ? options[0] : options[Math.floor(state.rng() * Math.min(2, options.length))];
    // Lane choice: weakest player defence, prefer lanes where we already press.
    let bestLane = -1; let bestScore = -Infinity;
    for (let li = 0; li < 3; li++) {
      if (state.lanes[li].enemy.length >= 3) continue;
      const defence = state.lanes[li].player.reduce((s, i) => s + i.hp, 0);
      const pressure = state.lanes[li].enemy.reduce((s, i) => s + powerOf(state, i, 'enemy'), 0);
      const score = pressure * 1.2 - defence + state.rng() * (state.arena.skill >= 4 ? 0.5 : 2);
      if (score > bestScore) { bestScore = score; bestLane = li; }
    }
    if (bestLane < 0) break;
    if (!playCard(state, 'enemy', pick.idx, bestLane)) break;
  }
}

/** End the player's turn: your board attacks, tide advances, captain plays + attacks, new round. */
export function endTurn(state) {
  if (state.over || state.phase !== 'player') return;
  state.selected = -1;
  log(state, '— Your cards attack! —');
  attackPhase(state, 'player');
  clearSickness(state, 'player');
  if (state.over) return;
  advanceTide(state);
  if (state.over) return;

  state.phase = 'enemy';
  state.banner = `${state.arena.captain.toUpperCase()}'S TURN`;
  state.enemy.maxEnergy = Math.min(8, state.enemy.maxEnergy + (state.turn > 1 ? 1 : 0));
  state.enemy.energy = state.enemy.maxEnergy;
  drawCards(state, 'enemy', 1);
  aiTakeTurn(state);
  if (state.over) return;
  log(state, `— ${state.arena.captain}'s cards attack! —`);
  attackPhase(state, 'enemy');
  clearSickness(state, 'enemy');
  if (state.over) return;
  advanceTide(state);
  if (state.over) return;

  state.turn += 1;
  state.stats.turns = state.turn;
  state.phase = 'player';
  log(state, 'Cards attack starting the turn after they are played — play the weak face, flip into the strong one!');
  state.banner = 'YOUR TURN';
  state.player.maxEnergy = Math.min(8, state.player.maxEnergy + 1);
  state.player.energy = state.player.maxEnergy;
  drawCards(state, 'player', 1);
  // Shields refresh at the start of your turn.
  for (const lane of state.lanes) {
    for (const inst of lane.player) if (faceData(inst).face.ability === 'shield') inst.shieldUp = true;
  }
  log(state, `☀ Round ${state.turn}. Energy ${state.player.energy}. Tide ${state.tide}/${state.flipEvery}.`);
  checkOver(state);
}

/** Stars for a campaign win: 1 for winning, +1 healthy, +1 fast. */
export function starsFor(state) {
  if (state.over !== 'win') return 0;
  let s = 1;
  if (state.player.life >= Math.ceil(state.player.maxLife * 0.5)) s += 1;
  if (state.turn <= 8) s += 1;
  return s;
}
