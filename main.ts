// SILAT DUEL — entrypoint: hands the game in.
// Copies game/ and screenshots/ into the output directory and writes
// dossier.json with buildDossier from the kit's vendored library.
// Runs on Node 22 as-is (erasable TypeScript, standard library only).

import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const gameDir = join(repoRoot, 'game');
const shotsDir = join(repoRoot, 'screenshots');

if (!existsSync(gameDir)) {
  throw new Error('game/ is missing from the repository');
}
if (!existsSync(join(gameDir, 'index.html'))) {
  throw new Error('game/index.html is missing');
}
if (!existsSync(shotsDir)) {
  throw new Error('screenshots/ is missing from the repository');
}

mkdirSync(outDir, { recursive: true });
cpSync(gameDir, join(outDir, 'game'), { recursive: true });
cpSync(shotsDir, join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);

const shotCount = JSON.parse(readFileSync(join(repoRoot, 'shots.json'), 'utf8')).length;
console.log(`SILAT DUEL handed in: game/ + ${shotCount} screenshots + dossier.json -> ${outDir}`);
