// Skyward Sorties hand-in program: copies the static flight game and its
// screenshots into the output directory and writes the judge dossier with
// the vendored make.fun library. Node 22, standard library only.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const DOSSIER_TEXT_CAP_BYTES = 163840;
const SCREENSHOT_LIMIT = { max: 4, max_bytes: 262144 };
const GAME_LIMITS = {
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function resolveOutputDirectory() {
  return process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
}

function copyEntryFiles(repoRoot, outputDirectory) {
  mkdirSync(outputDirectory, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outputDirectory, 'game'), { recursive: true });
  cpSync(join(repoRoot, 'screenshots'), join(outputDirectory, 'screenshots'), { recursive: true });
}

function writeJudgeDossier(outputDirectory) {
  const dossier = buildDossier(outputDirectory, {
    text_max_bytes: DOSSIER_TEXT_CAP_BYTES,
    screenshots: SCREENSHOT_LIMIT,
    ...GAME_LIMITS,
  });
  writeFileSync(join(outputDirectory, 'dossier.json'), dossier);
}

function handInFlightGame() {
  const repoRoot = fileURLToPath(new URL('.', import.meta.url));
  const outputDirectory = resolveOutputDirectory();
  copyEntryFiles(repoRoot, outputDirectory);
  writeJudgeDossier(outputDirectory);
}

handInFlightGame();
