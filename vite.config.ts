import path from 'node:path';
import { existsSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Resolves root-relative and relative source paths cleanly even when the
// workspace path contains "#" (which Vite's default URL parser strips as a hash).
function hashSafeResolvePlugin(): Plugin {
  const rootDir = process.cwd();
  return {
    name: 'hash-safe-resolve',
    enforce: 'pre',
    apply: 'build',
    resolveId(source, importer) {
      if (source.startsWith('/src/')) {
        const candidate = path.resolve(rootDir, source.slice(1));
        if (existsSync(candidate)) return candidate;
      }
      if (source.startsWith('.') && importer && !importer.includes('node_modules')) {
        const cleanImp = importer.split('?')[0];
        const base = path.dirname(cleanImp);
        const candidates = [
          path.resolve(base, source),
          path.resolve(base, `${source}.ts`),
          path.resolve(base, `${source}.tsx`),
          path.resolve(base, source, 'index.ts'),
          path.resolve(base, source, 'index.tsx'),
        ];
        for (const c of candidates) {
          if (existsSync(c)) return c;
        }
      }
      return null;
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [hashSafeResolvePlugin(), tailwindcss(), react()],
  build: {
    target: 'es2022',
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          react: ['react', 'react-dom'],
        },
      },
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
