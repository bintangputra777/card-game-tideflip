// TIDEFLIP rendering: DOM/CSS cards with big readable numbers over a layered
// sun-and-moon seascape. Screens: title, map (18 arenas / 3 cups), card gallery,
// match (3 lanes), win (trophy + upgrade choice), loss (captain + recap).
import { ARENAS, CARDS, CUPS, MODES, UPGRADES, ABILITIES } from './data.js';
import { faceData, powerOf } from './game.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const RARITY = { common: '★', rare: '★★', epic: '★★★', legendary: '★★★★' };

export function backdrop() {
  return `
  <div class="sunmoon sun"></div><div class="sunmoon moon"></div>
  <svg class="mountains" viewBox="0 0 1440 320" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0,320 L180,120 L330,230 L520,60 L700,210 L900,90 L1080,240 L1260,110 L1440,250 L1440,320 Z" fill="#123a6e"/>
    <path d="M0,320 L240,190 L430,280 L640,150 L860,270 L1090,170 L1300,280 L1440,210 L1440,320 Z" fill="#0d2c55"/>
  </svg>
  <svg class="waves" viewBox="0 0 1440 300" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0,90 Q180,40 360,90 T720,90 T1080,90 T1440,90 L1440,300 L0,300 Z" fill="#1b6ca8" opacity=".55"/>
    <path d="M0,150 Q180,100 360,150 T720,150 T1080,150 T1440,150 L1440,300 L0,300 Z" fill="#155a8f" opacity=".65"/>
    <path d="M0,215 Q180,170 360,215 T720,215 T1080,215 T1440,215 L1440,300 L0,300 Z" fill="#0e4470" opacity=".8"/>
  </svg>`;
}

export function cardHTML(inst, opts = {}) {
  const { card, face, other } = faceData(inst);
  const size = opts.size || 'hand';
  const power = opts.state && opts.side ? powerOf(opts.state, inst, opts.side) : face.power;
  const hue = card.hue;
  const bg = inst.face === 'sun'
    ? `linear-gradient(165deg, hsl(${hue} 95% 68%), hsl(${hue + 18} 92% 48%) 55%, hsl(${hue - 12} 85% 36%))`
    : `linear-gradient(165deg, hsl(${hue} 72% 52%), hsl(${hue + 24} 68% 34%) 55%, hsl(${hue - 18} 75% 20%))`;
  const maxHp = Math.max(face.power, inst.hp);
  const hpPct = Math.max(0, Math.min(100, (inst.hp / maxHp) * 100));
  const ability = ABILITIES[face.ability];
  const classes = ['card', size, inst.face,
    opts.selected ? 'selected' : '',
    opts.unaffordable ? 'unaffordable' : '',
    opts.flipping ? 'flipping' : '',
    opts.bob ? 'bob' : ''].join(' ');
  const style = `background:${bg};${opts.style || ''}`;
  return `<div class="${classes}" style="${style}" ${opts.attrs || ''} title="${esc(face.name)} — ${esc(ability.text)} Flips to ${esc(other.name)} (⚔${other.power}).">
    <div class="art"><div class="rays"></div><div class="glyph">${card.glyph}</div></div>
    <div class="name">${esc(face.name)}</div>
    <div class="cost">${face.cost}</div>
    <div class="facebadge">${inst.face === 'sun' ? '☀' : '☾'}</div>
    ${inst.shieldUp ? '<div class="shieldtag">⛨</div>' : ''}
    <div class="rarity" style="color:${card.rarity === 'legendary' ? '#ffd43b' : card.rarity === 'epic' ? '#e599f7' : card.rarity === 'rare' ? '#74c0fc' : '#e9ecef'}">${RARITY[card.rarity]}</div>
    <div class="power">${power}</div>
    <div class="ability">${ability.icon} ${esc(ability.label)}${opts.showHp ? ` · ♥${inst.hp}` : ''}</div>
    ${opts.showHp ? `<div class="hpbar"><div class="hpfill" style="width:${hpPct}%"></div></div>` : ''}
    <div class="flipstrip">⇋ ${inst.face === 'sun' ? '☾' : '☀'} ${esc(other.name)} ⚔${other.power}</div>
  </div>`;
}

function portrait(glyph, hue, size) {
  return `<div class="portrait" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.52)}px;
    background:radial-gradient(circle at 35% 28%, hsl(${hue} 95% 72%), hsl(${hue} 85% 46%) 58%, hsl(${hue - 20} 80% 30%))">${glyph}</div>`;
}

