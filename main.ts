// Ember Courier hand-in (Node 22, standard library only).
//
// This program copies the static game (game/) and the screenshots
// (screenshots/) from beside this file into the output directory and writes
// /output/dossier.json with the vendored make.fun library, so the judge can
// read the game. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for
// /output:
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The run is deterministic: the same repository always writes the same bytes,
// and the output directory itself is never removed — only its contents are
// cleared, because the grader mounts that directory.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

// Every number the hand-in is graded against, in one place.
const HANDIN_CONFIG = {
  outputEnvVar: 'MAKEFUN_OUTPUT_DIR',
  fallbackOutputDir: '/output',
  gameDirName: 'game',
  screenshotsDirName: 'screenshots',
  dossierFileName: 'dossier.json',
  dossierCaps: {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  } as DossierCaps,
};

// Fail fast with a readable message when the repository is missing a piece
// the hand-in needs, before anything is written.
function validateHandinInputs(repoRoot: string): void {
  const missing: string[] = [];
  for (const name of [HANDIN_CONFIG.gameDirName, HANDIN_CONFIG.screenshotsDirName]) {
    if (!existsSync(join(repoRoot, name))) missing.push(`${name}/ is missing from the repository`);
  }
  if (!existsSync(join(repoRoot, HANDIN_CONFIG.gameDirName, 'index.html'))) {
    missing.push('game/index.html is missing (the page a browser opens)');
  }
  // The dossier library must be the kit's copy, unchanged; a missing vendor
  // file would fail later with a confusing import error instead of this one.
  if (!existsSync(join(repoRoot, 'vendor', 'makefun-game.ts'))) {
    missing.push('vendor/makefun-game.ts is missing (copy it from the kit, unchanged)');
  }
  if (missing.length > 0) {
    throw new Error(`Ember Courier hand-in refused: ${missing.join('; ')}`);
  }
}

// Empty the output directory without removing the directory itself: the
// grader mounts it, so deleting it would break the run.
function clearOutputContents(outputDir: string): void {
  mkdirSync(outputDir, { recursive: true });
  for (const entry of readdirSync(outputDir)) {
    rmSync(join(outputDir, entry), { recursive: true, force: true });
  }
}

function handInEmberCourier(): void {
  const repoRoot = fileURLToPath(new URL('.', import.meta.url));
  const outputDir = resolve(process.env[HANDIN_CONFIG.outputEnvVar] ?? HANDIN_CONFIG.fallbackOutputDir);
  validateHandinInputs(repoRoot);
  clearOutputContents(outputDir);
  cpSync(join(repoRoot, HANDIN_CONFIG.gameDirName), join(outputDir, HANDIN_CONFIG.gameDirName), { recursive: true });
  cpSync(join(repoRoot, HANDIN_CONFIG.screenshotsDirName), join(outputDir, HANDIN_CONFIG.screenshotsDirName), { recursive: true });
  try {
    const dossierText = buildDossier(outputDir, HANDIN_CONFIG.dossierCaps);
    writeFileSync(join(outputDir, HANDIN_CONFIG.dossierFileName), dossierText);
  } catch (error) {
    if (error instanceof DossierError) {
      console.error(`Ember Courier hand-in refused by the dossier library: ${error.message}`);
      process.exitCode = 1;
      return;
    }
    throw error;
  }
  console.log(`Ember Courier handed in to ${outputDir}`);
}

handInEmberCourier();
