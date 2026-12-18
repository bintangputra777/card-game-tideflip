// TIDEFLIP entry point: screen flow, progress persistence, actions, shot scenes.
import { ARENAS, UPGRADES, cardById } from './data.js';
import { createMatch, playCard, manualFlip, endTurn, canPlay, starsFor, makeRng } from './game.js';
import { render } from './render.js';
import { bindKeyboard } from './input.js';
import { sfx, setMuted, isMuted } from './audio.js';

const SAVE_KEY = 'tideflip-progress-v1';
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const shotSeed = Number(params.get('seed') || 1);

function freshProgress() {
  return { unlocked: 1, stars: Array(18).fill(0), upgrades: {}, medals: 0, endlessBest: 0, dailyWon: '' };
}
function loadProgress() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return freshProgress();
    const p = { ...freshProgress(), ...JSON.parse(raw) };
    if (!Array.isArray(p.stars) || p.stars.length !== 18) p.stars = Array(18).fill(0);
    return p;
  } catch { return freshProgress(); }
}
function saveProgress() {
  if (shot) return; // screenshot scenes never touch the player's save
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(app.progress)); } catch { /* private mode */ }
}

const app = {
  screen: 'title',
  progress: loadProgress(),
  match: null,
  galleryFace: 'sun',
  upgradeChoices: [],
  starsEarned: 0,
  banner: '',
  flipping: false,
  muted: false,
  rewarded: false,
};

const root = document.getElementById('app');
const status = document.getElementById('status');

function draw() {
  root.innerHTML = render(app);
  const logEl = document.getElementById('log');
  if (logEl) logEl.scrollTop = logEl.scrollHeight;
  if (app.match) {
    status.textContent = `${app.match.arena.name}. Your life ${app.match.player.life}, captain life ${app.match.enemy.life}. Tide ${app.match.tide}/${app.match.flipEvery}, ${app.match.tideFace} face.`;
  }
}

function flashBanner(text, ms = 1100) {
  app.banner = text;
  draw();
  setTimeout(() => { if (app.banner === text) { app.banner = ''; draw(); } }, ms);
}

function startMatch(mode, arenaIdx, seed, endlessLevel = 1) {
  app.match = createMatch({ mode, arenaIdx, seed, upgrades: app.progress.upgrades, endlessLevel });
  app.screen = 'match';
  app.rewarded = false;
  app.banner = '';
  draw();
  flashBanner(`${app.match.arena.name.toUpperCase()} — YOUR TURN`, 1200);
}

function dailySeed() {
  const d = new Date();
  const key = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  let h = 2166136261;
  for (const ch of key) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return { seed: h >>> 0, key };
}

function finishIfOver() {
  const s = app.match;
  if (!s || !s.over || app.rewarded) return false;
  app.rewarded = true;
  if (s.over === 'win') {
    sfx.win();
    app.starsEarned = starsFor(s);
    const rng = makeRng((Date.now() % 100000) + s.turn * 7);
    const pool = [...UPGRADES];
    app.upgradeChoices = [];
    for (let i = 0; i < 3 && pool.length; i++) {
      app.upgradeChoices.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
    }
    app.progress.medals += 1;
    if (s.mode === 'campaign') {
      app.progress.stars[s.arenaIdx] = Math.max(app.progress.stars[s.arenaIdx], app.starsEarned);
      app.progress.unlocked = Math.min(18, Math.max(app.progress.unlocked, s.arenaIdx + 2));
    }
    if (s.mode === 'endless') app.progress.endlessBest = Math.max(app.progress.endlessBest, s.endlessLevel);
    if (s.mode === 'daily') app.progress.dailyWon = dailySeed().key;
    saveProgress();
  } else {
    sfx.lose();
    if (s.mode === 'endless') {
      app.progress.endlessBest = Math.max(app.progress.endlessBest, s.endlessLevel - 1);
      saveProgress();
    }
  }
  flashBanner(s.over === 'win' ? '♛ VICTORY!' : '☾ DEFEAT', 1000);
  setTimeout(() => { app.screen = s.over === 'win' ? 'win' : 'loss'; app.banner = ''; draw(); }, 1050);
  return true;
}

function afterAction(flipsBefore) {
  const s = app.match;
  if (s && s.stats.flips > flipsBefore) {
    app.flipping = true;
    sfx.flip();
    draw();
    setTimeout(() => { app.flipping = false; draw(); }, 600);
  } else {
    draw();
  }
  finishIfOver();
}

