// TIDEFLIP: Sun-Moon Card Duel — make.fun best-card-game-20261218-0000 entry.
// Node 22+, standard library only. The game is this directory's game/ folder: plain static
// files (index.html + ES modules under src/, no library, no network) a desktop browser loads
// offline. This program hands it in: it copies game/ and screenshots/ from beside this file to
// /output (or MAKEFUN_OUTPUT_DIR outside the grader) and writes /output/dossier.json, the
// summary the judge reads, with the vendored make.fun library.
//
// The game: every card has a Sun face and a Moon face. A tide meter crests every few turns and
// flips every card in hand and on the board; the player also holds manual Flip charges. 18
// arenas in 3 cups, 24 two-faced cards, upgrades, medals, Campaign / Quick Duel / Daily Tide /
// Endless Ladder modes, keyboard + mouse, WebAudio synth, localStorage progress.
//
// Serve locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one over 256 KiB; more
// than 993 files in game/ or 48 MiB of game files in all, or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Fail early with a readable message if the entry is incomplete, before buildDossier's caps.
if (!existsSync(join(here, 'game', 'index.html'))) {
  console.error('tideflip: game/index.html is missing beside main.ts');
  process.exit(1);
}
const shotCount = existsSync(join(here, 'screenshots'))
  ? readdirSync(join(here, 'screenshots')).filter((n) => !n.startsWith('.')).length
  : 0;
if (shotCount === 0) {
  console.error('tideflip: screenshots/ holds no image (the first by name is the cover)');
  process.exit(1);
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`tideflip: dossier.json written to ${out} (${shotCount} screenshots)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`tideflip: no dossier.json written: buildDossier refuses this entry: ${err.message}`);
  process.exitCode = 1;
}
