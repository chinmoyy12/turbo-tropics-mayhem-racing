import { execSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const distDir = path.join(root, 'dist');
const releaseRoot = path.join(root, 'release');
const stageDir = path.join(releaseRoot, 'turbo-tropics-mayhem-racing');
const zipPath = path.join(releaseRoot, 'turbo-tropics-mayhem-racing-v1.0.0-playable.zip');

if (!existsSync(distDir)) {
  throw new Error('dist/ folder not found. Run npm run build first.');
}

rmSync(stageDir, { recursive: true, force: true });
rmSync(zipPath, { force: true });
mkdirSync(stageDir, { recursive: true });

cpSync(distDir, path.join(stageDir, 'dist'), { recursive: true });

const startScript = `import http from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { exec } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distPath = path.join(__dirname, 'dist');
const port = Number(process.env.PORT || 4188);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

const server = http.createServer((req, res) => {
  const cleanUrl = (req.url || '/').split('?')[0];
  let filePath = path.join(distPath, cleanUrl === '/' ? 'index.html' : cleanUrl);
  if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
    filePath = path.join(distPath, 'index.html');
  }
  const ext = path.extname(filePath);
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  res.end(readFileSync(filePath));
});

server.listen(port, '127.0.0.1', () => {
  const url = \`http://127.0.0.1:\${port}/\`;
  console.log('');
  console.log('======================================================');
  console.log('  TURBO TROPICS: MAYHEM RACING IS RUNNING!');
  console.log(\`  Open in browser: \${url}\`);
  console.log('  Keep this window open while playing. Press Ctrl+C to stop.');
  console.log('======================================================');
  if (process.env.NO_OPEN !== '1') {
    const cmd =
      process.platform === 'win32'
        ? \`start "" "\${url}"\`
        : process.platform === 'darwin'
        ? \`open "\${url}"\`
        : \`xdg-open "\${url}"\`;
    exec(cmd);
  }
});
`;

const winBat = `@echo off
title TURBO TROPICS: MAYHEM RACING
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is required to launch the local web server.
  echo Please install Node.js LTS from https://nodejs.org/ and run this file again.
  pause
  exit /b 1
)
node "%~dp0start-game.mjs"
`;

const unixSh = `#!/usr/bin/env bash
set -e
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js is required to launch the local web server. Install from https://nodejs.org/"
  exit 1
fi
node "$(dirname "$0")/start-game.mjs"
`;

const howTo = `TURBO TROPICS: MAYHEM RACING — PORTABLE EDITION (v1.0.0)
===========================================================

HOW TO PLAY (Windows / macOS / Linux):
1. Ensure Node.js (v18 or newer) is installed: https://nodejs.org/
2. Windows: Double-click PLAY_WINDOWS.bat
   macOS / Linux: Run "chmod +x play.sh && ./play.sh"
   (Or run "node start-game.mjs" in any terminal)
3. Your browser opens automatically at http://127.0.0.1:4188/!

CONTROLS:
- Drive / Steer: WASD or Arrow Keys
- Drift (hold & release for Tier 1-3 Boost): Space or Shift
- Nitro Boost: N or X
- Power-Up Item: F or Enter
- Driver Special Ability: Q
- Switch Camera: C
- Reset to Track: R
- Pause: Esc or P
`;

writeFileSync(path.join(stageDir, 'start-game.mjs'), startScript, 'utf8');
writeFileSync(path.join(stageDir, 'PLAY_WINDOWS.bat'), winBat, 'utf8');
writeFileSync(path.join(stageDir, 'play.sh'), unixSh, 'utf8');
writeFileSync(path.join(stageDir, 'HOW_TO_PLAY.txt'), howTo, 'utf8');

if (process.platform === 'win32') {
  execSync(
    `powershell -NoProfile -Command "Compress-Archive -Path '${stageDir}\\*' -DestinationPath '${zipPath}' -Force"`,
    { stdio: 'inherit' }
  );
} else {
  execSync(`zip -r "${zipPath}" .`, { cwd: stageDir, stdio: 'inherit' });
}

console.log(`Created release bundle: ${zipPath}`);
