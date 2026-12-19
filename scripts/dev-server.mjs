import esbuild from 'esbuild';
import { compile } from 'tailwindcss';
import http from 'node:http';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';

const port = Number(process.env.PORT || 5188);
const rootDir = process.cwd();
const devOutDir = path.join(rootDir, '.dev-dist');
mkdirSync(devOutDir, { recursive: true });

const cssInputPath = path.join(rootDir, 'src', 'index.css');
const cssOutPath = path.join(devOutDir, 'app.css');

function collectSourceFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectSourceFiles(full));
    } else if (/\.(tsx?|html)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

async function buildCss() {
  const rawCss = readFileSync(cssInputPath, 'utf8');
  const compiler = await compile(rawCss, {
    base: path.join(rootDir, 'src'),
    loadStylesheet: async (id, base) => {
      const cleanId = id.replaceAll('\0', '');
      const resolved =
        cleanId === 'tailwindcss'
          ? path.join(rootDir, 'node_modules', 'tailwindcss', 'index.css')
          : path.resolve(base, cleanId);
      return {
        path: resolved,
        base: path.dirname(resolved),
        content: readFileSync(resolved, 'utf8'),
      };
    },
  });

  const tokenSet = new Set();
  const files = [path.join(rootDir, 'index.html'), ...collectSourceFiles(path.join(rootDir, 'src'))];
  for (const f of files) {
    const txt = readFileSync(f, 'utf8');
    const matches = txt.match(/[A-Za-z0-9_:/\-\[\].#%()!,]+/g);
    if (matches) {
      for (const m of matches) tokenSet.add(m);
    }
  }

  const built = compiler.build(Array.from(tokenSet));
  writeFileSync(cssOutPath, built, 'utf8');
}

const cssRebuildPlugin = {
  name: 'tailwind-css-builder',
  setup(build) {
    build.onLoad({ filter: /\.css$/ }, async () => {
      return { contents: '', loader: 'js' };
    });
    build.onEnd(async () => {
      try {
        await buildCss();
      } catch (err) {
        console.error('CSS build error:', err);
      }
    });
  },
};

await buildCss();

const ctx = await esbuild.context({
  entryPoints: [path.join(rootDir, 'src', 'main.tsx')],
  bundle: true,
  format: 'esm',
  sourcemap: 'inline',
  outfile: path.join(devOutDir, 'app.js'),
  plugins: [cssRebuildPlugin],
  define: {
    'process.env.NODE_ENV': '"development"',
  },
});

await ctx.rebuild();
await ctx.watch();

const devHtml = readFileSync(path.join(rootDir, 'index.html'), 'utf8')
  .replace('</head>', '  <link rel="stylesheet" href="/__dev/app.css" />\n  </head>')
  .replace(
    /<script type="module" src="\/src\/main\.tsx"><\/script>/,
    '<script type="module" src="/__dev/app.js"></script>'
  );

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === '/' || urlPath === '/index.html') {
    res.writeHead(200, { 'Content-Type': MIME['.html'] });
    res.end(devHtml);
    return;
  }
  if (urlPath === '/__dev/app.js') {
    res.writeHead(200, { 'Content-Type': MIME['.js'] });
    res.end(readFileSync(path.join(devOutDir, 'app.js')));
    return;
  }
  if (urlPath === '/__dev/app.css') {
    res.writeHead(200, { 'Content-Type': MIME['.css'] });
    res.end(readFileSync(cssOutPath));
    return;
  }

  const staticPath = path.join(rootDir, 'public', urlPath);
  if (existsSync(staticPath) && statSync(staticPath).isFile()) {
    const ext = path.extname(staticPath);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(readFileSync(staticPath));
    return;
  }

  res.writeHead(200, { 'Content-Type': MIME['.html'] });
  res.end(devHtml);
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Turbo Tropics dev server running at http://127.0.0.1:${port}/`);
});
