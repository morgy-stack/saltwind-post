// Hands in Saltwind Post: copies game/ and screenshots/ to the output directory and writes dossier.json
// from them with the make.fun library. Node 22, no dependencies.
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DossierError, buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const repository = dirname(fileURLToPath(import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The bounty gate's limits: at most 4 pictures of 256 KiB, 993 game entries, 48 MiB of game. */
const LIMITS: DossierCaps = {
  text_max_bytes: 160 * 1024,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

/** Replace one output folder with a fresh copy, so files deleted here never linger there. */
function handIn(folder: string): void {
  const target = join(output, folder);
  rmSync(target, { recursive: true, force: true });
  cpSync(join(repository, folder), target, { recursive: true });
}

/** Name every picture over its limit; buildDossier itself stops at the first problem it meets. */
function oversizedPictures(): string[] {
  const folder = join(repository, 'screenshots');
  return readdirSync(folder)
    .map((name) => ({ name, bytes: statSync(join(folder, name)).size }))
    .filter(({ bytes }) => bytes > LIMITS.screenshots!.max_bytes)
    .map(({ name, bytes }) => `screenshots/${name} is ${bytes} bytes`);
}

mkdirSync(output, { recursive: true });
handIn('game');
handIn('screenshots');
try {
  const dossier = buildDossier(output, LIMITS);
  writeFileSync(join(output, 'dossier.json'), dossier);
  console.log(`Saltwind Post handed in: dossier.json, ${dossier.length} bytes`);
} catch (problem) {
  if (!(problem instanceof DossierError)) throw problem;
  console.error([`No dossier written: ${problem.message}`, ...oversizedPictures()].join('\n  '));
  process.exitCode = 1;
}
