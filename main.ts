import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// Hand-in entrypoint for Skyward Sorties: stage the game build and its
// screenshots into the output directory, then emit the judging dossier.
const here = dirname(fileURLToPath(import.meta.url));
const destination = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(destination, { recursive: true });

for (const folder of ['game', 'screenshots']) {
  cpSync(join(here, folder), join(destination, folder), { recursive: true });
}

// Size and count limits the dossier builder enforces on the staged output.
const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const dossierBytes = buildDossier(destination, dossierCaps);

writeFileSync(join(destination, 'dossier.json'), dossierBytes);