function cupStrip(progress) {
  return `<div class="cupstrip">${CUPS.map((cup, ci) => {
    const arenas = ARENAS.map((a, i) => [a, i]).filter(([a]) => a.cup === ci);
    const dots = arenas.map(([, i]) => (progress.stars[i] > 0 ? '●' : i < progress.unlocked ? '○' : '·')).join('');
    const stars = arenas.reduce((s, [, i]) => s + (progress.stars[i] || 0), 0);
    return `<div class="cupchip"><span style="font-size:20px">${cup.icon}</span> ${cup.name}
      <span class="dots">${dots}</span> <span style="color:#ffd43b">★${stars}/18</span></div>`;
  }).join('')}
  <div class="cupchip">🏅 Medals <span style="color:#ffd43b">${progress.medals}</span></div>
  <div class="cupchip">≋ Endless best <span style="color:#ffd43b">${progress.endlessBest}</span></div></div>`;
}

export function titleScreen(app) {
  const fanIds = ['solqueen', 'kraken', 'phoenix', 'eclipse', 'ghostship', 'sungolem', 'vampire'];
  const fan = fanIds.map((id, i) => {
    const card = CARDS.find((c) => c.id === id);
    const face = i % 2 === 0 ? 'sun' : 'moon';
    const rot = (i - 3) * 7;
    const lift = Math.abs(i - 3) * 10;
    return cardHTML(
      { cardId: id, face, hp: card[face].power, shieldUp: false, bonus: 0 },
      { size: 'big', bob: true, style: `--r:${rot}deg;transform:rotate(${rot}deg) translateY(${lift}px);animation-delay:${i * 0.22}s;z-index:${i === 3 ? 5 : 3 - Math.abs(i - 3)}` },
    );
  }).join('');
  const totalStars = app.progress.stars.reduce((s, n) => s + n, 0);
  return `<div class="screen">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px">
      <div class="panel" style="padding:8px 16px;font-weight:1000;font-size:16px">☀ YOU · ♥30 · ⇋×${2 + (app.progress.upgrades.flip || 0)} flips</div>
      <div class="logo"><div class="tide">TIDEFLIP</div><div class="sub">SUN–MOON CARD DUEL</div></div>
      <div class="panel" style="padding:8px 16px;font-weight:1000;font-size:16px;text-align:right">☾ 18 CAPTAINS · ★${totalStars}/54</div>
    </div>
    <div class="tagline">Every card has <b>two faces</b>. Every few turns the tide <b>FLIPS THEM ALL</b>. Time your plays — or flip them yourself.</div>
    <div class="fan" style="flex:1;align-items:center;padding-top:8px">${fan}</div>
    ${cupStrip(app.progress)}
    <div class="modebar" style="margin-top:12px">
      ${MODES.map((m, i) => `<button class="btn ${i === 0 ? '' : i === 1 ? 'blue' : 'purple'}" data-action="mode" data-mode="${m.id}">${m.icon} ${m.name}<small>${m.text}</small></button>`).join('')}
      <button class="btn blue" data-action="cards">★ CARD GALLERY<small>24 two-faced cards</small></button>
    </div>
    <div class="hintbar" style="margin-top:9px">Click a card, then a lane · <b>1–8</b> select · <b>←→ + Enter</b> lane · <b>F</b> flip · <b>Space</b> end turn · <b>M</b> mute ${app.muted ? '(muted)' : ''}</div>
  </div>`;
}

