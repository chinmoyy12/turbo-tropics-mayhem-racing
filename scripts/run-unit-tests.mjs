import { build } from 'esbuild';
import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import path from 'node:path';

const outFile = path.resolve(process.cwd(), '.unit-tests-bundle.mjs');

await build({
  entryPoints: [path.resolve(process.cwd(), 'tests/physics.test.ts')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: outFile,
  packages: 'external',
  sourcemap: 'inline',
});

const res = spawnSync(process.execPath, ['--test', outFile], {
  stdio: 'inherit',
});

rmSync(outFile, { force: true });
process.exit(res.status ?? 1);
