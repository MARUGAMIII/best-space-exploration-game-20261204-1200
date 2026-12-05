// STARLANTERN — Deep Survey hand-in program (Node 22, standard library only).
// It copies this repository's game/ and screenshots/ folders to the output directory
// (/output in the grader, MAKEFUN_OUTPUT_DIR locally) and writes dossier.json there
// with buildDossier from the vendored make.fun library, unchanged.
// Local check: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function copyHandInFolders(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  const screenshots = join(repoRoot, 'screenshots');
  if (existsSync(screenshots)) {
    cpSync(screenshots, join(outputDir, 'screenshots'), { recursive: true });
  }
}

// The gate's caps: dossier text, screenshot count/size, and the game tree limits.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

copyHandInFolders();
try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log('STARLANTERN dossier written: ' + dossier.length + ' bytes');
} catch (error) {
  if (error instanceof DossierError) {
    console.error('main.ts: dossier refused: ' + error.message);
    process.exitCode = 1;
  } else {
    throw error;
  }
}
