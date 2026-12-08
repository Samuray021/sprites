import { existsSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { defineConfig } from 'vite';

const root = 'public/assets/spirits';
const runtimeFiles = existsSync(root)
  ? readdirSync(root, { recursive: true, withFileTypes: true })
    .filter(file => file.isFile() && file.name.endsWith('.webp'))
    .map(file => file.parentPath + '/' + file.name)
  : [];

let outputDir = 'dist';

export default defineConfig({
  define: { __SPRITES_RUNTIME_FILES__: JSON.stringify(runtimeFiles) },
  plugins: [{
    name: 'sprites-offline',
    apply: 'build',
    configResolved(config) { outputDir = resolve(config.root, config.build.outDir); },
    async closeBundle() {
      if (process.env.VITE_SPRITES_PROTECTED === '1') return;
      const files = (await readdir(outputDir, { recursive: true, withFileTypes: true }))
        .filter(file => file.isFile() && file.name !== 'sw.js')
        .map(file => '/' + relative(outputDir, join(file.parentPath, file.name)).replaceAll('\\', '/')).sort();
      const hash = createHash('sha256');
      for (const file of files) hash.update(await readFile(join(outputDir, file)));
      const key = 'sprites-' + hash.digest('hex').slice(0, 12);
      await writeFile(join(outputDir, 'sw.js'), `
const cacheKey = ${JSON.stringify(key)};
const shell = ${JSON.stringify(files)};
self.addEventListener('message', event => { if (event.data === 'activate-sprites-update') self.skipWaiting(); });
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheKey).then(cache => cache.addAll(shell)));
});
self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim().then(() => caches.keys()).then(keys => Promise.all(keys
    .filter(key => key.startsWith('sprites-') && key !== cacheKey)
    .map(key => caches.delete(key)))));
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (url.origin !== location.origin || event.request.method !== 'GET') return;
  if (event.request.mode === 'navigate') {
    event.respondWith(caches.open(cacheKey).then(cache => cache.match('/index.html')));
  } else if (shell.includes(url.pathname)) {
    event.respondWith(caches.open(cacheKey).then(cache => cache.match(url.pathname)));
  }
});
`);
    },
  }],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/pixi.js')) return 'pixi';
        },
      },
    },
  },
});