export function mapScreen(app) {
  const p = app.progress;
  const cols = CUPS.map((cup, ci) => {
    const rows = ARENAS.map((a, i) => [a, i]).filter(([a]) => a.cup === ci).map(([a, i]) => {
      const locked = i >= p.unlocked;
      const stars = p.stars[i] || 0;
      return `<button class="arena" data-action="arena" data-idx="${i}" ${locked ? 'disabled' : ''}>
        ${portrait(locked ? '?' : a.glyph, a.hue, 46)}
        <span><span class="an">${i + 1}. ${esc(a.name)}${a.final ? ' ♛' : ''}</span><br>
        <span class="ac">${locked ? 'Locked — win the arena before it' : `${esc(a.captain)} · ♥${a.oppLife} · ${esc(a.twist)}`}</span></span>
        <span class="stars">${locked ? '🔒' : '★'.repeat(stars) + '☆'.repeat(3 - stars)}</span>
      </button>`;
    }).join('');
    return `<div class="cupcol panel"><h3 style="color:hsl(${cup.hue} 95% 72%)">${cup.icon} ${cup.name}</h3>
      <div class="blurb">${cup.blurb}</div>${rows}</div>`;
  }).join('');
  const owned = UPGRADES.filter((u) => p.upgrades[u.id]).map((u) =>
    `<span class="cupchip">${u.icon} ${u.name} ×${p.upgrades[u.id]}</span>`).join('') ||
    '<span class="cupchip">No upgrades yet — win an arena!</span>';
  return `<div class="screen">
    <div class="headerbar">
      <button class="btn blue" data-action="title">← TITLE</button>
      <h2>♛ CAMPAIGN — 18 ARENAS · 3 CUPS</h2>
      <div class="panel" style="padding:9px 16px;font-weight:1000">★ ${p.stars.reduce((s, n) => s + n, 0)}/54 · 🏅 ${p.medals}</div>
    </div>
    <div class="mapgrid" style="margin-top:12px">${cols}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:11px;align-items:center">
      <span style="font-weight:1000;color:#ffe29a">YOUR UPGRADES:</span>${owned}
    </div>
  </div>`;
}

export function cardsScreen(app) {
  const face = app.galleryFace;
  const cards = CARDS.map((c) => cardHTML(
    { cardId: c.id, face, hp: c[face].power, shieldUp: false, bonus: 0 },
    { size: 'hand', attrs: `data-action="gallery-flip"` },
  )).join('');
  return `<div class="screen">
    <div class="headerbar">
      <button class="btn blue" data-action="title">← TITLE</button>
      <h2>${face === 'sun' ? '☀ SUN FACES' : '☾ MOON FACES'} — 24 CARDS, 48 FACES</h2>
      <button class="btn purple" data-action="gallery-flip">⇋ FLIP ALL</button>
    </div>
    <div class="tagline" style="margin:6px 0 10px">Click any card (or FLIP ALL) to see the other face. The strip at the bottom previews what each card becomes.</div>
    <div class="cardgrid">${cards}</div>
  </div>`;
}

function tideMeter(state) {
  const pct = Math.round((state.tide / state.flipEvery) * 100);
  const left = state.flipEvery - state.tide;
  const note = left === 1 ? '⚠ FLIPS NEXT TURN!' : `${left} turns until the flip`;
  return `<div class="tidemeter ${left === 1 ? 'abouttoflip' : ''}" style="border-radius:16px;padding:8px 10px;background:rgba(0,0,0,.3)">
    <div class="tlabel">〜 TIDE METER 〜</div>
    <div class="tbig">${state.tideFace === 'sun' ? '☀ SUN' : '☾ MOON'} ${state.tide}/${state.flipEvery}</div>
    <div class="tidebar"><div class="tidefill" style="width:${pct}%"></div></div>
    <div class="tnote">${note}</div>
  </div>`;
}