const actions = {
  title() { app.screen = 'title'; sfx.click(); draw(); },
  map() { app.screen = 'map'; sfx.click(); draw(); },
  cards() { app.screen = 'cards'; sfx.click(); draw(); },
  'gallery-flip'() {
    app.galleryFace = app.galleryFace === 'sun' ? 'moon' : 'sun';
    sfx.flip(); draw();
  },
  mode(el) {
    const mode = el.dataset.mode;
    sfx.select();
    if (mode === 'campaign') { app.screen = 'map'; draw(); return; }
    if (mode === 'quick') {
      const idx = Math.floor(Math.random() * Math.max(1, app.progress.unlocked));
      startMatch('quick', idx, (Date.now() % 1000000) + 1);
      return;
    }
    if (mode === 'daily') {
      const { seed } = dailySeed();
      startMatch('daily', seed % 18, seed);
      return;
    }
    if (mode === 'endless') {
      startMatch('endless', 0, (Date.now() % 1000000) + 3, 1);
    }
  },
  arena(el) {
    const idx = Number(el.dataset.idx);
    sfx.select();
    startMatch('campaign', idx, (Date.now() % 1000000) + idx * 131);
  },
  hand(el) {
    const s = app.match;
    if (!s || s.phase !== 'player' || s.over) return;
    const idx = Number(el.dataset.idx);
    s.selected = s.selected === idx ? -1 : idx;
    sfx.select(); draw();
  },
  lane(el) {
    const s = app.match;
    if (!s || s.phase !== 'player' || s.over) return;
    const lane = Number(el.dataset.lane);
    s.laneCursor = lane;
    if (s.selected < 0) { draw(); return; }
    if (!canPlay(s, s.selected, lane)) { sfx.error(); flashBanner('CANNOT PLAY THERE', 700); return; }
    const flipsBefore = s.stats.flips;
    playCard(s, 'player', s.selected, lane);
    s.selected = -1;
    sfx.play();
    afterAction(flipsBefore);
  },
  flip() {
    const s = app.match;
    if (!s || s.phase !== 'player' || s.over) return;
    if (manualFlip(s, 'player')) {
      app.flipping = true; sfx.flip(); draw();
      setTimeout(() => { app.flipping = false; draw(); }, 600);
    } else sfx.error();
  },
  end() {
    const s = app.match;
    if (!s || s.phase !== 'player' || s.over) return;
    const flipsBefore = s.stats.flips;
    const lifeBefore = s.player.life;
    endTurn(s);
    if (s.player.life < lifeBefore) sfx.heroHit(); else sfx.turn();
    afterAction(flipsBefore);
    if (!s.over && app.screen === 'match') flashBanner(`ROUND ${s.turn} — YOUR TURN`, 800);
  },
  upgrade(el) {
    const id = el.dataset.id;
    app.progress.upgrades[id] = (app.progress.upgrades[id] || 0) + 1;
    saveProgress();
    sfx.upgrade();
    app.screen = 'map';
    draw();
  },
  'next-arena'() {
    const idx = Math.min(17, (app.match?.arenaIdx ?? 0) + 1);
    startMatch('campaign', idx, (Date.now() % 1000000) + idx * 17);
  },
  'next-endless'() {
    const level = (app.match?.endlessLevel ?? 1) + 1;
    startMatch('endless', (level * 5) % 18, (Date.now() % 1000000) + level, level);
  },
  rematch() {
    const s = app.match;
    if (!s) return;
    startMatch(s.mode, s.arenaIdx, (Date.now() % 1000000) + 9, s.endlessLevel);
  },
};

root.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const fn = actions[el.dataset.action];
  if (fn) fn(el);
});

bindKeyboard({
  selectCard(i) {
    const s = app.match;
    if (app.screen !== 'match' || !s || i >= s.player.hand.length) return;
    s.selected = s.selected === i ? -1 : i;
    sfx.select(); draw();
  },
  moveLane(d) {
    const s = app.match;
    if (app.screen !== 'match' || !s) return;
    s.laneCursor = (s.laneCursor + d + 3) % 3;
    sfx.click(); draw();
  },
  confirmLane() {
    if (app.screen !== 'match') return;
    actions.lane({ dataset: { lane: String(app.match.laneCursor) } });
  },
  flip() { if (app.screen === 'match') actions.flip(); },
  endTurn() { if (app.screen === 'match') actions.end(); },
  escape() {
    if (app.screen === 'match' || app.screen === 'cards' || app.screen === 'win' || app.screen === 'loss') actions.map();
    else if (app.screen === 'map') actions.title();
  },
  mute() {
    app.muted = !isMuted();
    setMuted(app.muted);
    draw();
  },
});

// ---------- deterministic screenshot scenes (?shot=title|play|win|loss&seed=1) ----------
function inst(cardId, face, hp = null, shieldUp = false) {
  const card = cardById(cardId);
  return { uid: Math.floor(Math.random() * 1e9), cardId, face, hp: hp ?? card[face].power, shieldUp, bonus: 0 };
}

