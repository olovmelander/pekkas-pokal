import { defineConfig } from 'vite';
import { resolve } from 'path';
import { build as bundle } from 'esbuild';
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync, cpSync } from 'fs';

// Keep one instance of Three.js for the trophy and all games, with each
// addon loaded only on demand. Game modules keep their stable import URLs.
function localThree() {
  const root = resolve(__dirname, 'node_modules/three');
  const games = resolve(__dirname, 'src/games');
  const files = readdirSync(games, { recursive: true })
    .filter((name) => name.endsWith('.js')).map((name) => resolve(games, name));
  files.push(resolve(__dirname, 'src/scripts/trophy.js'));
  const entries = new Set(['build/three.module.js']);
  for (const file of files) {
    for (const [, path] of readFileSync(file, 'utf8').matchAll(/['"]three\/addons\/([^'"]+\.js)['"]/g)) {
      entries.add('examples/jsm/' + path);
    }
  }
  return bundle({
    entryPoints: [...entries].map((path) => resolve(root, path)),
    outbase: root,
    outdir: resolve(__dirname, 'dist/vendor/three'),
    format: 'esm',
    bundle: true,
    splitting: true,
    minify: true,
    target: 'es2020'
  });
}

/** Games are deliberately lazy-loaded from their stable module URLs. Keep the
 * local production build as complete as the GitHub Pages deployment. */
function arcadeAssets() {
  return {
    name: 'arcade-static-assets',
    apply: 'build',
    async closeBundle() {
      await localThree();
      const packages = ['three', 'leaflet', 'chart.js', '@fontsource-variable/fraunces',
        '@fontsource-variable/schibsted-grotesk', '@fontsource/jetbrains-mono'];
      for (const pkg of packages) {
        const license = pkg === 'chart.js' ? 'LICENSE.md' : 'LICENSE';
        cpSync(resolve(__dirname, 'node_modules', pkg, license),
          resolve(__dirname, 'dist/vendor/licenses', pkg.split('/').pop() + '.txt'));
      }
      for (const folder of ['games', 'scripts', 'styles', 'data']) {
        cpSync(resolve(__dirname, 'src', folder), resolve(__dirname, 'dist/src', folder), { recursive: true });
      }
      cpSync(resolve(__dirname, 'competition-data.csv'), resolve(__dirname, 'dist/competition-data.csv'));
    }
  };
}

/**
 * Lists the years that have a photo in public/photos/ so the app can load them
 * with one request instead of probing (and 404-ing on) every year.
 * Missing manifest is fine — the app falls back to probing.
 */
function photoManifest() {
  const src = resolve(__dirname, 'public/photos');
  const list = () => JSON.stringify(!existsSync(src) ? [] : readdirSync(src)
    .map((f) => /^(\d{4})\.(jpe?g|png|webp)$/i.exec(f))
    .filter(Boolean)
    .map((m) => ({ year: Number(m[1]), ext: m[2].toLowerCase() }))
    .sort((a, b) => b.year - a.year));

  return {
    name: 'photo-manifest',
    configureServer(server) {
      server.middlewares.use('/photos/index.json', (_req, res) => {
        res.setHeader('Content-Type', 'application/json');
        res.end(list());
      });
    },
    closeBundle() {
      const outDir = resolve(__dirname, 'dist/photos');
      mkdirSync(outDir, { recursive: true });
      writeFileSync(resolve(outDir, 'index.json'), list());
    }
  };
}

export default defineConfig({
  plugins: [photoManifest(), arcadeAssets()],

  resolve: { alias: { '/vendor/three': resolve(__dirname, 'node_modules/three') } },

  // Base path for GitHub Pages - repository name.
  // PAGES_BASE overrides it, so the same build can target a mirror repo
  // (e.g. PAGES_BASE=/pekkas-pokal-live/ npm run build).
  base: process.env.NODE_ENV === 'production'
    ? (process.env.PAGES_BASE || '/pekkas-pokal/')
    : '/',
  
  // Root directory
  root: './',
  
  // Public directory for static assets
  publicDir: 'public',
  
  // Build configuration
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html')
      }
    },
    
    // Copy static files
    copyPublicDir: true,
    
    // Don't inline assets
    assetsInlineLimit: 0
  },
  
  // Development server
  server: {
    port: 8000,
    host: true,
    open: true
  },
  
  // Preview server
  preview: {
    port: 8080,
    host: true
  }
});
