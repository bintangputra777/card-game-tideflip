# TIDEFLIP: Sun-Moon Card Duel — every card flips with the tide

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg?ref=gr3weejb)](https://make.fun/bounty/best-card-game-20261218-0000?ref=gr3weejb)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/bintangputra777/card-game-tideflip/rank.svg?ref=gr3weejb)](https://make.fun/bounty/best-card-game-20261218-0000?ref=gr3weejb)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/bintangputra777/card-game-tideflip/reward.svg?ref=gr3weejb)](https://make.fun/bounty/best-card-game-20261218-0000?ref=gr3weejb)

An original card-duel game built for the [make.fun](https://make.fun/bounty/best-card-game-20261218-0000?ref=gr3weejb)
**best-card-game** bounty ($100 prize pool, 50 places). Pure static files — no libraries,
no network, no build step. Open it and play offline.

## The signature mechanic: TIDEFLIP

Every card has **two faces**: a Sun face and a Moon face, each with its own name, cost,
power, and ability. A **tide meter** fills every turn; when it crests (usually every
3 turns) **every card in both hands and on the board flips over at once**. The Phoenix
Reborn (⚔8) becomes a Phoenix Egg (⚔1); the Sleeping Kraken (⚔3) wakes up as a
⚔9 monster. Timing your plays around the flip is the whole game — play a card on its
weak face so it flips strong next turn, or hold your monster until its face is right.

You also hold **manual Flip charges** (2 per match, more with upgrades): press **F** to
flip your own hand and board on demand, exactly when the math turns in your favour.
Captains can do it too.

## What's inside

- **18 arenas in 3 cups** — Copper Cup, Silver Cup, Gold Cup, six captains each with a
  portrait, a deck flavour, and a **rule twist**: fast tides that flip every 2 turns,
  poison tides that bite both heroes, storm strikes, an eclipsed start where every card
  begins Moon-face, a deep 4-turn tide, sun-powered arenas, and cup finals. Win to
  unlock the next arena; earn up to **3 stars** per arena (54 total), **medals** per
  win, and cup trophies.
- **24 two-faced cards (48 faces)** — 12 Sun-leaning, 12 Moon-leaning, four rarity
  tiers, big readable cost/power numbers, and a flip strip on every card previewing
  what it becomes. Abilities: Shield, Splash, Draw, Heal, Flip-foe, Tide charge,
  Pierce, Rally, Drain, Thorns, and Surge.
- **3-lane duels** — play cards into lanes, your board attacks through the enemy
  defenders (overflow hits the hero; a card attacks starting the turn after it is
  played, so playing the weak face and flipping into the strong one is a real line),
  energy crystals grow each round, decks run out
  into fatigue. The AI captain plays, flips, and picks lanes to pressure your weakest
  defence.
- **Upgrades between arenas** — every victory offers **choose 1 of 3** permanent
  upgrades: extra Flip charges, +life, Sun/Moon power edges, surge crystals, wider
  hands, aegis starts, tide blessings. They stack and persist.
- **4 modes** — Campaign (18 arenas), Quick Duel (random unlocked captain),
  Daily Tide (seeded duel of the day, same for everyone), and Endless Ladder
  (climb rungs against ever-stronger captains until you sink).
- **Card Gallery** — flip all 24 cards between Sun and Moon faces.
- Progress (unlocks, stars, medals, upgrades, endless best) saves in `localStorage`.
  Sound is synthesized live with WebAudio — no audio files.

## Controls

- **Mouse / touch:** click a card, then click a lane. Buttons for Flip and End Turn.
- **Keyboard:** `1`–`8` select a card, `←`/`→` + `Enter` choose a lane, `F` flip your
  cards, `Space` end turn, `Esc` back to map, `M` mute.

## Run it

```bash
node serve.ts            # serves game/ on http://localhost:8080
# or just open game/index.html in a desktop browser
```

Screenshot scenes are deterministic: `?shot=title|play|win|loss&seed=1`
(see `shots.json`).

## Layout

```
main.ts                  make.fun entry: copies game/ + screenshots/, writes dossier.json
vendor/makefun-game.ts   vendored make.fun dossier library (unchanged from the kit)
serve.ts                 tiny static server for local play
shots.json               screenshot scene list
screenshots/             1-cover.jpg 2-play.jpg 3-win.jpg 4-loss.jpg
game/
  index.html             page + all CSS (layered sun/moon seascape, big-number cards)
  src/data.js            24 cards, 18 arenas / 3 cups, upgrades, modes
  src/game.js            rules engine + AI (pure state, no DOM)
  src/render.js          title / map / gallery / match / win / loss screens
  src/input.js           keyboard controls
  src/audio.js           WebAudio synth sound effects
  src/main.js            screen flow, progress, actions, shot scenes
```

## Handing it in

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`
with the vendored make.fun library under the scorer's caps.

## License

MIT — see [LICENSE](LICENSE).