function stageShot(name) {
  app.progress = {
    unlocked: 12, medals: 9, endlessBest: 6, dailyWon: '',
    stars: [3, 3, 2, 3, 2, 3, 2, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    upgrades: { flip: 1, sun: 1, life: 1 },
  };
  if (name === 'title') { app.screen = 'title'; return; }

  if (name === 'play') {
    const s = createMatch({ mode: 'campaign', arenaIdx: 9, seed: shotSeed, upgrades: app.progress.upgrades });
    s.turn = 6; s.stats.turns = 6;
    s.tideFace = 'moon'; s.tide = 2; s.flipEvery = 3;
    s.player.life = 24; s.enemy.life = 17;
    s.player.energy = 4; s.player.maxEnergy = 6; s.player.flips = 3;
    s.enemy.flips = 2;
    s.player.hand = [inst('phoenix', 'moon'), inst('sunarcher', 'moon'), inst('solqueen', 'moon'),
      inst('marigold', 'moon'), inst('comet', 'moon')];
    s.enemy.hand = [inst('owl', 'moon'), inst('kraken', 'moon'), inst('vampire', 'moon'), inst('moonfox', 'moon')];
    s.lanes = [
      { enemy: [inst('ghostship', 'moon', 5), inst('tidewolf', 'moon')], player: [inst('dawnknight', 'moon'), inst('solarfox', 'moon', 2)] },
      { enemy: [inst('eclipse', 'moon', 8)], player: [inst('goldturtle', 'moon', 4, true), inst('flarewitch', 'moon')] },
      { enemy: [inst('starwitch', 'moon'), inst('moonsquid', 'moon', 3)], player: [inst('lionbanner', 'moon')] },
    ];
    s.player.deck = s.player.deck.slice(0, 11);
    s.enemy.deck = s.enemy.deck.slice(0, 9);
    s.selected = 2; s.laneCursor = 1;
    s.log = [
      '☾ TIDEFLIP! Every card turned to its Moon face!',
      '☾ The Twins play Star Witch (⚔6) in lane 3.',
      '➤ Ghost Ship strikes you for 4! (24 life left)',
      '✦ Night Owl draws a card for the captain.',
      '☾ You play Pearl Turtle (⚔5) in lane 2. ✚ heals you for 3.',
      '⚔ Ash Witch hits Total Eclipse for 3.',
      '〜 Tide rises: 2/3. It flips NEXT turn — plan your faces!',
      '☀ Sol, Eclipsed is selected: flip her to ⚔9 Sol, Tide Queen!',
    ];
    s.stats = { played: 9, flips: 3, tideFlips: 2, damage: 13, kills: 4, lost: 3, turns: 6 };
    app.match = s;
    app.screen = 'match';
    return;
  }

  if (name === 'win') {
    const s = createMatch({ mode: 'campaign', arenaIdx: 5, seed: shotSeed, upgrades: app.progress.upgrades });
    s.over = 'win'; s.phase = 'over'; s.turn = 7;
    s.player.life = 21; s.enemy.life = 0;
    s.stats = { played: 11, flips: 4, tideFlips: 3, damage: 34, kills: 8, lost: 2, turns: 7 };
    app.progress.stars = [3, 3, 2, 3, 2, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    app.progress.unlocked = 7; app.progress.medals = 6;
    app.match = s;
    app.starsEarned = 3;
    app.upgradeChoices = UPGRADES.filter((u) => ['flip', 'moon', 'energy'].includes(u.id));
    app.screen = 'win';
    return;
  }

  // loss
  const s = createMatch({ mode: 'campaign', arenaIdx: 11, seed: shotSeed, upgrades: app.progress.upgrades });
  s.over = 'loss'; s.phase = 'over'; s.turn = 9;
  s.player.life = 0; s.enemy.life = 9; s.tideFace = 'moon';
  s.player.hand = [inst('phoenix', 'moon'), inst('dawnherald', 'moon')];
  s.lanes = [
    { enemy: [inst('eclipse', 'moon')], player: [inst('dawnknight', 'moon', 1)] },
    { enemy: [inst('kraken', 'moon')], player: [inst('goldturtle', 'moon', 2, true)] },
    { enemy: [], player: [inst('solarfox', 'moon')] },
  ];
  s.stats = { played: 13, flips: 6, tideFlips: 4, damage: 29, kills: 7, lost: 9, turns: 9 };
  app.match = s;
  app.screen = 'loss';
}

if (shot) stageShot(shot);
draw();

// Debug / playtest hook (also lets headless checks drive a real match).
window.__tideflip = {
  app, actions, startMatch,
  state: () => app.match && {
    screen: app.screen, over: app.match.over, turn: app.match.turn,
    playerLife: app.match.player.life, enemyLife: app.match.enemy.life,
    hand: app.match.player.hand.length, tide: app.match.tide, tideFace: app.match.tideFace,
  },
};