export function matchScreen(app) {
  const s = app.match;
  const a = s.arena;
  const enemyBacks = s.enemy.hand.map((_, i) =>
    `<div class="cardback" style="width:52px;height:74px;font-size:22px;margin-left:${i ? -18 : 0}px;transform:rotate(${(i - 2) * 4}deg)">☀☾</div>`).join('');
  const lanes = s.lanes.map((lane, li) => {
    const targetable = s.selected >= 0 && lane.player.length < 3;
    const row = (side) => lane[side].length
      ? lane[side].map((inst) => cardHTML(inst, { size: 'board', state: s, side, showHp: true, flipping: app.flipping })).join('')
      : '<div class="empty">·</div>';
    return `<div class="lane ${targetable ? 'targetable' : ''} ${s.laneCursor === li ? 'cursor' : ''}" data-action="lane" data-lane="${li}">
      <div class="row">${row('enemy')}</div>
      <div class="vs">LANE ${li + 1}</div>
      <div class="row">${row('player')}</div>
    </div>`;
  }).join('');
  const hand = s.player.hand.map((inst, i) => {
    const { face } = faceData(inst);
    const rot = (i - (s.player.hand.length - 1) / 2) * 4;
    return cardHTML(inst, {
      size: 'hand', state: s, side: 'player', flipping: app.flipping,
      selected: s.selected === i, unaffordable: face.cost > s.player.energy,
      style: `transform:rotate(${rot}deg) translateY(${Math.abs(i - (s.player.hand.length - 1) / 2) * 5}px)`,
      attrs: `data-action="hand" data-idx="${i}"`,
    });
  }).join('');
  const crystals = Array.from({ length: s.player.maxEnergy }, (_, i) =>
    `<span class="crystal ${i < s.player.energy ? '' : 'spent'}">◆</span>`).join('');
  const logLines = s.log.slice(-9).map((l) => `<div>${esc(l)}</div>`).join('');
  return `<div class="screen">
    <div class="topbar">
      <div class="heroplate panel">${portrait(a.glyph, a.hue, 62)}
        <div><div class="hn">${esc(a.captain)}</div><div class="hs">${esc(a.flavor)}</div></div>
        <div class="life">${Math.max(0, s.enemy.life)}</div>
      </div>
      <div class="arenabanner panel"><div class="an">${a.final ? '♛ ' : ''}${esc(a.name.toUpperCase())} · ROUND ${s.turn}</div>
        <div class="at">${esc(a.twist)}</div></div>
      <div class="panel" style="display:flex;align-items:center;gap:12px;padding:8px 14px">
        <div style="display:flex">${enemyBacks || '<span style="font-weight:900">no cards</span>'}</div>
        <div style="text-align:center;font-weight:1000"><div style="font-size:26px">${s.enemy.hand.length}🂠</div>
        <div style="font-size:12px;color:#cfe4ff">deck ${s.enemy.deck.length} · ⇋×${s.enemy.flips}</div></div>
      </div>
    </div>
    <div class="matchgrid">
      <div class="lanes">${lanes}</div>
      <div class="sidepanel panel">
        ${tideMeter(s)}
        <div>
          <div style="text-align:center;font-weight:1000;letter-spacing:.14em;color:#a5d8ff">⚡ ENERGY ${s.player.energy}/${s.player.maxEnergy}</div>
          <div class="energy">${crystals}</div>
        </div>
        <button class="btn purple" data-action="flip" ${s.player.flips <= 0 || s.phase !== 'player' ? 'disabled' : ''}>⇋ FLIP MY CARDS<small>${s.player.flips} charge${s.player.flips === 1 ? '' : 's'} left · key F</small></button>
        <button class="btn" data-action="end" ${s.phase !== 'player' ? 'disabled' : ''}>END TURN ▶<small>your cards attack · Space</small></button>
        <div class="log" id="log">${logLines}</div>
        <button class="btn blue" data-action="map" style="padding:8px 14px;font-size:15px">← MAP / FLEE (Esc)</button>
      </div>
    </div>
    <div class="handrow">
      <div class="heroplate panel">${portrait('☀', 42, 62)}
        <div><div class="hn">You, Tidecaller</div><div class="hs">${s.phase === 'player' ? 'Pick a card, then a lane' : 'Captain is playing…'}</div></div>
        <div class="life">${Math.max(0, s.player.life)}</div>
      </div>
      <div class="hand">${hand || '<div style="font-size:22px;font-weight:1000">Hand empty — end your turn to draw.</div>'}</div>
      <div class="deckpile"><div class="cardback">☀☾</div><div class="dn">DECK ${s.player.deck.length}</div></div>
    </div>
    ${app.banner ? `<div class="banner">${esc(app.banner)}</div>` : ''}
  </div>`;
}

function progressStrip(app, currentIdx) {
  let html = '';
  CUPS.forEach((cup, ci) => {
    html += `<span class="cuplabel">${cup.icon} ${cup.name}</span>`;
    ARENAS.forEach((a, i) => {
      if (a.cup !== ci) return;
      const done = app.progress.stars[i] > 0;
      html += `<span class="dot ${done ? 'done' : ''} ${i === currentIdx ? 'now' : ''}">${done ? '★' : i + 1}</span>`;
    });
  });
  return `<div class="progressstrip">${html}</div>`;
}

function statGrid(s) {
  const stats = [
    [s.stats.turns, 'ROUNDS'], [s.stats.played, 'CARDS PLAYED'], [s.stats.flips, 'TOTAL FLIPS'],
    [s.stats.damage, 'HERO DAMAGE'], [s.stats.kills, 'CARDS SUNK'], [Math.max(0, s.player.life), 'LIFE LEFT'],
  ];
  return `<div class="statgrid">${stats.map(([v, l]) =>
    `<div class="stat panel"><div class="sv">${v}</div><div class="sl">${l}</div></div>`).join('')}</div>`;
}

