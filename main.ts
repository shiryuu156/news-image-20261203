// news-image-20261203 — entry program (Node 22, standard library only).
//
// The front page is drawn by draw.mjs in this same directory: it renders
// "THE WORLD TODAY" for Thursday 3 December 2026 straight into a PNG with
// a hand-rolled raster, a 5x7 bitmap font and a hand-built PNG encoder.
// This file is only the launcher: it runs that renderer with the output
// directory the harness hands it (MAKEFUN_OUTPUT_DIR, or /output inside
// the grader), then reports the file it produced. No network, no clock,
// no randomness — the same bytes come out of every run.
//
// Local check:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { spawnSync } from 'node:child_process';
import { chmodSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const run = spawnSync(process.execPath, [join(here, 'draw.mjs'), outDir], { stdio: 'inherit' });
if (run.status !== 0) {
  console.error(`draw.mjs exited with code ${run.status}`);
  process.exit(run.status ?? 1);
}

const file = join(outDir, 'entry.png');
chmodSync(file, 0o644);
const st = statSync(file);
console.log(`entry.png: ${st.size} bytes`);