export function winScreen(app) {
  const s = app.match;
  const a = s.arena;
  const stars = app.starsEarned;
  const choices = app.upgradeChoices.map((u) =>
    `<button class="upgrade" data-action="upgrade" data-id="${u.id}">
      <div class="ui">${u.icon}</div><div class="un">${u.name}</div><div class="ut">${u.text}</div>
      <div style="margin-top:8px;font-weight:1000">CHOOSE ▶</div></button>`).join('');
  return `<div class="screen"><div class="endwrap">
    <div style="display:flex;align-items:center;gap:26px">
      <div class="trophy">${a.final ? '🏆' : '♛'}</div>
      <div>
        <div class="endtitle">VICTORY!</div>
        <div class="tagline">${esc(a.captain)} bows to the tide at <b>${esc(a.name)}</b>${a.final ? ` — ${CUPS[a.cup].name} is YOURS!` : ''}</div>
        <div class="bigstars">${'★'.repeat(stars)}<span class="off">${'★'.repeat(3 - stars)}</span>
          <span style="font-size:24px;letter-spacing:0;color:#ffe29a"> +1 🏅 medal</span></div>
      </div>
      ${portrait(a.glyph, a.hue, 118)}
    </div>
    ${statGrid(s)}
    <div style="font-size:23px;font-weight:1000;color:#ffe29a;text-shadow:0 2px 6px rgba(0,0,0,.6)">✦ CHOOSE 1 UPGRADE — it stays with you forever ✦</div>
    <div class="upgrades">${choices}</div>
    ${progressStrip(app, s.arenaIdx)}
    <div style="display:flex;gap:14px">
      <button class="btn blue" data-action="map">🗺 ARENA MAP</button>
      ${s.mode === 'endless'
        ? `<button class="btn" data-action="next-endless">≋ CLIMB TO RUNG ${s.endlessLevel + 1} ▶</button>`
        : `<button class="btn" data-action="next-arena">NEXT ARENA ▶</button>`}
    </div>
  </div></div>`;
}

export function lossScreen(app) {
  const s = app.match;
  const a = s.arena;
  const survivors = [...s.lanes.flatMap((l) => l.player), ...s.player.hand].slice(0, 5)
    .map((inst) => cardHTML(inst, { size: 'board', state: s, side: 'player', showHp: true })).join('');
  return `<div class="screen"><div class="endwrap">
    <div style="display:flex;align-items:center;gap:28px">
      ${portrait(a.glyph, a.hue, 168)}
      <div>
        <div class="endtitle loss">DEFEAT</div>
        <div class="tagline"><b>${esc(a.captain)}</b> holds ${esc(a.name)} — this time.<br>
        “${s.tideFace === 'sun' ? 'The sun set on you, Tidecaller.' : 'The moon keeps what it catches.'}”</div>
        <div style="font-size:21px;font-weight:1000;margin-top:8px">Captain life left: <span style="color:#ff8787;font-size:34px">${Math.max(0, s.enemy.life)}</span>
          · Tide flips endured: <span style="color:#ffd43b;font-size:34px">${s.stats.tideFlips}</span></div>
      </div>
      <div class="trophy" style="font-size:88px">☾</div>
    </div>
    ${statGrid(s)}
    ${survivors ? `<div style="font-weight:1000;color:#cfe4ff">YOUR SURVIVING CARDS</div><div style="display:flex;gap:10px">${survivors}</div>` : ''}
    ${progressStrip(app, s.arenaIdx)}
    <div style="display:flex;gap:14px">
      <button class="btn" data-action="rematch">↻ REMATCH ${esc(a.name.toUpperCase())}</button>
      <button class="btn blue" data-action="map">🗺 ARENA MAP</button>
      <button class="btn purple" data-action="title">TITLE</button>
    </div>
    <div class="hintbar">Tip: watch the tide meter — a card played on its weak face <b>flips strong next turn</b>, and your <b>F</b> flip charges are for exactly that moment.</div>
  </div></div>`;
}

export function render(app) {
  const screens = {
    title: titleScreen, map: mapScreen, cards: cardsScreen,
    match: matchScreen, win: winScreen, loss: lossScreen,
  };
  return backdrop() + (screens[app.screen] || titleScreen)(app);
}
